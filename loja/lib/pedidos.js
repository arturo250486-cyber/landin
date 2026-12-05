import { randomBytes } from 'node:crypto';
import { lerJSON, gravarJSON, mudarJSON, listarCaminhos, ErroLoja } from './dados';
import { reservar, liberarReserva, darBaixa, estornar } from './estoque';
import { criarLinkPagamento, pagamentoAprovadoDoPedido } from './mercadopago';
import { adicionarPedidoPago, lerSacolinhas, tirarPedido } from './sacolinhas';
import { calcularTotais, PEDIDO_MINIMO, RESERVA_SITE_MIN, arred } from './regras';

const PASTA = 'dados/pedidos/';
const caminho = (id) => `${PASTA}${id}.json`;

function gerarId() {
  const d = new Date(Date.now() - 3 * 3600 * 1000); // horário de Brasília
  const data = d.toISOString().slice(2, 16).replace(/[-T:]/g, '');
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rnd = [...randomBytes(8)].map((b) => alfabeto[b % alfabeto.length]).join('');
  return `ME${data}-${rnd}`;
}

export function idValido(id) {
  return typeof id === 'string' && /^ME\d{10}-[A-Z0-9]{8}$/.test(id);
}

function limparItens(itens) {
  const mapa = new Map();
  for (const i of Array.isArray(itens) ? itens : []) {
    const qtd = Math.floor(Number(i?.qtd));
    if (!i?.id || !Number.isFinite(qtd) || qtd <= 0) continue;
    mapa.set(String(i.id), (mapa.get(String(i.id)) || 0) + qtd);
  }
  return [...mapa].map(([id, qtd]) => ({ id, qtd }));
}

function texto(v, max = 200) {
  return String(v ?? '').trim().slice(0, max);
}

export function statusExibido(p) {
  if (p.status === 'aguardando' && p.reservaAte < Date.now()) return 'expirado';
  return p.status;
}

export async function criarPedido({ cliente, itens, origem = 'site', reservaMs, baseUrl, jaPago = false }) {
  const lista = limparItens(itens);
  if (!lista.length) throw new ErroLoja('A sacola está vazia.');
  const pecas = lista.reduce((s, i) => s + i.qtd, 0);
  if (origem === 'site' && pecas < PEDIDO_MINIMO) throw new ErroLoja(`O pedido mínimo é de ${PEDIDO_MINIMO} peças.`);

  const c = {
    nome: texto(cliente?.nome, 120),
    whatsapp: texto(cliente?.whatsapp, 30),
    documento: texto(cliente?.documento, 30),
    cidade: texto(cliente?.cidade, 80),
    entrega: texto(cliente?.entrega, 40),
    detalhesEntrega: texto(cliente?.detalhesEntrega, 400),
    observacao: texto(cliente?.observacao, 400),
  };
  if (!c.nome) throw new ErroLoja('Informe o nome.');
  if (origem === 'site' && !c.whatsapp) throw new ErroLoja('Informe o WhatsApp.');

  const id = gerarId();
  const ate = Date.now() + (reservaMs || RESERVA_SITE_MIN * 60000);
  const precos = await reservar(id, lista, ate, { soDoSite: origem === 'site' });
  const itensPedido = lista.map((i) => ({ ...i, ...precos[i.id], preco: arred(precos[i.id].preco) }));
  const pedido = {
    id,
    criadoEm: Date.now(),
    origem,
    cliente: c,
    itens: itensPedido,
    ...calcularTotais(itensPedido),
    status: 'aguardando',
    reservaAte: ate,
    pagamento: {},
    historico: [{ em: Date.now(), status: 'aguardando' }],
  };
  await gravarJSON(caminho(id), pedido);

  if (jaPago) return confirmarPagamento(id, { forma: 'manual' });

  try {
    const link = await criarLinkPagamento(pedido, baseUrl);
    if (link) {
      return mudarPedido(id, (p) => {
        p.pagamento = { ...p.pagamento, preferenciaId: link.preferenciaId, url: link.url };
        return p;
      });
    }
  } catch (e) {
    console.error('Link de pagamento', e);
    return mudarPedido(id, (p) => {
      p.pagamento = { ...p.pagamento, erro: 'Não foi possível gerar o link de pagamento agora.' };
      return p;
    });
  }
  return pedido;
}

