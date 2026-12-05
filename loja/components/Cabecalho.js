'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSacola } from './Sacola';
import { IconeBusca, IconeSacola, IconeWhats } from './Icones';
import { Fita } from './Fita';
import { LOJA, CATEGORIAS, ATACADO_MINIMO, PEDIDO_MINIMO, linkWhats } from '@/lib/regras';

export function Cabecalho() {
  const s = useSacola();
  const caminho = usePathname();
  const router = useRouter();
  const irParaVitrine = () => {
    if (caminho !== '/') router.push('/#estoque');
    else document.getElementById('estoque')?.scrollIntoView({ behavior: 'smooth' });
  };
  const categoriasComPecas = CATEGORIAS.filter((c) => !s.produtos || s.produtos.some((p) => p.categoria === c && p.disponivel > 0));

  return (
    <>
      <div className="faixa-topo">
        Pedido mínimo de {PEDIDO_MINIMO} peças. A partir de {ATACADO_MINIMO}, preço de atacado e <strong>entrega grátis</strong> para todo o Brasil.
      </div>
      <div className="banner">
        <Link href="/" aria-label="Modas Escobar – página inicial">
          <img
            src="/cabecalho.jpg"
            srcSet="/cabecalho-1200.jpg 1200w, /cabecalho.jpg 2400w"
            sizes="100vw"
            alt="Modas Escobar – Moda feminina"
            width="2400"
            height="391"
          />
        </Link>
        <nav className="banner-links" aria-label="Menu">
          <Link href="/" style={{ left: '81%', width: '3.6%' }}>Início</Link>
          <Link href="/#estoque" style={{ left: '84.8%', width: '4.4%' }}>Coleções</Link>
          <Link href="/#sobre" style={{ left: '89.6%', width: '3.4%' }}>Sobre</Link>
          <Link href="/#contato" style={{ left: '93.4%', width: '4.2%' }}>Contato</Link>
        </nav>
      </div>
      <header className="cabecalho">
        <div className="wrap">
          <div className="cab-linha">
            <label className="busca">
              <IconeBusca />
              <input
                type="search"
                placeholder="Busque vestidos, conjuntos, croped…"
                aria-label="Buscar no estoque"
                value={s.busca}
                onChange={(e) => s.setBusca(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && irParaVitrine()}
              />
            </label>
            <div className="cab-acoes">
              <a className="link-whats" href={linkWhats('Oi, Anselmo! Vim pelo site da Modas Escobar.')} target="_blank" rel="noreferrer">
                <IconeWhats /> {LOJA.whatsappTexto}
              </a>
              <button className="btn btn-vinho botao-sacola" onClick={s.abrir}>
                <IconeSacola /> Sacola <span className="contador">{s.totais.pecas}</span>
              </button>
            </div>
          </div>
          <div className="cab-linha2">
          <nav className="cats" aria-label="Categorias">
            <button className={!s.categoria ? 'ativa' : ''} onClick={() => { s.setCategoria(''); irParaVitrine(); }}>
              Tudo
            </button>
            {categoriasComPecas.map((c) => (
              <button key={c} className={s.categoria === c ? 'ativa' : ''} onClick={() => { s.setCategoria(c); irParaVitrine(); }}>
                {c}
              </button>
            ))}
          </nav>
          <BarraSacola />
          </div>
        </div>
      </header>
    </>
  );
}

// Fita da sacola: no computador fica no cabeçalho; no celular, presa embaixo da tela com o botão da sacola.
function BarraSacola() {
  const s = useSacola();
  return (
    <div className="barra-sacola">
      <div className="barra-linha">
        <button className="barra-fita" onClick={s.abrir} aria-label="Abrir a sacola">
          <Fita pecas={s.totais.pecas} />
        </button>
        <button className="btn btn-vinho barra-botao" onClick={s.abrir}>
          <IconeSacola /> <span className="contador">{s.totais.pecas}</span>
          <span className="sr">peças na sacola</span>
        </button>
      </div>
    </div>
  );
}

export function Rodape() {
  return (
    <footer className="rodape" id="contato">
      <div className="wrap">
        <div className="rodape-marca">
          <img src="/logo.svg" alt="" width="48" height="48" />
          <div>
            <strong>Modas Escobar</strong>
            <span>{LOJA.empresa}, CNPJ {LOJA.cnpj}</span>
          </div>
        </div>
        <div>
          {LOJA.endereco}
          <br />
          {LOJA.bairro}
        </div>
        <div>
          WhatsApp <a href={linkWhats()}>{LOJA.whatsappTexto}</a>
          <br />
          Entregas em ônibus, excursões e transportadoras
        </div>
      </div>
    </footer>
  );
}
