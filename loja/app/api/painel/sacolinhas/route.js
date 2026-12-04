import { exigirLogin } from '@/lib/auth';
import {
  lerSacolinhas, vender, alternar, cancelarVenda, marcarTudo, registrarPagamento,
  desfazerPagamento, renomearCliente, lancarDespesa, apagarDespesa, CATEGORIAS_DESPESA,
} from '@/lib/sacolinhas';
import { ok, erro } from '@/lib/api';
import { ErroLoja } from '@/lib/dados';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    await exigirLogin(request);
    const doc = await lerSacolinhas();
    return ok({ ...doc, categoriasDespesa: CATEGORIAS_DESPESA }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return erro(e);
  }
}

export async function POST(request) {
  try {
    await exigirLogin(request);
    const d = await request.json();
    const acoes = {
      vender: () => vender(d),
      alternar: () => alternar(d.id, d.campo),
      cancelar: () => cancelarVenda(d.id),
      tudoPago: () => marcarTudo(d.cliente, 'pago'),
      tudoEntregue: () => marcarTudo(d.cliente, 'entregue'),
      pagamento: () => registrarPagamento(d),
      desfazerPagamento: () => desfazerPagamento(d.id),
      renomear: () => renomearCliente(d.de, d.para),
      despesa: () => lancarDespesa(d),
      apagarDespesa: () => apagarDespesa(d.id),
    };
    if (!acoes[d.acao]) throw new ErroLoja('Ação inválida.');
    await acoes[d.acao]();
    const doc = await lerSacolinhas();
    return ok({ ...doc, categoriasDespesa: CATEGORIAS_DESPESA });
  } catch (e) {
    return erro(e);
  }
}
