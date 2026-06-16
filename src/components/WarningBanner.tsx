interface WarningBannerProps {
  message: string
  variant?: 'warning' | 'error' | 'info'
}

const styles: Record<string, string> = {
  warning: 'bg-amber-50 text-amber-800 border-amber-300',
  error: 'bg-red-50 text-red-800 border-red-300',
  info: 'bg-blue-50 text-blue-800 border-blue-300',
}

export default function WarningBanner({ message, variant = 'warning' }: WarningBannerProps) {
  return (
    <div className={`rounded-lg border px-4 py-3 text-sm font-medium ${styles[variant]}`}>
      {message}
    </div>
  )
}
