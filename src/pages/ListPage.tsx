import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CouponCard from '../components/CouponCard'
import { getAllCoupons } from '../lib/db'
import { isExpired } from '../lib/dateUtils'
import type { Coupon } from '../types'

type Filter = 'all' | 'active' | 'used'

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '全件' },
  { key: 'active', label: '有効のみ' },
  { key: 'used', label: '使用済み' },
]

export default function ListPage() {
  const [coupons, setCoupons] = useState<Coupon[] | null>(null)
  const [filter, setFilter] = useState<Filter>('all')

  useEffect(() => {
    getAllCoupons().then(setCoupons)
  }, [])

  const filtered = (coupons ?? []).filter((c) => {
    if (filter === 'active') return !c.isUsed && !isExpired(c.expiryDate)
    if (filter === 'used') return c.isUsed
    return true
  })

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-10 border-b bg-white px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-green-700">CouponSnap</h1>
        </div>
        <div className="mt-3 flex gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                filter === f.key
                  ? 'bg-green-600 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      <div className="flex-1 p-4">
        {coupons === null ? (
          <p className="py-12 text-center text-slate-400">読み込み中…</p>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center text-slate-400">
            <p className="text-5xl">🎫</p>
            <p>
              {coupons.length === 0
                ? 'クーポンがまだありません。\n右下のボタンから追加しましょう。'
                : '該当するクーポンがありません。'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((c) => (
              <CouponCard key={c.id} coupon={c} />
            ))}
          </div>
        )}
      </div>

      {/* スキャンFAB */}
      <Link
        to="/scan"
        className="fixed bottom-6 right-6 flex h-16 w-16 items-center justify-center rounded-full bg-green-600 text-3xl text-white shadow-lg active:scale-95"
        aria-label="スキャン"
      >
        ＋
      </Link>
    </div>
  )
}