export async function lerPedido(id) {
  if (!idValido(id)) return null;
  const r = await lerJSON(caminho(id));
  return r ? r.data : null;
}

export async function mudarPedido(id, mudar) {
  return mudarJSON(
    caminho(id),
    () => {
      throw new ErroLoja('Pedido não encontrado.', 404);
    },
    mudar
  );
}

export async function confirmarPagamento(id, info = {}) {
  const pedido = await lerPedido(id);
  if (!pedido) throw new ErroLoja('Pedido não encontrado.', 404);
  if (['pago', 'separado', 'enviado'].includes(pedido.status)) return pedido;
  const faltas = await darBaixa(id, pedido.itens);
  const pago = await mudarPedido(id, (p) => {
    if (['pago', 'separado', 'enviado'].includes(p.status)) return undefined;
    p.status = 'pago';
    p.pagoEm = Date.now();
    p.pagamento = { ...p.pagamento, ...info };
    if (pedido.status === 'cancelado') p.observacaoInterna = 'Pago depois de cancelado: confira.';
    if (faltas.length) p.observacaoInterna = `Pago depois do prazo da reserva e faltou peça no estoque (${faltas.join('; ')}). Combine com a cliente.`;
    p.historico = [...(p.historico || []), { em: Date.now(), status: 'pago' }];
    return p;
  });
  // Pago: entra na sacolinha da cliente, marcado como pago.
  await adicionarPedidoPago(pago).catch((e) => console.error('Sacolinha do pedido', e));
  return pago;
}

// Quando a cliente volta do Mercado Pago: confere se o pagamento já foi aprovado.
export async function conferirPagamento(pedido) {
  if (!pedido || !['aguardando'].includes(pedido.status) || !pedido.pagamento?.preferenciaId) return pedido;
  try {
    const pg = await pagamentoAprovadoDoPedido(pedido.id);
    if (pg) {
      return confirmarPagamento(pedido.id, {
        forma: 'mercadopago',
        pagamentoId: String(pg.id),
        tipo: pg.payment_type_id,
        valor: pg.transaction_amount,
        taxa: (pg.fee_details || []).reduce((t, f) => t + (Number(f.amount) || 0), 0),
      });
    }
  } catch (e) {
    console.error('Conferir pagamento', e);
  }
  return pedido;
}

export async function mudarStatus(id, novo) {
  const pedido = await lerPedido(id);
  if (!pedido) throw new ErroLoja('Pedido não encontrado.', 404);
  if (novo === 'pago') return confirmarPagamento(id, { forma: 'manual' });
  if (novo === 'cancelado') {
    if (pedido.status === 'aguardando') await liberarReserva(id);
    if (['pago', 'separado', 'enviado'].includes(pedido.status)) {
      // Devolve só o que ainda está na sacolinha (peça cancelada lá já voltou para o estoque).
      const sac = await lerSacolinhas();
      const restantes = sac.vendas.filter((v) => v.pedidoId === id).map((v) => ({ id: v.produtoId, qtd: v.qtd }));
      await estornar(id, restantes);
      await tirarPedido(id);
    }
  }
  if (!['separado', 'enviado', 'cancelado'].includes(novo)) throw new ErroLoja('Situação inválida.');
  return mudarPedido(id, (p) => {
    p.status = novo;
    p.historico = [...(p.historico || []), { em: Date.now(), status: novo }];
    return p;
  });
}

export async function listarPedidos(limite = 300) {
  const caminhos = await listarCaminhos(PASTA);
  caminhos.sort((a, b) => (a.pathname < b.pathname ? 1 : -1));
  const escolhidos = caminhos.slice(0, limite);
  const pedidos = await Promise.all(escolhidos.map((c) => lerJSON(c.pathname).then((r) => r?.data)));
  return pedidos.filter(Boolean).map((p) => ({ ...p, statusExibido: statusExibido(p) }));
}
