import { NextResponse } from 'next/server';
import { ErroLoja } from './dados';

export function ok(data, init) {
  return NextResponse.json(data, init);
}

export function erro(e) {
  if (e instanceof ErroLoja) return NextResponse.json({ erro: e.message }, { status: e.status });
  console.error(e);
  return NextResponse.json({ erro: 'Algo deu errado. Tente de novo.' }, { status: 500 });
}

export function urlBase(request) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  if (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto') || 'https';
  return `${proto}://${host}`;
}
