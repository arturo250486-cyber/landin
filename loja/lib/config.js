import { lerJSON, mudarJSON } from './dados';

const CAMINHO = 'dados/config.json';
let cache = null;
let cacheEm = 0;

export async function lerConfig() {
  if (cache && Date.now() - cacheEm < 30000) return cache;
  const r = await lerJSON(CAMINHO);
  cache = r ? r.data : {};
  cacheEm = Date.now();
  return cache;
}

export async function salvarConfig(mudancas) {
  const novo = await mudarJSON(CAMINHO, () => ({}), (c) => ({ ...c, ...mudancas }));
  cache = novo;
  cacheEm = Date.now();
  return novo;
}

export async function tokenMercadoPago() {
  const c = await lerConfig();
  return process.env.MP_ACCESS_TOKEN || c.mpAccessToken || '';
}
