// Senha do painel: criada no primeiro acesso, guardada só como "hash" no armazenamento privado.
import { scryptSync, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';
import { lerJSON, gravarJSON, ErroLoja } from './dados';

const CAMINHO = 'dados/admin.json';
export const COOKIE = 'painel_escobar';
const DURACAO = 30 * 24 * 3600 * 1000;

let cache = null;
let cacheEm = 0;

async function lerAdmin() {
  if (cache && Date.now() - cacheEm < 60000) return cache;
  const r = await lerJSON(CAMINHO);
  cache = r ? r.data : null;
  cacheEm = Date.now();
  return cache;
}

function hashSenha(senha, sal) {
  return scryptSync(senha, sal, 64).toString('hex');
}

export async function senhaCriada() {
  return Boolean(await lerAdmin());
}

export async function criarSenha(senha) {
  if (await lerAdmin()) throw new ErroLoja('A senha já foi criada.', 409);
  if (typeof senha !== 'string' || senha.length < 6) throw new ErroLoja('A senha precisa ter pelo menos 6 caracteres.');
  const sal = randomBytes(16).toString('hex');
  const dados = { sal, hash: hashSenha(senha, sal), chave: randomBytes(32).toString('hex'), criadoEm: Date.now() };
  try {
    await gravarJSON(CAMINHO, dados); // sem etag: falha se já existir
  } catch {
    throw new ErroLoja('A senha já foi criada.', 409);
  }
  cache = dados;
  cacheEm = Date.now();
  return gerarSessao(dados);
}

export async function entrar(senha) {
  const admin = await lerAdmin();
  if (!admin) throw new ErroLoja('Crie a senha primeiro.', 400);
  const a = Buffer.from(hashSenha(String(senha || ''), admin.sal), 'hex');
  const b = Buffer.from(admin.hash, 'hex');
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new ErroLoja('Senha errada.', 401);
  return gerarSessao(admin);
}

function assinar(chave, texto) {
  return createHmac('sha256', chave).update(texto).digest('hex');
}

function gerarSessao(admin) {
  const ate = Date.now() + DURACAO;
  return { valor: `${ate}.${assinar(admin.chave, String(ate))}`, ate };
}

function lerCookie(request) {
  const bruto = request.headers.get('cookie') || '';
  for (const parte of bruto.split(';')) {
    const [k, ...v] = parte.trim().split('=');
    if (k === COOKIE) return decodeURIComponent(v.join('='));
  }
  return '';
}

export async function logado(request) {
  const valor = lerCookie(request);
  const [ate, assinatura] = valor.split('.');
  if (!ate || !assinatura || Number(ate) < Date.now()) return false;
  const admin = await lerAdmin();
  if (!admin) return false;
  const esperado = assinar(admin.chave, ate);
  return esperado.length === assinatura.length && timingSafeEqual(Buffer.from(esperado), Buffer.from(assinatura));
}

export async function exigirLogin(request) {
  if (!(await logado(request))) throw new ErroLoja('Entre no painel de novo.', 401);
}

export function opcoesCookie(ate) {
  return { httpOnly: true, secure: true, sameSite: 'lax', path: '/', expires: new Date(ate) };
}
