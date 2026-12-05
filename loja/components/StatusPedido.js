'use client';
import { useEffect, useState } from 'react';
import { useSacola } from './Sacola';
import { brl, linkWhats, STATUS } from '@/lib/regras';

function hora(ms) {
  return new Date(ms).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function StatusPedido({ id }) {
  const s = useSacola();
  const [p, setP] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let vivo = true;
    async function buscar() {
      try {
        const r = await fetch(`/api/pedidos/${id}`, { cache: 'no-store' });
        const d = await r.json();
        if (!r.ok) throw new Error(d.erro || 'Pedido não encontrado.');
        if (vivo) setP(d);
        return d;
      } catch (e) {
        if (vivo) setErro(e.message);
      }
    }
    buscar();
    const t = setInterval(async () => {
      const d = await buscar();
      if (d && d.status !== 'aguardando') clearInterval(t);
    }, 8000);
    return () => {
      vivo = false;
      clearInterval(t);
    };
  }, [id]);

  useEffect(() => {
    if (p?.status === 'pago') s.carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.status]);

  if (erro) return <div className="vazio-msg">{erro}</div>;
  if (!p) return <p>Carregando o pedido…</p>;

  const resumo = [
    `Oi, Anselmo! Fiz o pedido ${p.id} no site.`,
    ...p.itens.map((i) => `• ${i.qtd}× ${i.nome} (${brl(i.preco)})`),
    `Total: ${brl(p.total)} (${p.pecas} peças, entrega ${p.frete ? brl(p.frete) : 'grátis'})`,
    p.pagamentoUrl ? `Link de pagamento: ${p.pagamentoUrl}` : 'Pode me mandar o link de pagamento?',
  ].join('\n');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <span className="sobrelinha">Pedido {p.id}</span>
      {p.status === 'aguardando' && (
        <>
          <h1 className="titulo-pagina">Suas peças estão reservadas</h1>
          <p style={{ margin: 0, color: '#444', lineHeight: 1.6 }}>
            Reservadas até <b>{hora(p.reservaAte)}</b>. Pague dentro desse prazo para garantir as peças.
            {p.pagamentoUrl ? ' Assim que o pagamento for aprovado, esta página muda sozinha.' : ''}
          </p>
          {p.pagamentoUrl ? (
            <a className="btn btn-vinho" href={p.pagamentoUrl} style={{ alignSelf: 'flex-start' }}>
              Pagar {brl(p.total)} com Pix ou cartão
            </a>
          ) : (
            <span className="aviso">Envie o pedido no WhatsApp para receber o link de pagamento.</span>
          )}
        </>
      )}
      {['pago', 'separado', 'enviado'].includes(p.status) && (
        <>
          <h1 className="titulo-pagina">Pagamento confirmado. Obrigado!</h1>
          <span className="aviso aviso-ok">{STATUS[p.status]}. Vamos separar e enviar pelo {p.cliente.entrega?.toLowerCase() || 'meio combinado'}.</span>
        </>
      )}
      {p.status === 'expirado' && (
        <>
          <h1 className="titulo-pagina">A reserva expirou</h1>
          <span className="aviso aviso-erro">O prazo de pagamento passou e as peças voltaram para o estoque. Se já pagou, chame no WhatsApp.</span>
        </>
      )}
      {p.status === 'cancelado' && <span className="aviso aviso-erro">Este pedido foi cancelado.</span>}

      <a className="btn btn-borda" style={{ alignSelf: 'flex-start' }} href={linkWhats(resumo)} target="_blank" rel="noreferrer">
        Enviar pedido no WhatsApp
      </a>

      <div className="caixa">
        {p.itens.map((i) => (
          <div key={i.id} className="linha-total" style={{ padding: '6px 0' }}>
            <span>{i.qtd}× {i.nome}</span>
            <span>{brl(i.qtd * i.preco)}</span>
          </div>
        ))}
        <hr style={{ border: 0, borderTop: '1px solid #eee' }} />
        <div className="linha-total"><span>Entrega</span><span>{p.frete ? brl(p.frete) : 'Grátis'}</span></div>
        <div className="linha-total grande"><span>Total</span><span>{brl(p.total)}</span></div>
      </div>
    </div>
  );
}
