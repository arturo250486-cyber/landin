'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { brl, calcularTotais, mensagemRegra, PEDIDO_MINIMO } from '@/lib/regras';
import { Quantidade } from './Quantidade';

const Ctx = createContext(null);
export const useSacola = () => useContext(Ctx);

const CHAVE = 'sacola-modas-escobar';

export function SacolaProvider({ children }) {
  const [itens, setItens] = useState({});
  const [produtos, setProdutos] = useState(null);
  const [aberta, setAberta] = useState(false);
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');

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

  // Estoque ao vivo: atualiza a cada 15 segundos enquanto a página estiver aberta.
  useEffect(() => {
    carregar();
    const t = setInterval(() => document.visibilityState === 'visible' && carregar(), 15000);
    return () => clearInterval(t);
  }, [carregar]);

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
          <strong style={{ fontSize: 18 }}>Sua sacola ({s.totais.pecas} peças)</strong>
          <button className="x" onClick={s.fechar} aria-label="Fechar sacola">×</button>
        </div>
        <div className="gaveta-lista">
          {s.linhas.length === 0 && <p style={{ color: '#555', padding: '24px 0' }}>Sua sacola está vazia.</p>}
          {s.linhas.map((l) => (
            <LinhaSacola key={l.id} linha={l} />
          ))}
        </div>
        <div className="gaveta-rodape">
          <span className="aviso">{mensagemRegra(s.totais.pecas)}</span>
          <div className="linha-total"><span>Peças</span><span>{brl(s.totais.subtotal)}</span></div>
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

export function LinhaSacola({ linha }) {
  const s = useSacola();
  const p = linha.produto;
  const falta = linha.qtd > p.disponivel;
  return (
    <div className="item-sacola">
      {p.fotos[0] ? <img className="mini" src={p.fotos[0]} alt="" /> : <div className="mini" />}
      <div className="info">
        <strong>{p.nome}</strong>
        {p.descricao && <span style={{ color: '#555' }}>{p.descricao}</span>}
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
