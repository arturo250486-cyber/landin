'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSacola } from './Sacola';
import { IconeBusca, IconeSacola, IconeWhats } from './Icones';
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
        Atacado a partir de {ATACADO_MINIMO} peças com <strong>entrega grátis</strong> · Pedido mínimo {PEDIDO_MINIMO} peças · Enviamos para todo o Brasil
      </div>
      <header className="cabecalho">
        <div className="wrap">
          <div className="cab-linha">
            <Link href="/" className="logo">
              <img src="/logo.svg" alt="" />
              <span>
                <strong>Modas Escobar</strong>
                <small>Confecções Escobar · Brás SP</small>
              </span>
            </Link>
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
              <button className="btn btn-vinho" onClick={s.abrir}>
                <IconeSacola /> Sacola ({s.totais.pecas})
              </button>
            </div>
          </div>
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
        </div>
      </header>
    </>
  );
}

export function Rodape() {
  return (
    <footer className="rodape">
      <div className="wrap">
        <div>
          <strong>Modas Escobar</strong>
          <br />
          {LOJA.empresa} · CNPJ {LOJA.cnpj}
        </div>
        <div>
          {LOJA.endereco} · {LOJA.bairro}
          <br />
          WhatsApp <a href={linkWhats()} style={{ color: '#fff' }}>{LOJA.whatsappTexto}</a>
        </div>
      </div>
    </footer>
  );
}
