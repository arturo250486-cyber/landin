import { MAX_FOTOS } from '@/lib/video';
import { randomBytes } from 'node:crypto';
import { del } from '@vercel/blob';
import { exigirLogin } from '@/lib/auth';
import { lerEstoque, mudarEstoque, reservadoPor, visivelNoSite } from '@/lib/estoque';
import { ErroLoja, urlMidia } from '@/lib/dados';
import { categoriaPorNome, CATEGORIAS } from '@/lib/regras';
import { ok, erro } from '@/lib/api';

export const dynamic = 'force-dynamic';

function paraPainel(p, reservado) {
  return {
    ...p,
    reservado: reservado[p.id] || 0,
    livres: Math.max(0, p.estoque - (reservado[p.id] || 0)),
    noSite: visivelNoSite(p, reservado),
    fotosUrl: (p.fotos || []).map(urlMidia),
    videoUrl: urlMidia(p.video),
  };
}

export async function GET(request) {
  try {
    await exigirLogin(request);
    const doc = await lerEstoque();
    const reservado = reservadoPor(doc);
    const produtos = doc.produtos
      .map((p) => paraPainel(p, reservado))
      .sort((a, b) => b.criadoEm - a.criadoEm);
    return ok({ produtos, categorias: CATEGORIAS }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return erro(e);
  }
}

function numero(v, campo) {
  const n = Number(String(v).replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) throw new ErroLoja(`Valor inválido em ${campo}.`);
  return n;
}

function midiaValida(caminho) {
  if (typeof caminho !== 'string') return '';
  if (caminho.startsWith('midia/')) return caminho;
  if (/^\/fotos\/[a-f0-9]{32}\.jpg$/.test(caminho)) return caminho;
  return '';
}

// Cria ou atualiza uma peça. Para estoque, aceita "estoque" (valor final) ou "somar" (entrada/saída).
export async function POST(request) {
  try {
    await exigirLogin(request);
    const d = await request.json();
    let salvo;
    const removidas = [];
    await mudarEstoque((doc) => {
      let p = d.id ? doc.produtos.find((x) => x.id === d.id) : null;
      if (d.id && !p) throw new ErroLoja('Peça não encontrada.', 404);
      if (!p) {
        if (!String(d.nome || '').trim()) throw new ErroLoja('Dê um nome para a peça.');
        p = {
          id: randomBytes(10).toString('hex'),
          nome: '',
          descricao: '',
          variacao: '',
          categoria: '',
          preco: 0,
          estoque: 0,
          fotos: [],
          video: '',
          ativo: true,
          criadoEm: Date.now(),
        };
        doc.produtos.push(p);
      }
      if (d.nome !== undefined) p.nome = String(d.nome).trim().slice(0, 120);
      if (d.descricao !== undefined) p.descricao = String(d.descricao).trim().slice(0, 500);
      if (d.variacao !== undefined) p.variacao = String(d.variacao).trim().slice(0, 120);
      if (d.categoria !== undefined) p.categoria = CATEGORIAS.includes(d.categoria) ? d.categoria : categoriaPorNome(p.nome);
      if (!p.categoria) p.categoria = categoriaPorNome(p.nome);
      if (d.preco !== undefined) p.preco = Math.round(numero(d.preco, 'preço') * 100) / 100;
      if (d.custo !== undefined && d.custo !== '') p.custo = Math.round(numero(d.custo, 'custo') * 100) / 100;
      if (d.estoque !== undefined) p.estoque = Math.floor(numero(d.estoque, 'estoque'));
      if (d.somar !== undefined) {
        const s = Math.trunc(Number(d.somar));
        if (!Number.isFinite(s)) throw new ErroLoja('Quantidade inválida.');
        p.estoque = Math.max(0, p.estoque + s);
        if (s > 0) p.reposicoes = [...(p.reposicoes || []), { em: Date.now(), qtd: s }];
      }
      if (d.ativo !== undefined) p.ativo = Boolean(d.ativo);
      if (Array.isArray(d.fotos)) {
        const novas = d.fotos.map(midiaValida).filter(Boolean).slice(0, MAX_FOTOS);
        removidas.push(...(p.fotos || []).filter((f) => !novas.includes(f)));
        p.fotos = novas;
      }
      if (d.video !== undefined) {
        const novo = midiaValida(d.video);
        if (p.video && p.video !== novo) removidas.push(p.video);
        p.video = novo;
      }
      salvo = p;
      return doc;
    });
    const apagar = removidas.filter((c) => c.startsWith("midia/"));
    if (apagar.length) del(apagar).catch(() => {});
    const doc = await lerEstoque();
    return ok({ produto: paraPainel(salvo, reservadoPor(doc)) });
  } catch (e) {
    return erro(e);
  }
}

export async function DELETE(request) {
  try {
    await exigirLogin(request);
    const { id } = await request.json();
    let midia = [];
    await mudarEstoque((doc) => {
      const p = doc.produtos.find((x) => x.id === id);
      if (!p) throw new ErroLoja('Peça não encontrada.', 404);
      if (reservadoPor(doc)[id]) throw new ErroLoja('Esta peça está reservada num pedido. Esconda em vez de apagar.', 409);
      midia = [...(p.fotos || []), p.video].filter(Boolean);
      doc.produtos = doc.produtos.filter((x) => x.id !== id);
      return doc;
    });
    midia = midia.filter((c) => c.startsWith("midia/"));
    if (midia.length) del(midia).catch(() => {});
    return ok({ apagado: true });
  } catch (e) {
    return erro(e);
  }
}
