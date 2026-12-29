import { AlertTriangle, CheckCircle2 } from 'lucide-react'

export default function Alert({ tone = 'error', children, onRetry }) {
  const ok = tone === 'success'
  const Icon = ok ? CheckCircle2 : AlertTriangle
  return (
    <div
      role={ok ? 'status' : 'alert'}
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 rounded-xl border text-sm font-medium ${
        ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
      }`}
    >
      <Icon size={18} className="shrink-0" aria-hidden="true" />
      <span className="flex-1 min-w-[12rem]">{children}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="min-h-[40px] px-4 rounded-lg bg-white border border-rose-200 font-semibold">
          Try again
        </button>
      )}
    </div>
  )
}
