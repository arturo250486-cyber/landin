# Loja Modas Escobar

Site de vendas da Confecções Escobar com estoque ao vivo, sacola, link de pagamento do Mercado Pago e painel do vendedor.

- Vitrine: `/` (as quantidades se atualizam sozinhas a cada 15 segundos)
- Sacola e fechamento: `/sacola` (mínimo 10 peças; a partir de 50, entrega grátis; abaixo disso, R$ 30)
- Pedido: `/pedido/<código>` (mostra o link de pagamento e muda sozinho quando o pagamento é aprovado)
- Painel do vendedor: `/painel` (estoque, fotos e vídeos, pedidos, venda no WhatsApp, Mercado Pago)

## Como funciona o estoque

- Ao fechar o pedido, as peças ficam **reservadas** por 1 hora (24 horas quando o link é gerado no painel). Ninguém mais consegue comprar essas peças nesse tempo.
- Quando o Mercado Pago aprova o pagamento, o aviso chega em `/api/mercadopago/webhook` e as peças **saem do estoque** na hora.
- Se o prazo passar sem pagamento, as peças voltam a ficar disponíveis sozinhas.

## Onde ficam os dados

Tudo fica no Vercel Blob privado do projeto (`BLOB_READ_WRITE_TOKEN`): `dados/estoque.json`, `dados/pedidos/*.json`, a senha do painel (só o hash) e o token do Mercado Pago. Fotos e vídeos ficam em `midia/`.

O estoque inicial veio do Bull-Stok em 04/12/2026 (`lib/seed.json`): só as 13 peças com foto e com peças restando; as do histórico de vendidas ficaram de fora. As regras e os contatos estão em `lib/regras.js`.
