import { useEffect, useMemo, useState } from 'react'
import { Plus, Save, Trash2 } from 'lucide-react'
import { createGameReward, deleteGameReward, getGameRewards, updateGameReward } from '../../services/wheel'

const symbolGroups = [
  { id: 'food', label: 'Comidas', options: [
    { value: '🍔', label: 'Hambúrguer' }, { value: '🍕', label: 'Pizza' }, { value: '🍟', label: 'Batata' },
    { value: '🌭', label: 'Hot dog' }, { value: '🍗', label: 'Frango' }, { value: '🍣', label: 'Sushi' },
    { value: '🍦', label: 'Sorvete' }, { value: '🍫', label: 'Bombom' },
  ] },
  { id: 'drinks', label: 'Bebidas', options: [
    { value: '🥤', label: 'Refrigerante' }, { value: '🧃', label: 'Suco' }, { value: '☕', label: 'Café' },
    { value: '🍺', label: 'Cerveja' }, { value: '🥛', label: 'Milk-shake' },
  ] },
  { id: 'benefits', label: 'Benefícios', options: [
    { value: '🚚', label: 'Frete grátis' }, { value: '🎟️', label: 'Cupom' }, { value: '💸', label: 'Desconto' },
    { value: '⭐', label: 'Bônus' }, { value: '🎁', label: 'Brinde surpresa' },
  ] },
  { id: 'extras', label: 'Kits e extras', options: [
    { value: '🛍️', label: 'Kit' }, { value: '📦', label: 'Combo' }, { value: '🥣', label: 'Molho' },
    { value: '🧻', label: 'Guardanapo' }, { value: '🧸', label: 'Brinde' },
  ] },
]
const symbolOptions = symbolGroups.flatMap((group) => group.options)
const newReward = () => ({ name: '', symbol: '🍔', color: '#facc15', reward_type: 'percentage', reward_value: 10, chance_weight: 10, coupon_valid_days: 7, minimum_order_cents: 0, max_total_wins: '', sort_order: 0, is_active: true })

