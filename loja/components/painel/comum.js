'use client';
import { brl } from '@/lib/regras';

export { brl };

export async function api(url, opcoes = {}) {
  const r = await fetch(url, {
    ...opcoes,
    headers: { 'Content-Type': 'application/json', ...(opcoes.headers || {}) },
    body: opcoes.body ? JSON.stringify(opcoes.body) : undefined,
    cache: 'no-store',
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.erro || 'Algo deu errado.');
  return d;
}

export const normal = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
export const dia = (t) => (t ? new Date(t).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : 'sem data');
export const hora = (ms) =>
  new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
export const pecas = (n) => `${n.toLocaleString('pt-BR')} peça${n === 1 ? '' : 's'}`;

/* ---- regras do Bull-Stok ---- */
export const total = (v) => (Number(v.qtd) || 0) * (Number(v.preco) || 0);
export const concluido = (v) => !!v.pago && !!v.entregue;
export const sepd = (v) => !!v.separada || !!v.entregue;

export function clientes(vendas) {
  const m = new Map();
  for (const v of vendas) {
    const k = normal(v.cliente);
    if (!m.has(k)) m.set(k, { nome: v.cliente, itens: [] });
    m.get(k).itens.push(v);
  }
  const arr = [...m.values()];
  arr.forEach((c) => c.itens.sort((a, b) => (b.criadoEm || 0) - (a.criadoEm || 0)));
  arr.sort((a, b) => (b.itens[0].criadoEm || 0) - (a.itens[0].criadoEm || 0));
  return arr;
}

export const pagsAbertos = (pagamentos, nome) =>
  pagamentos.filter((g) => !g.aplicado && normal(g.cliente) === normal(nome)).sort((a, b) => (a.criadoEm || 0) - (b.criadoEm || 0));
export const abatido = (pagamentos, nome) => pagsAbertos(pagamentos, nome).reduce((a, g) => a + (Number(g.valor) || 0), 0);
export const devido = (itens) => itens.filter((v) => !v.pago).reduce((a, v) => a + total(v), 0);
export const faltaPagar = (pagamentos, nome, itens) => Math.max(0, devido(itens) - abatido(pagamentos, nome));

export function totaisTopo(sac, produtos) {
  const cls = clientes(sac.vendas);
  return {
    estoque: (produtos || []).reduce((a, p) => a + Math.max(0, p.estoque - (p.reservado || 0)), 0),
    receber: cls.reduce((a, c) => a + faltaPagar(sac.pagamentos, c.nome, c.itens), 0),
    entregar: sac.vendas.filter((v) => !v.entregue).reduce((a, v) => a + (Number(v.qtd) || 0), 0),
  };
}

export function whatsSemNumero(texto) {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

export const cor = {
  vinho: '#A3215F',
  ok: '#1E6B47',
  okSoft: '#E2F1E8',
  warn: '#8A5300',
  warnSoft: '#FAEBD3',
  bad: '#B3261E',
  badSoft: '#FBE3E1',
  acc: '#A3215F',
  accSoft: '#F6E1EA',
};

export function Pill({ tipo = 'acc', children }) {
  const m = { ok: [cor.okSoft, cor.ok], warn: [cor.warnSoft, cor.warn], bad: [cor.badSoft, cor.bad], acc: [cor.accSoft, cor.acc] }[tipo];
  return (
    <span style={{ background: m[0], color: m[1], borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
      {children}
    </span>
  );
}

export const st = {
  card: { border: '1px solid #eaeaea', borderRadius: 10, padding: 16, display: 'grid', gap: 10, background: '#fff' },
  linha: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  item: { display: 'grid', gap: 8, padding: '10px 0', borderTop: '1px solid #f0f0f0' },
  tg: (on, c) => ({
    border: `1px solid ${on ? c : '#ccc'}`,
    background: on ? c : '#fff',
    color: on ? '#fff' : '#333',
    borderRadius: 999,
    padding: '6px 12px',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    minHeight: 36,
  }),
  peq: { border: '1px solid #ccc', background: '#fff', borderRadius: 999, padding: '8px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer', minHeight: 40 },
  titulo: { fontSize: 18, margin: '18px 0 10px', display: 'flex', alignItems: 'center', gap: 8 },
  hist: { width: '100%', display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between', border: '1px dashed #d8c3cd', background: '#fbf6f8', borderRadius: 10, padding: '12px 16px', cursor: 'pointer', fontWeight: 700, fontSize: 15 },
};
