'use client';
// Romaneio em PDF no mesmo formato do Bull-Stok: faixa vinho, bloco rosa, tabela, status e assinatura.
import { total, dia, sepd } from './comum';

const PIX = { chave: '11 946414500', nome: 'Anselmo Arturo' };

function brlPdf(v) {
  return 'R$ ' + (Number(v) || 0).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export async function gerarRomaneio({ cliente, itens, falta, comPix }) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = 595.28;
  const H = 841.89;
  const m = 40;
  const vinho = [163, 33, 95];
  const rosa = [251, 233, 241];
  const cinza = [102, 102, 102];

  const cabecalho = () => {
    doc.setFillColor(...vinho);
    doc.rect(0, 0, W, 80, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(26);
    doc.text('Bull-Stok', m, 50);
    doc.setFontSize(22);
    doc.text('ROMANEIO', W - m, 50, { align: 'right' });
  };
  cabecalho();

  // Bloco rosa: cliente, data do pedido, emissão
  let y = 100;
  doc.setFillColor(...rosa);
  doc.roundedRect(m, y, W - 2 * m, 60, 6, 6, 'F');
  const cw = (W - 2 * m) / 3;
  const datas = itens.map((v) => v.criadoEm || 0).filter(Boolean);
  const campos = [
    ['Cliente', cliente],
    ['Data do pedido', datas.length ? dia(Math.min(...datas)) : '-'],
    ['Emissão', dia(Date.now())],
  ];
  campos.forEach(([lab, val], i) => {
    const x = m + 14 + i * cw;
    doc.setTextColor(...cinza);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(lab.toUpperCase(), x, y + 22);
    doc.setTextColor(...vinho);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(String(val).slice(0, 30), x, y + 42);
  });

  // Tabela
  y += 90;
  const xq = m + 8;
  const xp = m + 60;
  const xd = m + 220;
  const xu = W - m - 110;
  const xs = W - m - 8;
  const cabTabela = () => {
    doc.setFillColor(...vinho);
    doc.rect(m, y - 16, W - 2 * m, 24, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Qtd', xq, y);
    doc.text('Produto', xp, y);
    doc.text('Descrição', xd, y);
    doc.text('Preço unit.', xu, y, { align: 'right' });
    doc.text('Subtotal', xs, y, { align: 'right' });
    y += 24;
  };
  cabTabela();
  let tp = 0;
  let tv = 0;
  for (const v of itens) {
    if (y > H - 220) {
      doc.addPage();
      cabecalho();
      y = 110;
      cabTabela();
    }
    const nome = doc.splitTextToSize(v.produtoNome || '', xd - xp - 8)[0];
    const desc = doc.splitTextToSize(v.obs || '', xu - 60 - xd)[0] || '';
    doc.setTextColor(30, 30, 30);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.text(String(v.qtd), xq, y);
    doc.text(nome, xp, y);
    doc.text(desc, xd, y);
    doc.text(brlPdf(v.preco), xu, y, { align: 'right' });
    doc.text(brlPdf(total(v)), xs, y, { align: 'right' });
    doc.setDrawColor(227, 195, 210);
    doc.setLineWidth(0.5);
    doc.line(m, y + 8, W - m, y + 8);
    y += 24;
    tp += Number(v.qtd) || 0;
    tv += total(v);
  }
  // Linha do total
  doc.setFillColor(...rosa);
  doc.rect(m, y - 14, W - 2 * m, 28, 'F');
  doc.setTextColor(...vinho);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`${tp} peças`, xq, y + 4);
  doc.text('TOTAL', xu, y + 4, { align: 'right' });
  doc.text(brlPdf(tv), xs, y + 4, { align: 'right' });

  // Status
  y += 40;
  if (y > H - 190) {
    doc.addPage();
    cabecalho();
    y = 110;
  }
  const todosPagos = itens.every((v) => v.pago);
  const status = [
    ['Pagamento', todosPagos ? 'Pago' : falta > 0 ? `Falta ${brlPdf(falta)}` : 'A confirmar'],
    ['Separação', itens.every(sepd) ? 'Concluída' : 'Pendente'],
    ['Entrega', itens.every((v) => v.entregue) ? 'Entregue' : 'Pendente'],
  ];
  const altura = comPix ? 86 : 60;
  doc.setDrawColor(...vinho);
  doc.setLineWidth(1);
  doc.roundedRect(m, y, W - 2 * m, altura, 6, 6, 'S');
  status.forEach(([lab, val], i) => {
    const x = m + 14 + i * cw;
    doc.setTextColor(...cinza);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(lab.toUpperCase(), x, y + 20);
    doc.setTextColor(...vinho);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(val, x, y + 42);
  });
  if (comPix) {
    doc.setTextColor(30, 30, 30);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Chave Pix (celular): ${PIX.chave}`, m + 14, y + 64);
    doc.text(PIX.nome, m + 14, y + 78);
  }

  // Conferência e recebimento
  y += altura + 40;
  doc.setTextColor(...vinho);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Conferência e recebimento', m, y);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text('Declaro que recebi as peças relacionadas neste romaneio, conferidas e em perfeito estado.', m, y + 22);
  y += 80;
  doc.setLineWidth(0.8);
  doc.setDrawColor(0, 0, 0);
  doc.line(m, y, m + 280, y);
  doc.line(W - m - 170, y, W - m, y);
  doc.setFontSize(9);
  doc.setTextColor(...cinza);
  doc.text('Assinatura da cliente', m, y + 14);
  doc.text('Data do recebimento', W - m - 170, y + 14);

  const nomeArq = `Romaneio ${cliente} ${dia(Date.now()).replace(/\//g, '-')}.pdf`.replace(/[^\p{L}\p{N} ._-]/gu, '');
  doc.save(nomeArq);
}
