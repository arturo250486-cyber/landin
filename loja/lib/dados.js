// Guarda os dados da loja (estoque, pedidos, senha) como arquivos JSON privados no Vercel Blob.
// Cada gravação usa a "etag" do arquivo: se outra pessoa gravou no meio, a gravação é refeita.
import { get, put, list, BlobPreconditionFailedError } from '@vercel/blob';

export class ErroLoja extends Error {
  constructor(mensagem, status = 400) {
    super(mensagem);
    this.status = status;
  }
}

export async function lerJSON(caminho) {
  const res = await get(caminho, { access: 'private', useCache: false });
  if (!res || res.statusCode !== 200) return null;
  const texto = await new Response(res.stream).text();
  return { data: JSON.parse(texto), etag: res.blob.etag };
}

export async function gravarJSON(caminho, data, etag) {
  const opcoes = {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    cacheControlMaxAge: 60,
  };
  if (etag) {
    opcoes.allowOverwrite = true;
    opcoes.ifMatch = etag;
  }
  return put(caminho, JSON.stringify(data), opcoes);
}

// Lê, aplica a mudança e grava, repetindo se alguém gravou no meio.
export async function mudarJSON(caminho, inicial, mudar) {
  for (let tentativa = 0; tentativa < 8; tentativa++) {
    const atual = await lerJSON(caminho);
    const base = atual ? atual.data : inicial();
    const novo = await mudar(base);
    if (novo === undefined) return base; // nada a gravar
    try {
      await gravarJSON(caminho, novo, atual?.etag);
      return novo;
    } catch (e) {
      const conflito =
        e instanceof BlobPreconditionFailedError || /exist|precondition/i.test(String(e?.message || ''));
      if (!conflito) throw e;
      await new Promise((r) => setTimeout(r, 80 + Math.random() * 220));
    }
  }
  throw new ErroLoja('O sistema está ocupado. Tente de novo em alguns segundos.', 503);
}

export async function listarCaminhos(prefixo) {
  const caminhos = [];
  let cursor;
  do {
    const r = await list({ prefix: prefixo, cursor, limit: 1000 });
    for (const b of r.blobs) caminhos.push({ pathname: b.pathname, uploadedAt: b.uploadedAt });
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return caminhos;
}

export function urlMidia(pathname) {
  if (pathname && pathname.startsWith('/fotos/')) return pathname; // fotos que vieram do Bull-Stok
  return pathname ?`/api/midia/${pathname.split('/').map(encodeURIComponent).join('/')}` : '';
}
