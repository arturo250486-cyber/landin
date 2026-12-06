'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSacola } from './Sacola';
import { IconeBusca, IconeSacola, IconeWhats } from './Icones';
import { Logomarca, IconeOuro } from './Marca';
import { LOJA, CATEGORIAS, ATACADO_MINIMO, PEDIDO_MINIMO, linkWhats } from '@/lib/regras';

const MSG_WHATS = 'Oi, Anselmo! Vim pelo site da Modas Escobar.';

export function Cabecalho() {
  const s = useSacola();
  const caminho = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const irParaVitrine = () => {
    if (caminho !== '/') router.push('/#estoque');
    else document.getElementById('estoque')?.scrollIntoView({ behavior: 'smooth' });
  };
  const categoriasComPecas = CATEGORIAS.filter((c) => !s.produtos || s.produtos.some((p) => p.categoria === c && p.disponivel > 0));
  const fechaMenu = () => setMenu(false);

  return (
    <>
      <div className="faixa-topo">
        <div className="wrap">
          <span>
            <IconeOuro nome="loja" size={15} />
            {LOJA.endereco} · {LOJA.bairro}
          </span>
          <span>
            <IconeOuro nome="envio" size={16} />
            <span>
              Enviamos para <strong>todo o Brasil</strong>
              <span className="so-pc"> · Pedido mínimo {PEDIDO_MINIMO} peças · Atacado a partir de {ATACADO_MINIMO}</span>
            </span>
          </span>
        </div>
      </div>
      <header className="cabecalho">
        <div className="wrap" style={{ position: 'relative' }}>
          <div className="cab-linha">
            <Link href="/" className="logo" aria-label="Modas Escobar – página inicial">
              <Logomarca size={54} />
            </Link>
            <nav className={`menu${menu ? ' aberto' : ''}`} aria-label="Menu">
              <Link href="/" onClick={fechaMenu}>Início</Link>
              <Link href="/#estoque" onClick={fechaMenu}>Coleções</Link>
              <Link href="/#atacado" onClick={fechaMenu}>Atacado</Link>
              <Link href="/#sobre" onClick={fechaMenu}>Loja no Brás</Link>
              <Link href="/#contato" onClick={fechaMenu}>Contato</Link>
            </nav>
            <div className="cab-acoes">
              <a className="btn btn-whats link-whats" href={linkWhats(MSG_WHATS)} target="_blank" rel="noreferrer">
                <IconeWhats /> WhatsApp
              </a>
              <button className="btn btn-ouro btn-sacola" onClick={s.abrir}>
                <IconeSacola /> Sacola ({s.totais.pecas})
              </button>
              <button className="btn-menu" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Abrir o menu">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  {menu ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
                </svg>
              </button>
            </div>
          </div>
          <div className="cab-linha2">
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
    <>
      <footer className="rodape" id="contato">
        <div className="wrap">
          <div>
            <Logomarca size={52} />
            <p style={{ margin: '16px 0 0' }}>
              Moda feminina no atacado e varejo, direto do Brás para lojistas e revendedoras de todo o Brasil.
            </p>
          </div>
          <div>
            <h3>Loja física</h3>
            {LOJA.endereco}
            <br />
            {LOJA.bairro}
            <br />
            Entregas em ônibus, excursões e transportadoras
          </div>
          <div>
            <h3>Atendimento</h3>
            WhatsApp: <a href={linkWhats()} target="_blank" rel="noreferrer">{LOJA.whatsappTexto}</a>
            <br />
            {LOJA.representante}
            <br />
            Pagamento por Pix ou cartão (Mercado Pago)
          </div>
          <div className="rodape-fim">
            {LOJA.empresa} · CNPJ {LOJA.cnpj}
          </div>
        </div>
      </footer>
      <BarraFixa />
    </>
  );
}

// No celular: WhatsApp e sacola sempre à mão, presos embaixo da tela.
function BarraFixa() {
  const s = useSacola();
  return (
    <div className="barra-fixa">
      <a className="btn btn-whats" href={linkWhats(MSG_WHATS)} target="_blank" rel="noreferrer">
        <IconeWhats /> Peça pelo WhatsApp
      </a>
      <button className="btn btn-ouro" onClick={s.abrir} style={{ flex: '0 0 auto' }}>
        <IconeSacola /> {s.totais.pecas}
      </button>
    </div>
  );
}
