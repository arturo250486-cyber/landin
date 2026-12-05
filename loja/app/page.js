import { Cabecalho, Rodape } from '@/components/Cabecalho';
import { Vitrine } from '@/components/Vitrine';
import { ReguaRegras } from '@/components/Fita';
import { produtosPublicos } from '@/lib/estoque';
import { LOJA, ATACADO_MINIMO, PEDIDO_MINIMO, TAXA_ENTREGA, brl, linkWhats } from '@/lib/regras';

export const dynamic = 'force-dynamic';

export default async function Inicio() {
  let produtos = [];
  try {
    produtos = await produtosPublicos();
  } catch (e) {
    console.error(e);
  }

  // O número do box vira a placa da seção "Sobre" (ex.: "Box F07").
  const box = LOJA.endereco.match(/box\s*\S+$/i)?.[0] || '';

  return (
    <>
      <Cabecalho />
      <main>
        <section className="abertura wrap">
          <div className="abertura-texto">
            <h1>Moda feminina no atacado, direto do Brás</h1>
            <p>
              Fotos, vídeos e a quantidade real de cada peça. Monte sua sacola, receba o link de pagamento e a gente
              despacha no seu ônibus, excursão ou transportadora.
            </p>
            <div className="botoes">
              <a href="#estoque" className="btn btn-vinho">Ver o estoque</a>
              <a href="#revender" className="btn btn-borda">Quero começar a revender</a>
            </div>
          </div>
          <ReguaRegras taxa={`de ${brl(TAXA_ENTREGA)}`} />
        </section>

        <Vitrine iniciais={produtos} />

        <section id="lojistas" className="publicos">
          <div className="wrap publicos-grade">
            <div className="publico publico-loja">
              <h2>Para lojistas</h2>
              <p>
                Fornecemos para lojas de todo o Brasil. Você vê o que tem antes de pedir, compra a partir de {ATACADO_MINIMO}{' '}
                peças com entrega grátis e recebe pelo ônibus, excursão ou transportadora que preferir.
              </p>
              <a href="#estoque" className="btn btn-borda">Abastecer minha loja</a>
            </div>
            <div id="revender" className="publico publico-revenda">
              <h2>Para quem quer revender</h2>
              <p>
                Não precisa ter loja. Comece com {PEDIDO_MINIMO} peças, venda pelo WhatsApp e pelo Instagram e reponha os
                modelos que mais saírem. A gente ajuda a escolher as primeiras peças.
              </p>
              <a
                href={linkWhats('Oi, Anselmo! Quero começar a revender. Pode me ajudar a escolher as primeiras peças?')}
                className="btn btn-claro"
                target="_blank"
                rel="noreferrer"
              >
                Pedir ajuda no WhatsApp
              </a>
            </div>
          </div>
        </section>

        <section className="wrap secao">
          <h2 className="titulo-secao">Como comprar</h2>
          <ol className="passos">
            <li><strong>Escolha no estoque</strong><span>Fotos, vídeos e quantidades reais, atualizados o tempo todo.</span></li>
            <li><strong>Monte sua sacola</strong><span>Mínimo de {PEDIDO_MINIMO} peças. A partir de {ATACADO_MINIMO}, atacado com entrega grátis.</span></li>
            <li><strong>Receba o link de pagamento</strong><span>Pague por Pix ou cartão pelo Mercado Pago. As peças ficam reservadas para você.</span></li>
            <li><strong>Separamos e enviamos</strong><span>Pagamento confirmado, as peças saem do estoque e vão para o seu ônibus, excursão ou transportadora.</span></li>
          </ol>
        </section>

        <section id="sobre" className="sobre">
          <div className="wrap sobre-grade">
            <div className="sobre-texto">
              <h2 className="titulo-secao">{LOJA.representante}</h2>
              <p className="sobre-cargo">Representante da {LOJA.empresa}</p>
              <p>
                Atendimento direto com quem conhece o estoque. Estoque real, preço claro e prazo cumprido, para lojistas e
                revendedoras de todo o Brasil.
              </p>
              <a href={linkWhats()} className="btn btn-vinho" target="_blank" rel="noreferrer">
                Falar no WhatsApp {LOJA.whatsappTexto}
              </a>
            </div>
            <address className="placa">
              {box && <span className="placa-box">{box}</span>}
              <span>{box ? LOJA.endereco.replace(`, ${box}`, '') : LOJA.endereco}</span>
              <span>{LOJA.bairro}</span>
            </address>
          </div>
        </section>
      </main>
      <Rodape />
    </>
  );
}
