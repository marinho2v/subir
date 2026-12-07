import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Gamepad2, Gift, RotateCw, Save, Ticket, Trophy } from 'lucide-react'
import { activateGame, getGameCenter, grantGamePlays, updateGameCenter } from '../../services/wheel'

const fromCents = (value) => (Number(value || 0) / 100).toFixed(2)
const toCents = (value) => Math.round(Number(value || 0) * 100)

export default function GameCenter() {
  const [data, setData] = useState(null)
  const [form, setForm] = useState({ minimum_order_cents: 2000, increment_cents: 2000, plays_per_increment: 2, count_shipping: false })
  const [message, setMessage] = useState('')
  const [grantForm, setGrantForm] = useState({ phone: '', plays: 1 })
  const [granting, setGranting] = useState(false)
  const load = async () => { const value = await getGameCenter(); setData(value); setForm(value.setting) }
  useEffect(() => { load().catch((error) => setMessage(error.message)) }, [])
  const activate = async (game) => { await activateGame(game); await load(); setMessage('Jogo ativo atualizado com sucesso.') }
  const save = async () => { await updateGameCenter(form); await load(); setMessage('Regras de participação salvas.') }
  const grantPlays = async (event) => {
    event.preventDefault()
    setGranting(true)
    try {
      const result = await grantGamePlays({ ...grantForm, game_type: data.active_game })
      const gameLabel = result.game_type === 'slot' ? 'jogadas da Slot' : 'giros da Roleta'
      setMessage(`${result.granted} ${gameLabel} adicionados para ${result.customer.full_name}. Saldo atual: ${result.available}.`)
      setGrantForm({ phone: '', plays: 1 })
      await load()
    } catch (error) {
      setMessage(error.message || 'Não foi possível adicionar as jogadas.')
    } finally {
      setGranting(false)
    }
  }
  const updateMoney = (key, value) => setForm((current) => ({ ...current, [key]: toCents(value) }))
  const examples = useMemo(() => [1, 2, 3, 4].map((step) => {
    const amount = Math.max(form.minimum_order_cents, form.increment_cents * step)
    return { amount, plays: Math.floor(amount / Math.max(1, form.increment_cents)) * form.plays_per_increment }
  }), [form])

  if (!data) return <div className="p-6 text-white">Carregando Central de Jogos...</div>
  const bestReward = data.best_reward || 'Aguardando partidas'
  const cards = [
    ['Jogo ativo', data.active_game === 'slot' ? 'Slot Machine' : data.active_game === 'wheel' ? 'Roleta Premiada' : 'Nenhum'],
    ['Jogadores', data.players], ['Cupons entregues', data.generated_coupons], ['Taxa de uso', `${data.conversion_rate}%`],
    ['Melhor prêmio', bestReward], ['Jogadas disponíveis', data.available_plays || 0],
  ]

  return <div className="space-y-6 p-4 text-white md:p-6">
    <header><p className="text-xs font-bold uppercase tracking-[.2em] text-blue-400">Jogos e Recompensas</p><h1 className="text-3xl font-bold">Central de Jogos</h1><p className="mt-1 text-gray-400">Crie experiências promocionais para aumentar recorrência e premiar seus clientes.</p></header>
    {message && <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-sm">{message}</div>}
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{cards.map(([label, value]) => <div key={label} className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><p className="text-sm text-gray-400">{label}</p><strong className="mt-2 block text-xl">{value}</strong></div>)}</section>
    <section className="grid gap-4 md:grid-cols-2">{[
      { id: 'wheel', title: 'Roleta Premiada', description: 'Prêmios, cupons e uma roleta personalizada.', icon: RotateCw, path: '/admin/wheel' },
      { id: 'slot', title: 'Slot Machine', description: 'Três símbolos iguais liberam uma recompensa.', icon: Gamepad2, path: '/admin/slot-machine' },
    ].map((game) => <article key={game.id} className={`rounded-2xl border p-5 ${data.active_game === game.id ? 'border-emerald-500 bg-emerald-500/10' : 'border-white/10 bg-white/[.03]'}`}><game.icon className="mb-4 h-7 w-7"/><div className="flex items-start justify-between gap-3"><div><h2 className="text-xl font-bold">{game.title}</h2><p className="mt-1 text-sm text-gray-400">{game.description}</p></div><span className="rounded-full bg-black/30 px-3 py-1 text-xs font-bold">{data.active_game === game.id ? 'ATIVO' : 'INATIVO'}</span></div><div className="mt-5 flex flex-wrap gap-2"><button onClick={() => activate(game.id)} className="rounded-lg bg-white px-4 py-2 font-bold text-black">Ativar {game.id === 'wheel' ? 'Roleta' : 'Slot'}</button><Link to={game.path} className="rounded-lg border border-white/15 px-4 py-2">Configurar</Link></div></article>)}</section>
    <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5">
      <div className="mb-5 flex items-center gap-3"><Ticket/><div><h2 className="text-xl font-bold">Adicionar jogadas para um cliente</h2><p className="text-sm text-gray-400">Localize pelo WhatsApp e adicione {data.active_game === 'wheel' ? 'giros da Roleta' : 'jogadas da Slot'} manualmente.</p></div></div>
      {data.active_game === 'none' ? <p className="rounded-xl border border-yellow-400/20 bg-yellow-400/10 p-4 text-sm text-yellow-100">Ative um jogo antes de adicionar jogadas.</p> : <form onSubmit={grantPlays} className="grid gap-4 md:grid-cols-[1fr_180px_auto] md:items-end">
        <label className="text-sm font-semibold">WhatsApp do cliente<input required className="mt-2 w-full rounded-lg border border-white/10 bg-black p-3" value={grantForm.phone} onChange={(event) => setGrantForm((current) => ({ ...current, phone: event.target.value }))} placeholder="(21) 99999-9999"/></label>
        <label className="text-sm font-semibold">Quantidade<input required className="mt-2 w-full rounded-lg border border-white/10 bg-black p-3" type="number" min="1" max="500" value={grantForm.plays} onChange={(event) => setGrantForm((current) => ({ ...current, plays: Number(event.target.value) }))}/></label>
        <button disabled={granting} className="rounded-lg bg-white px-5 py-3 font-bold text-black disabled:opacity-50">{granting ? 'Adicionando...' : 'Adicionar jogadas'}</button>
      </form>}
      <p className="mt-3 text-xs text-gray-500">A concessão fica registrada com o operador, vale por 30 dias e pertence somente a esta empresa.</p>
    </section>
    <section className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><div className="mb-5 flex items-center gap-3"><Gift/><div><h2 className="text-xl font-bold">Configuração de participação</h2><p className="text-sm text-gray-400">Defina como os pedidos se transformam em jogadas.</p></div></div>
      <div className="grid gap-4 md:grid-cols-3">
        <label className="text-sm font-semibold">Pedido mínimo (R$)<input className="mt-2 w-full rounded-lg border border-white/10 bg-black p-3" type="number" min="0" step="0.01" value={fromCents(form.minimum_order_cents)} onChange={(e) => updateMoney('minimum_order_cents', e.target.value)}/><small className="mt-2 block font-normal text-gray-500">Valor mínimo para participar.</small></label>
        <label className="text-sm font-semibold">Valor adicional para ganhar mais jogadas (R$)<input className="mt-2 w-full rounded-lg border border-white/10 bg-black p-3" type="number" min="0.01" step="0.01" value={fromCents(form.increment_cents)} onChange={(e) => updateMoney('increment_cents', e.target.value)}/><small className="mt-2 block font-normal text-gray-500">A cada novo valor atingido, novas jogadas são liberadas.</small></label>
        <label className="text-sm font-semibold">Quantidade de jogadas liberadas<input className="mt-2 w-full rounded-lg border border-white/10 bg-black p-3" type="number" min="1" value={form.plays_per_increment} onChange={(e) => setForm({ ...form, plays_per_increment: Number(e.target.value) })}/><small className="mt-2 block font-normal text-gray-500">Quantas partidas o cliente recebe por faixa.</small></label>
      </div>
      <label className="mt-5 flex items-center gap-3 rounded-xl bg-black/30 p-4"><input type="checkbox" checked={form.count_shipping} onChange={(e) => setForm({ ...form, count_shipping: e.target.checked })}/><span><b>Contar o frete no valor do pedido</b><small className="block text-gray-500">Quando desativado, apenas produtos entram no cálculo.</small></span></label>
      <div className="mt-5 rounded-2xl border border-yellow-400/20 bg-yellow-400/[.06] p-4"><p className="mb-3 flex items-center gap-2 font-bold text-yellow-200"><Trophy size={18}/>Exemplo automático</p><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{examples.map((row) => <div key={row.amount} className="rounded-lg bg-black/30 p-3 text-sm">Pedido de <b>R$ {fromCents(row.amount).replace('.', ',')}</b><span className="mt-1 block text-emerald-400">→ {row.plays} jogadas</span></div>)}</div></div>
      <button onClick={save} className="mt-5 flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-bold text-black"><Save size={16}/>Salvar regras</button>
    </section>
    <Link to="/admin/coupons" className="inline-flex items-center gap-2 text-blue-400"><Ticket size={18}/>Gerenciar cupons e prêmios</Link>
  </div>
}
