'use client';
import { useEffect, useState } from 'react';

export function Quantidade({ valor, onChange, max = 99999, min = 0, rotulo = 'Quantidade' }) {
  const [texto, setTexto] = useState(String(valor));
  useEffect(() => setTexto(String(valor)), [valor]);
  const aplicar = (v) => onChange(Math.max(min, Math.min(max, v)));
  return (
    <div className="qtd">
      <button type="button" aria-label="Menos" onClick={() => aplicar(valor - 1)}>−</button>
      <input
        type="number"
        inputMode="numeric"
        aria-label={rotulo}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={() => aplicar(parseInt(texto, 10) || min)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
      <button type="button" aria-label="Mais" onClick={() => aplicar(valor + 1)}>+</button>
    </div>
  );
}
