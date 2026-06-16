import { Link } from 'react-router-dom'
import type { Coupon } from '../types'
import { formatDiscount } from '../lib/icsGenerator'
import { isExpired, remainingLabel } from '../lib/dateUtils'

interface CouponCardProps {
  coupon: Coupon
}

export default function CouponCard({ coupon }: CouponCardProps) {
  const expired = isExpired(coupon.expiryDate)
  const dimmed = expired || coupon.isUsed

  return (
    <Link
      to={`/coupon/${coupon.id}`}
      className={`flex items-center gap-3 rounded-xl border bg-white p-3 shadow-sm transition active:scale-[0.99] ${
        dimmed ? 'opacity-50' : ''
      }`}
    >
      {coupon.thumbnailDataUrl ? (
        <img
          src={coupon.thumbnailDataUrl}
          alt=""
          className="h-16 w-16 flex-shrink-0 rounded-lg object-cover"
        />
      ) : (
        <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
          🎫
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="truncate font-semibold text-slate-800">
            {coupon.targetItem || '（品目未設定）'}
          </h3>
          {coupon.isUsed && (
            <span className="flex-shrink-0 rounded bg-slate-200 px-1.5 py-0.5 text-xs text-slate-600">
              使用済み
            </span>
          )}
        </div>
        <div className="mt-0.5 text-sm font-medium text-green-700">
          {formatDiscount(coupon)}
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
          <span>{coupon.expiryDate}</span>
          <span
            className={`font-medium ${
              expired ? 'text-slate-400' : 'text-amber-600'
            }`}
          >
            {remainingLabel(coupon.expiryDate)}
          </span>
        </div>
      </div>

      <span className="flex-shrink-0 text-slate-300">›</span>
    </Link>
  )
}
