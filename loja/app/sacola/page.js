import { Cabecalho, Rodape } from '@/components/Cabecalho';
import { FecharPedido } from '@/components/FecharPedido';

export const metadata = { title: 'Sua sacola – Modas Escobar' };

export default function Sacola() {
  return (
    <>
      <Cabecalho />
      <main className="wrap secao">
        <FecharPedido />
      </main>
      <Rodape />
    </>
  );
}
