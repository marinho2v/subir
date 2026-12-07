import { useEffect, useMemo, useState } from 'react'
import { CircleHelp, Coins, Gamepad2, Phone, Sparkles } from 'lucide-react'
import { useCompanySlug } from '../../contexts/CompanySlugContext'
import { getPublicGames, getSlotProfile, playSlot } from '../../services/wheel'

const phoneMask = (value) => {
  const digits = value.replace(/\D/g, '').replace(/^55/, '').slice(0, 11)
  if (digits.length <= 2) return digits
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

const fallbackSymbols = ['🍔', '🍕', '🍟', '🥤', '🌭', '🍗', '🌮', '🎁']

const SlotReel = ({ symbol, index, spinning, winning, pool }) => {
  const currentIndex = Math.max(pool.indexOf(symbol), 0)
  const previous = pool[(currentIndex - 1 + pool.length) % pool.length]
  const next = pool[(currentIndex + 1) % pool.length]

  return <div className={`slot-reel-shell ${winning ? 'slot-reel-winning' : ''}`}>
    <div className={`slot-reel-track ${spinning ? 'slot-reel-spinning' : ''}`} style={{ animationDelay: `${index * 140}ms` }}>
      <span className="slot-reel-symbol slot-reel-edge">{previous}</span>
      <span className={`slot-reel-symbol slot-reel-result ${winning ? 'slot-symbol-winning' : ''}`}>{symbol}</span>
      <span className="slot-reel-symbol slot-reel-edge">{next}</span>
    </div>
    <div className="slot-reel-glass" />
  </div>
}

export default function SlotMachine() {
  const companySlug = useCompanySlug()
  const [phone, setPhone] = useState('')
  const [plays, setPlays] = useState(0)
  const [symbols, setSymbols] = useState(['🍔', '🍕', '🥤'])
  const [message, setMessage] = useState('Informe seu WhatsApp para consultar suas jogadas.')
  const [busy, setBusy] = useState(false)
  const [checking, setChecking] = useState(false)
  const [profileChecked, setProfileChecked] = useState(false)
  const [game, setGame] = useState(null)
  const [winning, setWinning] = useState(false)

  useEffect(() => {
    getPublicGames(companySlug).then((payload) => {
      setGame(payload)
      const available = (payload?.rewards || []).map((reward) => reward.symbol).filter(Boolean)
      if (available.length) setSymbols(Array.from({ length: 3 }, (_, index) => available[index % available.length]))
    }).catch(() => setMessage('Não foi possível carregar o jogo agora. Tente novamente.'))
  }, [companySlug])

  const minimumOrder = useMemo(() => Number(game?.setting?.minimum_order_cents || 0) / 100, [game])
  const symbolPool = useMemo(() => {
    const configured = (game?.rewards || []).map((reward) => reward.symbol).filter(Boolean)
    return [...new Set([...configured, ...fallbackSymbols])]
  }, [game])
  const lookup = async () => {
    if (phone.replace(/\D/g, '').length < 10) return setMessage('Informe um WhatsApp válido com DDD.')
    setChecking(true)
    try {
      const profile = await getSlotProfile(phone, companySlug)
      setPlays(profile.credits || 0)
      setProfileChecked(true)
      setMessage(profile.credits > 0 ? `Você tem ${profile.credits} ${profile.credits === 1 ? 'jogada disponível' : 'jogadas disponíveis'}!` : 'Você ainda não possui jogadas. Finalize um pedido participante para ganhar.')
    } catch (error) {
      setMessage(error.message || 'Não foi possível consultar suas jogadas.')
    } finally {
      setChecking(false)
    }
  }

  const play = async () => {
    setBusy(true)
    setWinning(false)
    const animationStartedAt = Date.now()
    try {
      const result = await playSlot(phone, crypto.randomUUID(), companySlug)
      setSymbols(result.symbols || symbols)
      setPlays(result.remaining_credits || 0)
      setWinning(Boolean(result.won))
      setMessage(result.won ? `Você ganhou ${result.reward?.name || 'uma recompensa'}${result.coupon?.code ? ` — cupom ${result.coupon.code}` : ''}!` : 'Não foi desta vez. Você pode tentar novamente!')
    } catch (error) {
      setMessage(error.message || 'Não foi possível realizar a jogada.')
    } finally {
      const remainingAnimation = Math.max(1_250 - (Date.now() - animationStartedAt), 0)
      if (remainingAnimation) await new Promise((resolve) => setTimeout(resolve, remainingAnimation))
      setBusy(false)
    }
  }

  return <main className="mx-auto max-w-5xl px-4 py-10 text-white md:py-14">
    <header className="text-center">
      <p className="text-xs font-bold uppercase tracking-[.28em] text-yellow-400">Jogos e Recompensas</p>
      <h1 className="mt-2 text-4xl font-black md:text-5xl">Slot de Prêmios</h1>
      <p className="mx-auto mt-3 max-w-xl text-gray-400">Finalize pedidos, ganhe jogadas e combine três símbolos iguais para receber uma recompensa.</p>
    </header>

    <div className="mt-9 grid gap-5 lg:grid-cols-[1.35fr_.85fr]">
      <section className="relative overflow-hidden rounded-[2rem] border border-yellow-400/20 bg-gradient-to-b from-zinc-800 via-zinc-950 to-black p-5 shadow-2xl md:p-8">
        <div className="absolute inset-x-16 top-0 h-24 rounded-full bg-yellow-400/10 blur-3xl" />
        <div className="relative rounded-[1.6rem] border-4 border-yellow-400/25 bg-black/70 p-4 md:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="text-left"><p className="text-xs font-black uppercase tracking-[.25em] text-yellow-300">Sua chance de ganhar</p><p className="mt-1 text-sm text-gray-400">Três símbolos iguais valem prêmio</p></div>
            <div className="flex items-center gap-2 rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-2 text-sm font-black text-yellow-300"><Coins size={17}/>{plays} jogadas</div>
          </div>
          <div className={`slot-reels-frame relative grid grid-cols-3 gap-2.5 md:gap-4 ${winning && !busy ? 'slot-machine-winning' : ''}`}>
            {symbols.map((symbol, index) => <SlotReel key={index} symbol={symbol} index={index} spinning={busy} winning={winning && !busy} pool={symbolPool}/>) }
            <div className="slot-result-line pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2" />
            {winning && !busy && <div className="slot-particles pointer-events-none absolute inset-0" aria-hidden="true">{['✦','•','✦','•','✦','•'].map((particle, index) => <span key={index}>{particle}</span>)}</div>}
          </div>
          <button disabled={busy || plays < 1 || !profileChecked} onClick={play} className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-yellow-300 to-yellow-500 p-4 text-lg font-black text-black shadow-[0_8px_24px_rgba(250,204,21,.22)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"><Gamepad2 size={21}/>{busy ? 'Girando...' : plays > 0 ? 'Usar 1 jogada' : 'Sem jogadas disponíveis'}</button>
        </div>
      </section>

      <aside className="space-y-4">
        <section className="rounded-3xl border border-white/10 bg-white/[.04] p-5 md:p-6">
          <div className="flex items-start gap-3"><div className="rounded-xl bg-blue-500/15 p-2.5 text-blue-300"><Phone size={20}/></div><div><h2 className="font-bold">Consultar minhas jogadas</h2><p className="mt-1 text-sm leading-5 text-gray-400">Use o mesmo WhatsApp informado no pedido.</p></div></div>
          <input className="mt-5 w-full rounded-xl border border-white/15 bg-black p-4 text-lg outline-none transition focus:border-yellow-400" inputMode="tel" placeholder="(21) 99999-9999" value={phone} onChange={(event) => { setPhone(phoneMask(event.target.value)); setProfileChecked(false) }}/>
          <button disabled={checking} onClick={lookup} className="mt-3 w-full rounded-xl border border-white/15 bg-white/[.04] p-3 font-bold transition hover:bg-white/[.08] disabled:opacity-50">{checking ? 'Consultando...' : 'Consultar jogadas'}</button>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/[.04] p-5 md:p-6">
          <div className="flex items-start gap-3"><div className="rounded-xl bg-yellow-400/15 p-2.5 text-yellow-300"><Sparkles size={20}/></div><div><h2 className="font-bold">Como ganhar</h2><p className="mt-1 text-sm leading-6 text-gray-400">As jogadas entram somente depois que a loja ou o motoboy finaliza o pedido{minimumOrder > 0 ? ` participante, a partir de R$ ${minimumOrder.toFixed(2).replace('.', ',')}` : ''}.</p></div></div>
        </section>
      </aside>
    </div>

    <div className="mx-auto mt-5 flex max-w-3xl items-start gap-3 rounded-2xl border border-white/10 bg-white/[.04] p-4 text-sm text-gray-300"><CircleHelp className="mt-0.5 shrink-0 text-yellow-300" size={18}/><p>{message}</p></div>
    <style>{`
      .slot-reel-shell{position:relative;aspect-ratio:.82;overflow:hidden;border:2px solid rgba(250,204,21,.28);border-radius:1rem;background:linear-gradient(180deg,#fafafa 0%,#d4d4d8 48%,#a1a1aa 100%);box-shadow:inset 0 0 28px rgba(0,0,0,.28),0 12px 30px rgba(0,0,0,.45);transform:translateZ(0)}
      .slot-reel-track{height:100%;display:grid;grid-template-rows:28% 44% 28%;align-items:center;justify-items:center;will-change:transform,filter}
      .slot-reel-symbol{display:grid;place-items:center;width:100%;line-height:1;filter:drop-shadow(0 5px 5px rgba(0,0,0,.18))}
      .slot-reel-result{font-size:clamp(3rem,7vw,5rem);z-index:2}
      .slot-reel-edge{font-size:clamp(1.6rem,4vw,2.8rem);opacity:.36;transform:scale(.82)}
      .slot-reel-glass{position:absolute;inset:0;background:linear-gradient(105deg,rgba(255,255,255,.38),transparent 28%,transparent 70%,rgba(255,255,255,.14));box-shadow:inset 0 18px 20px rgba(255,255,255,.16),inset 0 -20px 22px rgba(0,0,0,.18);pointer-events:none}
      .slot-result-line{height:46%;border-top:1px solid rgba(250,204,21,.75);border-bottom:1px solid rgba(250,204,21,.75);box-shadow:0 -3px 12px rgba(250,204,21,.16),0 3px 12px rgba(250,204,21,.16);z-index:4}
      @keyframes reelSpin{0%{transform:translateY(-70%);filter:blur(5px)}35%{transform:translateY(62%);filter:blur(4px)}70%{transform:translateY(-22%);filter:blur(2px)}88%{transform:translateY(8%);filter:blur(1px)}100%{transform:translateY(0);filter:blur(0)}}
      .slot-reel-spinning{animation:reelSpin 1.05s cubic-bezier(.12,.65,.2,1) both}
      @keyframes winningPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.055)}}
      @keyframes machineCelebrate{0%,100%{transform:translateX(0)}25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}
      .slot-reel-winning{border-color:rgba(250,204,21,.9);box-shadow:inset 0 0 28px rgba(250,204,21,.2),0 0 30px rgba(250,204,21,.35)}
      .slot-symbol-winning{animation:winningPulse .8s ease-in-out}
      .slot-machine-winning{animation:machineCelebrate .32s ease-in-out 2}
      .slot-machine-winning .slot-result-line{box-shadow:0 0 22px rgba(250,204,21,.75);background:rgba(250,204,21,.06)}
      .slot-particles span{position:absolute;color:#fde047;text-shadow:0 0 10px #facc15;animation:particleFloat .8s ease-out both}.slot-particles span:nth-child(1){left:8%;top:15%}.slot-particles span:nth-child(2){left:28%;top:5%;animation-delay:.08s}.slot-particles span:nth-child(3){left:48%;top:12%;animation-delay:.14s}.slot-particles span:nth-child(4){right:28%;top:4%;animation-delay:.2s}.slot-particles span:nth-child(5){right:8%;top:16%;animation-delay:.26s}.slot-particles span:nth-child(6){left:50%;bottom:8%;animation-delay:.32s}
      @keyframes particleFloat{0%{opacity:0;transform:translateY(12px) scale(.4)}45%{opacity:1}100%{opacity:0;transform:translateY(-28px) scale(1.25)}}
    `}</style>
  </main>
}
