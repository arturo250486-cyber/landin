// Estoque: um só arquivo com as peças, as reservas (pedidos esperando pagamento) e as baixas já feitas.
import seed from './seed.json';
import fotosBullStok from './fotosBullStok.json';
import { lerJSON, mudarJSON, ErroLoja, urlMidia } from './dados';
import { categoriaPorNome } from './regras';

const CAMINHO = 'dados/estoque.json';

function inicial() {
  return {
    produtos: seed.map(([id, nome, descricao, variacao, preco, estoque, criadoEm]) => ({
      id,
      nome,
      descricao,
      variacao,
      categoria: categoriaPorNome(nome),
      preco,
      estoque,
      fotos: [],
      video: '',
      ativo: true,
      criadoEm,
    })),
    reservas: {},
    baixas: {},
    estornos: {},
  };
}

// Peças vindas do Bull-Stok que continuam no site, com a quantidade que ainda resta lá
// (recebidas menos vendidas nas sacolinhas, em 04/12/2026). As do histórico de vendidas saem.
const RESTAM_BULLSTOK = Object.fromEntries(seed.map((s) => [s[0], s[5]]));
const criadaNoPainel = (id) => /^[a-f0-9]{20}$/.test(id);

export async function lerEstoque() {
  const r = await lerJSON(CAMINHO);
  if (r && r.data.fotosBullStok && r.data.limpezaHistorico) return r.data;
  if (r && r.data.fotosBullStok) {
    // Uma vez só: apaga as peças do histórico de vendidas e acerta as quantidades.
    return mudarJSON(CAMINHO, inicial, (doc) => {
      if (doc.limpezaHistorico) return undefined;
      doc.produtos = doc.produtos.filter((p) => p.id in RESTAM_BULLSTOK || criadaNoPainel(p.id));
      for (const p of doc.produtos) if (p.id in RESTAM_BULLSTOK) p.estoque = RESTAM_BULLSTOK[p.id];
      doc.limpezaHistorico = Date.now();
      return doc;
    });
  }
  // Primeira vez: cria o arquivo com as peças do Bull-Stok e põe as fotos que vieram de lá
  // nas peças que ainda não têm foto (uma vez só; fotos postas no painel não são trocadas).
  return mudarJSON(CAMINHO, inicial, (doc) => {
    if (doc.fotosBullStok) return undefined;
    for (const p of doc.produtos) {
      if (!(p.fotos || []).length && fotosBullStok[p.id]) p.fotos = [...fotosBullStok[p.id]];
    }
    doc.fotosBullStok = Date.now();
    doc.limpezaHistorico = Date.now(); // estoque novo já nasce só com as peças certas
    return doc;
  });
}

export function mudarEstoque(mudar) {
  return mudarJSON(CAMINHO, inicial, (doc) => {
    limparReservasVencidas(doc);
    return mudar(doc);
  });
}

function limparReservasVencidas(doc) {
  const agora = Date.now();
  for (const [pedidoId, r] of Object.entries(doc.reservas || {})) {
    if (r.ate < agora) delete doc.reservas[pedidoId];
  }
  const limite = agora - 90 * 24 * 3600 * 1000;
  for (const k of ['baixas', 'estornos']) {
    doc[k] = doc[k] || {};
    for (const [id, em] of Object.entries(doc[k])) if (em < limite) delete doc[k][id];
  }
}

export function reservadoPor(doc) {
  const agora = Date.now();
  const mapa = {};
  for (const r of Object.values(doc.reservas || {})) {
    if (r.ate < agora) continue;
    for (const i of r.itens) mapa[i.id] = (mapa[i.id] || 0) + i.qtd;
  }
  return mapa;
}

// Categoria escolhida no painel; "Outros" ou vazia é recalculada pelo nome.
export function categoriaDe(p) {
  return p.categoria && p.categoria !== 'Outros' ? p.categoria : categoriaPorNome(p.nome);
}

