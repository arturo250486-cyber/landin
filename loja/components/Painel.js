'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { upload } from '@vercel/blob/client';
import { brl, STATUS, linkWhats, calcularTotais } from '@/lib/regras';
import { Quantidade } from './Quantidade';
import { MAX_FOTOS, TIPOS_VIDEO, conferirVideo } from '@/lib/video';
import { Sacolinhas, Lembretes, VendaSheet } from './painel/Sacolinhas';
import { Financeiro } from './painel/Financeiro';
import { Dre } from './painel/Dre';
import { totaisTopo, clientes, concluido, pecas } from './painel/comum';

async function api(url, opcoes = {}) {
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

function hora(ms) {
  return new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function normal(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function whatsCliente(numero, texto) {
  const n = String(numero || '').replace(/\D/g, '');
  const completo = n.length <= 11 ? `55${n}` : n;
  return `https://wa.me/${completo}?text=${encodeURIComponent(texto)}`;
}

const estilo = {
  vaga: { width: 104, height: 130, borderRadius: 4, padding: 6, flexDirection: 'column', fontSize: 13, textAlign: 'center', lineHeight: 1.3 },
  pagina: { maxWidth: 1100, margin: '0 auto', padding: '16px 16px 80px' },
  abas: { display: 'flex', gap: 6, overflowX: 'auto', borderBottom: '1px solid #eaeaea', marginBottom: 18 },
  aba: (ativa) => ({
    border: 0, background: 'none', padding: '12px 14px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
    borderBottom: ativa ? '3px solid #A3215F' : '3px solid transparent', color: ativa ? '#A3215F' : '#111',
  }),
  linha: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #f0f0f0' },
  mini: { width: 48, height: 64, objectFit: 'cover', borderRadius: 4, background: '#F6ECF0', flexShrink: 0 },
  chip: (ativo) => ({
    border: '1px solid ' + (ativo ? '#A3215F' : '#ddd'), background: ativo ? '#A3215F' : '#fff', color: ativo ? '#fff' : '#111',
    borderRadius: 999, padding: '6px 12px', fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
  }),
  selo: (cor) => ({ background: cor, color: '#fff', borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 700 }),
};

const CORES = { aguardando: '#B26A00', pago: '#1c8a4a', separado: '#1f5fa8', enviado: '#555', cancelado: '#8a1c1c', expirado: '#999' };

export function Painel() {
  const [sessao, setSessao] = useState(null);
  const [aba, setAba] = useState('sacolinhas');
  const [sac, setSac] = useState(null);
  const [produtos, setProdutos] = useState(null);
  const [pedidos, setPedidos] = useState(null);
  const [erroDados, setErroDados] = useState('');

  const verSessao = useCallback(() => api('/api/painel/sessao').then(setSessao).catch(() => setSessao({ erro: true })), []);
  useEffect(() => {
    verSessao();
  }, [verSessao]);

  const carregar = useCallback(async () => {
    try {
      const [s, p] = await Promise.all([api('/api/painel/sacolinhas'), api('/api/painel/produtos')]);
      setSac(s);
      setProdutos(p.produtos);
      setErroDados('');
    } catch (e) {
      setErroDados(e.message);
    }
  }, []);
  const carregarPedidos = useCallback(() => api('/api/painel/pedidos').then((d) => setPedidos(d.pedidos)).catch(() => {}), []);
  useEffect(() => {
    if (!sessao?.logado) return;
    carregar();
    carregarPedidos();
    const t = setInterval(() => document.visibilityState === 'visible' && carregar(), 30000);
    return () => clearInterval(t);
  }, [sessao?.logado, carregar, carregarPedidos]);

  // Ações das sacolinhas: o servidor devolve as sacolinhas atualizadas; o estoque é relido em seguida.
  const agir = useCallback(async (payload) => {
    const s = await api('/api/painel/sacolinhas', { method: 'POST', body: payload });
    setSac(s);
    api('/api/painel/produtos').then((p) => setProdutos(p.produtos)).catch(() => {});
    return s;
  }, []);

  if (!sessao) return <p style={estilo.pagina}>Carregando…</p>;
  if (!sessao.logado) return <Entrar criar={!sessao.senhaCriada} pronto={verSessao} />;

  const tot = sac && produtos ? totaisTopo(sac, produtos) : null;
  const cls = sac ? clientes(sac.vendas) : [];
  const nSac = cls.filter((c) => c.itens.some((v) => !concluido(v))).length;
  const nLem = cls.filter((c) => c.itens.some((v) => !v.pago || !v.entregue)).length;
  const abas = [
    ['sacolinhas', 'Sacolinhas', nSac],
    ['lembretes', 'Lembretes', nLem],
    ['estoque', 'Estoque'],
    ['fora', 'Fora de estoque'],
    ['pedidos', 'Pedidos do site'],
    ['financeiro', 'Financeiro'],
    ['dre', 'DRE'],
    ['venda', 'Link de pagamento'],
    ['config', 'Mercado Pago'],
  ];

  return (
    <div style={{ background: '#fff', minHeight: '100vh' }}>
      <header style={{ background: '#6E1340', color: '#fff' }}>
        <div style={{ ...estilo.pagina, paddingBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#fff' }}>
              <img src="/logo.svg" alt="" width={44} height={44} style={{ borderRadius: 10, border: '2px solid #fff' }} />
              <strong className="marca" style={{ fontSize: 24, fontWeight: 400 }}>Painel Modas Escobar</strong>
            </a>
            <span style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <a href="/" style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>Ver loja</a>
              <button className="link-mini" style={{ color: '#F7BCD6' }} onClick={() => api('/api/painel/sessao', { method: 'DELETE' }).then(verSessao)}>Sair</button>
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12, padding: '18px 0 14px', borderBottom: '1px dashed rgba(255,255,255,.35)' }}>
            {[
              ['Em estoque', tot ? pecas(tot.estoque) : '–'],
              ['A receber', tot ? brl(tot.receber) : '–'],
              ['A entregar', tot ? pecas(tot.entregar) : '–'],
            ].map(([r, v]) => (
              <div key={r}>
                <strong style={{ display: 'block', fontSize: 'clamp(18px, 4vw, 28px)' }}>{v}</strong>
                <span style={{ fontSize: 13, opacity: 0.85 }}>{r}</span>
              </div>
            ))}
          </div>
          <nav style={{ display: 'flex', gap: 4, overflowX: 'auto' }}>
            {abas.map(([k, t, n]) => (
              <button
                key={k}
                onClick={() => setAba(k)}
                style={{ border: 0, background: 'none', color: '#fff', opacity: aba === k ? 1 : 0.75, padding: '12px 12px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', borderBottom: aba === k ? '3px solid #fff' : '3px solid transparent', fontSize: 15 }}
              >
                {t}
                {n ? <span style={{ marginLeft: 6, background: '#fff', color: '#6E1340', borderRadius: 999, padding: '1px 7px', fontSize: 12 }}>{n}</span> : null}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main style={{ ...estilo.pagina, paddingTop: 18 }}>
        {erroDados && <span className="aviso aviso-erro">{erroDados}</span>}
        {['sacolinhas', 'lembretes', 'financeiro', 'dre'].includes(aba) && !sac && !erroDados && <p>Carregando…</p>}
        {aba === 'sacolinhas' && sac && <Sacolinhas sac={sac} produtos={produtos} agir={agir} />}
        {aba === 'lembretes' && sac && <Lembretes sac={sac} agir={agir} />}
        {aba === 'financeiro' && sac && <Financeiro sac={sac} />}
        {aba === 'dre' && sac && <Dre sac={sac} pedidos={pedidos} produtos={produtos} agir={agir} />}
        {aba === 'pedidos' && <Pedidos />}
        {aba === 'estoque' && <Estoque key="estoque" agir={agir} nomesClientes={cls.map((c) => c.nome)} />}
        {aba === 'fora' && <Estoque key="fora" modo="fora" agir={agir} nomesClientes={cls.map((c) => c.nome)} />}
        {aba === 'venda' && <Venda />}
        {aba === 'config' && <Config />}
      </main>
    </div>
  );
}

function Entrar({ criar, pronto }) {
  const [senha, setSenha] = useState('');
  const [repetir, setRepetir] = useState('');
  const [erro, setErro] = useState('');
  async function enviar(e) {
    e.preventDefault();
    setErro('');
    if (criar && senha !== repetir) return setErro('As duas senhas não são iguais.');
    try {
      await api('/api/painel/sessao', { method: 'POST', body: { senha, criar } });
      pronto();
    } catch (e2) {
      setErro(e2.message);
    }
  }
  return (
    <form className="form caixa" onSubmit={enviar} style={{ maxWidth: 380, margin: '60px auto' }}>
      <img src="/logo.svg" alt="" width={56} height={56} style={{ borderRadius: 12 }} />
      <h1 style={{ margin: 0, fontSize: 24 }}>{criar ? 'Crie a senha do painel' : 'Entrar no painel'}</h1>
      {criar && <p style={{ margin: 0, color: '#555', fontSize: 14 }}>Primeiro acesso: a senha que você criar agora protege o seu estoque e os pedidos.</p>}
      <label>Senha<input type="password" autoComplete={criar ? 'new-password' : 'current-password'} value={senha} onChange={(e) => setSenha(e.target.value)} required minLength={6} /></label>
      {criar && <label>Repita a senha<input type="password" autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} required /></label>}
      {erro && <span className="aviso aviso-erro">{erro}</span>}
      <button className="btn btn-vinho">{criar ? 'Criar senha e entrar' : 'Entrar'}</button>
    </form>
  );
}

/* ---------- Pedidos ---------- */

function Pedidos() {
  const [pedidos, setPedidos] = useState(null);
  const [filtro, setFiltro] = useState('');
  const [erro, setErro] = useState('');
  const carregar = useCallback(() => api('/api/painel/pedidos').then((d) => setPedidos(d.pedidos)).catch((e) => setErro(e.message)), []);
  useEffect(() => {
    carregar();
    const t = setInterval(carregar, 30000);
    return () => clearInterval(t);
  }, [carregar]);

  async function mudar(id, status) {
    if (status === 'cancelado' && !confirm('Cancelar este pedido? Se já foi pago, as peças voltam para o estoque.')) return;
    try {
      await api('/api/painel/pedidos', { method: 'PATCH', body: { id, status } });
      carregar();
    } catch (e) {
      alert(e.message);
    }
  }

  if (erro) return <span className="aviso aviso-erro">{erro}</span>;
  if (!pedidos) return <p>Carregando pedidos…</p>;
  const filtros = [['', 'Todos'], ['aguardando', 'Aguardando'], ['pago', 'Pagos'], ['separado', 'Separados'], ['enviado', 'Enviados'], ['cancelado', 'Cancelados'], ['expirado', 'Expirados']];
  const lista = pedidos.filter((p) => !filtro || p.statusExibido === filtro);
  const contar = (k) => pedidos.filter((p) => p.statusExibido === k).length;

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 12 }}>
        {filtros.map(([k, t]) => (
          <button key={k} style={estilo.chip(filtro === k)} onClick={() => setFiltro(k)}>
            {t}{k ? ` (${contar(k)})` : ''}
          </button>
        ))}
      </div>
      {lista.length === 0 && <div className="vazio-msg">Nenhum pedido aqui ainda.</div>}
      <div style={{ display: 'grid', gap: 12 }}>
        {lista.map((p) => (
          <div key={p.id} className="caixa" style={{ display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
              <strong>{p.cliente.nome}</strong>
              <span style={estilo.selo(CORES[p.statusExibido])}>{STATUS[p.statusExibido]}</span>
            </div>
            <span style={{ fontSize: 13, color: '#555' }}>
              {p.id} · {hora(p.criadoEm)} · {p.origem === 'site' ? 'Site' : 'Painel'}
              {p.pagamento?.forma ? ` · pago via ${p.pagamento.forma === 'manual' ? 'baixa manual' : 'Mercado Pago'}` : ''}
            </span>
            <div style={{ fontSize: 14, lineHeight: 1.6 }}>
              {p.itens.map((i) => (
                <div key={i.id}>{i.qtd}× {i.nome}{i.variacao ? ` (${i.variacao})` : ''} — {brl(i.preco)} cada = <b>{brl(i.qtd * i.preco)}</b></div>
              ))}
              <div>{p.pecas} peças · entrega {p.frete ? brl(p.frete) : 'grátis'} · <b>Total {brl(p.total)}</b></div>
            </div>
            {(p.cliente.entrega || p.cliente.cidade) && (
              <div style={{ fontSize: 14, background: '#f7f7f7', padding: 10, borderRadius: 6 }}>
                <b>{p.cliente.entrega}</b> {p.cliente.cidade && `· ${p.cliente.cidade}`}<br />
                {p.cliente.detalhesEntrega}
                {p.cliente.documento && <><br />Documento: {p.cliente.documento}</>}
                {p.cliente.observacao && <><br />Obs.: {p.cliente.observacao}</>}
              </div>
            )}
            {p.observacaoInterna && <span className="aviso aviso-erro">{p.observacaoInterna}</span>}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {p.cliente.whatsapp && (
                <a className="btn btn-borda" href={whatsCliente(p.cliente.whatsapp, `Oi, ${p.cliente.nome}! Aqui é o Anselmo, da Modas Escobar, sobre o pedido ${p.id}.`)} target="_blank" rel="noreferrer">
                  WhatsApp da cliente
                </a>
              )}
              {['aguardando', 'expirado'].includes(p.statusExibido) && <button className="btn btn-verde" onClick={() => mudar(p.id, 'pago')}>Marcar como pago</button>}
              {p.statusExibido === 'pago' && <button className="btn btn-preto" onClick={() => mudar(p.id, 'separado')}>Separado</button>}
              {p.statusExibido === 'separado' && <button className="btn btn-preto" onClick={() => mudar(p.id, 'enviado')}>Enviado</button>}
              {!['cancelado'].includes(p.statusExibido) && <button className="link-mini" onClick={() => mudar(p.id, 'cancelado')}>Cancelar</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Estoque ---------- */

// Por que a peça está ou não está no site.
function situacaoSite(p) {
  if (p.noSite) return { texto: 'No site', cor: '#1c8a4a' };
  if (p.livres <= 0) return { texto: p.reservado ? 'Esgotada (resto reservado)' : 'Esgotada', cor: '#8a1c1c' };
  if (!p.ativo) return { texto: 'Escondida', cor: '#777' };
  return { texto: 'Sem foto: fora do site', cor: '#B26A00' };
}

function Estoque({ modo = 'todos', agir, nomesClientes }) {
  const [dados, setDados] = useState(null);
  const [vendendo, setVendendo] = useState(null);
  const [aviso, setAviso] = useState('');
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState(modo === 'fora' ? 'esgotadas' : '');
  const [editando, setEditando] = useState(null);
  const [erro, setErro] = useState('');
  const carregar = useCallback(() => api('/api/painel/produtos').then(setDados).catch((e) => setErro(e.message)), []);
  useEffect(() => {
    carregar();
  }, [carregar]);

  if (erro) return <span className="aviso aviso-erro">{erro}</span>;
  if (!dados) return <p>Carregando estoque…</p>;
  const todos = dados.produtos;
  const grupos = {
    '': todos,
    nosite: todos.filter((p) => p.noSite),
    semfoto: todos.filter((p) => p.ativo && p.livres > 0 && !p.fotos.length),
    esgotadas: todos.filter((p) => p.livres <= 0),
    escondidas: todos.filter((p) => !p.ativo && p.livres > 0),
  };
  const chips =
    modo === 'fora'
      ? [['esgotadas', 'Esgotadas'], ['semfoto', 'Com peças, mas sem foto'], ['escondidas', 'Escondidas']]
      : [['', 'Todas'], ['nosite', 'No site'], ['semfoto', 'Sem foto'], ['esgotadas', 'Esgotadas']];
  const termo = normal(busca);
  const lista = grupos[filtro].filter((p) => !termo || normal(`${p.nome} ${p.descricao} ${p.variacao} ${p.categoria}`).includes(termo));
  const totalPecas = todos.reduce((s, p) => s + Math.max(0, p.estoque), 0);

  return (
    <div>
      {modo === 'fora' && (
        <p style={{ fontSize: 14, color: '#333', margin: '0 0 12px', lineHeight: 1.6 }}>
          Peças que não aparecem no site. <b>Esgotadas</b>: sem nenhuma peça livre. Toque numa peça para lançar a reposição ou pôr foto; ela
          volta para o site sozinha quando tiver foto e peças livres.
        </p>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 10 }}>
        <input className="busca" style={{ flex: '1 1 240px', padding: '0 16px' }} placeholder="Buscar peça…" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar peça" />
        {modo !== 'fora' && (
          <button className="btn btn-vinho" onClick={() => setEditando({ novo: true, nome: '', descricao: '', variacao: '', categoria: '', preco: '', estoque: '', fotos: [], fotosUrl: [], video: '', videoUrl: '', ativo: true })}>
            + Nova peça
          </button>
        )}
      </div>
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 10 }}>
        {chips.map(([k, t]) => (
          <button key={k} style={estilo.chip(filtro === k)} onClick={() => setFiltro(k)}>
            {t} ({grupos[k].length})
          </button>
        ))}
      </div>
      {modo !== 'fora' && (
        <p style={{ fontSize: 13, color: '#555', margin: '0 0 8px' }}>
          {todos.length} modelos · {totalPecas.toLocaleString('pt-BR')} peças no estoque · {grupos.nosite.length} modelos no site
        </p>
      )}
      {lista.length === 0 && <div className="vazio-msg">Nenhuma peça aqui.</div>}
      {lista.map((p) => (
        <div key={p.id} style={{ ...estilo.linha, borderBottom: '1px solid #f0f0f0', opacity: p.ativo ? 1 : 0.55 }}>
          <button onClick={() => setEditando(p)} aria-label={`Editar ${p.nome}`} style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0, background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: 'pointer' }}>
            {p.fotosUrl[0] ? <img src={p.fotosUrl[0]} alt="" style={estilo.mini} /> : <div style={{ ...estilo.mini, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#A3215F' }}>sem foto</div>}
            <span style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ display: 'block' }}>{p.nome}</strong>
              <span style={{ fontSize: 13, color: '#555' }}>{[p.descricao, p.variacao].filter(Boolean).join(' · ') || p.categoria}</span>
              <span style={{ display: 'block', fontSize: 12, fontWeight: 700, color: situacaoSite(p).cor, marginTop: 2 }}>{situacaoSite(p).texto}</span>
            </span>
            <span style={{ textAlign: 'right', fontSize: 14 }}>
              <b>{brl(p.preco)}</b>
              <br />
              {p.livres} livres{p.reservado ? <span style={{ color: '#B26A00' }}> · {p.reservado} reserv.</span> : ''}
            </span>
          </button>
          <button
            className="btn btn-vinho"
            style={{ minHeight: 40, padding: '0 16px', fontSize: 14 }}
            disabled={p.livres <= 0 || !agir}
            onClick={() => setVendendo(p)}
          >
            Vender
          </button>
        </div>
      ))}
      {vendendo && (
        <VendaSheet
          produtos={dados.produtos}
          nomesClientes={nomesClientes || []}
          produtoInicial={vendendo}
          fechar={() => setVendendo(null)}
          agir={async (payload) => {
            await agir(payload);
            await carregar();
            setAviso(`Venda registrada: ${payload.itens.map((i) => `${i.qtd}× ${dados.produtos.find((x) => x.id === i.produtoId)?.nome || i.produtoNome}`).join(', ')} para ${payload.cliente}.`);
          }}
        />
      )}
      {aviso && <span className="aviso aviso-ok" style={{ position: 'sticky', bottom: 12, display: 'block', marginTop: 12 }} onClick={() => setAviso('')}>{aviso}</span>}
      {editando && (
        <Editor
          inicial={editando}
          categorias={dados.categorias}
          fechar={() => setEditando(null)}
          salvo={() => {
            setEditando(null);
            carregar();
          }}
        />
      )}
    </div>
  );
}

async function reduzirFoto(arquivo) {
  if (!arquivo.type.startsWith('image/')) return arquivo;
  try {
    const bmp = await createImageBitmap(arquivo);
    const escala = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * escala);
    canvas.height = Math.round(bmp.height * escala);
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise((ok) => canvas.toBlob((b) => ok(b || arquivo), 'image/jpeg', 0.85));
  } catch {
    return arquivo;
  }
}

function nomeArquivo(nome, ext) {
  const base = normal(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'peca';
  return `midia/${base}.${ext}`;
}

function Editor({ inicial, categorias, fechar, salvo }) {
  const [p, setP] = useState(() => ({ ...inicial, preco: String(inicial.preco ?? ''), estoque: String(inicial.estoque ?? ''), custo: inicial.custo ? String(inicial.custo).replace('.', ',') : '' }));
  const fotosAntes = (inicial.fotos || []).length;
  const [fotos, setFotos] = useState(() => (inicial.fotos || []).slice(0, MAX_FOTOS).map((f, i) => ({ caminho: f, url: inicial.fotosUrl?.[i] })));
  const [video, setVideo] = useState(() => (inicial.video ? { caminho: inicial.video, url: inicial.videoUrl } : null));
  const [entrada, setEntrada] = useState('');
  const [enviando, setEnviando] = useState('');
  const [erro, setErro] = useState('');
  const campo = (k) => ({ value: p[k], onChange: (e) => setP({ ...p, [k]: e.target.value }) });

  async function enviarFotos(e) {
    const livres = MAX_FOTOS - fotos.length;
    const arquivos = [...e.target.files].slice(0, Math.max(0, livres));
    e.target.value = '';
    setErro(e.target.files?.length > livres ? `Cada peça tem até ${MAX_FOTOS} fotos.` : '');
    for (const [i, arq] of arquivos.entries()) {
      setEnviando(`Enviando foto ${i + 1} de ${arquivos.length}…`);
      try {
        const reduzida = await reduzirFoto(arq);
        const r = await upload(nomeArquivo(p.nome, 'jpg'), reduzida, { access: 'private', handleUploadUrl: '/api/painel/upload', contentType: reduzida.type || 'image/jpeg' });
        setFotos((f) => [...f, { caminho: r.pathname, url: URL.createObjectURL(reduzida) }].slice(0, MAX_FOTOS));
      } catch (e2) {
        setErro(`Não foi possível enviar a foto: ${e2.message}`);
      }
    }
    setEnviando('');
  }

  async function enviarVideo(e) {
    const arq = e.target.files[0];
    e.target.value = '';
    if (!arq) return;
    setErro('');
    try {
      setEnviando('Conferindo o vídeo…');
      const conferido = await conferirVideo(arq);
      if (!conferido.ok) {
        setErro(conferido.mensagem);
        setEnviando('');
        return;
      }
      // MP4, MOV e 3GP com H.264 são guardados como MP4, que abre em qualquer celular e navegador.
      const r = await upload(nomeArquivo(p.nome, 'mp4'), arq, {
        access: 'private',
        handleUploadUrl: '/api/painel/upload',
        contentType: 'video/mp4',
        multipart: arq.size > 10 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setEnviando(`Enviando vídeo… ${Math.round(percentage)}%`),
      });
      setVideo({ caminho: r.pathname, url: URL.createObjectURL(arq) });
    } catch (e2) {
      setErro(`Não foi possível enviar o vídeo: ${e2.message}`);
    }
    setEnviando('');
  }

  async function salvar() {
    setErro('');
    try {
      const corpo = {
        id: p.novo ? undefined : p.id,
        nome: p.nome,
        descricao: p.descricao,
        variacao: p.variacao,
        categoria: p.categoria,
        preco: p.preco,
        estoque: p.estoque,
        custo: p.custo,
        ativo: p.ativo,
        fotos: fotos.map((f) => f.caminho),
        video: video?.caminho || '',
      };
      await api('/api/painel/produtos', { method: 'POST', body: corpo });
      const n = parseInt(entrada, 10);
      if (!p.novo && n) await api('/api/painel/produtos', { method: 'POST', body: { id: p.id, somar: n } });
      salvo();
    } catch (e) {
      setErro(e.message);
    }
  }

  async function apagar() {
    if (!confirm(`Apagar "${p.nome}" de vez? Se só quer tirar do site, desmarque "Mostrar no site".`)) return;
    try {
      await api('/api/painel/produtos', { method: 'DELETE', body: { id: p.id } });
      salvo();
    } catch (e) {
      setErro(e.message);
    }
  }

  const mover = (i, d) => setFotos((f) => {
    const n = [...f];
    const j = i + d;
    if (j < 0 || j >= n.length) return f;
    [n[i], n[j]] = [n[j], n[i]];
    return n;
  });

  return (
    <>
      <div className="gaveta-fundo" onClick={fechar} />
      <aside className="gaveta" style={{ width: 520 }} role="dialog" aria-label="Editar peça">
        <div className="gaveta-topo">
          <strong style={{ fontSize: 18 }}>{p.novo ? 'Nova peça' : 'Editar peça'}</strong>
          <button className="x" onClick={fechar} aria-label="Fechar">×</button>
        </div>
        <div className="gaveta-lista form" style={{ paddingTop: 14, paddingBottom: 20 }}>
          <label>Nome<input {...campo('nome')} required /></label>
          <label>Descrição (tecido, detalhes)<input {...campo('descricao')} /></label>
          <div className="form-duas">
            <label>Tamanhos / variação<input {...campo('variacao')} placeholder="Ex.: P M G GG" /></label>
            <label>
              Categoria
              <select {...campo('categoria')}>
                <option value="">Automática</option>
                {categorias.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>
          <div className="form-duas">
            <label>Preço por peça (R$)<input inputMode="decimal" {...campo('preco')} required /></label>
            <label>Quantidade em estoque<input inputMode="numeric" {...campo('estoque')} required /></label>
          </div>
          <label>Custo por peça (R$), para o DRE<input inputMode="decimal" {...campo('custo')} placeholder="Quanto você pagou em cada peça" /></label>
          {!p.novo && (
            <label>
              Chegou mercadoria? Some aqui (use − para tirar)
              <input inputMode="numeric" value={entrada} onChange={(e) => setEntrada(e.target.value)} placeholder="Ex.: 50" />
            </label>
          )}
          {!p.novo && p.reservado > 0 && <span className="aviso">{p.reservado} peças reservadas em pedidos esperando pagamento.</span>}
          <label style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <input type="checkbox" checked={p.ativo} onChange={(e) => setP({ ...p, ativo: e.target.checked })} style={{ width: 22, height: 22, minHeight: 0 }} />
            Mostrar no site (aparece quando tiver foto e peças livres)
          </label>

          <div>
            <strong style={{ fontSize: 14 }}>Fotos e vídeo (no site, a cliente desliza o dedo para ver)</strong>
            {fotosAntes > MAX_FOTOS && (
              <span className="aviso" style={{ display: 'block', marginTop: 8 }}>
                Esta peça tinha {fotosAntes} fotos. Ao salvar, ficam só estas {MAX_FOTOS}.
              </span>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
              {Array.from({ length: MAX_FOTOS }, (_, i) => {
                const f = fotos[i];
                const titulo = i === 0 ? 'Foto 1 (capa)' : `Foto ${i + 1}`;
                if (!f) {
                  if (i > fotos.length) return null;
                  return (
                    <label key={`vazio${i}`} className="btn btn-borda" style={estilo.vaga}>
                      + {titulo}
                      <input type="file" accept="image/*" multiple={fotos.length === 0} onChange={enviarFotos} style={{ display: 'none' }} />
                    </label>
                  );
                }
                return (
                  <div key={f.caminho} style={{ width: 104, display: 'grid', gap: 4 }}>
                    <img src={f.url} alt="" style={{ width: 104, height: 130, objectFit: 'cover', borderRadius: 4 }} />
                    <span style={{ fontSize: 12, fontWeight: 700, textAlign: 'center' }}>{titulo}</span>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      {fotos.length > 1 ? (
                        <button className="link-mini" onClick={() => mover(i, i === 0 ? 1 : -1)}>{i === 0 ? 'Trocar ▶' : '◀ Trocar'}</button>
                      ) : <span />}
                      <button className="link-mini" onClick={() => setFotos(fotos.filter((_, j) => j !== i))}>Tirar</button>
                    </div>
                  </div>
                );
              })}
              {video ? (
                <div style={{ width: 104, display: 'grid', gap: 4 }}>
                  <video src={video.url} controls playsInline muted style={{ width: 104, height: 130, objectFit: 'cover', borderRadius: 4, background: '#000' }} />
                  <span style={{ fontSize: 12, fontWeight: 700, textAlign: 'center' }}>Vídeo</span>
                  <button className="link-mini" style={{ alignSelf: 'center' }} onClick={() => setVideo(null)}>Tirar vídeo</button>
                </div>
              ) : (
                <label className="btn btn-borda" style={estilo.vaga}>
                  + Vídeo
                  <input type="file" accept={TIPOS_VIDEO} onChange={enviarVideo} style={{ display: 'none' }} />
                </label>
              )}
            </div>
            <span style={{ display: 'block', fontSize: 12.5, color: 'var(--cinza)', marginTop: 8, lineHeight: 1.5 }}>
              Até {MAX_FOTOS} fotos e 1 vídeo. Vídeo em MP4, MOV ou 3GP, como os que você salva do WhatsApp.
            </span>
          </div>
          {enviando && <span className="aviso">{enviando}</span>}
          {erro && <span className="aviso aviso-erro">{erro}</span>}
        </div>
        <div className="gaveta-rodape" style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <button className="btn btn-vinho" style={{ flex: 1 }} disabled={Boolean(enviando)} onClick={salvar}>Salvar</button>
          {!p.novo && <button className="link-mini" onClick={apagar}>Apagar peça</button>}
        </div>
      </aside>
    </>
  );
}

/* ---------- Venda no WhatsApp ---------- */

function Venda() {
  const [produtos, setProdutos] = useState(null);
  const [busca, setBusca] = useState('');
  const [itens, setItens] = useState({});
  const [cliente, setCliente] = useState({ nome: '', whatsapp: '', entrega: '', detalhesEntrega: '' });
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(() => api('/api/painel/produtos').then((d) => setProdutos(d.produtos)).catch((e) => setErro(e.message)), []);
  useEffect(() => {
    carregar();
  }, [carregar]);

  const porId = useMemo(() => Object.fromEntries((produtos || []).map((p) => [p.id, p])), [produtos]);
  const linhas = Object.entries(itens).filter(([id]) => porId[id]).map(([id, qtd]) => ({ id, qtd, p: porId[id] }));
  const totais = calcularTotais(linhas.map((l) => ({ qtd: l.qtd, preco: l.p.preco })));
  const termo = normal(busca);
  const sugestoes = termo ? (produtos || []).filter((p) => normal(`${p.nome} ${p.descricao} ${p.variacao}`).includes(termo)).slice(0, 8) : [];

  async function fechar(jaPago) {
    setErro('');
    setOcupado(true);
    try {
      const d = await api('/api/painel/venda', { method: 'POST', body: { cliente, itens: linhas.map((l) => ({ id: l.id, qtd: l.qtd })), jaPago } });
      setResultado(d.pedido);
      setItens({});
      carregar();
    } catch (e) {
      setErro(e.message);
    }
    setOcupado(false);
  }

  if (!produtos) return erro ? <span className="aviso aviso-erro">{erro}</span> : <p>Carregando…</p>;

  if (resultado) {
    const r = resultado;
    const texto = [
      `Oi, ${r.cliente.nome}! Segue o seu pedido na Modas Escobar (${r.id}):`,
      ...r.itens.map((i) => `• ${i.qtd}× ${i.nome} — ${brl(i.preco)} cada`),
      `${r.pecas} peças · entrega ${r.frete ? brl(r.frete) : 'grátis'} · Total ${brl(r.total)}`,
      r.pagamento?.url ? `Pague por Pix ou cartão neste link: ${r.pagamento.url}` : '',
      r.status === 'aguardando' ? `As peças ficam reservadas até ${hora(r.reservaAte)}.` : 'Pagamento recebido, obrigado!',
    ].filter(Boolean).join('\n');
    return (
      <div className="caixa" style={{ display: 'grid', gap: 12 }}>
        <span className="aviso aviso-ok">{r.status === 'pago' ? 'Venda registrada e baixa feita no estoque.' : 'Pedido criado e peças reservadas.'}</span>
        <strong>{r.id} · {r.cliente.nome} · {brl(r.total)}</strong>
        {r.pagamento?.url && (
          <div style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 14 }}>Link de pagamento:</span>
            <input readOnly value={r.pagamento.url} onFocus={(e) => e.target.select()} style={{ padding: 10, border: '1px solid #ccc', borderRadius: 8 }} />
          </div>
        )}
        {r.status === 'aguardando' && !r.pagamento?.url && <span className="aviso aviso-erro">Sem link: ligue o Mercado Pago na aba "Mercado Pago".</span>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {r.cliente.whatsapp ? (
            <a className="btn btn-vinho" href={whatsCliente(r.cliente.whatsapp, texto)} target="_blank" rel="noreferrer">Enviar para a cliente no WhatsApp</a>
          ) : (
            <button className="btn btn-vinho" onClick={() => navigator.clipboard.writeText(texto)}>Copiar mensagem</button>
          )}
          <button className="btn btn-borda" onClick={() => setResultado(null)}>Nova venda</button>
        </div>
      </div>
    );
  }

  return (
    <div className="colunas">
      <div>
        <input className="busca" style={{ width: '100%', padding: '0 16px' }} placeholder="Buscar peça para adicionar…" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar peça" />
        {sugestoes.map((p) => (
          <button key={p.id} onClick={() => { setItens({ ...itens, [p.id]: (itens[p.id] || 0) + 1 }); setBusca(''); }} style={{ ...estilo.linha, width: '100%', background: 'none', border: 0, borderBottom: '1px solid #f0f0f0', cursor: 'pointer', textAlign: 'left' }}>
            {p.fotosUrl[0] ? <img src={p.fotosUrl[0]} alt="" style={estilo.mini} /> : <div style={estilo.mini} />}
            <span style={{ flex: 1 }}><strong>{p.nome}</strong><br /><span style={{ fontSize: 13, color: '#555' }}>{[p.descricao, p.variacao].filter(Boolean).join(' · ')}</span></span>
            <span style={{ fontSize: 14 }}>{brl(p.preco)}<br />{p.estoque - p.reservado} livres</span>
          </button>
        ))}
        <h3>Sacola da cliente</h3>
        {linhas.length === 0 && <p style={{ color: '#555' }}>Busque e toque nas peças para adicionar.</p>}
        {linhas.map((l) => (
          <div key={l.id} style={estilo.linha}>
            <span style={{ flex: 1 }}>
              <strong>{l.p.nome}</strong>{l.p.variacao ? ` (${l.p.variacao})` : ''}
              <br />
              <span style={{ fontSize: 13 }}>{l.qtd} × {brl(l.p.preco)} = <b>{brl(l.qtd * l.p.preco)}</b></span>
            </span>
            <Quantidade valor={l.qtd} min={0} max={l.p.estoque - l.p.reservado} onChange={(v) => { const n = { ...itens }; if (v <= 0) delete n[l.id]; else n[l.id] = v; setItens(n); }} />
          </div>
        ))}
      </div>
      <div className="caixa form">
        <label>Nome da cliente<input value={cliente.nome} onChange={(e) => setCliente({ ...cliente, nome: e.target.value })} required /></label>
        <label>WhatsApp da cliente<input type="tel" value={cliente.whatsapp} onChange={(e) => setCliente({ ...cliente, whatsapp: e.target.value })} placeholder="11 90000-0000" /></label>
        <label>Entrega (opcional)<input value={cliente.detalhesEntrega} onChange={(e) => setCliente({ ...cliente, detalhesEntrega: e.target.value })} placeholder="Ônibus, excursão ou transportadora" /></label>
        <div className="linha-total"><span>{totais.pecas} peças</span><span>{brl(totais.subtotal)}</span></div>
        <div className="linha-total"><span>Entrega</span><span>{totais.frete ? brl(totais.frete) : 'Grátis'}</span></div>
        <div className="linha-total grande"><span>Total</span><span>{brl(totais.total)}</span></div>
        {erro && <span className="aviso aviso-erro">{erro}</span>}
        <button className="btn btn-vinho" disabled={ocupado || !linhas.length || !cliente.nome} onClick={() => fechar(false)}>Gerar link de pagamento</button>
        <button className="btn btn-borda" disabled={ocupado || !linhas.length || !cliente.nome} onClick={() => fechar(true)}>Cliente já pagou: dar baixa</button>
        <span style={{ fontSize: 13, color: '#555' }}>O link reserva as peças por 24 horas. Quando a cliente paga, a baixa no estoque é automática.</span>
      </div>
    </div>
  );
}

/* ---------- Mercado Pago ---------- */

function Config() {
  const [estado, setEstado] = useState(null);
  const [token, setToken] = useState('');
  const [msg, setMsg] = useState('');
  const carregar = useCallback(() => api('/api/painel/config').then(setEstado).catch((e) => setMsg(e.message)), []);
  useEffect(() => {
    carregar();
  }, [carregar]);

  async function salvar(e) {
    e.preventDefault();
    setMsg('');
    try {
      await api('/api/painel/config', { method: 'POST', body: { mpAccessToken: token } });
      setToken('');
      setMsg('Salvo!');
      carregar();
    } catch (e2) {
      setMsg(e2.message);
    }
  }

  return (
    <form className="caixa form" onSubmit={salvar} style={{ maxWidth: 620 }}>
      <h2 style={{ margin: 0, fontSize: 22 }}>Mercado Pago</h2>
      {estado && (
        <span className={`aviso ${estado.mercadoPago === 'desligado' ? 'aviso-erro' : 'aviso-ok'}`}>
          {estado.mercadoPago === 'ativo' && `Ligado (token terminado em ${estado.final}). Os links de pagamento já saem automáticos.`}
          {estado.mercadoPago === 'teste' && `Ligado em MODO DE TESTE (token terminado em ${estado.final}). Nenhum dinheiro de verdade é cobrado.`}
          {estado.mercadoPago === 'desligado' && 'Desligado. Sem o token, os pedidos chegam e você manda o link de pagamento pelo WhatsApp.'}
        </span>
      )}
      <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14, lineHeight: 1.7, color: '#333' }}>
        <li>Entre em <a href="https://www.mercadopago.com.br/developers/panel/app" target="_blank" rel="noreferrer" style={{ color: '#A3215F' }}>mercadopago.com.br/developers</a> com a sua conta.</li>
        <li>Toque em <b>Criar aplicação</b> (nome: Modas Escobar; tipo: pagamentos online, Checkout Pro).</li>
        <li>Abra <b>Credenciais de produção</b> e copie o <b>Access Token</b> (começa com APP_USR-).</li>
        <li>Cole aqui embaixo e salve. Ninguém mais vê esse código.</li>
      </ol>
      <label>Access Token<input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="APP_USR-…" autoComplete="off" /></label>
      {msg && <span className="aviso">{msg}</span>}
      <button className="btn btn-vinho" disabled={!token}>Salvar</button>
    </form>
  );
}
