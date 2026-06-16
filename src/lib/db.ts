import { openDB } from 'idb'
import type { DBSchema, IDBPDatabase } from 'idb'
import type { Coupon, OcrLog } from '../types'

interface CouponSnapDB extends DBSchema {
  coupons: {
    key: string
    value: Coupon
    indexes: { 'by-expiry': string }
  }
  ocr_logs: {
    key: string
    value: OcrLog
    indexes: { 'by-created': string }
  }
}

const DB_NAME = 'couponsnap'
const DB_VERSION = 1

let dbPromise: Promise<IDBPDatabase<CouponSnapDB>> | null = null

function getDB(): Promise<IDBPDatabase<CouponSnapDB>> {
  if (!dbPromise) {
    dbPromise = openDB<CouponSnapDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('coupons')) {
          const couponStore = db.createObjectStore('coupons', { keyPath: 'id' })
          couponStore.createIndex('by-expiry', 'expiryDate')
        }
        if (!db.objectStoreNames.contains('ocr_logs')) {
          const logStore = db.createObjectStore('ocr_logs', { keyPath: 'id' })
          logStore.createIndex('by-created', 'createdAt')
        }
      },
    })
  }
  return dbPromise
}

// ---- coupons ----

export async function saveCoupon(coupon: Coupon): Promise<void> {
  const db = await getDB()
  await db.put('coupons', coupon)
}

export async function getCoupon(id: string): Promise<Coupon | undefined> {
  const db = await getDB()
  return db.get('coupons', id)
}

/** 期限昇順で全クーポンを返す */
export async function getAllCoupons(): Promise<Coupon[]> {
  const db = await getDB()
  const all = await db.getAll('coupons')
  return all.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
}

export async function setCouponUsed(id: string, isUsed: boolean): Promise<void> {
  const db = await getDB()
  const coupon = await db.get('coupons', id)
  if (!coupon) return
  coupon.isUsed = isUsed
  await db.put('coupons', coupon)
}

export async function deleteCoupon(id: string): Promise<void> {
  const db = await getDB()
  await db.delete('coupons', id)
}

// ---- ocr_logs ----

export async function saveOcrLog(log: OcrLog): Promise<void> {
  const db = await getDB()
  await db.put('ocr_logs', log)
}

export async function getAllOcrLogs(): Promise<OcrLog[]> {
  const db = await getDB()
  return db.getAll('ocr_logs')
}
