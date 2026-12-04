'use client';
import { useMemo, useState } from 'react';
import { brl, pecas, total, clientes, faltaPagar, normal, Pill, st, cor } from './comum';

const DIA = 86400000;
// Datas no horário de Brasília (UTC-3, sem horário de verão).
const brt = (ms) => new Date(ms - 3 * 3600000);
const chaveDia = (ms) => brt(ms).toISOString().slice(0, 10);
const chaveMes = (ms) => brt(ms).toISOString().slice(0, 7);
function inicioDoDia(ms) {
  const d = brt(ms);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + 3 * 3600000;
}
function inicioDoMes(ano, mes) {
  return Date.UTC(ano, mes, 1) + 3 * 3600000;
}

export function periodos() {
  const agora = Date.now();
  const d = brt(agora);
  const a = d.getUTCFullYear();
  const m = d.getUTCMonth();
  return {
    hoje: { nome: 'Hoje', de: inicioDoDia(agora), ate: agora + 1 },
    semana: { nome: '7 dias', de: inicioDoDia(agora) - 6 * DIA, ate: agora + 1 },
    mes: { nome: 'Este mês', de: inicioDoMes(a, m), ate: agora + 1 },
    passado: { nome: 'Mês passado', de: inicioDoMes(a, m - 1), ate: inicioDoMes(a, m) },
    tudo: { nome: 'Tudo', de: 0, ate: agora + 1 },
  };
}

const dentro = (t, p) => (t || 0) >= p.de && (t || 0) < p.ate;

// Dinheiro que entrou: peças marcadas como pagas (na data em que foram pagas) e pagamentos por conta ainda não usados.
export function recebidoNo(sac, p) {
  const itens = sac.vendas.filter((v) => v.pago && dentro(v.pagoEm || v.criadoEm, p)).reduce((a, v) => a + total(v), 0);
  const porConta = sac.pagamentos.filter((g) => !g.aplicado && dentro(g.criadoEm, p)).reduce((a, g) => a + (Number(g.valor) || 0), 0);
  return itens + porConta;
}

function Barras({ dados }) {
  const max = Math.max(1, ...dados.map((d) => d.valor));
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 180, padding: '8px 0', overflowX: 'auto' }} role="img" aria-label="Vendas por dia">
      {dados.map((d) => (
        <div key={d.k} title={`${d.rot}: ${brl(d.valor)}`} style={{ flex: '1 0 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
          <div style={{ width: '100%', maxWidth: 28, height: `${(d.valor / max) * 140}px`, minHeight: d.valor ? 3 : 0, background: cor.vinho, borderRadius: '4px 4px 0 0' }} />
          <span style={{ fontSize: 10, color: '#777' }}>{d.rot}</span>
        </div>
      ))}
    </div>
  );
}

function Numero({ rotulo, valor, sub, corValor }) {
  return (
    <div style={{ ...st.card, gap: 4 }}>
      <span style={{ fontSize: 13, color: '#555' }}>{rotulo}</span>
      <strong style={{ fontSize: 24, color: corValor || '#111' }}>{valor}</strong>
      {sub && <span style={{ fontSize: 12, color: '#777' }}>{sub}</span>}
    </div>
  );
}

