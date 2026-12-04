import { notFound } from 'next/navigation';
import { Cabecalho, Rodape } from '@/components/Cabecalho';
import { DetalheProduto } from '@/components/DetalheProduto';
import { produtosPublicos } from '@/lib/estoque';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const p = (await produtosPublicos()).find((x) => x.id === id);
  return { title: p ? `${p.nome} – Modas Escobar` : 'Modas Escobar' };
}

export default async function Produto({ params }) {
  const { id } = await params;
  const p = (await produtosPublicos()).find((x) => x.id === id);
  if (!p) notFound();
  return (
    <>
      <Cabecalho />
      <main className="wrap secao">
        <DetalheProduto inicial={p} />
      </main>
      <Rodape />
    </>
  );
}
