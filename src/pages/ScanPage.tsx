import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ScanGuide from '../components/ScanGuide'
import { runOcr } from '../lib/ocr'

type Phase = 'camera' | 'ocr'

export default function ScanPage() {
  const navigate = useNavigate()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [phase, setPhase] = useState<Phase>('camera')
  const [error, setError] = useState<string | null>(null)
  const [ocrProgress, setOcrProgress] = useState(0)
  const [ocrStatus, setOcrStatus] = useState('')

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  useEffect(() => {
    let cancelled = false
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play().catch(() => {})
        }
      } catch (err) {
        const e = err as Error
        if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
          setError('カメラの使用が許可されていません。ブラウザの設定で許可してください。')
        } else if (e.name === 'NotFoundError') {
          setError('カメラが見つかりませんでした。')
        } else {
          setError(`カメラを起動できませんでした: ${e.message}`)
        }
      }
    }
    startCamera()
    return () => {
      cancelled = true
      stopCamera()
    }
  }, [stopCamera])

  const handleCapture = useCallback(async () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !video.videoWidth) return

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    // フルサイズはOCR用、サムネイルは圧縮して保存用
    const fullDataUrl = canvas.toDataURL('image/jpeg', 0.85)
    const thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.5)

    stopCamera()
    setPhase('ocr')
    setOcrProgress(0)

    try {
      const text = await runOcr(fullDataUrl, (status, progress) => {
        setOcrStatus(status)
        setOcrProgress(progress)
      })
      navigate('/edit', {
        replace: true,
        state: { rawOcrText: text, thumbnailDataUrl },
      })
    } catch (err) {
      setError(`OCRに失敗しました: ${(err as Error).message}`)
      setPhase('camera')
    }
  }, [navigate, stopCamera])

  if (error) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-5xl">📷</p>
        <p className="text-slate-700">{error}</p>
        <button
          onClick={() => navigate('/')}
          className="rounded-lg bg-green-600 px-6 py-2 font-medium text-white"
        >
          一覧へ戻る
        </button>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-full flex-col bg-black">
      {/* カメラプレビュー */}
      <div className="relative flex-1 overflow-hidden">
        <video
          ref={videoRef}
          playsInline
          muted
          className="absolute inset-0 h-full w-full object-cover"
        />
        {phase === 'camera' && <ScanGuide />}

        {phase === 'ocr' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/70 p-6 text-white">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/30 border-t-white" />
            <p className="font-medium">文字を読み取っています…</p>
            <div className="h-2 w-56 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full bg-green-400 transition-all"
                style={{ width: `${Math.round(ocrProgress * 100)}%` }}
              />
            </div>
            <p className="text-xs text-white/60">{ocrStatus}</p>
          </div>
        )}
      </div>

      {/* シャッター操作 */}
      <div className="flex items-center justify-between bg-black px-6 py-5">
        <button
          onClick={() => navigate('/')}
          className="text-sm text-white/80"
          disabled={phase === 'ocr'}
        >
          キャンセル
        </button>
        <button
          onClick={handleCapture}
          disabled={phase === 'ocr'}
          aria-label="撮影"
          className="h-16 w-16 rounded-full border-4 border-white bg-white/90 active:scale-95 disabled:opacity-40"
        />
        <span className="w-16" />
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
