import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import WarningBanner from '../components/WarningBanner'
import { autoExtract } from '../lib/extract'
import { downloadIcs } from '../lib/icsGenerator'
import { saveCoupon, saveOcrLog } from '../lib/db'
import { isExpired } from '../lib/dateUtils'
import type { Coupon, DiscountType, OcrLog } from '../types'

interface EditLocationState {
  rawOcrText?: string
  thumbnailDataUrl?: string
}

export default function EditPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state ?? {}) as EditLocationState
  const rawOcrText = state.rawOcrText ?? ''
  const thumbnailDataUrl = state.thumbnailDataUrl ?? ''

  // 直接 /edit に来た（撮影データなし）場合はスキャンへ誘導
  const hasData = Boolean(state.rawOcrText !== undefined || state.thumbnailDataUrl)

  // OCRテキストは画面表示中は不変なので、自動抽出は初回のみ実行しフォーム初期値に使う
  const auto = useMemo(() => autoExtract(rawOcrText), [rawOcrText])

  const [targetItem, setTargetItem] = useState('')
  const [expiryDate, setExpiryDate] = useState(() => auto.expiryDate ?? '')
  const [discountType, setDiscountType] = useState<DiscountType>(
    () => auto.discountType ?? 'amount',
  )
  const [discountValue, setDiscountValue] = useState(() =>
    auto.discountValue != null ? String(auto.discountValue) : '',
  )
  const [stores, setStores] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const pastDate = expiryDate !== '' && isExpired(expiryDate)
  const valueNum = Number(discountValue)
  const valid =
    expiryDate !== '' &&
    discountValue !== '' &&
    Number.isFinite(valueNum) &&
    valueNum > 0

  const handleSubmit = async () => {
    if (!valid || saving) return
    setSaving(true)
    try {
      const coupon: Coupon = {
        id: crypto.randomUUID(),
        targetItem: targetItem.trim(),
        expiryDate,
        discountType,
        discountValue: valueNum,
        stores: stores.trim(),
        notes: notes.trim(),
        thumbnailDataUrl,
        isUsed: false,
        createdAt: new Date().toISOString(),
      }

      // .ics生成・ダウンロード（または共有）
      await downloadIcs(coupon)

      // 保存
      await saveCoupon(coupon)
      const log: OcrLog = {
        id: crypto.randomUUID(),
        rawOcrText,
        autoExtracted: auto,
        finalValues: coupon,
        createdAt: new Date().toISOString(),
      }
      await saveOcrLog(log)

      navigate('/', { replace: true })
    } catch (err) {
      alert(`保存に失敗しました: ${(err as Error).message}`)
      setSaving(false)
    }
  }

  if (!hasData) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-slate-600">撮影データがありません。スキャンからやり直してください。</p>
        <button
          onClick={() => navigate('/scan', { replace: true })}
          className="rounded-lg bg-green-600 px-6 py-2 font-medium text-white"
        >
          スキャンする
        </button>
      </div>
    )
  }

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b bg-white px-4 py-3">
        <button onClick={() => navigate('/')} className="text-slate-500" aria-label="戻る">
          ✕
        </button>
        <h1 className="text-lg font-bold text-slate-800">内容を確認</h1>
      </header>

      <div className="flex-1 space-y-4 p-4">
        {pastDate && (
          <WarningBanner message="⚠ 期日が過去の日付です。内容を確認してください。" variant="error" />
        )}

        {/* サムネイル & OCRテキスト */}
        <div className="flex gap-3">
          {thumbnailDataUrl && (
            <img
              src={thumbnailDataUrl}
              alt="撮影画像"
              className="h-28 w-28 flex-shrink-0 rounded-lg border object-cover"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-xs font-medium text-slate-500">読み取り結果（参照用）</p>
            <pre className="h-28 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-100 p-2 text-xs text-slate-600">
              {rawOcrText || '(テキストを検出できませんでした)'}
            </pre>
          </div>
        </div>

        {/* 入力フォーム */}
        <div className="space-y-4">
          <Field label="対象品目">
            <input
              type="text"
              value={targetItem}
              onChange={(e) => setTargetItem(e.target.value)}
              placeholder="例: ハンバーガー"
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </Field>

          <Field label="期日">
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </Field>

          <Field label="割引タイプ">
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="discountType"
                  checked={discountType === 'amount'}
                  onChange={() => setDiscountType('amount')}
                />
                円引き
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="discountType"
                  checked={discountType === 'percent'}
                  onChange={() => setDiscountType('percent')}
                />
                %OFF
              </label>
            </div>
          </Field>

          <Field label="割引値">
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="numeric"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder="例: 100"
                className="w-32 rounded-lg border border-slate-300 px-3 py-2"
              />
              <span className="text-slate-500">{discountType === 'amount' ? '円' : '%'}</span>
            </div>
          </Field>

          <Field label="使用可能店舗">
            <input
              type="text"
              value={stores}
              onChange={(e) => setStores(e.target.value)}
              placeholder="例: ○○店 / 全店舗"
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </Field>

          <Field label="メモ（任意）">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </Field>
        </div>
      </div>

      <div className="sticky bottom-0 border-t bg-white p-4">
        <button
          onClick={handleSubmit}
          disabled={!valid || saving}
          className="w-full rounded-xl bg-green-600 py-3 font-semibold text-white disabled:opacity-40"
        >
          {saving ? '保存中…' : '📅 カレンダーに追加'}
        </button>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-600">{label}</label>
      {children}
    </div>
  )
}
