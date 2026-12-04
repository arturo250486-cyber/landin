import { exigirLogin } from '@/lib/auth';
import { lerConfig, salvarConfig } from '@/lib/config';
import { ok, erro } from '@/lib/api';
import { ErroLoja } from '@/lib/dados';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await exigirLogin(request);
    const c = await lerConfig();
    const token = process.env.MP_ACCESS_TOKEN || c.mpAccessToken || '';
    return ok({
      mercadoPago: token ? (token.startsWith('TEST-') ? 'teste' : 'ativo') : 'desligado',
      final: token ? token.slice(-4) : '',
    });
  } catch (e) {
    return erro(e);
  }
}

export async function POST(request) {
  try {
    await exigirLogin(request);
    const { mpAccessToken } = await request.json();
    const t = String(mpAccessToken || '').trim();
    if (t && !/^(APP_USR|TEST)-[\w-]{20,}$/.test(t)) {
      throw new ErroLoja('Esse não parece um Access Token do Mercado Pago. Ele começa com APP_USR- ou TEST-.');
    }
    await salvarConfig({ mpAccessToken: t });
    return ok({ salvo: true });
  } catch (e) {
    return erro(e);
  }
}
