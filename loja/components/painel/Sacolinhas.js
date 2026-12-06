'use client';
import { useMemo, useState } from 'react';
import {
  brl, normal, dia, pecas, total, concluido, sepd, clientes, pagsAbertos, abatido, faltaPagar,
  whatsSemNumero, Pill, st, cor,
} from './comum';
import { gerarRomaneio } from './romaneio';

const primeiroNome = (n) => String(n || '').trim().split(/\s+/)[0] || '';

function Folha({ titulo, fechar, children, rodape }) {
  return (
    <>
      <div className="gaveta-fundo" onClick={fechar} />
      <aside className="gaveta" style={{ width: 560 }} role="dialog" aria-label={titulo}>
        <div className="gaveta-topo">
          <strong style={{ fontSize: 18 }}>{titulo}</strong>
          <button className="x" onClick={fechar} aria-label="Fechar">×</button>
        </div>
        <div className="gaveta-lista" style={{ paddingTop: 12, paddingBottom: 16 }}>{children}</div>
        {rodape && <div className="gaveta-rodape" style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{rodape}</div>}
      </aside>
    </>
  );
}

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = texto;
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}

function linhasTexto(itens) {
  return itens.map((v) => `• ${v.qtd}× ${v.produtoNome} — ${brl(v.preco)} cada = ${brl(total(v))}`);
}

function textoResumo(c, pagamentos) {
  const p = c.itens.reduce((a, v) => a + (Number(v.qtd) || 0), 0);
  const t = c.itens.reduce((a, v) => a + total(v), 0);
  const ab = abatido(pagamentos, c.nome);
  const falta = faltaPagar(pagamentos, c.nome, c.itens);
  return [
    `Oi, ${primeiroNome(c.nome)}! Segue a sua sacolinha na Modas Escobar:`,
    ...linhasTexto(c.itens),
    `*Total: ${pecas(p)} — ${brl(t)}*`,
    ab > 0 ? `Já pagou: ${brl(ab)}` : '',
    c.itens.every((v) => v.pago) ? 'Pagamento: tudo pago ✓' : `Falta pagar: ${brl(falta)}`,
  ].filter(Boolean).join('\n');
}

function textoCobranca(c, pagamentos) {
  const naoPagos = c.itens.filter((v) => !v.pago);
  const falta = faltaPagar(pagamentos, c.nome, naoPagos);
  return [
    `Oi, ${primeiroNome(c.nome)}! Tudo bem? Passando para lembrar do pagamento da sua sacolinha na Modas Escobar:`,
    ...linhasTexto(naoPagos),
    abatido(pagamentos, c.nome) > 0 ? `Já recebi ${brl(abatido(pagamentos, c.nome))}.` : '',
    `*Falta: ${brl(falta)}*`,
    'Pix celular: 11 946414500 (Anselmo Arturo). Me manda o comprovante por aqui. Obrigado!',
  ].filter(Boolean).join('\n');
}

/* ---------------- Registrar venda / + Peça ---------------- */

