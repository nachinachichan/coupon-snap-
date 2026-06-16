/**
 * カメラファインダー上に表示する矩形ガイド枠。
 * クーポンを枠内に収める目安を示す。
 */
export default function ScanGuide() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div className="relative h-[55%] w-[85%]">
        {/* 四隅のL字マーカー */}
        <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-4 border-t-4 border-green-400" />
        <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-4 border-t-4 border-green-400" />
        <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-4 border-l-4 border-green-400" />
        <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-4 border-r-4 border-green-400" />
        <div className="absolute -bottom-9 left-0 right-0 text-center text-sm font-medium text-white drop-shadow">
          枠内にクーポンを収めて撮影
        </div>
      </div>
    </div>
  )
}
