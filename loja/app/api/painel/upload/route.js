// Libera o envio de fotos e vídeos direto do celular para o armazenamento (sem limite de 4,5 MB).
import { handleUpload } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { logado } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  const corpo = await request.json();
  try {
    const resposta = await handleUpload({
      body: corpo,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!(await logado(request))) throw new Error('Entre no painel de novo.');
        if (!pathname.startsWith('midia/')) throw new Error('Caminho inválido.');
        return {
          allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm'],
          maximumSizeInBytes: 200 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(resposta);
  } catch (e) {
    return NextResponse.json({ erro: e.message }, { status: 400 });
  }
}
