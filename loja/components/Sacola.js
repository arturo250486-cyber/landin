'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { brl, calcularTotais, PEDIDO_MINIMO } from '@/lib/regras';
import { Quantidade } from './Quantidade';
import { Fita } from './Fita';

const Ctx = createContext(null);
export const useSacola = () => useContext(Ctx);

const CHAVE = 'sacola-modas-escobar';

export function SacolaProvider({ children }) {
  const [itens, setItens] = useState({});
  const [produtos, setProdutos] = useState(null);
  const [aberta, setAberta] = useState(false);
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [avisos, setAvisos] = useState([]);

  useEffect(() => {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE) || '{}');
      if (salvo && typeof salvo === 'object') setItens(salvo);
    } catch {}
  }, []);

  const gravar = useCallback((novo) => {
    setItens(novo);
    try {
      localStorage.setItem(CHAVE, JSON.stringify(novo));
    } catch {}
  }, []);

  const carregar = useCallback(async () => {
    try {
      const r = await fetch('/api/estoque', { cache: 'no-store' });
      if (r.ok) setProdutos((await r.json()).produtos);
    } catch {}
  }, []);

  // Estoque ao vivo: atualiza a cada 10 segundos enquanto a página estiver aberta
  // e na hora em que a pessoa volta para a aba do site.
  useEffect(() => {
    carregar();
    const t = setInterval(() => document.visibilityState === 'visible' && carregar(), 10000);
    const voltou = () => document.visibilityState === 'visible' && carregar();
    document.addEventListener('visibilitychange', voltou);
    window.addEventListener('focus', voltou);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', voltou);
      window.removeEventListener('focus', voltou);
    };
  }, [carregar]);

  // A sacola acompanha o estoque: peça que esgotou sai da sacola e quantidade acima do disponível baixa,
  // com um aviso para a cliente.
  useEffect(() => {
    if (!produtos) return;
    const mapa = Object.fromEntries(produtos.map((p) => [p.id, p]));
    const novo = {};
    const msgs = [];
    for (const [id, qtd] of Object.entries(itens)) {
      const p = mapa[id];
      if (!p || p.disponivel <= 0) {
        msgs.push(p ? `${p.nome} esgotou e saiu da sua sacola.` : 'Uma peça da sua sacola esgotou e saiu da sacola.');
        continue;
      }
      if (qtd > p.disponivel) {
        msgs.push(`${p.nome}: só restam ${p.disponivel}. Ajustamos a sua sacola.`);
        novo[id] = p.disponivel;
      } else novo[id] = qtd;
    }
    if (msgs.length) {
      gravar(novo);
      setAvisos((a) => [...a, ...msgs].slice(-5));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [produtos]);

  const porId = useMemo(() => Object.fromEntries((produtos || []).map((p) => [p.id, p])), [produtos]);

  const definir = useCallback(
    (id, qtd) => {
      const p = porId[id];
      const max = p ? p.disponivel : qtd;
      const v = Math.max(0, Math.min(max, Math.floor(qtd) || 0));
      const novo = { ...itens };
      if (v === 0) delete novo[id];
      else novo[id] = v;
      gravar(novo);
    },
    [itens, porId, gravar]
  );

  const adicionar = useCallback((id, qtd) => definir(id, (itens[id] || 0) + qtd), [itens, definir]);
  const limpar = useCallback(() => gravar({}), [gravar]);

  const linhas = useMemo(
    () =>
      Object.entries(itens)
        .map(([id, qtd]) => ({ id, qtd, produto: porId[id] }))
        .filter((l) => l.produto),
    [itens, porId]
  );
  const totais = calcularTotais(linhas.map((l) => ({ qtd: l.qtd, preco: l.produto.preco })));
  const problemas = linhas.filter((l) => l.qtd > l.produto.disponivel);

  const valor = {
    itens, produtos, porId, linhas, totais, problemas, carregar,
    definir, adicionar, limpar,
    aberta, abrir: () => setAberta(true), fechar: () => setAberta(false),
    busca, setBusca, categoria, setCategoria,
    avisos, limparAvisos: () => setAvisos([]),
  };

  return (
    <Ctx.Provider value={valor}>
      {children}
      {aberta && <Gaveta />}
    </Ctx.Provider>
  );
}

function Gaveta() {
  const s = useSacola();
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && s.fechar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [s]);
  return (
    <>
      <div className="gaveta-fundo" onClick={s.fechar} />
      <aside className="gaveta" role="dialog" aria-label="Sua sacola">
        <div className="gaveta-topo">
          <h2 className="gaveta-titulo">Sua sacola</h2>
          <button className="x" onClick={s.fechar} aria-label="Fechar sacola">×</button>
        </div>
        <div className="gaveta-lista">
          <AvisosEstoque />
          {s.linhas.length === 0 && (
            <p className="sacola-vazia">
              Sua sacola está vazia. Escolha as peças no estoque: o pedido mínimo é de {PEDIDO_MINIMO} peças, e pode misturar modelos.
            </p>
          )}
          {s.linhas.map((l) => (
            <LinhaSacola key={l.id} linha={l} />
          ))}
        </div>
        <div className="gaveta-rodape">
          <Fita pecas={s.totais.pecas} />
          <div className="linha-total"><span>{s.totais.pecas} {s.totais.pecas === 1 ? 'peça' : 'peças'}</span><span>{brl(s.totais.subtotal)}</span></div>
          <div className="linha-total"><span>Entrega</span><span>{s.totais.frete ? brl(s.totais.frete) : 'Grátis'}</span></div>
          <div className="linha-total grande"><span>Total</span><span>{brl(s.totais.total)}</span></div>
          <Link
            href="/sacola"
            className="btn btn-vinho"
            onClick={s.fechar}
            aria-disabled={s.totais.pecas < PEDIDO_MINIMO}
            style={s.totais.pecas < PEDIDO_MINIMO ? { pointerEvents: 'none', opacity: 0.5 } : undefined}
          >
            Fechar pedido
          </Link>
        </div>
      </aside>
    </>
  );
}

export function AvisosEstoque() {
  const s = useSacola();
  if (!s.avisos.length) return null;
  return (
    <div className="aviso aviso-erro" style={{ display: 'flex', flexDirection: 'column', gap: 4, margin: '12px 0' }}>
      {s.avisos.map((a, i) => (
        <span key={i}>{a}</span>
      ))}
      <button className="link-mini" style={{ alignSelf: 'flex-start' }} onClick={s.limparAvisos}>Entendi</button>
    </div>
  );
}

export function LinhaSacola({ linha }) {
  const s = useSacola();
  const p = linha.produto;
  const falta = linha.qtd > p.disponivel;
  return (
    <div className="item-sacola">
      {p.fotos[0] ? <img className="mini" src={p.fotos[0]} alt="" /> : <div className="mini" />}
      <div className="info">
        <strong>{p.nome}</strong>
        {p.descricao && <span className="info-sub">{p.descricao}</span>}
        <span>
          {linha.qtd} × {brl(p.preco)} = <b>{brl(linha.qtd * p.preco)}</b>
        </span>
        {falta && <span style={{ color: '#8a1c1c', fontWeight: 600 }}>Só {p.disponivel} disponíveis agora</span>}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Quantidade valor={linha.qtd} max={p.disponivel} onChange={(v) => s.definir(p.id, v)} />
          <button className="link-mini" onClick={() => s.definir(p.id, 0)}>Tirar</button>
        </div>
      </div>
    </div>
  );
}
