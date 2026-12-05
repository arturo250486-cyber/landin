import { Cabecalho, Rodape } from '@/components/Cabecalho';
import { Vitrine } from '@/components/Vitrine';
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
  const comFoto = produtos.filter((p) => p.fotos.length && p.disponivel > 0).slice(0, 2);

  return (
    <>
      <Cabecalho />
      <main>
        <div className="wrap">
          <section className="hero">
            <div className="hero-texto">
              <span className="sobrelinha">Direto do Brás para a sua loja</span>
              <h1>Moda feminina no atacado, com estoque ao vivo</h1>
              <p>
                Veja fotos, vídeos e quantidades reais de cada peça, monte sua sacola e receba o link de pagamento. Para
                lojistas e para quem quer começar a revender.
              </p>
              <div className="botoes">
                <a href="#estoque" className="btn btn-preto">Ver estoque agora</a>
                <a href="#revender" className="btn btn-borda">Quero revender</a>
              </div>
            </div>
            <div className="hero-fotos">
              {comFoto.length ? (
                comFoto.map((p) => <img key={p.id} src={p.fotos[0]} alt={p.nome} style={comFoto.length === 1 ? { width: '100%' } : undefined} />)
              ) : (
                <div className="vazio">
                  <img src="/logo.svg" alt="Logomarca Modas Escobar" />
                </div>
              )}
            </div>
          </section>

          <div className="regras">
            <div>
              <strong>Pedido mínimo: {PEDIDO_MINIMO} peças</strong>
              <span>Abaixo de {ATACADO_MINIMO} peças, taxa de entrega de {brl(TAXA_ENTREGA)}</span>
            </div>
            <div>
              <strong>A partir de {ATACADO_MINIMO} peças</strong>
              <span>Preço de atacado e entrega grátis</span>
            </div>
            <div>
              <strong>Entrega no Brás</strong>
              <span>Ônibus, excursões e transportadoras da região</span>
            </div>
          </div>
        </div>

        <Vitrine iniciais={produtos} />

        <section id="lojistas" style={{ background: 'var(--fundo-cinza)' }}>
          <div className="wrap secao blocos">
            <div className="bloco" style={{ background: '#fff' }}>
              <span className="sobrelinha">Para lojistas</span>
              <h2>Abasteça sua loja com preço de atacado</h2>
              <p style={{ color: '#444' }}>
                Fornecemos para lojas de todo o Brasil. Você vê o que tem antes de pedir, compra a partir de {ATACADO_MINIMO}{' '}
                peças com entrega grátis e recebe pelo ônibus, excursão ou transportadora que preferir.
              </p>
            </div>
            <div id="revender" className="bloco" style={{ background: 'var(--tinta)', color: '#fff' }}>
              <span className="sobrelinha" style={{ color: '#F2B8D0' }}>Para quem quer empreender</span>
              <h2>Comece a revender com {PEDIDO_MINIMO} peças</h2>
              <p style={{ color: '#ddd' }}>
                Não precisa ter loja. Comece com um pedido pequeno, venda pelo WhatsApp e Instagram e reponha os modelos que
                mais saírem. A gente ajuda a escolher as primeiras peças.
              </p>
              <a
                href={linkWhats('Oi, Anselmo! Quero começar a revender. Pode me ajudar a escolher as primeiras peças?')}
                className="btn"
                style={{ background: '#fff', color: '#111', alignSelf: 'flex-start' }}
                target="_blank"
                rel="noreferrer"
              >
                Quero começar
              </a>
            </div>
          </div>
        </section>

        <section className="wrap secao">
          <h2 style={{ marginBottom: 28 }}>Como comprar</h2>
          <div className="passos">
            <div><b>1</b><strong>Escolha no estoque</strong><span>Fotos, vídeos e quantidades reais, atualizados o tempo todo.</span></div>
            <div><b>2</b><strong>Monte sua sacola</strong><span>Mínimo de {PEDIDO_MINIMO} peças. A partir de {ATACADO_MINIMO}, atacado com entrega grátis.</span></div>
            <div><b>3</b><strong>Receba o link de pagamento</strong><span>Pague por Pix ou cartão pelo Mercado Pago. As peças ficam reservadas para você.</span></div>
            <div><b>4</b><strong>Separamos e enviamos</strong><span>Pagamento confirmado, as peças saem do estoque e vão para o seu ônibus, excursão ou transportadora.</span></div>
          </div>
        </section>

        <section id="sobre" style={{ background: 'var(--rosa)', scrollMarginTop: 130 }}>
          <div className="wrap secao blocos">
            <div className="bloco" style={{ padding: 0 }}>
              <span className="sobrelinha">Quem atende você</span>
              <h2>{LOJA.representante}</h2>
              <span style={{ fontWeight: 600, color: '#555' }}>Representante da {LOJA.empresa}</span>
              <p style={{ color: '#444' }}>
                Atendimento direto com quem conhece o estoque. Estoque real, preço claro e prazo cumprido, para lojistas e
                revendedoras de todo o Brasil.
              </p>
            </div>
            <div className="bloco" style={{ background: '#fff', gap: 16, lineHeight: 1.6 }}>
              <div><strong style={{ display: 'block' }}>Endereço</strong>{LOJA.endereco}<br />{LOJA.bairro}</div>
              <div><strong style={{ display: 'block' }}>Entregas</strong>Ônibus, excursões e transportadoras da região do Brás, para todo o Brasil</div>
              <div>
                <strong style={{ display: 'block' }}>WhatsApp</strong>
                <a href={linkWhats()} style={{ color: 'var(--vinho)', fontWeight: 600 }}>{LOJA.whatsappTexto}</a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Rodape />
    </>
  );
}
