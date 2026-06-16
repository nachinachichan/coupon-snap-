import Tesseract from 'tesseract.js'

export type OcrProgress = (status: string, progress: number) => void

/**
 * 画像(dataURL等)に対して日本語+英語OCRを実行し、認識テキストを返す。
 * Tesseract.jsは重いので、呼び出し側でローディング表示を行うこと。
 */
export async function runOcr(
  image: string,
  onProgress?: OcrProgress,
): Promise<string> {
  const result = await Tesseract.recognize(image, 'jpn+eng', {
    logger: (m) => {
      if (onProgress && typeof m.progress === 'number') {
        onProgress(m.status, m.progress)
      }
    },
  })
  return result.data.text
}