const SymbolPicker = ({ value, onChange }) => {
  const initialGroup = symbolGroups.find((group) => group.options.some((option) => option.value === value))?.id || 'food'
  const [groupId, setGroupId] = useState(initialGroup)
  const options = symbolGroups.find((group) => group.id === groupId)?.options || symbolGroups[0].options

  return <div className="space-y-2">
    <div className="flex gap-2 overflow-x-auto pb-1">{symbolGroups.map((group) => <button type="button" key={group.id} onClick={() => setGroupId(group.id)} className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold ${groupId === group.id ? 'border-yellow-400 bg-yellow-400/15 text-yellow-300' : 'border-white/10 bg-black/30 text-gray-400'}`}>{group.label}</button>)}</div>
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">{options.map((option) => <button type="button" key={option.value} title={option.label} onClick={() => onChange(option.value)} className={`min-w-0 rounded-xl border p-2 text-2xl transition ${value === option.value ? 'border-yellow-400 bg-yellow-400/15' : 'border-white/10 bg-black/30 hover:border-white/30'}`}>{option.value}<span className="mt-1 block truncate text-[10px] text-gray-400">{option.label}</span></button>)}</div>
  </div>
}

export default function SlotMachineSettings() {
  const [items, setItems] = useState([]); const [draft, setDraft] = useState(newReward()); const [message, setMessage] = useState(''); const [error, setError] = useState(''); const [preview, setPreview] = useState(0)
  const load = () => getGameRewards().then(setItems)
  useEffect(() => { load().catch((e) => setError(e.message)) }, [])
  const change = (id, key, value) => setItems((rows) => rows.map((row) => row.id === id ? { ...row, [key]: value } : row))
  const execute = async (action, success) => { setError(''); try { await action(); await load(); setMessage(success) } catch (e) { setError(e.message) } }
  const save = (item) => execute(() => updateGameReward(item.id, item), 'Prêmio atualizado com sucesso.')
  const create = () => execute(async () => { if (!draft.name.trim()) throw new Error('Informe o nome do prêmio.'); await createGameReward(draft); setDraft(newReward()) }, 'Prêmio adicionado com sucesso.')
  const remove = (id) => execute(() => deleteGameReward(id), 'Prêmio removido.')
  const previewSymbols = useMemo(() => (items.length ? items : [draft]).slice(0, 3).map((item) => item.symbol), [items, draft])
  const spinPreview = () => { setPreview((value) => value + 1) }

  const RewardForm = ({ item, update }) => <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
    <div className="space-y-4"><label className="block text-sm font-semibold">Nome comercial da recompensa<input className="mt-2 w-full rounded-xl border border-white/10 bg-black p-3" placeholder="Ex.: Frete grátis ou 10% de desconto" value={item.name} onChange={(e) => update('name', e.target.value)}/></label><div><p className="mb-2 text-sm font-semibold">Símbolo do jogo</p><SymbolPicker value={item.symbol} onChange={(value) => update('symbol', value)}/><p className="mt-2 text-xs text-gray-500">Escolha uma categoria e um símbolo. O nome acima explica ao cliente qual recompensa ele ganhou.</p></div></div>
    <div className="grid content-start gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Tipo de recompensa<select className="mt-2 w-full rounded-xl border border-white/10 bg-black p-3" value={item.reward_type} onChange={(e) => update('reward_type', e.target.value)}><option value="percentage">Desconto em porcentagem</option><option value="fixed">Desconto em valor</option><option value="free_shipping">Entrega grátis</option><option value="no_prize">Sem prêmio</option></select></label><label className="text-sm font-semibold">Valor do benefício<input className="mt-2 w-full rounded-xl border border-white/10 bg-black p-3" type="number" min="0" value={item.reward_value} disabled={['free_shipping','no_prize'].includes(item.reward_type)} onChange={(e) => update('reward_value', Number(e.target.value))}/><small className="mt-1 block font-normal text-gray-500">Porcentagem ou valor em reais.</small></label><label className="text-sm font-semibold">Chance de ganhar (%)<input className="mt-2 w-full rounded-xl border border-white/10 bg-black p-3" type="number" min="0" max="100" value={item.chance_weight} onChange={(e) => update('chance_weight', Number(e.target.value))}/></label><label className="text-sm font-semibold">Validade do cupom (dias)<input className="mt-2 w-full rounded-xl border border-white/10 bg-black p-3" type="number" min="1" value={item.coupon_valid_days} onChange={(e) => update('coupon_valid_days', Number(e.target.value))}/></label><label className="text-sm font-semibold">Limite total de ganhadores<input className="mt-2 w-full rounded-xl border border-white/10 bg-black p-3" type="number" min="1" placeholder="Sem limite" value={item.max_total_wins ?? ''} onChange={(e) => update('max_total_wins', e.target.value === '' ? null : Number(e.target.value))}/></label><label className="text-sm font-semibold">Cor do prêmio<input className="mt-2 h-12 w-full rounded-xl bg-black" type="color" value={item.color} onChange={(e) => update('color', e.target.value)}/></label></div>
  </div>

  return <div className="space-y-6 p-4 text-white md:p-6"><header><p className="text-xs font-bold uppercase tracking-[.2em] text-blue-400">Jogos e Recompensas</p><h1 className="text-3xl font-bold">Slot Machine</h1><p className="mt-1 text-gray-400">Monte um jogo promocional profissional com símbolos e benefícios da sua loja.</p></header>{message && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">{message}</div>}{error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-red-200">{error}</div>}
    <section className="overflow-hidden rounded-3xl border border-yellow-400/20 bg-gradient-to-b from-zinc-800 to-black p-6 shadow-2xl"><div className="mx-auto max-w-2xl rounded-3xl border-4 border-yellow-400/30 bg-zinc-950 p-5"><div className="mb-4 text-center"><p className="text-xs font-black uppercase tracking-[.3em] text-yellow-300">Visualização do jogo</p><h2 className="text-2xl font-black">PRÊMIOS DA LOJA</h2></div><div key={preview} className="grid grid-cols-3 gap-3">{[0,1,2].map((index) => <div key={index} className="slot-preview-reel grid aspect-square place-items-center rounded-2xl border-2 border-yellow-400/30 bg-gradient-to-b from-white to-zinc-300 text-5xl text-black shadow-inner md:text-7xl" style={{ animationDelay: `${index * 90}ms` }}>{previewSymbols[index % previewSymbols.length] || symbolOptions[index].value}</div>)}</div><button onClick={spinPreview} className="mt-5 w-full rounded-xl bg-yellow-400 p-3 font-black text-black">Testar animação do preview</button></div></section>
    <section className="space-y-4"><div><h2 className="text-xl font-bold">Prêmios configurados</h2><p className="text-sm text-gray-500">Cada prêmio gera um cupom único quando três símbolos iguais aparecem.</p></div>{items.length === 0 && <div className="rounded-xl border border-dashed border-white/20 p-6 text-center text-gray-400">Nenhum prêmio cadastrado. Crie o primeiro abaixo.</div>}{items.map((item) => <article key={item.id} className="rounded-2xl border border-white/10 bg-white/[.03] p-5"><RewardForm item={item} update={(key, value) => change(item.id, key, value)}/><div className="mt-5 flex gap-2"><button onClick={() => save(item)} className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 font-bold text-black"><Save size={16}/>Salvar prêmio</button><button onClick={() => remove(item.id)} className="rounded-lg border border-red-500/30 p-2 text-red-400"><Trash2 size={18}/></button></div></article>)}</section>
    <section className="rounded-2xl border border-dashed border-white/20 bg-white/[.02] p-5"><h2 className="mb-4 flex items-center gap-2 text-xl font-bold"><Plus/>Adicionar prêmio</h2><RewardForm item={draft} update={(key, value) => setDraft((current) => ({ ...current, [key]: value }))}/><button onClick={create} className="mt-5 rounded-lg bg-blue-500 px-5 py-3 font-bold">Adicionar prêmio</button><p className="mt-3 text-xs text-gray-500">Soma das chances ativas: {items.reduce((total, item) => total + Number(item.chance_weight || 0), 0)}%. O percentual restante representa partidas sem prêmio.</p></section>
    <style>{`@keyframes slotReel{0%{transform:translateY(-18px);filter:blur(4px)}55%{transform:translateY(10px);filter:blur(1px)}100%{transform:translateY(0);filter:blur(0)}}.slot-preview-reel{animation:slotReel .55s cubic-bezier(.2,.8,.2,1) both}`}</style>
  </div>
}
