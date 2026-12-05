'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSacola } from './Sacola';
import { Quantidade } from './Quantidade';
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
    <section id="estoque" className="secao wrap vitrine">
      <div className="secao-topo">
        <div>
          <h2 className="titulo-secao">{s.categoria || 'Em estoque agora'}</h2>
          <p className="secao-sub">
            {lista.length} {lista.length === 1 ? 'modelo' : 'modelos'}, com a quantidade direto do estoque. Pagou, a peça sai do estoque na hora.
          </p>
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
          {lista.map((p) => (
            <Card key={p.id} p={p} />
          ))}
        </div>
      )}
    </section>
  );
}

// Quantas peças ainda tem no estoque, bem à vista no cartão.
export function Restam({ n, grande, curto }) {
  const poucas = n <= 10;
  const peca = n === 1 ? 'peça' : 'peças';
  const texto = poucas
    ? curto ? `Últimas ${n}` : `Últimas ${n} ${peca} no estoque`
    : curto ? `${n.toLocaleString('pt-BR')} no estoque` : `Restam ${n.toLocaleString('pt-BR')} peças no estoque`;
  return <span className={`restam${poucas ? ' poucas' : ''}${grande ? ' grande' : ''}`}>{texto}</span>;
}

// Preço numa etiqueta de arara, com o furo do barbante.
export function Etiqueta({ valor, grande }) {
  return <span className={`etiqueta${grande ? ' grande' : ''}`}>{brl(valor)}</span>;
}

export function FotoOuMarca({ src, alt }) {
  if (src) return <img src={src} alt={alt} loading="lazy" />;
  return (
    <div className="sem-foto">
      <img src="/logo.svg" alt="" />
      Foto em breve
    </div>
  );
}

function Card({ p }) {
  const s = useSacola();
  const [qtd, setQtd] = useState(1);
  const naSacola = s.itens[p.id] || 0;
  const livre = p.disponivel - naSacola;
  return (
    <article className="card">
      <Link href={`/produto/${p.id}`} className="card-foto">
        <FotoOuMarca src={p.fotos[0]} alt={p.nome} />
        {p.video && <span className="selo-video">▶ Vídeo</span>}
        {naSacola > 0 && <span className="selo-sacola">{naSacola} na sacola</span>}
      </Link>
      <div className="card-texto">
        <Link href={`/produto/${p.id}`} className="card-nome">{p.nome}</Link>
        {subtitulo(p) && <div className="card-sub">{subtitulo(p)}</div>}
      </div>
      <div className="card-preco">
        <Etiqueta valor={p.preco} />
        <Restam n={p.disponivel} curto />
      </div>
      <div className="add-linha">
        <Quantidade valor={qtd} min={1} max={Math.max(1, livre)} onChange={setQtd} rotulo={`Quantidade de ${p.nome}`} />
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
    </article>
  );
}
