import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { getStoreReviews, updateStoreReview } from '../../services/storeApi'

const Reviews = () => {
  const [data, setData] = useState({ reviews: [], summary: {} })
  const [loading, setLoading] = useState(true)
  const load = () => { setLoading(true); getStoreReviews().then(setData).finally(() => setLoading(false)) }
  useEffect(load, [])
  const moderate = async (review, status) => { await updateStoreReview(review.id, { status }); load() }
  return (
    <div className="space-y-5 p-5 text-white">
      <div><h1 className="text-2xl font-bold">Avaliações dos clientes</h1><p className="text-sm text-gray-400">Veja e modere as avaliações dos pedidos.</p></div>
      <div className="rounded-xl border border-dark-600 bg-dark-800 p-5"><span className="text-sm text-gray-400">Média geral</span><p className="mt-1 text-3xl font-bold text-yellow-400">{data.summary.average || '—'} <span className="text-base text-gray-400">/ 5 ({data.summary.total || 0})</span></p></div>
      {loading ? <p className="text-gray-400">Carregando...</p> : <div className="space-y-3">{data.reviews.map((review) => <div key={review.id} className="rounded-xl border border-dark-600 bg-dark-800 p-5"><div className="flex items-center justify-between gap-3"><div><p className="font-semibold">{review.customer_name}</p><p className="text-xs text-gray-500">Pedido #{review.order_number} · {review.status === 'pending' ? 'Aguardando aprovação' : review.status === 'approved' ? 'Publicado' : 'Oculto'}</p></div><div className="flex text-yellow-400">{[1,2,3,4,5].map((n) => <Star key={n} size={18} fill={n <= review.rating ? 'currentColor' : 'none'} />)}</div></div><p className="mt-3 text-gray-200">{review.comment || 'Sem comentário.'}</p><div className="mt-4 flex gap-2 text-xs">{review.status !== 'approved' && <button onClick={() => moderate(review, 'approved')} className="rounded bg-green-700 px-3 py-2">Aprovar</button>}{review.status !== 'hidden' && <button onClick={() => moderate(review, 'hidden')} className="rounded bg-gray-700 px-3 py-2">Ocultar</button>}</div></div>)}</div>}
    </div>
  )
}
export default Reviews
