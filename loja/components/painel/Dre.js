'use client';
import { useEffect, useMemo, useState } from 'react';
import { brl, total, dia, st, cor } from './comum';
import { inicioDoMes, brt, dentro } from './Financeiro';

const CHAVE_CUSTO = 'dre-custo-estimado';
const NOMES_MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function mesAtual() {
  return brt(Date.now()).toISOString().slice(0, 7);
}
function periodoDoMes(chave) {
  const [a, m] = chave.split('-').map(Number);
  return { de: inicioDoMes(a, m - 1), ate: inicioDoMes(a, m) };
}
function mesAnterior(chave, n) {
  const [a, m] = chave.split('-').map(Number);
  const d = new Date(Date.UTC(a, m - 1 - n, 1));
  return d.toISOString().slice(0, 7);
}

export function calcularDre({ sac, pedidos, produtos, chave, pctEstimado }) {
  const p = periodoDoMes(chave);
  const custoAtual = Object.fromEntries((produtos || []).map((x) => [x.id, Number(x.custo) || 0]));
  const vendas = sac.vendas.filter((v) => dentro(v.criadoEm, p));
  const receita = vendas.reduce((a, v) => a + total(v), 0);
  const pagos = (pedidos || []).filter((x) => ['pago', 'separado', 'enviado'].includes(x.status) && dentro(x.criadoEm, p));
  const fretes = pagos.reduce((a, x) => a + (Number(x.frete) || 0), 0);
  const taxas = pagos.reduce((a, x) => a + (Number(x.pagamento?.taxa) || 0), 0);
  let cmv = 0;
  let semCusto = 0;
  let valorSemCusto = 0;
  for (const v of vendas) {
    const c = Number(v.custo) || custoAtual[v.produtoId] || 0;
    if (c > 0) cmv += c * (Number(v.qtd) || 0);
    else {
      semCusto += Number(v.qtd) || 0;
      valorSemCusto += total(v);
    }
  }
  const estimado = (valorSemCusto * (Number(pctEstimado) || 0)) / 100;
  const cmvTotal = cmv + estimado;
  const desp = (sac.despesas || []).filter((d) => dentro(d.data, p));
  const porCat = {};
  for (const d of desp) porCat[d.categoria] = (porCat[d.categoria] || 0) + d.valor;
  const despesas = desp.reduce((a, d) => a + d.valor, 0);
  const liquida = receita + fretes - taxas;
  const bruto = liquida - cmvTotal;
  const resultado = bruto - despesas;
  return { receita, fretes, taxas, liquida, cmv, estimado, cmvTotal, bruto, despesas, porCat, resultado, semCusto, valorSemCusto, desp };
}

