// Entrega as fotos e vídeos guardados no armazenamento privado.
import { get } from '@vercel/blob';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { caminho } = await params;
  const pathname = caminho.map(decodeURIComponent).join('/');
  if (!pathname.startsWith('midia/')) return new Response('Não encontrado', { status: 404 });
  const range = request.headers.get('range');
  const r = await get(pathname, { access: 'private', headers: range ? { range } : undefined });
  if (!r || r.statusCode !== 200) return new Response('Não encontrado', { status: 404 });
  const headers = new Headers({
    'Content-Type': r.blob.contentType || 'application/octet-stream',
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Accept-Ranges': 'bytes',
  });
  const contentRange = r.headers.get('content-range');
  const contentLength = r.headers.get('content-length');
  if (contentLength) headers.set('Content-Length', contentLength);
  if (contentRange) headers.set('Content-Range', contentRange);
  return new Response(r.stream, { status: contentRange ? 206 : 200, headers });
}
