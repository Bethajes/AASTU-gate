import { useState } from 'react'
import { Copy, Download } from 'lucide-react'
import Modal from '../ui/Modal'
import StatusBadge from './StatusBadge'
import { useAuth } from '../../context/AuthContext'
import { formatGateCode, laptopStatus } from '../../utils/laptopStatus'

const NOTES = {
  PENDING: 'A guard has to check this laptop once before it can go through. Show them this pass.',
  LOST: 'You reported this laptop as lost. Mark it as found before you use the pass.',
  STOLEN: 'You reported this laptop as stolen. It cannot leave campus until security clears it.',
  BLOCKED: 'Security has blocked this laptop. Visit the campus security office.',
}

/** The pass a student holds up at the gate: large QR code, number and owner. */
export default function GatePassModal({ laptop, onClose }) {
  const { user } = useAuth()
  const [copied, setCopied] = useState(false)
  const note = NOTES[laptopStatus(laptop).key]

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(laptop.qr_code)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Modal title="Gate pass" onClose={onClose}>
      <div className="text-center">
        <p className="text-lg font-bold">{laptop.brand} {laptop.model}</p>
        <p className="text-sm text-slate-600 mb-2 break-all">Serial {laptop.serial_number}</p>
        <StatusBadge laptop={laptop} />

        {laptop.qr_image && (
          <img
            src={laptop.qr_image}
            alt={`QR code for ${laptop.brand} ${laptop.model}`}
            className="w-[min(72vw,280px)] mx-auto my-2"
          />
        )}
        <p className="text-[2rem] leading-tight font-bold tracking-wider tabular-nums text-aastu-deep">
          {formatGateCode(laptop.qr_code)}
        </p>
        <p className="text-sm text-slate-600">If the scanner does not work, read this number to the guard.</p>

        {note && (
          <p className="mt-4 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 text-left">
            {note}
          </p>
        )}

        <p className="mt-4 pt-4 border-t border-dashed border-slate-300 font-semibold">{user?.name}</p>
        <p className="text-sm text-slate-600">{user?.studentId}</p>

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <button
            type="button"
            onClick={copyCode}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 font-semibold text-sm hover:bg-slate-50"
          >
            <Copy size={17} aria-hidden="true" /> {copied ? 'Copied' : 'Copy number'}
          </button>
          {laptop.qr_image && (
            <a
              href={laptop.qr_image}
              download={`gate-pass-${laptop.qr_code}.png`}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-aastu-blue text-white font-semibold text-sm hover:bg-blue-800"
            >
              <Download size={17} aria-hidden="true" /> Save QR code
            </a>
          )}
        </div>
      </div>
    </Modal>
  )
}
