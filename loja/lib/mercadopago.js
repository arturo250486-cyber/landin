// Mercado Pago (Checkout Pro): cria o link de pagamento e consulta se foi pago.
import { tokenMercadoPago } from './config';

const API = 'https://api.mercadopago.com';

async function chamar(caminho, opcoes = {}) {
  const token = await tokenMercadoPago();
  if (!token) return null;
  const res = await fetch(API + caminho, {
    ...opcoes,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(opcoes.headers || {}),
    },
    cache: 'no-store',
  });
  const corpo = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = corpo?.message || corpo?.error || res.status;
    throw new Error(`Mercado Pago: ${msg}`);
  }
  return { corpo, teste: token.startsWith('TEST-') };
}

export async function mercadoPagoAtivo() {
  return Boolean(await tokenMercadoPago());
}

export async function criarLinkPagamento(pedido, baseUrl) {
  const itens = pedido.itens.map((i) => ({
    id: i.id,
    title: [i.nome, i.variacao && !/^lote\b/i.test(i.variacao) ? i.variacao : ''].filter(Boolean).join(' – ').slice(0, 250),
    quantity: i.qtd,
    unit_price: i.preco,
    currency_id: 'BRL',
  }));
  if (pedido.frete > 0) {
    itens.push({ id: 'entrega', title: 'Taxa de entrega', quantity: 1, unit_price: pedido.frete, currency_id: 'BRL' });
  }
  const ate = new Date(pedido.reservaAte).toISOString();
  const voltar = `${baseUrl}/pedido/${pedido.id}`;
  const r = await chamar('/checkout/preferences', {
    method: 'POST',
    headers: { 'X-Idempotency-Key': `pref-${pedido.id}` },
    body: JSON.stringify({
      items: itens,
      external_reference: pedido.id,
      notification_url: `${baseUrl}/api/mercadopago/webhook`,
      back_urls: { success: voltar, pending: voltar, failure: voltar },
      auto_return: 'approved',
      expires: true,
      expiration_date_from: new Date().toISOString(),
      expiration_date_to: ate,
      date_of_expiration: ate,
      statement_descriptor: 'MODAS ESCOBAR',
      payer: { name: pedido.cliente?.nome || undefined },
      metadata: { pedido: pedido.id },
    }),
  });
  if (!r) return null;
  return {
    preferenciaId: r.corpo.id,
    url: r.teste ? r.corpo.sandbox_init_point || r.corpo.init_point : r.corpo.init_point,
  };
}

export async function buscarPagamento(id) {
  const r = await chamar(`/v1/payments/${encodeURIComponent(id)}`);
  return r ? r.corpo : null;
}

// Procura um pagamento aprovado para o pedido (usado quando a cliente volta do Mercado Pago).
export async function pagamentoAprovadoDoPedido(pedidoId) {
  const r = await chamar(
    `/v1/payments/search?external_reference=${encodeURIComponent(pedidoId)}&sort=date_created&criteria=desc`
  );
  if (!r) return null;
  return (r.corpo.results || []).find((p) => p.status === 'approved') || null;
}
