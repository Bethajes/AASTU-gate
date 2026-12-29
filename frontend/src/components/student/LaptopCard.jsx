import { CheckCircle2, Pencil, QrCode, RefreshCw, ShieldAlert } from 'lucide-react'
import { formatGateCode, isReported } from '../../utils/laptopStatus'
import LaptopPhoto from './LaptopPhoto'
import StatusBadge from './StatusBadge'

const secondary =
  'min-h-[46px] px-3 inline-flex items-center justify-center gap-2 rounded-xl border text-sm font-semibold disabled:opacity-50'

export default function LaptopCard({ laptop, onShowPass, onEdit, onRegenerate, onReport, onFound }) {
  const reported = isReported(laptop)

  return (
    <article className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
      <div className="flex items-start gap-3.5">
        <LaptopPhoto laptop={laptop} className="w-20 h-20 sm:w-28 sm:h-28" />
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-slate-900 leading-snug break-words">{laptop.brand} {laptop.model}</h2>
          <p className="text-sm text-slate-600 break-all">Serial {laptop.serial_number}</p>
          <p className="text-sm text-slate-600 mb-1.5">{laptop.is_in_campus ? 'On campus' : 'Off campus'}</p>
          <StatusBadge laptop={laptop} />
        </div>
      </div>

      {reported && laptop.report_reason && (
        <p className="mt-3 px-3.5 py-2.5 rounded-xl bg-rose-50 text-sm text-rose-900 break-words">
          Your report: {laptop.report_reason}
        </p>
      )}

      <button
        type="button"
        onClick={() => onShowPass(laptop)}
        className="w-full mt-4 min-h-[52px] px-4 flex items-center justify-center gap-2.5 rounded-xl bg-aastu-blue text-white font-semibold hover:bg-blue-800"
      >
        <QrCode size={21} aria-hidden="true" />
        <span>Show pass</span>
        <span className="tabular-nums tracking-wide font-medium text-white/85">{formatGateCode(laptop.qr_code)}</span>
      </button>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-2.5 mt-2.5">
        <button type="button" onClick={() => onEdit(laptop)} className={`${secondary} border-slate-300 text-slate-700 hover:bg-slate-50`}>
          <Pencil size={16} aria-hidden="true" /> Edit
        </button>
        <button type="button" onClick={() => onRegenerate(laptop)} className={`${secondary} border-slate-300 text-slate-700 hover:bg-slate-50`}>
          <RefreshCw size={16} aria-hidden="true" /> New code
        </button>
        {reported ? (
          <button
            type="button"
            onClick={() => onFound(laptop)}
            className={`${secondary} col-span-2 sm:col-span-1 xl:col-span-2 border-emerald-300 text-emerald-800 hover:bg-emerald-50`}
          >
            <CheckCircle2 size={16} aria-hidden="true" /> I found it
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onReport(laptop)}
            className={`${secondary} col-span-2 sm:col-span-1 xl:col-span-2 border-rose-200 text-rose-700 hover:bg-rose-50`}
          >
            <ShieldAlert size={16} aria-hidden="true" /> Report lost or stolen
          </button>
        )}
      </div>
    </article>
  )
}
