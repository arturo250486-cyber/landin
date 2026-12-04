import { Cabecalho, Rodape } from '@/components/Cabecalho';
import { StatusPedido } from '@/components/StatusPedido';

export const metadata = { title: 'Seu pedido – Modas Escobar', robots: { index: false } };

export default async function Pedido({ params }) {
  const { id } = await params;
  return (
    <>
      <Cabecalho />
      <main className="wrap secao" style={{ maxWidth: 760 }}>
        <StatusPedido id={id} />
      </main>
      <Rodape />
    </>
  );
}