const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1).replace('.', ',')}%` : '–');

function Linha({ rotulo, valor, forte, sinal, indent, cor: c, extra }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '9px 0', borderTop: forte ? '2px solid #111' : '1px solid #eee', fontWeight: forte ? 800 : 400, paddingLeft: indent ? 18 : 0, fontSize: forte ? 16 : 15 }}>
      <span>{sinal ? `${sinal} ` : ''}{rotulo}{extra ? <span style={{ color: '#777', fontWeight: 400, fontSize: 13 }}> {extra}</span> : null}</span>
      <span style={{ color: c, whiteSpace: 'nowrap' }}>{brl(valor)}</span>
    </div>
  );
}

export function Dre({ sac, pedidos, produtos, agir }) {
  const [chave, setChave] = useState(mesAtual());
  const [pctEst, setPctEst] = useState('');
  const [nova, setNova] = useState({ data: brt(Date.now()).toISOString().slice(0, 10), categoria: sac.categoriasDespesa?.[0] || 'Outras', descricao: '', valor: '' });
  const [erro, setErro] = useState('');
  useEffect(() => {
    try {
      setPctEst(localStorage.getItem(CHAVE_CUSTO) || '');
    } catch {}
  }, []);
  const mudarPct = (v) => {
    setPctEst(v);
    try {
      localStorage.setItem(CHAVE_CUSTO, v);
    } catch {}
  };
  const d = useMemo(() => calcularDre({ sac, pedidos, produtos, chave, pctEstimado: pctEst }), [sac, pedidos, produtos, chave, pctEst]);
  const historico = useMemo(
    () => [5, 4, 3, 2, 1, 0].map((n) => {
      const k = mesAnterior(chave, n);
      return { k, ...calcularDre({ sac, pedidos, produtos, chave: k, pctEstimado: pctEst }) };
    }),
    [sac, pedidos, produtos, chave, pctEst]
  );
  const nomeMes = (k) => `${NOMES_MES[Number(k.slice(5, 7)) - 1]}/${k.slice(2, 4)}`;

  async function lancar(e) {
    e.preventDefault();
    setErro('');
    try {
      await agir({ acao: 'despesa', ...nova });
      setNova({ ...nova, descricao: '', valor: '' });
    } catch (e2) {
      setErro(e2.message);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div style={st.linha}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
          Mês
          <input type="month" value={chave} onChange={(e) => e.target.value && setChave(e.target.value)} style={{ border: '1px solid #ccc', borderRadius: 8, padding: '8px 10px', fontSize: 16 }} />
        </label>
      </div>

      <div style={{ ...st.card, maxWidth: 720 }}>
        <strong style={{ fontSize: 18 }}>DRE de {nomeMes(chave)}</strong>
        <div>
          <Linha rotulo="Receita bruta de vendas" valor={d.receita} />
          <Linha rotulo="Taxas de entrega cobradas no site" valor={d.fretes} sinal="(+)" indent />
          <Linha rotulo="Taxas do Mercado Pago" valor={-d.taxas} sinal="(−)" indent cor={cor.bad} />
          <Linha rotulo="Receita líquida" valor={d.liquida} forte />
          <Linha rotulo="Custo das peças vendidas" valor={-d.cmvTotal} sinal="(−)" indent cor={cor.bad} extra={d.estimado ? `(inclui ${brl(d.estimado)} estimado)` : ''} />
          <Linha rotulo="Lucro bruto" valor={d.bruto} forte extra={`margem ${pct(d.bruto, d.liquida)}`} />
          {Object.entries(d.porCat).map(([c, v]) => <Linha key={c} rotulo={c} valor={-v} sinal="(−)" indent cor={cor.bad} />)}
          {!Object.keys(d.porCat).length && <Linha rotulo="Despesas operacionais" valor={0} sinal="(−)" indent />}
          <Linha rotulo={d.resultado >= 0 ? 'Lucro do mês' : 'Prejuízo do mês'} valor={d.resultado} forte cor={d.resultado >= 0 ? cor.ok : cor.bad} extra={`margem ${pct(d.resultado, d.liquida)}`} />
        </div>
        {d.semCusto > 0 && (
          <div className="aviso" style={{ display: 'grid', gap: 8 }}>
            <span>
              {d.semCusto.toLocaleString('pt-BR')} peças vendidas neste mês ({brl(d.valorSemCusto)}) estão sem custo cadastrado, então o lucro aparece maior do que o real.
              Cadastre o custo de cada peça em Estoque, ou use um custo estimado:
            </span>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
              Custo estimado
              <input inputMode="decimal" value={pctEst} onChange={(e) => mudarPct(e.target.value.replace(/[^\d.,]/g, '').replace(',', '.'))} style={{ width: 70, border: '1px solid #ccc', borderRadius: 8, padding: '6px 8px', fontSize: 16 }} />
              % do preço de venda
            </label>
          </div>
        )}
        <span style={{ fontSize: 12, color: '#777' }}>Regime de competência: as vendas contam no mês em que entraram na sacolinha, pagas ou não.</span>
      </div>

      <div style={{ ...st.card, maxWidth: 720 }}>
        <strong>Últimos 6 meses</strong>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: 'right', color: '#555' }}>
                <th style={{ textAlign: 'left', padding: 6 }}>Mês</th>
                <th style={{ padding: 6 }}>Receita</th>
                <th style={{ padding: 6 }}>Custo</th>
                <th style={{ padding: 6 }}>Despesas</th>
                <th style={{ padding: 6 }}>Resultado</th>
              </tr>
            </thead>
            <tbody>
              {historico.map((h) => (
                <tr key={h.k} style={{ textAlign: 'right', borderTop: '1px solid #eee', fontWeight: h.k === chave ? 700 : 400 }}>
                  <td style={{ textAlign: 'left', padding: 6 }}>{nomeMes(h.k)}</td>
                  <td style={{ padding: 6, whiteSpace: 'nowrap' }}>{brl(h.liquida)}</td>
                  <td style={{ padding: 6, whiteSpace: 'nowrap' }}>{brl(h.cmvTotal)}</td>
                  <td style={{ padding: 6, whiteSpace: 'nowrap' }}>{brl(h.despesas)}</td>
                  <td style={{ padding: 6, whiteSpace: 'nowrap', color: h.resultado >= 0 ? cor.ok : cor.bad }}>{brl(h.resultado)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <form className="caixa form" onSubmit={lancar} style={{ maxWidth: 720 }}>
        <strong style={{ fontSize: 17 }}>Lançar despesa</strong>
        <div className="form-duas">
          <label>Data<input type="date" value={nova.data} onChange={(e) => setNova({ ...nova, data: e.target.value })} required /></label>
          <label>
            Categoria
            <select value={nova.categoria} onChange={(e) => setNova({ ...nova, categoria: e.target.value })}>
              {(sac.categoriasDespesa || []).map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <div className="form-duas">
          <label>Descrição<input value={nova.descricao} onChange={(e) => setNova({ ...nova, descricao: e.target.value })} placeholder="Ex.: aluguel de dezembro" /></label>
          <label>Valor (R$)<input inputMode="decimal" value={nova.valor} onChange={(e) => setNova({ ...nova, valor: e.target.value })} required /></label>
        </div>
        {erro && <span className="aviso aviso-erro">{erro}</span>}
        <button className="btn btn-vinho">Lançar despesa</button>
        {d.desp.length > 0 && (
          <div style={{ display: 'grid', gap: 4 }}>
            <strong style={{ fontSize: 14, marginTop: 6 }}>Despesas de {nomeMes(chave)}</strong>
            {[...d.desp].sort((a, b) => b.data - a.data).map((x) => (
              <div key={x.id} style={{ ...st.linha, justifyContent: 'space-between', borderTop: '1px solid #eee', paddingTop: 6 }}>
                <span style={{ fontSize: 14 }}>{dia(x.data)} · {x.categoria}{x.descricao ? ` · ${x.descricao}` : ''}</span>
                <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <b>{brl(x.valor)}</b>
                  <button type="button" className="link-mini" onClick={() => confirm('Apagar esta despesa?') && agir({ acao: 'apagarDespesa', id: x.id })}>Apagar</button>
                </span>
              </div>
            ))}
          </div>
        )}
      </form>
    </div>
  );
}
