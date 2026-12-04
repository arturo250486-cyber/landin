// Regras da loja e dados de contato. Mude aqui para mudar no site inteiro.
export const PEDIDO_MINIMO = 10; // peças
export const ATACADO_MINIMO = 50; // a partir daqui: preço de atacado e entrega grátis
export const TAXA_ENTREGA = 30; // R$ para pedidos abaixo de ATACADO_MINIMO
export const RESERVA_SITE_MIN = 60; // minutos que as peças ficam reservadas esperando o pagamento
export const RESERVA_PAINEL_HORAS = 24; // link de pagamento gerado no painel

export const LOJA = {
  nome: 'Modas Escobar',
  empresa: 'Confecções Escobar',
  representante: 'Anselmo Escobar',
  cnpj: '51.756.296/0001-06',
  endereco: 'Rua São Caetano, 959, 1º andar, Box F07',
  bairro: 'Brás, São Paulo – SP',
  whatsapp: '5511946414500',
  whatsappTexto: '(11) 94641-4500',
};

export const FORMAS_ENTREGA = ['Ônibus', 'Excursão', 'Transportadora'];

export const CATEGORIAS = [
  'Vestidos',
  'Conjuntos',
  'Macacões e macaquinhos',
  'Croped',
  'Blusas e camisas',
  'Shorts',
  'Calças',
  'Saias',
  'Outros',
];

export function categoriaPorNome(nome = '') {
  const n = nome
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  if (n.includes('conjunto')) return 'Conjuntos';
  if (n.includes('macac') || n.includes('macaq')) return 'Macacões e macaquinhos';
  if (n.includes('vestido')) return 'Vestidos';
  if (n.includes('croped') || n.includes('cropped')) return 'Croped';
  if (n.includes('blusa') || n.includes('camisa') || n.includes('regata')) return 'Blusas e camisas';
  if (n.includes('short')) return 'Shorts';
  if (n.includes('calca')) return 'Calças';
  if (n.includes('saia')) return 'Saias';
  return 'Outros';
}

export function calcularTotais(itens) {
  const pecas = itens.reduce((s, i) => s + i.qtd, 0);
  const subtotal = arred(itens.reduce((s, i) => s + i.qtd * i.preco, 0));
  const frete = pecas === 0 || pecas >= ATACADO_MINIMO ? 0 : TAXA_ENTREGA;
  return { pecas, subtotal, frete, total: arred(subtotal + frete) };
}

export function mensagemRegra(pecas) {
  if (pecas < PEDIDO_MINIMO) return `Faltam ${PEDIDO_MINIMO - pecas} peças para o pedido mínimo (${PEDIDO_MINIMO}).`;
  if (pecas < ATACADO_MINIMO)
    return `Faltam ${ATACADO_MINIMO - pecas} peças para atacado com entrega grátis. Até lá, entrega de ${brl(TAXA_ENTREGA)}.`;
  return 'Preço de atacado e entrega grátis!';
}

export function arred(v) {
  return Math.round(v * 100) / 100;
}

export function brl(v) {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function linkWhats(texto) {
  return `https://wa.me/${LOJA.whatsapp}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
}

export function subtitulo(p) {
  const v = p.variacao && !/^lote\b/i.test(p.variacao) ? p.variacao : '';
  return [p.descricao, v].filter(Boolean).join(' · ');
}

export const STATUS = {
  aguardando: 'Aguardando pagamento',
  pago: 'Pago',
  separado: 'Separado',
  enviado: 'Enviado',
  cancelado: 'Cancelado',
  expirado: 'Reserva expirada',
};
