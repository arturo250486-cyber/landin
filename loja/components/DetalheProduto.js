'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSacola } from './Sacola';
import { Quantidade } from './Quantidade';
import { FotoOuMarca, Restam } from './Vitrine';
import { brl, subtitulo, linkWhats, ATACADO_MINIMO, PEDIDO_MINIMO } from '@/lib/regras';

export function DetalheProduto({ inicial }) {
  const s = useSacola();
  // Depois que o estoque ao vivo carrega, peça que sumiu da lista esgotou.
  const p = s.produtos ? s.porId[inicial.id] || { ...inicial, disponivel: 0 } : inicial;
  const midias = [...p.fotos.map((src) => ({ tipo: 'foto', src })), ...(p.video ? [{ tipo: 'video', src: p.video }] : [])];
  const [atual, setAtual] = useState(0);
  const [qtd, setQtd] = useState(1);
  const naSacola = s.itens[p.id] || 0;
  const livre = p.disponivel - naSacola;
  const m = midias[atual];

  return (
    <div className="colunas">
      <div className="galeria">
        {m?.tipo === 'video' ? (
          <span className="moldura">
            <span className="moldura-tela" style={{ zIndex: 3 }}>
              <video className="principal" src={m.src} controls playsInline autoPlay muted loop />
            </span>
            <img className="moldura-svg" src="/moldura-luis-xv.svg" alt="" aria-hidden="true" />
          </span>
        ) : (
          <FotoOuMarca src={m?.src} alt={p.nome} prioridade />
        )}
        {midias.length > 1 && (
          <div className="miniaturas">
            {midias.map((x, i) => (
              <button key={x.src} className={i === atual ? 'ativa' : ''} onClick={() => setAtual(i)} aria-label={x.tipo === 'video' ? 'Ver vídeo' : `Ver foto ${i + 1}`}>
                {x.tipo === 'foto' ? <img src={x.src} alt="" /> : <span style={{ fontSize: 13, fontWeight: 600 }}>▶ Vídeo</span>}
              </button>
            ))}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Link href="/#estoque" className="link-mini">← Voltar ao estoque</Link>
        <span className="sobrelinha">{p.categoria}</span>
        <h1 className="produto-titulo">{p.nome}</h1>
        {subtitulo(p) && <p style={{ margin: 0, fontSize: 17, color: 'var(--cinza)' }}>{subtitulo(p)}</p>}
        <span className="preco" style={{ fontSize: 30 }}>{brl(p.preco)}</span>
        {p.disponivel > 0 ? <Restam n={p.disponivel} grande /> : <span className="restam poucas grande">Esgotado</span>}
        <span className="aovivo">Estoque ao vivo: a quantidade muda na hora em que alguém compra</span>
        {p.disponivel > 0 && (
          <div className="add-linha" style={{ maxWidth: 420 }}>
            <Quantidade valor={qtd} min={1} max={Math.max(1, livre)} onChange={setQtd} />
            <button className="btn btn-vinho" disabled={livre <= 0} onClick={() => { s.adicionar(p.id, qtd); setQtd(1); s.abrir(); }}>
              {livre <= 0 ? 'Tudo na sacola' : 'Adicionar à sacola'}
            </button>
          </div>
        )}
        {naSacola > 0 && <span style={{ color: 'var(--verde)', fontWeight: 700 }}>{naSacola} na sua sacola</span>}
        <div className="caixa" style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--cinza)', background: 'var(--creme)', borderColor: 'var(--ouro)' }}>
          Pedido mínimo de {PEDIDO_MINIMO} peças (pode misturar modelos). A partir de {ATACADO_MINIMO} peças, preço de atacado e
          entrega grátis.
        </div>
        <a className="btn btn-whats" style={{ alignSelf: 'flex-start' }} href={linkWhats(`Oi, Anselmo! Tenho uma dúvida sobre a peça "${p.nome}".`)} target="_blank" rel="noreferrer">
          Tirar dúvida no WhatsApp
        </a>
      </div>
    </div>
  );
}
