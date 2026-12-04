// Sacolinhas (vendas por cliente), pagamentos por conta e despesas — as mesmas regras do Bull-Stok.
// Vender tira a peça do estoque na hora; cancelar devolve. Pago, separado e entregue são marcações.
import { randomBytes, createDecipheriv } from 'node:crypto';
import { lerJSON, mudarJSON, ErroLoja } from './dados';
import { mudarEstoque, reservadoPor } from './estoque';
import importado from './bullstok.enc.json';

const CAMINHO = 'dados/sacolinhas.json';
const novoId = () => randomBytes(10).toString('hex');
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const txt = (v, max = 200) => String(v ?? '').trim().slice(0, max);

export const CATEGORIAS_DESPESA = [
  'Aluguel do box',
  'Funcionários',
  'Transporte e frete',
  'Embalagens',
  'Marketing',
  'Taxas e impostos',
  'Outras',
];

// Sacolinhas e pagamentos que estavam no Bull-Stok (guardados criptografados, porque o repositório é público).
function dadosBullStok() {
  const chave = process.env.BULLSTOK_CHAVE;
  if (!importado?.dados) return { vendas: [], pagamentos: [] };
  if (!chave) throw new ErroLoja('Falta a chave das sacolinhas do Bull-Stok no servidor.', 500);
  const k = Buffer.from(chave, 'base64');
  const d = createDecipheriv('aes-256-gcm', k, Buffer.from(importado.iv, 'base64'));
  d.setAuthTag(Buffer.from(importado.tag, 'base64'));
  const json = Buffer.concat([d.update(Buffer.from(importado.dados, 'base64')), d.final()]).toString('utf8');
  return JSON.parse(json);
}

function inicial() {
  const b = dadosBullStok();
  return {
    vendas: b.vendas.map((v) => ({ ...v, origem: 'bullstok' })),
    pagamentos: b.pagamentos,
    despesas: [],
    importadoBullStok: Date.now(),
  };
}

export async function lerSacolinhas() {
  const r = await lerJSON(CAMINHO);
  if (r) return r.data;
  return mudarJSON(CAMINHO, inicial, (doc) => doc);
}

function mudar(fn) {
  return mudarJSON(CAMINHO, inicial, fn);
}

// Tira (ou devolve) peças do estoque do site. Só para peças cadastradas no site.
async function mexerNoEstoque(itens, sinal) {
  const comPeca = itens.filter((i) => i.produtoId);
  if (!comPeca.length) return {};
  const info = {};
  await mudarEstoque((doc) => {
    const reservado = reservadoPor(doc);
    const faltas = [];
    for (const i of comPeca) {
      const p = doc.produtos.find((x) => x.id === i.produtoId);
      if (!p) {
        if (sinal < 0) faltas.push(`${i.produtoNome || 'Peça'} não está no estoque`);
        continue;
      }
      if (sinal < 0) {
        const livre = p.estoque - (reservado[p.id] || 0);
        if (i.qtd > livre) faltas.push(`${p.nome}: só ${Math.max(0, livre)} livres`);
      }
      info[p.id] = { nome: p.nome, variacao: p.variacao || '', preco: p.preco, custo: p.custo || 0 };
    }
    if (faltas.length) throw new ErroLoja(faltas.join('. ') + '.', 409);
    for (const i of comPeca) {
      const p = doc.produtos.find((x) => x.id === i.produtoId);
      if (p) p.estoque = Math.max(0, p.estoque + sinal * i.qtd);
    }
    return doc;
  });
  return info;
}

const rotulo = (nome, variacao) => (variacao ? `${nome} (${variacao})` : nome);

export async function vender({ cliente, itens }) {
  const nome = txt(cliente, 120);
  if (!nome) throw new ErroLoja('Informe a cliente.');
  const lista = (Array.isArray(itens) ? itens : [])
    .map((i) => ({
      produtoId: i.produtoId ? String(i.produtoId) : '',
      produtoNome: txt(i.produtoNome, 120),
      qtd: Math.floor(Number(i.qtd)),
      preco: i.preco === '' || i.preco === undefined ? undefined : Number(String(i.preco).replace(',', '.')),
      obs: txt(i.obs, 200),
    }))
    .filter((i) => i.qtd > 0 && (i.produtoId || i.produtoNome));
  if (!lista.length) throw new ErroLoja('Escolha pelo menos uma peça com quantidade.');
  for (const i of lista) if (i.preco !== undefined && !(i.preco >= 0)) throw new ErroLoja('Preço inválido.');
  const info = await mexerNoEstoque(lista, -1);
  try {
    return await mudar((doc) => {
      // A mesma cliente com outro jeito de escrever entra na sacolinha que já existe.
      const existente = doc.vendas.find((v) => norm(v.cliente) === norm(nome));
      const nomeFinal = existente ? existente.cliente : nome;
      for (const i of lista) {
        const p = info[i.produtoId];
        doc.vendas.push({
          id: novoId(),
          cliente: nomeFinal,
          produtoId: i.produtoId,
          produtoNome: p ? rotulo(p.nome, p.variacao) : i.produtoNome,
          qtd: i.qtd,
          preco: i.preco !== undefined ? Math.round(i.preco * 100) / 100 : p?.preco || 0,
          custo: p?.custo || 0,
          obs: i.obs,
          separada: false,
          pago: false,
          entregue: false,
          criadoEm: Date.now(),
          origem: 'painel',
        });
      }
      return doc;
    });
  } catch (e) {
    await mexerNoEstoque(lista, +1).catch(() => {});
    throw e;
  }
}

