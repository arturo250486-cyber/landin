import { Cabecalho, Rodape } from '@/components/Cabecalho';
import { Vitrine } from '@/components/Vitrine';
import { IconeWhats } from '@/components/Icones';
import { Medalhao, MolduraFoto, Ornamento, IconeOuro } from '@/components/Marca';
import { produtosPublicos } from '@/lib/estoque';
import { LOJA, ATACADO_MINIMO, PEDIDO_MINIMO, TAXA_ENTREGA, brl, linkWhats } from '@/lib/regras';

export const dynamic = 'force-dynamic';

const CONFIANCA = [
  ['lojistas', 'Fornecedor de lojistas'],
  ['precos', 'Melhores preços'],
  ['variedade', 'Grande variedade'],
  ['qualidade', 'Alta qualidade'],
  ['honestidade', 'Responsabilidade e honestidade'],
  ['envio', 'Envio para todo o Brasil'],
  ['loja', 'Loja física no Brás'],
];

export default async function Inicio() {
  let produtos = [];
  try {
    produtos = await produtosPublicos();
  } catch (e) {
    console.error(e);
  }
  const comFoto = produtos.filter((p) => p.fotos.length && p.disponivel > 0).slice(0, 3);
  const classeFotos = comFoto.length === 1 ? ' uma' : comFoto.length === 2 ? ' duas' : '';

  return (
    <>
      <Cabecalho />
      <main>
        <section className="hero">
          <div className="wrap">
            <div className="hero-texto">
              <h1>Modas Escobar</h1>
              <span className="empresa">Confecções Escobar</span>
              <Ornamento />
              <p className="slogan">Seu fornecedor de confiança em moda feminina.</p>
              <span className="selo-atacado">Atacado e varejo</span>
              <ul className="lista-ouro">
                <li>Somos fornecedores de lojistas</li>
                <li>Melhores preços</li>
                <li>Grande variedade</li>
                <li>Alta qualidade</li>
                <li>Responsabilidade e honestidade</li>
                <li>Enviamos para todo o Brasil</li>
              </ul>
              <div className="botoes">
                <a
                  href={linkWhats('Oi, Anselmo! Vi o site da Modas Escobar e quero fazer um pedido.')}
                  className="btn btn-whats"
                  target="_blank"
                  rel="noreferrer"
                >
                  <IconeWhats /> Peça pelo WhatsApp
                </a>
                <a href="#estoque" className="btn btn-ouro-borda">Ver o estoque</a>
              </div>
            </div>
            {comFoto.length ? (
              <div className={`hero-fotos${classeFotos}`}>
                {comFoto.map((p) => (
                  <MolduraFoto key={p.id} src={p.fotos[0]} alt={p.nome} prioridade />
                ))}
              </div>
            ) : (
              <div className="hero-vazio">
                <Medalhao size={220} />
              </div>
            )}
          </div>
        </section>

        <section className="confianca" aria-label="Por que comprar com a gente">
          <div className="wrap">
            {CONFIANCA.map(([icone, texto]) => (
              <div key={icone}>
                <IconeOuro nome={icone} />
                {texto}
              </div>
            ))}
          </div>
        </section>

        <section id="atacado" className="regras-secao secao" style={{ scrollMarginTop: 20 }}>
          <div className="wrap">
            <div className="titulo-secao">
              <h2>Condições de compra</h2>
              <Ornamento />
            </div>
            <div className="regras">
              <div className="regra regra-simples">
                <span className="rotulo">Pedido mínimo</span>
                <span className="numero">{PEDIDO_MINIMO} peças</span>
                <span>Taxa de entrega: {brl(TAXA_ENTREGA)}</span>
              </div>
              <div className="regra regra-destaque">
                <span className="fita">Condição especial</span>
                <span className="rotulo">Atacado</span>
                <span className="numero">A partir de {ATACADO_MINIMO} peças</span>
                <span>Preço de atacado e entrega grátis</span>
              </div>
            </div>
            <p className="entrega-nota">
              Entregamos em ônibus, excursões e transportadoras do Brás e enviamos para todo o Brasil.
            </p>
          </div>
        </section>

        <div className="vitrine-fundo">
          <Vitrine iniciais={produtos} />
        </div>

        <section id="lojistas" className="regras-secao">
          <div className="wrap secao blocos">
            <div className="bloco bloco-claro">
              <span className="sobrelinha">Para lojistas</span>
              <h2>Abasteça sua loja com preço de atacado</h2>
              <p style={{ color: 'var(--cinza)' }}>
                Fornecemos para lojas de todo o Brasil. Você vê o que tem antes de pedir, compra a partir de {ATACADO_MINIMO}{' '}
                peças com entrega grátis e recebe pelo ônibus, excursão ou transportadora que preferir.
              </p>
            </div>
            <div id="revender" className="bloco bloco-vinho">
              <span className="sobrelinha">Para quem quer empreender</span>
              <h2>Comece a revender com {PEDIDO_MINIMO} peças</h2>
              <p style={{ color: 'var(--creme)' }}>
                Não precisa ter loja. Comece com um pedido pequeno, venda pelo WhatsApp e Instagram e reponha os modelos que
                mais saírem. A gente ajuda a escolher as primeiras peças.
              </p>
              <a
                href={linkWhats('Oi, Anselmo! Quero começar a revender. Pode me ajudar a escolher as primeiras peças?')}
                className="btn btn-ouro"
                style={{ alignSelf: 'flex-start' }}
                target="_blank"
                rel="noreferrer"
              >
                Quero começar
              </a>
            </div>
          </div>
        </section>

        <section className="wrap secao" style={{ paddingTop: 0 }}>
          <div className="titulo-secao">
            <h2>Como comprar</h2>
            <Ornamento />
          </div>
          <div className="passos">
            <div><b>1</b><strong>Escolha no estoque</strong><span>Fotos, vídeos e quantidades reais, atualizados o tempo todo.</span></div>
            <div><b>2</b><strong>Monte sua sacola</strong><span>Mínimo de {PEDIDO_MINIMO} peças. A partir de {ATACADO_MINIMO}, atacado com entrega grátis.</span></div>
            <div><b>3</b><strong>Receba o link de pagamento</strong><span>Pague por Pix ou cartão pelo Mercado Pago. As peças ficam reservadas para você.</span></div>
            <div><b>4</b><strong>Separamos e enviamos</strong><span>Pagamento confirmado, as peças saem do estoque e vão para o seu ônibus, excursão ou transportadora.</span></div>
          </div>
        </section>

        <section id="sobre" className="endereco-secao" style={{ scrollMarginTop: 20 }}>
          <div className="wrap secao">
            <div className="titulo-secao">
              <h2>Visite nossa loja no Brás</h2>
              <Ornamento />
            </div>
            <div className="endereco-grade">
              <div className="endereco-card">
                <IconeOuro nome="loja" size={40} />
                <span className="rua">Rua São Caetano, 959</span>
                <span className="box">1º andar — Box F07</span>
                <span className="bairro">{LOJA.bairro}</span>
                <a
                  className="btn btn-ouro-borda"
                  style={{ marginTop: 10 }}
                  href="https://www.google.com/maps/search/?api=1&query=Rua+S%C3%A3o+Caetano%2C+959%2C+Br%C3%A1s%2C+S%C3%A3o+Paulo+-+SP"
                  target="_blank"
                  rel="noreferrer"
                >
                  Ver no mapa
                </a>
              </div>
              <div className="bloco bloco-claro contatos">
                <div>
                  <strong>Quem atende você</strong>
                  {LOJA.representante}, representante da {LOJA.empresa}. Atendimento direto com quem conhece o estoque:
                  estoque real, preço claro e prazo cumprido.
                </div>
                <div>
                  <strong>Entregas</strong>
                  Ônibus, excursões e transportadoras da região do Brás, para todo o Brasil
                </div>
                <div>
                  <strong>WhatsApp</strong>
                  <a href={linkWhats()} style={{ color: 'var(--whats)', fontWeight: 700 }} target="_blank" rel="noreferrer">
                    {LOJA.whatsappTexto}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Rodape />
    </>
  );
}
