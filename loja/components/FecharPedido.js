'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSacola, LinhaSacola, AvisosEstoque } from './Sacola';
import { brl, mensagemRegra, PEDIDO_MINIMO, FORMAS_ENTREGA } from '@/lib/regras';

export function FecharPedido() {
  const s = useSacola();
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [c, setC] = useState({ nome: '', whatsapp: '', documento: '', cidade: '', entrega: FORMAS_ENTREGA[0], detalhesEntrega: '', observacao: '' });
  const campo = (k) => ({ value: c[k], onChange: (e) => setC({ ...c, [k]: e.target.value }) });

  const podeFechar = s.totais.pecas >= PEDIDO_MINIMO && s.problemas.length === 0 && !enviando;

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const r = await fetch('/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cliente: c, itens: s.linhas.map((l) => ({ id: l.id, qtd: l.qtd })) }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.erro || 'Não foi possível fechar o pedido.');
      s.limpar();
      router.push(`/pedido/${d.id}`);
    } catch (e2) {
      setErro(e2.message);
      s.carregar();
      setEnviando(false);
    }
  }

  if (s.produtos === null) return <p>Carregando a sacola…</p>;
  if (s.linhas.length === 0)
    return (
      <div className="vazio-msg">
        <AvisosEstoque />
        Sua sacola está vazia. <Link href="/#estoque" style={{ color: 'var(--vinho)', fontWeight: 600 }}>Ver o estoque</Link>
      </div>
    );

  return (
    <div className="colunas">
      <div>
        <h1 style={{ marginTop: 0 }}>Sua sacola</h1>
        <AvisosEstoque />
        {s.linhas.map((l) => (
          <LinhaSacola key={l.id} linha={l} />
        ))}
        <Link href="/#estoque" className="link-mini" style={{ display: 'inline-block', marginTop: 16 }}>+ Continuar escolhendo</Link>
      </div>
      <form className="caixa form" onSubmit={enviar}>
        <h2 style={{ margin: 0, fontSize: 22 }}>Seus dados</h2>
        <div className="form-duas">
          <label>Nome ou nome da loja<input required autoComplete="name" {...campo('nome')} /></label>
          <label>WhatsApp<input required type="tel" inputMode="tel" autoComplete="tel" placeholder="(11) 90000-0000" {...campo('whatsapp')} /></label>
        </div>
        <div className="form-duas">
          <label>Cidade / UF<input required placeholder="Ex.: Goiânia – GO" {...campo('cidade')} /></label>
          <label>CPF ou CNPJ (opcional)<input {...campo('documento')} /></label>
        </div>
        <label>
          Como quer receber
          <select {...campo('entrega')}>
            {FORMAS_ENTREGA.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label>
          Dados da entrega
          <textarea rows={3} required placeholder="Nome do ônibus, da excursão ou da transportadora, dia e local de embarque" {...campo('detalhesEntrega')} />
        </label>
        <label>Observação (opcional)<textarea rows={2} {...campo('observacao')} /></label>

        <span className="aviso">{mensagemRegra(s.totais.pecas)}</span>
        <div className="linha-total"><span>{s.totais.pecas} peças</span><span>{brl(s.totais.subtotal)}</span></div>
        <div className="linha-total"><span>Entrega</span><span>{s.totais.frete ? brl(s.totais.frete) : 'Grátis'}</span></div>
        <div className="linha-total grande"><span>Total</span><span>{brl(s.totais.total)}</span></div>
        {s.problemas.length > 0 && <span className="aviso aviso-erro">Algumas peças mudaram de quantidade. Ajuste a sacola.</span>}
        {erro && <span className="aviso aviso-erro">{erro}</span>}
        <button className="btn btn-vinho" disabled={!podeFechar}>
          {enviando ? 'Reservando suas peças…' : 'Reservar peças e gerar link de pagamento'}
        </button>
        <span style={{ fontSize: 13, color: '#555' }}>
          As peças ficam reservadas para você por 1 hora enquanto espera o pagamento.
        </span>
      </form>
    </div>
  );
}
