export type DiscountType = 'amount' | 'percent'

export interface Coupon {
  id: string // UUID
  targetItem: string
  expiryDate: string // ISO 8601 "YYYY-MM-DD"
  discountType: DiscountType
  discountValue: number
  stores: string
  notes: string
  thumbnailDataUrl: string // base64 image
  isUsed: boolean
  createdAt: string // ISO 8601
}

export interface AutoExtracted {
  expiryDate: string | null
  discountType: DiscountType | null
  discountValue: number | null
}

export interface OcrLog {
  id: string
  rawOcrText: string
  autoExtracted: AutoExtracted
  finalValues: Coupon // ユーザーが最終的に入力した値
  createdAt: string
}