export function VendaSheet({ produtos, nomesClientes, clienteFixo, produtoInicial, fechar, agir }) {
  const [cliente, setCliente] = useState(clienteFixo || '');
  const [linhas, setLinhas] = useState([
    produtoInicial
      ? { produtoId: produtoInicial.id, produtoNome: '', qtd: '', preco: String(produtoInicial.preco).replace('.', ','), obs: '' }
      : { produtoId: '', produtoNome: '', qtd: '', preco: '', obs: '' },
  ]);
  const [busca, setBusca] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const porId = useMemo(() => Object.fromEntries((produtos || []).map((p) => [p.id, p])), [produtos]);
  const livres = (p) => p.estoque - (p.reservado || 0);
  const opcoes = (produtos || [])
    .filter((p) => livres(p) > 0)
    .filter((p) => !busca || normal(`${p.nome} ${p.variacao} ${p.descricao}`).includes(normal(busca)));
  const mudarLinha = (i, k, v) => setLinhas(linhas.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  const escolher = (i, id) => {
    const p = porId[id];
    setLinhas(linhas.map((l, j) => (j === i ? { ...l, produtoId: id, produtoNome: '', preco: p ? String(p.preco).replace('.', ',') : l.preco } : l)));
  };
  const totalVenda = linhas.reduce((a, l) => a + (parseInt(l.qtd, 10) || 0) * (Number(String(l.preco).replace(',', '.')) || 0), 0);

  async function salvar() {
    setErro('');
    setOcupado(true);
    try {
      await agir({ acao: 'vender', cliente, itens: linhas });
      fechar();
    } catch (e) {
      setErro(e.message);
    }
    setOcupado(false);
  }

  return (
    <Folha
      titulo={clienteFixo ? `+ Peça para ${clienteFixo}` : produtoInicial ? `Vender ${produtoInicial.nome}` : 'Registrar venda'}
      fechar={fechar}
      rodape={
        <>
          <span style={{ flex: '1 1 100%', fontWeight: 700 }}>Total: {brl(totalVenda)}</span>
          {erro && <span className="aviso aviso-erro" style={{ flex: '1 1 100%' }}>{erro}</span>}
          <button className="btn btn-vinho" style={{ flex: 1 }} disabled={ocupado || !cliente.trim()} onClick={salvar}>
            {ocupado ? 'Salvando…' : 'Salvar na sacolinha'}
          </button>
        </>
      }
    >
      <div className="form">
        {!clienteFixo && (
          <label>
            Cliente
            <input list="lista-clientes" value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Nome da cliente" />
            <datalist id="lista-clientes">{nomesClientes.map((n) => <option key={n} value={n} />)}</datalist>
          </label>
        )}
        <label>
          Filtrar peças
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: croped, vestido…" />
        </label>
        {linhas.map((l, i) => (
          <div key={i} className="caixa" style={{ display: 'grid', gap: 10, padding: 14 }}>
            <label>
              Peça
              <select value={l.produtoId || (l.produtoNome !== '' ? '__livre' : '')} onChange={(e) => (e.target.value === '__livre' ? setLinhas(linhas.map((x, j) => (j === i ? { ...x, produtoId: '', produtoNome: ' ' } : x))) : escolher(i, e.target.value))}>
                <option value="">Escolha…</option>
                {opcoes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}{p.variacao ? ` (${p.variacao})` : ''}{p.descricao ? ` · ${p.descricao}` : ''} — {brl(p.preco)} · {livres(p)} livres
                  </option>
                ))}
                {l.produtoId && !opcoes.some((p) => p.id === l.produtoId) && porId[l.produtoId] && <option value={l.produtoId}>{porId[l.produtoId].nome}</option>}
                <option value="__livre">Peça que não está no estoque do site…</option>
              </select>
            </label>
            {!l.produtoId && l.produtoNome !== '' && (
              <label>Nome da peça<input value={l.produtoNome.trimStart()} onChange={(e) => mudarLinha(i, 'produtoNome', e.target.value)} /></label>
            )}
            <div className="form-duas">
              <label>Quantidade<input inputMode="numeric" value={l.qtd} onChange={(e) => mudarLinha(i, 'qtd', e.target.value)} /></label>
              <label>Preço por peça (R$)<input inputMode="decimal" value={l.preco} onChange={(e) => mudarLinha(i, 'preco', e.target.value)} /></label>
            </div>
            <label>Observação (opcional)<input value={l.obs} onChange={(e) => mudarLinha(i, 'obs', e.target.value)} /></label>
            {(parseInt(l.qtd, 10) || 0) > 0 && (
              <span style={{ fontSize: 14 }}>
                {l.qtd} × {brl(Number(String(l.preco).replace(',', '.')) || 0)} = <b>{brl((parseInt(l.qtd, 10) || 0) * (Number(String(l.preco).replace(',', '.')) || 0))}</b>
              </span>
            )}
            {linhas.length > 1 && <button className="link-mini" onClick={() => setLinhas(linhas.filter((_, j) => j !== i))}>Tirar esta linha</button>}
          </div>
        ))}
        <button className="btn btn-borda" onClick={() => setLinhas([...linhas, { produtoId: '', produtoNome: '', qtd: '', preco: '', obs: '' }])}>+ Outra peça</button>
        <span style={{ fontSize: 13, color: '#555' }}>As peças saem do estoque do site na hora. Duas linhas iguais ficam separadas na sacolinha.</span>
      </div>
    </Folha>
  );
}

