'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSacola } from './Sacola';
import { Quantidade } from './Quantidade';
import { MolduraFoto } from './Marca';
import { brl, subtitulo, linkWhats } from '@/lib/regras';

function normal(t) {
  return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function Vitrine({ iniciais }) {
  const s = useSacola();
  const produtos = s.produtos || iniciais;
  const termo = normal(s.busca.trim());
  const lista = produtos.filter(
    (p) =>
      p.disponivel > 0 &&
      (!s.categoria || p.categoria === s.categoria) &&
      (!termo || normal(`${p.nome} ${p.descricao} ${p.variacao} ${p.categoria}`).includes(termo))
  );
  return (
    <section id="estoque" className="secao wrap" style={{ scrollMarginTop: 140 }}>
      <div className="secao-topo">
        <div>
          <h2>{s.categoria || 'Nossa coleção'}</h2>
          <span style={{ fontSize: 14, color: 'var(--cinza)' }}>
            {lista.length} {lista.length === 1 ? 'modelo' : 'modelos'} · quantidades direto do estoque. Pagou, a peça sai do estoque na hora.
          </span>
        </div>
        <span className="aovivo">Estoque ao vivo</span>
      </div>
      {lista.length === 0 ? (
        <div className="vazio-msg">
          {produtos.length === 0 ? 'Estamos colocando as fotos do estoque no site. ' : 'Nada encontrado com essa busca. '}
          <a href={linkWhats('Oi, Anselmo! Quero ver as peças de hoje.')} target="_blank" rel="noreferrer" style={{ color: 'var(--vinho)', fontWeight: 600 }}>
            Chame no WhatsApp para ver as peças de hoje
          </a>
        </div>
      ) : (
        <div className="grade">
          {lista.map((p, i) => (
            <Card key={p.id} p={p} indice={i} />
          ))}
        </div>
      )}
    </section>
  );
}

// Quantas peças ainda tem no estoque, bem à vista no cartão.
export function Restam({ n, grande }) {
  const poucas = n <= 10;
  return (
    <span className={`restam${poucas ? ' poucas' : ''}${grande ? ' grande' : ''}`}>
      {poucas ? `Últimas ${n} ${n === 1 ? 'peça' : 'peças'} no estoque` : `Restam ${n.toLocaleString('pt-BR')} peças no estoque`}
    </span>
  );
}

// Foto da peça sempre dentro da moldura Luís XV (vale para todas as peças, inclusive as novas).
export function FotoOuMarca({ src, alt, prioridade, children }) {
  return (
    <MolduraFoto src={src} alt={alt} prioridade={prioridade}>
      {children}
    </MolduraFoto>
  );
}

function Card({ p, indice }) {
  const s = useSacola();
  const [qtd, setQtd] = useState(1);
  const naSacola = s.itens[p.id] || 0;
  const livre = p.disponivel - naSacola;
  return (
    <div className="card">
      <Link href={`/produto/${p.id}`} className="card-foto" aria-label={p.nome}>
        <FotoOuMarca src={p.fotos[0]} alt={p.nome} prioridade={indice < 4}>
          {p.video && <span className="selo selo-video">▶ Vídeo</span>}
        </FotoOuMarca>
      </Link>
      <div className="card-info">
        <Link href={`/produto/${p.id}`} className="card-nome">{p.nome}</Link>
        {subtitulo(p) && <div className="card-sub">{subtitulo(p)}</div>}
      </div>
      <span className="preco">{brl(p.preco)}</span>
      <Restam n={p.disponivel} />
      <div className="add-linha">
        <Quantidade valor={qtd} min={1} max={Math.max(1, livre)} onChange={setQtd} />
        <button
          className="btn btn-borda"
          disabled={livre <= 0}
          onClick={() => {
            s.adicionar(p.id, qtd);
            setQtd(1);
            s.abrir();
          }}
        >
          {livre <= 0 ? 'Tudo na sacola' : 'Adicionar'}
        </button>
      </div>
      {naSacola > 0 && <span className="na-sacola">{naSacola} na sacola</span>}
    </div>
  );
}
