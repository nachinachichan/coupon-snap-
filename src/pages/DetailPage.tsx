import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import WarningBanner from '../components/WarningBanner'
import { getCoupon, setCouponUsed } from '../lib/db'
import { downloadIcs, formatDiscount } from '../lib/icsGenerator'
import { isExpired, remainingLabel } from '../lib/dateUtils'
import type { Coupon } from '../types'

export default function DetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [coupon, setCoupon] = useState<Coupon | null | undefined>(undefined)

  useEffect(() => {
    if (!id) return
    getCoupon(id).then((c) => setCoupon(c ?? null))
  }, [id])

  if (coupon === undefined) {
    return <p className="py-12 text-center text-slate-400">読み込み中…</p>
  }
  if (coupon === null) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-slate-600">クーポンが見つかりませんでした。</p>
        <button
          onClick={() => navigate('/')}
          className="rounded-lg bg-green-600 px-6 py-2 font-medium text-white"
        >
          一覧へ戻る
        </button>
      </div>
    )
  }

  const expired = isExpired(coupon.expiryDate)

  const handleRedownload = () => {
    downloadIcs(coupon).catch((e) => alert(`再ダウンロードに失敗: ${(e as Error).message}`))
  }

  const handleMarkUsed = async () => {
    await setCouponUsed(coupon.id, true)
    setCoupon({ ...coupon, isUsed: true })
  }

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b bg-white px-4 py-3">
        <button onClick={() => navigate('/')} className="text-slate-500" aria-label="戻る">
          ‹ 戻る
        </button>
        <h1 className="text-lg font-bold text-slate-800">クーポン詳細</h1>
      </header>

      <div className="flex-1 space-y-4 p-4">
        {coupon.isUsed && <WarningBanner message="このクーポンは使用済みです。" variant="info" />}
        {!coupon.isUsed && expired && (
          <WarningBanner message="このクーポンは期限切れです。" variant="error" />
        )}

        {coupon.thumbnailDataUrl && (
          <img
            src={coupon.thumbnailDataUrl}
            alt="クーポン画像"
            className="mx-auto max-h-64 rounded-xl border object-contain"
          />
        )}

        <dl className="divide-y rounded-xl border bg-white">
          <Row label="対象品目" value={coupon.targetItem || '—'} />
          <Row label="期日" value={`${coupon.expiryDate}（${remainingLabel(coupon.expiryDate)}）`} />
          <Row label="割引" value={formatDiscount(coupon)} />
          <Row label="使用可能店舗" value={coupon.stores || '—'} />
          <Row label="メモ" value={coupon.notes || '—'} />
          <Row label="登録日" value={coupon.createdAt.slice(0, 10)} />
        </dl>
      </div>

      <div className="sticky bottom-0 space-y-2 border-t bg-white p-4">
        <button
          onClick={handleRedownload}
          className="w-full rounded-xl border border-green-600 py-3 font-semibold text-green-700"
        >
          📅 .icsを再ダウンロード
        </button>
        {!coupon.isUsed && (
          <button
            onClick={handleMarkUsed}
            className="w-full rounded-xl bg-slate-700 py-3 font-semibold text-white"
          >
            使用済みにする
          </button>
        )}
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3 px-4 py-3">
      <dt className="w-28 flex-shrink-0 text-sm text-slate-500">{label}</dt>
      <dd className="flex-1 whitespace-pre-wrap break-words text-slate-800">{value}</dd>
    </div>
  )
}
