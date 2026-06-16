/** 今日(ローカル, 時刻切り捨て)を返す */
function today(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

/** YYYY-MM-DD を Date(ローカル0時) に */
function parseIso(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** 期日までの残り日数（負なら期限切れ） */
export function daysUntil(isoDate: string): number {
  const diff = parseIso(isoDate).getTime() - today().getTime()
  return Math.round(diff / (1000 * 60 * 60 * 24))
}

/** 期限切れか */
export function isExpired(isoDate: string): boolean {
  return daysUntil(isoDate) < 0
}

/** 残り日数の表示文字列 */
export function remainingLabel(isoDate: string): string {
  const n = daysUntil(isoDate)
  if (n < 0) return '期限切れ'
  if (n === 0) return '本日まで'
  return `あと${n}日`
}