export function produtoPublico(p, reservado = {}) {
  return {
    id: p.id,
    nome: p.nome,
    descricao: p.descricao || '',
    variacao: p.variacao || '',
    categoria: categoriaDe(p),
    preco: p.preco,
    disponivel: Math.max(0, p.estoque - (reservado[p.id] || 0)),
    fotos: (p.fotos || []).map(urlMidia),
    video: urlMidia(p.video),
    criadoEm: p.criadoEm,
  };
}

// Só aparece no site a peça marcada para o site, com foto e com peças livres no estoque.
export function visivelNoSite(p, reservado = {}) {
  return Boolean(p.ativo && (p.fotos || []).length > 0 && p.estoque - (reservado[p.id] || 0) > 0);
}

export async function produtosPublicos() {
  const doc = await lerEstoque();
  const reservado = reservadoPor(doc);
  return doc.produtos
    .filter((p) => visivelNoSite(p, reservado))
    .map((p) => produtoPublico(p, reservado))
    .sort((a, b) => b.criadoEm - a.criadoEm);
}

// Reserva as peças de um pedido. Falha se alguma peça não tiver quantidade livre.
// Pedidos do site só aceitam peças que estão à mostra (com foto); o painel aceita qualquer peça.
export async function reservar(pedidoId, itens, ate, { soDoSite = false } = {}) {
  let precos = {};
  await mudarEstoque((doc) => {
    const reservado = reservadoPor(doc);
    const faltas = [];
    precos = {};
    for (const i of itens) {
      const p = doc.produtos.find((x) => x.id === i.id);
      if (!p || (soDoSite && !(p.ativo && (p.fotos || []).length))) {
        faltas.push(`${i.nome || 'Uma peça'} não está mais disponível`);
        continue;
      }
      const livre = p.estoque - (reservado[p.id] || 0);
      if (i.qtd > livre) faltas.push(`${p.nome}: só ${Math.max(0, livre)} disponíveis`);
      precos[p.id] = { nome: p.nome, preco: p.preco, variacao: p.variacao || '', custo: p.custo || 0 };
    }
    if (faltas.length) throw new ErroLoja(faltas.join('. ') + '.', 409);
    doc.reservas[pedidoId] = { itens: itens.map((i) => ({ id: i.id, qtd: i.qtd })), ate };
    return doc;
  });
  return precos;
}

export function liberarReserva(pedidoId) {
  return mudarEstoque((doc) => {
    if (!doc.reservas[pedidoId]) return undefined;
    delete doc.reservas[pedidoId];
    return doc;
  });
}

// Pagamento confirmado: tira as peças do estoque (uma vez só por pedido).
// Se a reserva já tinha vencido e outra pessoa levou as peças, devolve a lista do que faltou.
export async function darBaixa(pedidoId, itens) {
  let faltas = [];
  await mudarEstoque((doc) => {
    if (doc.baixas[pedidoId]) return undefined;
    faltas = [];
    const tinhaReserva = Boolean(doc.reservas[pedidoId]);
    delete doc.reservas[pedidoId];
    const reservado = reservadoPor(doc);
    for (const i of itens) {
      const p = doc.produtos.find((x) => x.id === i.id);
      if (!p) continue;
      const livre = p.estoque - (reservado[p.id] || 0);
      if (!tinhaReserva && i.qtd > livre) faltas.push(`${p.nome}: faltaram ${i.qtd - Math.max(0, livre)}`);
      p.estoque = Math.max(0, p.estoque - i.qtd);
    }
    doc.baixas[pedidoId] = Date.now();
    return doc;
  });
  return faltas;
}

// Pedido pago e depois cancelado: devolve as peças ao estoque (uma vez só).
export function estornar(pedidoId, itens) {
  return mudarEstoque((doc) => {
    if (!doc.baixas[pedidoId] || doc.estornos[pedidoId]) return undefined;
    for (const i of itens) {
      const p = doc.produtos.find((x) => x.id === i.id);
      if (p) p.estoque += i.qtd;
    }
    doc.estornos[pedidoId] = Date.now();
    return doc;
  });
}
