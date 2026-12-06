'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSacola } from './Sacola';
import { Quantidade } from './Quantidade';
import { Restam } from './Vitrine';
import { Galeria } from './Galeria';
import { brl, subtitulo, linkWhats, ATACADO_MINIMO, PEDIDO_MINIMO } from '@/lib/regras';

export function DetalheProduto({ inicial }) {
  const s = useSacola();
  // Depois que o estoque ao vivo carrega, peça que sumiu da lista esgotou.
  const p = s.produtos ? s.porId[inicial.id] || { ...inicial, disponivel: 0 } : inicial;
  const [qtd, setQtd] = useState(1);
  const naSacola = s.itens[p.id] || 0;
  const livre = p.disponivel - naSacola;

  return (
    <div className="colunas">
      <div className="galeria">
        <Galeria key={p.id} fotos={p.fotos} video={p.video} alt={p.nome} prioridade detalhe />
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
        <div className="caixa" style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--cinza)', background: 'var(--fundo-2)', borderColor: 'var(--ouro)' }}>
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
