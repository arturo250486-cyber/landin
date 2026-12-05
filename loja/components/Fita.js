'use client';
import { ATACADO_MINIMO, PEDIDO_MINIMO } from '@/lib/regras';

// A fita métrica vai de 0 a 60 peças: dá para ver o pedido mínimo (10) e o atacado (50).
const ESCALA = 60;
const pos = (n) => `${(Math.min(n, ESCALA) / ESCALA) * 100}%`;

export function textoFita(pecas) {
  const p = pecas === 1 ? 'peça' : 'peças';
  if (pecas === 0) return `Sacola vazia. O mínimo é de ${PEDIDO_MINIMO} peças.`;
  if (pecas < PEDIDO_MINIMO) return `${pecas} ${p}. Faltam ${PEDIDO_MINIMO - pecas} para o mínimo.`;
  if (pecas < ATACADO_MINIMO) return `${pecas} peças. Faltam ${ATACADO_MINIMO - pecas} para a entrega grátis.`;
  return `${pecas} peças. Atacado com entrega grátis.`;
}

function Traços() {
  const numeros = [];
  for (let n = 0; n <= ESCALA; n += 10) numeros.push(n);
  return (
    <span className="fita-tracos" aria-hidden="true">
      {numeros.map((n) => (
        <span key={n} className="fita-num" style={{ left: pos(n) }}>{n}</span>
      ))}
    </span>
  );
}

// Fita da sacola: a parte amarela "puxada" mostra quantas peças já estão na sacola.
export function Fita({ pecas, mostrarTexto = true }) {
  const fase = pecas >= ATACADO_MINIMO ? 'atacado' : pecas >= PEDIDO_MINIMO ? 'minimo' : 'inicio';
  return (
    <div className={`fita fita-${fase}`}>
      {mostrarTexto && <span className="fita-texto" aria-live="polite">{textoFita(pecas)}</span>}
      <div
        className="fita-trilho"
        role="meter"
        aria-label="Peças na sacola"
        aria-valuemin={0}
        aria-valuemax={ATACADO_MINIMO}
        aria-valuenow={Math.min(pecas, ATACADO_MINIMO)}
      >
        <span className={`fita-marca${pecas >= PEDIDO_MINIMO ? ' feita' : ''}`} style={{ left: pos(PEDIDO_MINIMO) }} />
        <span className={`fita-marca${pecas >= ATACADO_MINIMO ? ' feita' : ''}`} style={{ left: pos(ATACADO_MINIMO) }} />
        <span className="fita-puxada" style={{ clipPath: `inset(0 ${100 - (Math.min(pecas, ESCALA) / ESCALA) * 100}% 0 0)` }}>
          <Traços />
        </span>
      </div>
    </div>
  );
}

// A régua grande da página inicial, que explica as regras do pedido.
export function ReguaRegras({ taxa }) {
  return (
    <figure className="regua">
      <div className="regua-fita" aria-hidden="true">
        <Traços />
      </div>
      <div className="regua-legendas">
        <div className="regua-ponto" style={{ left: pos(PEDIDO_MINIMO) }}>
          <strong>{PEDIDO_MINIMO} peças</strong>
          <span>Pedido mínimo, pode misturar modelos. Entrega {taxa}.</span>
        </div>
        <div className="regua-ponto regua-ponto-fim" style={{ left: pos(ATACADO_MINIMO) }}>
          <strong>{ATACADO_MINIMO} peças</strong>
          <span>Preço de atacado e entrega grátis.</span>
        </div>
      </div>
    </figure>
  );
}
