import { NextResponse } from 'next/server';
import { senhaCriada, criarSenha, entrar, logado, COOKIE, opcoesCookie } from '@/lib/auth';
import { erro } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    return NextResponse.json({ senhaCriada: await senhaCriada(), logado: await logado(request) });
  } catch (e) {
    return erro(e);
  }
}

export async function POST(request) {
  try {
    const { senha, criar } = await request.json();
    const sessao = criar ? await criarSenha(senha) : await entrar(senha);
    const res = NextResponse.json({ logado: true });
    res.cookies.set(COOKIE, sessao.valor, opcoesCookie(sessao.ate));
    return res;
  } catch (e) {
    return erro(e);
  }
}

export async function DELETE() {
  const res = NextResponse.json({ logado: false });
  res.cookies.set(COOKIE, '', { path: '/', expires: new Date(0) });
  return res;
}
