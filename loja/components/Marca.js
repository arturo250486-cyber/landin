// Peças visuais da identidade "Escobar Royale": logomarca, moldura Luís XV e ícones dourados.
// Sem hooks: funcionam em páginas do servidor e em componentes do cliente.

// Rosto estilizado do bull terrier (o Rodolfo), em traço. A cor vem de "currentColor".
export function RostoBull({ size = 56, className = '' }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M36 22C32 15 31 8 33 2C40 5 45 10 47 16" />
      <path d="M64 22C68 15 69 8 67 2C60 5 55 10 53 16" />
      <path d="M35.5 8C36.5 12 38 15 40 18M64.5 8C63.5 12 62 15 60 18" strokeWidth="1.5" />
      <path d="M50 15C66 15 77 26 77 42C77 54 73 63 69 72C65 82 58 93 50 93C42 93 35 82 31 72C27 63 23 54 23 42C23 26 34 15 50 15Z" />
      <path d="M47 24C46 42 45.5 56 46.5 68M53 24C54 42 54.5 56 53.5 68" strokeWidth="1.5" />
      <path d="M33 40.5L43.5 37.5L41 43Z" fill="currentColor" strokeWidth="1.3" />
      <path d="M67 40.5L56.5 37.5L59 43Z" fill="currentColor" strokeWidth="1.3" />
      <path d="M42 75C42 69.5 58 69.5 58 75C58 79.5 54.5 82 50 82C45.5 82 42 79.5 42 75Z" fill="currentColor" strokeWidth="1.3" />
      <path d="M50 82V86M45 87.5C47.5 89 52.5 89 55 87.5M31 60C33 66 36 70 40 72M69 60C67 66 64 70 60 72" strokeWidth="1.8" />
    </svg>
  );
}

// Medalhão dourado com o rosto do bull terrier.
export function Medalhao({ size = 56 }) {
  return (
    <span className="medalhao" style={{ width: size, height: size }}>
      <RostoBull size={Math.round(size * 0.74)} />
    </span>
  );
}

// Logomarca completa: medalhão + nome. "compacta" esconde a segunda linha.
export function Logomarca({ size = 56, compacta = false }) {
  return (
    <span className="logomarca">
      <Medalhao size={size} />
      <span className="logomarca-nome">
        <strong>Modas Escobar</strong>
        {!compacta && <small>Confecções Escobar</small>}
      </span>
    </span>
  );
}

// Foto da peça. Fotos do Bull-Stok (/fotos/*.jpg) também têm versão WebP, que o navegador usa quando aceita.
export function Foto({ src, alt = '', prioridade = false }) {
  const webp = src.startsWith('/fotos/') && src.endsWith('.jpg') ? src.replace(/\.jpg$/, '.webp') : null;
  return (
    <picture>
      {webp && <source srcSet={webp} type="image/webp" />}
      <img src={src} alt={alt} loading={prioridade ? 'eager' : 'lazy'} decoding="async" draggable="false" />
    </picture>
  );
}

// Foto do produto dentro da moldura Luís XV (proporção 4:5, centro transparente).
export function MolduraFoto({ src, alt = '', prioridade = false, children }) {
  return (
    <span className="moldura">
      <span className="moldura-tela">
        {src ? (
          <Foto src={src} alt={alt} prioridade={prioridade} />
        ) : (
          <span className="sem-foto">
            <Medalhao size={56} />
            Foto em breve
          </span>
        )}
        {children}
      </span>
      <img className="moldura-svg" src="/moldura-luis-xv.svg" alt="" aria-hidden="true" />
    </span>
  );
}

// Ornamento dourado para separar títulos.
export function Ornamento({ className = '' }) {
  return (
    <svg className={`ornamento ${className}`} width="150" height="18" viewBox="0 0 150 18" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
      <path d="M2 9H52M98 9H148" />
      <path d="M52 9C58 3 64 3 66 7C67 10 64 12 62 10M98 9C92 3 86 3 84 7C83 10 86 12 88 10" />
      <path d="M75 2L80 9L75 16L70 9Z" fill="currentColor" />
    </svg>
  );
}

const caminhosIcone = {
  lojistas: 'M4 10L6 4H26L28 10M4 10C4 12.2 5.8 14 8 14S12 12.2 12 10C12 12.2 13.8 14 16 14S20 12.2 20 10C20 12.2 21.8 14 24 14S28 12.2 28 10M4 10H28M6 14V28H26V14M13 28V20H19V28',
  precos: 'M17 4H27V14L15 26C14 27 12.5 27 11.5 26L5 19.5C4 18.5 4 17 5 16ZM22 9.5A1.5 1.5 0 1 0 22 9.4',
  variedade: 'M16 8C16 6 17.5 5 19 5S22 6 22 7.5C22 9.5 19.5 10 16 12L3 20C2 21 2.5 23 4 23H28C29.5 23 30 21 29 20L16 12',
  qualidade: 'M9 5H23L28 12L16 27L4 12ZM4 12H28M12 5L10 12L16 27L22 12L20 5',
  honestidade: 'M16 3L27 7V15C27 21.5 22.5 26.5 16 29C9.5 26.5 5 21.5 5 15V7ZM11 16L15 20L22 12',
  envio: 'M3 8H19V22H3ZM19 13H25L29 18V22H19M8 25A2.5 2.5 0 1 0 8 25.1M24 25A2.5 2.5 0 1 0 24 25.1',
  loja: 'M16 29C16 29 26 19.5 26 12.5C26 7 21.5 3 16 3S6 7 6 12.5C6 19.5 16 29 16 29ZM16 16A3.5 3.5 0 1 0 16 9A3.5 3.5 0 1 0 16 16Z',
};

export function IconeOuro({ nome, size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={caminhosIcone[nome]} />
    </svg>
  );
}
