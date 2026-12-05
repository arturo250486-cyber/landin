'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSacola } from './Sacola';
import { Quantidade } from './Quantidade';
import { FotoOuMarca, Restam, Etiqueta } from './Vitrine';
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
        {!m && (
          <div className="card-foto">
            <FotoOuMarca />
          </div>
        )}
        {m?.tipo === 'foto' && <img className="principal" src={m.src} alt={p.nome} />}
        {m?.tipo === 'video' && <video className="principal" src={m.src} controls playsInline autoPlay muted loop />}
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
      <div className="detalhe">
        <nav className="trilha" aria-label="Você está em">
          <Link href="/#estoque">Estoque</Link> / <span>{p.categoria}</span>
        </nav>
        <h1 className="detalhe-nome">{p.nome}</h1>
        {subtitulo(p) && <p className="detalhe-sub">{subtitulo(p)}</p>}
        <Etiqueta valor={p.preco} grande />
        {p.disponivel > 0 ? <Restam n={p.disponivel} grande /> : <span className="restam poucas grande">Esgotado</span>}
        <span className="aovivo">Estoque ao vivo: a quantidade muda na hora em que alguém compra</span>
        {p.disponivel > 0 && (
          <div className="add-linha add-detalhe">
            <Quantidade valor={qtd} min={1} max={Math.max(1, livre)} onChange={setQtd} />
            <button className="btn btn-vinho" disabled={livre <= 0} onClick={() => { s.adicionar(p.id, qtd); setQtd(1); s.abrir(); }}>
              {livre <= 0 ? 'Tudo na sacola' : 'Adicionar à sacola'}
            </button>
          </div>
        )}
        {naSacola > 0 && <span style={{ color: '#1c6b3a', fontWeight: 600 }}>{naSacola} na sua sacola</span>}
        <div className="caixa caixa-regra">
          Pedido mínimo de {PEDIDO_MINIMO} peças (pode misturar modelos). A partir de {ATACADO_MINIMO} peças, preço de atacado e
          entrega grátis.
        </div>
        <a className="btn btn-borda" style={{ alignSelf: 'flex-start' }} href={linkWhats(`Oi, Anselmo! Tenho uma dúvida sobre a peça "${p.nome}".`)} target="_blank" rel="noreferrer">
          Tirar dúvida no WhatsApp
        </a>
      </div>
    </div>
  );
}
