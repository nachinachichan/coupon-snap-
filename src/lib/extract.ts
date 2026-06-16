import type { AutoExtracted, DiscountType } from '../types'

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** YYYY-MM-DD 形式に整形（妥当性チェック付き、無効なら null） */
function toIsoDate(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const d = new Date(year, month - 1, day)
  // ロールオーバー検出（例: 2/30 -> 3/2 になっていないか）
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null
  }
  return `${year}-${pad2(month)}-${pad2(day)}`
}

/**
 * 期日を抽出する。
 * - 年あり: YYYY/MM/DD, YYYY年MM月DD日, YYYY-MM-DD
 * - 年省略: MM/DD, MM月DD日 → 現在年で補完。現在月より前なら翌年と判断。
 */
export function extractExpiryDate(text: string, now: Date = new Date()): string | null {
  // 年あり
  const fullRe = /(\d{4})\s*[/\-年.]\s*(\d{1,2})\s*[/\-月.]\s*(\d{1,2})\s*日?/
  const full = text.match(fullRe)
  if (full) {
    const iso = toIsoDate(Number(full[1]), Number(full[2]), Number(full[3]))
    if (iso) return iso
  }

  // 年省略（MM/DD, MM月DD日）。誤検出を避けるため区切りを必須にする。
  const shortRe = /(?<![\d/\-年.])(\d{1,2})\s*[/\-月]\s*(\d{1,2})\s*日?/
  const short = text.match(shortRe)
  if (short) {
    const month = Number(short[1])
    const day = Number(short[2])
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      let year = now.getFullYear()
      const curMonth = now.getMonth() + 1
      const curDay = now.getDate()
      // 現在より前の月日なら来年と判断
      if (month < curMonth || (month === curMonth && day < curDay)) {
        year += 1
      }
      const iso = toIsoDate(year, month, day)
      if (iso) return iso
    }
  }

  return null
}

/**
 * 割引情報（タイプ・値）を抽出する。
 * 円引きを優先し、無ければ%OFFを探す。
 */
export function extractDiscount(text: string): {
  discountType: DiscountType | null
  discountValue: number | null
} {
  // 円引き: [¥￥\]? 1,000 円? 引/オフ/off
  const amountRe = /[¥￥\\]?\s*(\d[\d,]*)\s*円?\s*(?:引|オフ|off)/i
  const amount = text.match(amountRe)
  if (amount) {
    const value = Number(amount[1].replace(/,/g, ''))
    if (Number.isFinite(value) && value > 0) {
      return { discountType: 'amount', discountValue: value }
    }
  }

  // 割引率: 20 % 引/オフ/off
  const percentRe = /(\d{1,2})\s*[%％]\s*(?:引|オフ|off)?/i
  const percent = text.match(percentRe)
  if (percent) {
    const value = Number(percent[1])
    if (Number.isFinite(value) && value > 0 && value <= 100) {
      return { discountType: 'percent', discountValue: value }
    }
  }

  return { discountType: null, discountValue: null }
}

/** OCRテキストから自動抽出をまとめて実行 */
export function autoExtract(text: string, now: Date = new Date()): AutoExtracted {
  const expiryDate = extractExpiryDate(text, now)
  const { discountType, discountValue } = extractDiscount(text)
  return { expiryDate, discountType, discountValue }
}