// Pedido pago no site (ou link do painel): entra na sacolinha da cliente como pago. O estoque já saiu.
export async function adicionarPedidoPago(pedido) {
  return mudar((doc) => {
    if (doc.vendas.some((v) => v.pedidoId === pedido.id)) return undefined;
    const existente = doc.vendas.find((v) => norm(v.cliente) === norm(pedido.cliente.nome));
    const nome = existente ? existente.cliente : pedido.cliente.nome;
    for (const i of pedido.itens) {
      doc.vendas.push({
        id: novoId(),
        cliente: nome,
        produtoId: i.id,
        produtoNome: rotulo(i.nome, i.variacao),
        qtd: i.qtd,
        preco: i.preco,
        custo: i.custo || 0,
        obs: `Pedido ${pedido.id}`,
        separada: false,
        pago: true,
        pagoEm: pedido.pagoEm || Date.now(),
        entregue: false,
        criadoEm: pedido.criadoEm,
        origem: pedido.origem === 'site' ? 'site' : 'link',
        pedidoId: pedido.id,
      });
    }
    return doc;
  });
}

export async function tirarPedido(pedidoId) {
  return mudar((doc) => {
    const antes = doc.vendas.length;
    doc.vendas = doc.vendas.filter((v) => v.pedidoId !== pedidoId);
    return doc.vendas.length === antes ? undefined : doc;
  });
}

export async function alternar(id, campo) {
  if (!['separada', 'pago', 'entregue'].includes(campo)) throw new ErroLoja('Campo inválido.');
  return mudar((doc) => {
    const v = doc.vendas.find((x) => x.id === id);
    if (!v) throw new ErroLoja('Peça não encontrada na sacolinha.', 404);
    v[campo] = !v[campo];
    if (campo === 'pago') v.pagoEm = v.pago ? Date.now() : undefined;
    if (campo === 'entregue') {
      v.entregueEm = v.entregue ? Date.now() : undefined;
      if (v.entregue) v.separada = true; // entregue conta como separada
    }
    return doc;
  });
}

export async function cancelarVenda(id) {
  const doc = await lerSacolinhas();
  const v = doc.vendas.find((x) => x.id === id);
  if (!v) throw new ErroLoja('Peça não encontrada na sacolinha.', 404);
  await mudar((d) => {
    d.vendas = d.vendas.filter((x) => x.id !== id);
    return d;
  });
  // Devolve ao estoque do site, se a peça existe lá (igual ao Bull-Stok: cancelar volta para o estoque).
  if (v.produtoId) await mexerNoEstoque([{ produtoId: v.produtoId, qtd: v.qtd }], +1).catch(() => {});
  return lerSacolinhas();
}

export async function marcarTudo(cliente, campo) {
  return mudar((doc) => {
    const n = norm(cliente);
    for (const v of doc.vendas) {
      if (norm(v.cliente) !== n) continue;
      if (campo === 'pago' && !v.pago) {
        v.pago = true;
        v.pagoEm = Date.now();
      }
      if (campo === 'entregue' && !v.entregue) {
        v.entregue = true;
        v.separada = true;
        v.entregueEm = Date.now();
      }
    }
    // Tudo pago: os pagamentos por conta foram usados para quitar.
    if (campo === 'pago') for (const g of doc.pagamentos) if (norm(g.cliente) === n) g.aplicado = true;
    return doc;
  });
}

export async function registrarPagamento({ cliente, valor, obs }) {
  const nome = txt(cliente, 120);
  const n = Number(String(valor).replace(/[R$\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  if (!nome) throw new ErroLoja('Informe a cliente.');
  if (!(n > 0)) throw new ErroLoja('Valor inválido.');
  return mudar((doc) => {
    const existente = doc.vendas.find((v) => norm(v.cliente) === norm(nome));
    doc.pagamentos.push({
      id: novoId(),
      cliente: existente ? existente.cliente : nome,
      valor: Math.round(n * 100) / 100,
      obs: txt(obs, 200),
      aplicado: false,
      criadoEm: Date.now(),
    });
    return doc;
  });
}

export async function desfazerPagamento(id) {
  return mudar((doc) => {
    doc.pagamentos = doc.pagamentos.filter((g) => g.id !== id);
    return doc;
  });
}

export async function renomearCliente(de, para) {
  const novo = txt(para, 120);
  if (!novo) throw new ErroLoja('Informe o nome novo.');
  return mudar((doc) => {
    const n = norm(de);
    for (const v of doc.vendas) if (norm(v.cliente) === n) v.cliente = novo;
    for (const g of doc.pagamentos) if (norm(g.cliente) === n) g.cliente = novo;
    return doc;
  });
}

export async function lancarDespesa({ data, categoria, descricao, valor }) {
  const n = Number(String(valor).replace(/[R$\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  if (!(n > 0)) throw new ErroLoja('Valor inválido.');
  const quando = data ? new Date(`${data}T12:00:00-03:00`).getTime() : Date.now();
  if (!Number.isFinite(quando)) throw new ErroLoja('Data inválida.');
  return mudar((doc) => {
    doc.despesas = doc.despesas || [];
    doc.despesas.push({
      id: novoId(),
      data: quando,
      categoria: CATEGORIAS_DESPESA.includes(categoria) ? categoria : 'Outras',
      descricao: txt(descricao, 200),
      valor: Math.round(n * 100) / 100,
      criadoEm: Date.now(),
    });
    return doc;
  });
}

export async function apagarDespesa(id) {
  return mudar((doc) => {
    doc.despesas = (doc.despesas || []).filter((d) => d.id !== id);
    return doc;
  });
}