export function Financeiro({ sac }) {
  const [pk, setPk] = useState('mes');
  const ps = periodos();
  const p = ps[pk];
  const r = useMemo(() => {
    const vendas = sac.vendas.filter((v) => dentro(v.criadoEm, p));
    const vendido = vendas.reduce((a, v) => a + total(v), 0);
    const qtd = vendas.reduce((a, v) => a + (Number(v.qtd) || 0), 0);
    const nCli = new Set(vendas.map((v) => normal(v.cliente))).size;
    const recebido = recebidoNo(sac, p);
    const despesas = (sac.despesas || []).filter((d) => dentro(d.data, p)).reduce((a, d) => a + d.valor, 0);
    const cls = clientes(sac.vendas);
    const receber = cls.reduce((a, c) => a + faltaPagar(sac.pagamentos, c.nome, c.itens), 0);
    // vendas por dia (no máximo 31 dias)
    const fim = Math.min(p.ate, Date.now());
    const ini = Math.max(p.de, inicioDoDia(fim) - 30 * DIA);
    const dias = [];
    for (let t = inicioDoDia(ini); t < fim; t += DIA) {
      const k = chaveDia(t);
      dias.push({ k, rot: k.slice(8, 10) + '/' + k.slice(5, 7), valor: 0 });
    }
    const idx = Object.fromEntries(dias.map((d, i) => [d.k, i]));
    for (const v of vendas) {
      const i = idx[chaveDia(v.criadoEm)];
      if (i !== undefined) dias[i].valor += total(v);
    }
    const porCli = new Map();
    for (const v of vendas) {
      const k = normal(v.cliente);
      const x = porCli.get(k) || { nome: v.cliente, valor: 0, qtd: 0 };
      x.valor += total(v);
      x.qtd += Number(v.qtd) || 0;
      porCli.set(k, x);
    }
    const porPeca = new Map();
    for (const v of vendas) {
      const k = normal(v.produtoNome) + '|' + v.preco;
      const x = porPeca.get(k) || { nome: v.produtoNome, preco: v.preco, valor: 0, qtd: 0 };
      x.valor += total(v);
      x.qtd += Number(v.qtd) || 0;
      porPeca.set(k, x);
    }
    const devedoras = cls
      .map((c) => ({ nome: c.nome, falta: faltaPagar(sac.pagamentos, c.nome, c.itens) }))
      .filter((c) => c.falta > 0)
      .sort((a, b) => b.falta - a.falta);
    return {
      vendido, qtd, nCli, recebido, despesas, receber, dias,
      clientes: [...porCli.values()].sort((a, b) => b.valor - a.valor).slice(0, 10),
      pecasTop: [...porPeca.values()].sort((a, b) => b.qtd - a.qtd).slice(0, 10),
      devedoras: devedoras.slice(0, 10),
    };
  }, [sac, p]);

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
        {Object.entries(ps).map(([k, x]) => (
          <button key={k} onClick={() => setPk(k)} style={{ ...st.tg(pk === k, cor.vinho), whiteSpace: 'nowrap' }}>{x.nome}</button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
        <Numero rotulo="Vendido" valor={brl(r.vendido)} sub={`${pecas(r.qtd)} · ${r.nCli} cliente${r.nCli === 1 ? '' : 's'}`} />
        <Numero rotulo="Recebido" valor={brl(r.recebido)} corValor={cor.ok} sub="Peças pagas e pagamentos por conta" />
        <Numero rotulo="Despesas" valor={brl(r.despesas)} corValor={cor.bad} sub="Lançadas na aba DRE" />
        <Numero rotulo="Saldo do caixa" valor={brl(r.recebido - r.despesas)} corValor={r.recebido - r.despesas >= 0 ? cor.ok : cor.bad} sub="Recebido menos despesas" />
        <Numero rotulo="A receber (hoje)" valor={brl(r.receber)} corValor={cor.warn} sub="De todas as sacolinhas" />
        <Numero rotulo="Ticket médio" valor={brl(r.nCli ? r.vendido / r.nCli : 0)} sub="Por cliente no período" />
      </div>
      <div style={st.card}>
        <strong>Vendas por dia</strong>
        <Barras dados={r.dias} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
        <div style={st.card}>
          <strong>Clientes que mais compraram</strong>
          {!r.clientes.length && <span style={{ color: '#777' }}>Nenhuma venda no período.</span>}
          {r.clientes.map((c) => (
            <div key={c.nome} style={{ ...st.linha, justifyContent: 'space-between', borderTop: '1px solid #f0f0f0', paddingTop: 6 }}>
              <span>{c.nome} <span style={{ color: '#777', fontSize: 13 }}>· {pecas(c.qtd)}</span></span>
              <b>{brl(c.valor)}</b>
            </div>
          ))}
        </div>
        <div style={st.card}>
          <strong>Peças mais vendidas</strong>
          {!r.pecasTop.length && <span style={{ color: '#777' }}>Nenhuma venda no período.</span>}
          {r.pecasTop.map((c) => (
            <div key={c.nome + c.preco} style={{ ...st.linha, justifyContent: 'space-between', borderTop: '1px solid #f0f0f0', paddingTop: 6 }}>
              <span>{c.nome} <span style={{ color: '#777', fontSize: 13 }}>· {brl(c.preco)}</span></span>
              <b>{c.qtd} pç</b>
            </div>
          ))}
        </div>
        <div style={st.card}>
          <strong>Quem mais deve</strong>
          {!r.devedoras.length && <span style={{ color: '#777' }}>Ninguém devendo.</span>}
          {r.devedoras.map((c) => (
            <div key={c.nome} style={{ ...st.linha, justifyContent: 'space-between', borderTop: '1px solid #f0f0f0', paddingTop: 6 }}>
              <span>{c.nome}</span>
              <Pill tipo="warn">{brl(c.falta)}</Pill>
            </div>
          ))}
        </div>
      </div>
      <p style={{ fontSize: 12, color: '#777', margin: 0 }}>
        "Vendido" conta a data em que a peça entrou na sacolinha. "Recebido" conta a data em que a peça foi marcada como paga; vendas que vieram
        do Bull-Stok sem essa data usam a data da venda.
      </p>
    </div>
  );
}

export { chaveMes, inicioDoMes, brt, dentro };
