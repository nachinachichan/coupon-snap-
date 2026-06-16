import type { Coupon } from '../types'

/** 割引内容を人間可読な文字列に */
export function formatDiscount(coupon: Coupon): string {
  if (coupon.discountType === 'amount') {
    return `${coupon.discountValue.toLocaleString('ja-JP')}円引き`
  }
  return `${coupon.discountValue}%OFF`
}

/** YYYY-MM-DD → YYYYMMDD */
function dateToIcs(isoDate: string): string {
  return isoDate.replace(/-/g, '')
}

/** 指定日の翌日(YYYYMMDD)を返す（DTEND用、終日イベントは排他的終了日） */
function nextDay(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  date.setUTCDate(date.getUTCDate() + 1)
  const yy = date.getUTCFullYear()
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(date.getUTCDate()).padStart(2, '0')
  return `${yy}${mm}${dd}`
}

/** 現在日時を ICS の UTC タイムスタンプ(YYYYMMDDTHHMMSSZ)に */
function dtStampNow(): string {
  return new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

/** RFC5545: テキスト中の特殊文字をエスケープ */
function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

/** 75オクテット折り返し（簡易: 文字数ベース） */
function foldLine(line: string): string {
  if (line.length <= 75) return line
  const chunks: string[] = []
  let rest = line
  chunks.push(rest.slice(0, 75))
  rest = rest.slice(75)
  while (rest.length > 0) {
    chunks.push(' ' + rest.slice(0, 74))
    rest = rest.slice(74)
  }
  return chunks.join('\r\n')
}

/** Coupon から .ics 文字列を生成 */
export function generateIcs(coupon: Coupon): string {
  const discount = formatDiscount(coupon)
  const uid = `${coupon.id}@couponsnap`
  const summary = `[クーポン] ${coupon.targetItem} ${discount}`.trim()
  const description = [
    coupon.targetItem,
    `割引: ${discount}`,
    `店舗: ${coupon.stores}`,
    `メモ: ${coupon.notes}`,
  ].join('\n')

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CouponSnap//JP',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStampNow()}`,
    `DTSTART;VALUE=DATE:${dateToIcs(coupon.expiryDate)}`,
    `DTEND;VALUE=DATE:${nextDay(coupon.expiryDate)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'BEGIN:VALARM',
    'TRIGGER:-P3D',
    'ACTION:DISPLAY',
    'DESCRIPTION:クーポン期限3日前です',
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    'DESCRIPTION:クーポン期限前日です',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  return lines.map(foldLine).join('\r\n')
}

/** ファイル名生成（ファイルシステムで不正な文字を除去） */
export function icsFileName(coupon: Coupon): string {
  const safeItem = (coupon.targetItem || 'coupon').replace(/[\\/:*?"<>|\s]+/g, '_')
  return `coupon_${safeItem}_${coupon.expiryDate}.ics`
}

/**
 * .ics をダウンロード（またはiOS等で navigator.share フォールバック）。
 * @returns 共有/ダウンロードが実行できたか
 */
export async function downloadIcs(coupon: Coupon): Promise<void> {
  const ics = generateIcs(coupon)
  const fileName = icsFileName(coupon)
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })

  // iOS Safari等向け: ファイル共有が使えるなら優先
  const file = new File([blob], fileName, { type: 'text/calendar' })
  const navAny = navigator as Navigator & {
    canShare?: (data: { files: File[] }) => boolean
  }
  if (
    typeof navigator.share === 'function' &&
    navAny.canShare &&
    navAny.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file], title: fileName })
      return
    } catch (err) {
      // ユーザーがキャンセルした場合などはダウンロードにフォールバック
      if ((err as Error)?.name === 'AbortError') return
    }
  }

  // 通常のダウンロード
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
