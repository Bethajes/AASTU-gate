import { AlertTriangle, Clock3, ShieldCheck } from 'lucide-react'
import { laptopStatus } from '../../utils/laptopStatus'

const TONES = {
  ok: { className: 'bg-emerald-50 text-emerald-800 border-emerald-200', Icon: ShieldCheck },
  wait: { className: 'bg-amber-50 text-amber-900 border-amber-200', Icon: Clock3 },
  bad: { className: 'bg-rose-50 text-rose-800 border-rose-200', Icon: AlertTriangle },
}

export default function StatusBadge({ laptop }) {
  const status = laptopStatus(laptop)
  const tone = TONES[status.tone]
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[13px] font-semibold ${tone.className}`}>
      <tone.Icon size={14} aria-hidden="true" />
      {status.label}
    </span>
  )
}
