import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { useCompanyBasePath, useCompanySlug } from '../../contexts/CompanySlugContext'
import { createPublicReview, getPublicReviews, getPublicOrder } from '../../services/publicApi'

const Reviews = () => {
  const slug = useCompanySlug()
  const basePath = useCompanyBasePath()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const orderId = searchParams.get('pedido') || ''
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [order, setOrder] = useState(null)
  const [reviews, setReviews] = useState([])
  const [summary, setSummary] = useState({})
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getPublicReviews(slug).then(({ reviews: items, summary: stats }) => { setReviews(items); setSummary(stats) }).catch(() => {})
    if (orderId) getPublicOrder(orderId, slug).then(setOrder).catch(() => {})
  }, [orderId, slug])

  const submit = async (event) => {
    event.preventDefault()
    if (!orderId || !rating) return setMessage('Selecione uma nota para continuar.')
    try {
      setSaving(true)
      await createPublicReview(orderId, { rating, comment }, slug)
      setOrder((current) => ({ ...current, reviewed: true }))
      setMessage('Obrigado! Sua avaliação foi registrada. Você será levado para a página inicial.')
      window.setTimeout(() => navigate(`${basePath}/`, { replace: true }), 1800)
    } catch (error) { setMessage(error.message || 'Não foi possível registrar a avaliação.') } finally { setSaving(false) }
  }

  return (
    <div className="min-h-screen px-4 py-10 text-white sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-dark-600 bg-dark-800 p-6 sm:p-8">
          <h1 className="text-2xl font-bold">Avaliações</h1>
          <p className="mt-2 text-sm text-gray-400">Sua opinião ajuda a loja a melhorar.</p>
          {orderId && order?.reviewed ? (
            <div className="mt-6 rounded-lg border border-yellow-700 bg-yellow-900/20 p-4 text-yellow-100">
              Esta avaliação já foi enviada para este pedido. Cada pedido permite apenas uma avaliação.
            </div>
          ) : orderId && (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="rounded-lg bg-dark-900 p-4">
                <p className="text-sm text-gray-400">Pedido {order?.order_number || orderId}</p>
                <p className="mt-2 text-sm text-gray-300">Avaliação de: <strong className="text-white">{order?.customer_name || 'Cliente do pedido'}</strong></p>
                <p className="text-xs text-gray-500">WhatsApp: {order?.customer_phone || 'identificado pelo pedido'}</p>
                <p className="mt-1 font-semibold">Como você avalia seu pedido?</p>
                <div className="mt-3 flex gap-2" aria-label="Nota de 1 a 5 estrelas">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button key={value} type="button" onClick={() => setRating(value)} className="text-yellow-400" aria-label={`${value} estrelas`}>
                      <Star size={32} fill={value <= rating ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
              </div>
              <textarea value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1000} placeholder="Conte como foi (opcional)" className="min-h-28 w-full rounded-lg border border-dark-600 bg-dark-900 p-3 text-white" />
              <Button type="submit" disabled={saving || !rating}>{saving ? 'Enviando...' : 'Enviar avaliação'}</Button>
              {!rating && <p className="text-xs text-gray-500">Escolha de 1 a 5 estrelas para enviar sua avaliação.</p>}
              {message && <p className="text-sm text-yellow-300">{message}</p>}
            </form>
          )}
          <div className="mt-8 border-t border-dark-600 pt-6">
            <h2 className="font-bold">O que nossos clientes dizem</h2>
            {summary.average && <p className="mt-1 text-sm text-yellow-300">{summary.average} de 5 ({summary.total} avaliações)</p>}
            <div className="mt-4 space-y-3">{reviews.map((review) => <div key={review.id} className="rounded-lg bg-dark-900 p-4"><div className="flex text-yellow-400">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</div><p className="mt-1 text-sm text-gray-200">{review.comment || 'Sem comentário.'}</p><p className="mt-2 text-xs text-gray-500">{review.customer_name}</p></div>)}</div>
          </div>
          <button type="button" onClick={() => window.location.assign(`${basePath}/`)} className="mt-6 text-sm text-yellow-300">Voltar para a loja</button>
        </div>
      </div>
    </div>
  )
}

export default Reviews