function PagamentoSheet({ cliente, fechar, agir }) {
  const [valor, setValor] = useState('');
  const [obs, setObs] = useState('');
  const [erro, setErro] = useState('');
  async function salvar() {
    setErro('');
    try {
      await agir({ acao: 'pagamento', cliente, valor, obs });
      fechar();
    } catch (e) {
      setErro(e.message);
    }
  }
  return (
    <Folha titulo={`Pagamento de ${cliente}`} fechar={fechar} rodape={<button className="btn btn-vinho" style={{ flex: 1 }} onClick={salvar}>Registrar pagamento</button>}>
      <div className="form">
        <label>Valor recebido (R$)<input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="Ex.: 500,00" /></label>
        <label>Observação (opcional)<input value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: Pix, dinheiro" /></label>
        <span style={{ fontSize: 13, color: '#555' }}>O valor é abatido da conta dela até quitar. Quando tudo estiver pago, use "Marcar tudo pago".</span>
        {erro && <span className="aviso aviso-erro">{erro}</span>}
      </div>
    </Folha>
  );
}

function HistoricoSheet({ c, pagamentos, fechar, agir }) {
  const itens = c.itens.filter(concluido);
  const grupos = new Map();
  for (const v of itens) {
    const k = dia(v.criadoEm);
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(v);
  }
  const pags = pagamentos.filter((g) => normal(g.cliente) === normal(c.nome)).sort((a, b) => (b.criadoEm || 0) - (a.criadoEm || 0));
  return (
    <Folha titulo={`Histórico de ${c.nome}`} fechar={fechar}>
      {!itens.length && <p style={{ color: '#555' }}>Nenhuma sacolinha concluída ainda. Quando um pedido estiver pago e entregue, ele aparece aqui.</p>}
      {[...grupos].map(([d, vs]) => (
        <details key={d} style={{ borderTop: '1px solid #eee', padding: '10px 0' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
            Sacolinha de {d} · {pecas(vs.reduce((a, v) => a + (Number(v.qtd) || 0), 0))} · {brl(vs.reduce((a, v) => a + total(v), 0))}
          </summary>
          {vs.map((v) => (
            <div key={v.id} style={st.item}>
              <span><b>{v.qtd}× {v.produtoNome}</b> <span style={{ color: '#555', fontSize: 13 }}>{brl(v.preco)} cada · total {brl(total(v))}</span></span>
              <div style={st.linha}>
                <button style={st.tg(true, cor.ok)} onClick={() => agir({ acao: 'alternar', id: v.id, campo: 'pago' })}>✓ Pago</button>
                <button style={st.tg(true, cor.acc)} onClick={() => agir({ acao: 'alternar', id: v.id, campo: 'entregue' })}>✓ Entregue</button>
              </div>
            </div>
          ))}
        </details>
      ))}
      {pags.length > 0 && (
        <details style={{ borderTop: '1px solid #eee', padding: '10px 0' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Pagamentos recebidos · {brl(pags.reduce((a, g) => a + (Number(g.valor) || 0), 0))}</summary>
          {pags.map((g) => (
            <div key={g.id} style={{ ...st.linha, justifyContent: 'space-between', padding: '8px 0' }}>
              <span>{dia(g.criadoEm)}{g.obs ? ` · ${g.obs}` : ''} {!g.aplicado && <Pill tipo="ok">por conta</Pill>}</span>
              <b>{brl(g.valor)}</b>
            </div>
          ))}
        </details>
      )}
      {itens.length > 0 && <p style={{ fontSize: 13, color: '#555' }}>Marcou errado? Toque em "✓ Pago" ou "✓ Entregue" e a peça volta para a sacolinha.</p>}
    </Folha>
  );
}

/* ---------------- Sacolinhas ---------------- */

export function Sacolinhas({ sac, produtos, agir }) {
  const [busca, setBusca] = useState('');
  const [abertas, setAbertas] = useState(() => new Set());
  const [verHist, setVerHist] = useState(false);
  const [folha, setFolha] = useState(null);
  const [msg, setMsg] = useState('');
  const cls = useMemo(() => clientes(sac.vendas), [sac.vendas]);
  const q = normal(busca);
  const match = cls.filter((c) => !q || normal(c.nome).includes(q));
  const comAbertos = match.map((c) => ({ ...c, nHist: c.itens.filter(concluido).length, itens: c.itens.filter((v) => !concluido(v)) })).filter((c) => c.itens.length);
  const soHist = match.filter((c) => c.itens.every(concluido));
  const nomes = cls.map((c) => c.nome);
  const toggle = (nome) => {
    const n = new Set(abertas);
    n.has(nome) ? n.delete(nome) : n.add(nome);
    setAbertas(n);
  };
  const aviso = (t) => {
    setMsg(t);
    setTimeout(() => setMsg(''), 2500);
  };
  const tentar = async (payload, ok) => {
    try {
      await agir(payload);
      if (ok) aviso(ok);
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={st.linha}>
        <input className="busca" style={{ flex: '1 1 240px', padding: '0 16px' }} placeholder="Buscar cliente…" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar cliente" />
        <button className="btn btn-vinho" onClick={() => setFolha({ tipo: 'venda' })}>+ Registrar venda</button>
      </div>
      {msg && <span className="aviso aviso-ok">{msg}</span>}
      {!comAbertos.length && !soHist.length && <div className="vazio-msg">{q ? `Nenhuma cliente com “${busca}”.` : 'Nenhuma sacolinha ainda.'}</div>}
      {!comAbertos.length && !q && soHist.length > 0 && <div className="vazio-msg">Tudo em dia: todas as sacolinhas foram pagas e entregues.</div>}

      {comAbertos.map((c) => {
        const p = c.itens.reduce((a, v) => a + (Number(v.qtd) || 0), 0);
        const tot = c.itens.reduce((a, v) => a + total(v), 0);
        const ab = abatido(sac.pagamentos, c.nome);
        const falta = faltaPagar(sac.pagamentos, c.nome, c.itens);
        const tudoPago = c.itens.every((v) => v.pago);
        const faltaSep = c.itens.filter((v) => !sepd(v)).reduce((a, v) => a + (Number(v.qtd) || 0), 0);
        const aberta = abertas.has(c.nome) || (!!q && comAbertos.length === 1);
        return (
          <article key={c.nome} style={st.card}>
            <button onClick={() => toggle(c.nome)} aria-expanded={aberta} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, background: 'none', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left' }}>
              <strong style={{ fontSize: 18 }}>{c.nome}</strong>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <strong style={{ fontSize: 18 }}>{brl(tot)}</strong>
                <span aria-hidden="true" style={{ width: 32, height: 32, borderRadius: '50%', background: '#788da6', color: '#2a3a4f', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: aberta ? 'rotate(180deg)' : 'none' }}>▾</span>
              </span>
            </button>
            <div style={st.linha}>
              <span style={{ color: '#555', fontSize: 14 }}>{pecas(p)}</span>
              {tudoPago ? <Pill tipo="ok">Pago</Pill> : <Pill tipo="warn">Falta {brl(falta)}</Pill>}
              {ab > 0 && (tudoPago ? <Pill tipo="acc">Crédito {brl(ab)}</Pill> : <Pill tipo="ok">Já pagou {brl(ab)}</Pill>)}
              {!c.itens.every((v) => v.entregue) && (faltaSep ? <Pill tipo="warn">Falta separar {faltaSep}</Pill> : <Pill tipo="ok">Tudo separado</Pill>)}
              {c.itens.every((v) => v.entregue) ? <Pill tipo="ok">Entregue</Pill> : <Pill tipo="acc">A entregar</Pill>}
            </div>
            {aberta && (
              <>
                {c.itens.map((v) => (
                  <div key={v.id} style={st.item}>
                    <span>
                      <b>{v.qtd}× {v.produtoNome}</b>{' '}
                      <span style={{ color: '#555', fontSize: 13 }}>{brl(v.preco)} cada · total {brl(total(v))}{v.obs ? ` · ${v.obs}` : ''}</span>
                    </span>
                    <div style={st.linha}>
                      <button style={st.tg(sepd(v), '#1f5fa8')} onClick={() => tentar({ acao: 'alternar', id: v.id, campo: 'separada' })}>{sepd(v) ? '✓ Separado' : 'Não separado'}</button>
                      <button style={st.tg(v.pago, cor.ok)} onClick={() => tentar({ acao: 'alternar', id: v.id, campo: 'pago' })}>{v.pago ? '✓ Pago' : 'Não pago'}</button>
                      <button style={st.tg(v.entregue, cor.acc)} onClick={() => tentar({ acao: 'alternar', id: v.id, campo: 'entregue' })}>{v.entregue ? '✓ Entregue' : 'Não entregue'}</button>
                      <button style={st.tg(false, '#999')} onClick={() => confirm(`Cancelar ${v.qtd}× ${v.produtoNome}? As peças voltam para o estoque.`) && tentar({ acao: 'cancelar', id: v.id }, 'Venda cancelada.')}>Cancelar</button>
                    </div>
                  </div>
                ))}
                {pagsAbertos(sac.pagamentos, c.nome).length > 0 && (
                  <div style={{ background: '#f4faf6', borderRadius: 8, padding: 12, display: 'grid', gap: 6 }}>
                    <b style={{ fontSize: 13 }}>Pagamentos por conta</b>
                    {pagsAbertos(sac.pagamentos, c.nome).map((g) => (
                      <div key={g.id} style={{ ...st.linha, justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 14 }}>{dia(g.criadoEm)} · <b>{brl(g.valor)}</b>{g.obs ? ` · ${g.obs}` : ''}</span>
                        <button className="link-mini" onClick={() => confirm('Desfazer este pagamento?') && tentar({ acao: 'desfazerPagamento', id: g.id })}>Desfazer</button>
                      </div>
                    ))}
                  </div>
                )}
                <div style={st.linha}>
                  {!tudoPago && <button className="btn btn-verde" onClick={() => tentar({ acao: 'tudoPago', cliente: c.nome }, 'Pix confirmado: tudo pago.')}>✓ Pix confirmado</button>}
                  <button style={st.peq} onClick={() => setFolha({ tipo: 'venda', cliente: c.nome })}>+ Peça</button>
                  <button style={st.peq} onClick={() => setFolha({ tipo: 'pagamento', cliente: c.nome })}>Registrar pagamento</button>
                  <button style={st.peq} onClick={async () => aviso((await copiar(textoResumo(c, sac.pagamentos))) ? 'Resumo copiado.' : 'Não consegui copiar.')}>Copiar resumo</button>
                  <button style={st.peq} onClick={() => setFolha({ tipo: 'romaneio', c })}>Romaneio (PDF)</button>
                  <button style={st.peq} onClick={() => setFolha({ tipo: 'hist', nome: c.nome })}>Histórico{c.nHist ? ` (${c.nHist})` : ''}</button>
                  <button className="link-mini" onClick={() => { const n = prompt('Nome correto da cliente:', c.nome); if (n && n.trim() && n !== c.nome) tentar({ acao: 'renomear', de: c.nome, para: n }, 'Nome corrigido.'); }}>Corrigir nome</button>
                </div>
              </>
            )}
          </article>
        );
      })}

      {soHist.length > 0 && (
        <>
          <button style={st.hist} onClick={() => setVerHist(!verHist)} aria-expanded={verHist || !!q}>
            <span>Histórico de sacolinhas vendidas</span>
            <Pill tipo="ok">{soHist.length}</Pill>
          </button>
          {(verHist || !!q) &&
            soHist.map((c) => (
              <article key={c.nome} style={st.card}>
                <div style={{ ...st.linha, justifyContent: 'space-between' }}>
                  <strong>{c.nome}</strong>
                  <strong>{brl(c.itens.reduce((a, v) => a + total(v), 0))}</strong>
                </div>
                <div style={st.linha}>
                  <span style={{ color: '#555', fontSize: 14 }}>{pecas(c.itens.reduce((a, v) => a + (Number(v.qtd) || 0), 0))}</span>
                  <Pill tipo="ok">Pago e entregue</Pill>
                  {abatido(sac.pagamentos, c.nome) > 0 && <Pill tipo="acc">Crédito {brl(abatido(sac.pagamentos, c.nome))}</Pill>}
                </div>
                <div style={st.linha}>
                  <button style={st.peq} onClick={() => setFolha({ tipo: 'hist', nome: c.nome })}>Ver histórico</button>
                  <button style={st.peq} onClick={() => setFolha({ tipo: 'venda', cliente: c.nome })}>+ Peça</button>
                </div>
              </article>
            ))}
        </>
      )}

      {folha?.tipo === 'venda' && <VendaSheet produtos={produtos} nomesClientes={nomes} clienteFixo={folha.cliente} fechar={() => setFolha(null)} agir={agir} />}
      {folha?.tipo === 'pagamento' && <PagamentoSheet cliente={folha.cliente} fechar={() => setFolha(null)} agir={agir} />}
      {folha?.tipo === 'hist' && <HistoricoSheet c={cls.find((x) => x.nome === folha.nome) || { nome: folha.nome, itens: [] }} pagamentos={sac.pagamentos} fechar={() => setFolha(null)} agir={agir} />}
      {folha?.tipo === 'romaneio' && <RomaneioSheet c={folha.c} pagamentos={sac.pagamentos} fechar={() => setFolha(null)} />}
    </div>
  );
}

function RomaneioSheet({ c, pagamentos, fechar }) {
  const [comPix, setComPix] = useState(false);
  const [gerando, setGerando] = useState(false);
  const falta = faltaPagar(pagamentos, c.nome, c.itens);
  return (
    <Folha
      titulo={`Romaneio de ${c.nome}`}
      fechar={fechar}
      rodape={
        <button
          className="btn btn-vinho"
          style={{ flex: 1 }}
          disabled={gerando}
          onClick={async () => {
            setGerando(true);
            await gerarRomaneio({ cliente: c.nome, itens: [...c.itens].reverse(), falta, comPix });
            setGerando(false);
          }}
        >
          {gerando ? 'Gerando…' : 'Baixar PDF'}
        </button>
      }
    >
      <p style={{ marginTop: 0 }}>
        {pecas(c.itens.reduce((a, v) => a + (Number(v.qtd) || 0), 0))} em aberto · {brl(c.itens.reduce((a, v) => a + total(v), 0))}
      </p>
      <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontWeight: 600 }}>
        <input type="checkbox" checked={comPix} onChange={(e) => setComPix(e.target.checked)} style={{ width: 22, height: 22 }} />
        Incluir a chave Pix (celular) no quadro de pagamento
      </label>
    </Folha>
  );
}

/* ---------------- Lembretes ---------------- */

export function Lembretes({ sac, agir }) {
  const [folha, setFolha] = useState(null);
  const cls = useMemo(() => clientes(sac.vendas), [sac.vendas]);
  const naoPagou = cls.map((c) => ({ ...c, itens: c.itens.filter((v) => !v.pago) })).filter((c) => c.itens.length);
  const naoEntregue = cls.map((c) => ({ ...c, itens: c.itens.filter((v) => !v.entregue) })).filter((c) => c.itens.length);
  const tentar = async (p) => {
    try {
      await agir(p);
    } catch (e) {
      alert(e.message);
    }
  };
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <h2 style={st.titulo}>Falta pagar <Pill tipo="warn">{naoPagou.length}</Pill></h2>
      {!naoPagou.length && <div className="vazio-msg">Ninguém devendo. Todas as clientes estão com o pagamento em dia.</div>}
      {naoPagou.map((c) => {
        const tot = c.itens.reduce((a, v) => a + total(v), 0);
        const ab = abatido(sac.pagamentos, c.nome);
        const falta = faltaPagar(sac.pagamentos, c.nome, c.itens);
        return (
          <article key={c.nome} style={st.card}>
            <div style={{ ...st.linha, justifyContent: 'space-between' }}>
              <strong style={{ fontSize: 17 }}>{c.nome}</strong>
              <strong style={{ fontSize: 17 }}>{brl(falta)}</strong>
            </div>
            {ab > 0 && (
              <div style={st.linha}>
                <span style={{ color: '#555', fontSize: 14 }}>Total {brl(tot)}</span>
                <Pill tipo="ok">Já pagou {brl(ab)}</Pill>
                <Pill tipo="warn">Falta {brl(falta)}</Pill>
              </div>
            )}
            {c.itens.map((v) => (
              <div key={v.id} style={{ ...st.linha, justifyContent: 'space-between', borderTop: '1px solid #f0f0f0', paddingTop: 8 }}>
                <span>{v.qtd}× {v.produtoNome}</span>
                <span style={{ color: '#555', fontSize: 13 }}>{brl(v.preco)} cada · total {brl(total(v))}</span>
              </div>
            ))}
            <div style={st.linha}>
              <button className="btn btn-verde" onClick={() => tentar({ acao: 'tudoPago', cliente: c.nome })}>✓ Pix confirmado</button>
              <a className="btn btn-vinho" href={whatsSemNumero(textoCobranca(c, sac.pagamentos))} target="_blank" rel="noreferrer">Mensagem de cobrança</a>
              <button style={st.peq} onClick={() => setFolha(c.nome)}>Registrar pagamento</button>
              <button style={st.peq} onClick={() => confirm(`Marcar tudo de ${c.nome} como pago?`) && tentar({ acao: 'tudoPago', cliente: c.nome })}>Marcar tudo pago</button>
            </div>
          </article>
        );
      })}

      <h2 style={st.titulo}>Falta entregar <Pill tipo="acc">{naoEntregue.length}</Pill></h2>
      {!naoEntregue.length && <div className="vazio-msg">Todas as sacolinhas foram entregues.</div>}
      {naoEntregue.map((c) => {
        const p = c.itens.reduce((a, v) => a + (Number(v.qtd) || 0), 0);
        const pago = c.itens.every((v) => v.pago);
        return (
          <article key={c.nome} style={st.card}>
            <div style={{ ...st.linha, justifyContent: 'space-between' }}>
              <strong style={{ fontSize: 17 }}>{c.nome}</strong>
              <span style={{ color: '#555' }}>{pecas(p)}</span>
            </div>
            <div style={st.linha}>{pago ? <Pill tipo="ok">Já pagou, pode entregar</Pill> : <Pill tipo="warn">Ainda não pagou</Pill>}</div>
            {c.itens.map((v) => (
              <div key={v.id} style={{ ...st.linha, justifyContent: 'space-between', borderTop: '1px solid #f0f0f0', paddingTop: 8 }}>
                <span>{v.qtd}× {v.produtoNome}</span>
                <span style={{ color: '#555', fontSize: 13 }}>{v.pago ? 'pago' : 'não pago'}</span>
              </div>
            ))}
            <div style={st.linha}>
              <button className="btn btn-vinho" onClick={() => confirm(`Marcar tudo de ${c.nome} como entregue?`) && tentar({ acao: 'tudoEntregue', cliente: c.nome })}>Marcar tudo entregue</button>
            </div>
          </article>
        );
      })}
      {folha && <PagamentoSheet cliente={folha} fechar={() => setFolha(null)} agir={agir} />}
    </div>
  );
}
