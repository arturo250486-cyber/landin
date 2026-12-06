'use client';
// Fotos e vídeo da peça dentro da moldura Luís XV. A cliente desliza o dedo na horizontal
// para passar de uma para outra; no computador aparecem setas.
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Foto, MolduraFoto } from './Marca';

function VideoSlide({ src, ativo, detalhe }) {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (ativo) v.play().catch(() => {});
    else v.pause();
  }, [ativo]);
  return (
    <video
      ref={ref}
      src={src}
      muted
      loop
      playsInline
      controls={detalhe}
      preload={ativo ? 'auto' : 'metadata'}
      className={detalhe ? 'video-inteiro' : undefined}
    />
  );
}

export function Galeria({ fotos = [], video = '', alt = '', prioridade = false, href, detalhe = false }) {
  const midias = [...fotos.map((src) => ({ tipo: 'foto', src })), ...(video ? [{ tipo: 'video', src: video }] : [])];
  const trilho = useRef(null);
  const [atual, setAtual] = useState(0);

  const aoRolar = useCallback(() => {
    const t = trilho.current;
    if (!t || !t.clientWidth) return;
    setAtual(Math.round(t.scrollLeft / t.clientWidth));
  }, []);

  const ir = (i, e) => {
    e?.preventDefault();
    e?.stopPropagation();
    const t = trilho.current;
    if (!t) return;
    const alvo = Math.max(0, Math.min(midias.length - 1, i));
    t.scrollTo({ left: alvo * t.clientWidth, behavior: 'smooth' });
  };

  if (!midias.length) {
    const vazio = <MolduraFoto alt={alt} />;
    return href ? <Link href={href} className="card-foto" aria-label={alt}>{vazio}</Link> : vazio;
  }

  const varias = midias.length > 1;
  return (
    <div className={`galeria-moldura${detalhe ? ' galeria-detalhe' : ''}`}>
      <span className="moldura">
        <span className="moldura-tela">
          <div className="carrossel" ref={trilho} onScroll={aoRolar} aria-label={varias ? `${alt}: deslize para ver ${midias.length} itens` : alt}>
            {midias.map((m, i) => {
              const conteudo =
                m.tipo === 'foto' ? (
                  <Foto src={m.src} alt={i === 0 ? alt : `${alt} – foto ${i + 1}`} prioridade={prioridade && i === 0} />
                ) : (
                  <VideoSlide src={m.src} ativo={i === atual} detalhe={detalhe} />
                );
              return (
                <div className="slide" key={m.src}>
                  {href ? (
                    <Link href={href} tabIndex={i === 0 ? 0 : -1} aria-label={alt}>
                      {conteudo}
                    </Link>
                  ) : (
                    conteudo
                  )}
                </div>
              );
            })}
          </div>
          {varias && atual > 0 && (
            <button className="seta seta-esq" onClick={(e) => ir(atual - 1, e)} aria-label="Anterior">‹</button>
          )}
          {varias && atual < midias.length - 1 && (
            <button className="seta seta-dir" onClick={(e) => ir(atual + 1, e)} aria-label="Próxima">›</button>
          )}
        </span>
        <img className="moldura-svg" src="/moldura-quadro.webp" alt="" aria-hidden="true" />
      </span>
      {varias && (
        <div className="pontos">
          {midias.map((m, i) => (
            <button
              key={m.src}
              className={`${i === atual ? 'ativo' : ''}${m.tipo === 'video' ? ' ponto-video' : ''}`}
              onClick={(e) => ir(i, e)}
              aria-label={m.tipo === 'video' ? 'Ver o vídeo' : `Ver a foto ${i + 1}`}
            >
              <span />
            </button>
          ))}
          {detalhe && <span className="dica-deslize">Deslize para ver {video ? 'o vídeo e as fotos' : 'as fotos'}</span>}
        </div>
      )}
    </div>
  );
}
