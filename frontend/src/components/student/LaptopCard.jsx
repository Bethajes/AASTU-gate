import { Laptop, QrCode, ShieldCheck, MapPin, Edit3, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { buildPhotoUrl } from '../../utils/photoUrl'

export default function LaptopCard({
  laptop,
  onEdit,
  onRegenerate,
  onReport,
  onFound,
  regenerating = false,
  regenerated = null,
}) {
  const verificationStatus = laptop.verification_status || 'PENDING'
  const securityStatus = laptop.security_status || 'ACTIVE'
  const isVerified = verificationStatus === 'VERIFIED'
  const isBlocked = verificationStatus === 'BLOCKED'
  const isOnCampus = laptop.is_in_campus
  const hasSecurityAlert = ['LOST', 'STOLEN'].includes(securityStatus)

  const verificationBadge = isVerified
    ? { label: 'Verified', className: 'bg-emerald-500 text-white' }
    : isBlocked
      ? { label: 'Blocked', className: 'bg-rose-600 text-white' }
      : { label: 'Pending', className: 'bg-amber-500 text-white' }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-all group">
      <div className="flex flex-col sm:flex-row h-full">
        {/* Laptop Photo Section */}
        <div className="w-full sm:w-48 h-48 sm:h-auto relative overflow-hidden bg-gray-50">
          {laptop.photo_url ? (
            <img
              src={buildPhotoUrl(laptop.photo_url)}
              alt={laptop.brand}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Laptop size={48} className="text-gray-200" />
            </div>
          )}

          {/* Status Badges on Image */}
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm ${verificationBadge.className}`}>
              {isVerified ? <ShieldCheck size={12} /> : <AlertTriangle size={12} />}
              {verificationBadge.label}
            </span>
            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm ${
              isOnCampus ? 'bg-blue-600 text-white' : 'bg-gray-600 text-white'
            }`}>
              <MapPin size={12} />
              {isOnCampus ? 'On Campus' : 'Off Campus'}
            </span>
            {hasSecurityAlert && (
              <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm bg-rose-600 text-white">
                <AlertTriangle size={12} />
                {securityStatus}
              </span>
            )}
          </div>
        </div>

        {/* Info Section */}
        <div className="flex-1 p-6 flex flex-col">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h3 className="text-lg font-bold text-gray-800">{laptop.brand} {laptop.model}</h3>
              <p className="text-xs font-medium text-gray-400 uppercase tracking-widest mt-0.5">SERIAL: {laptop.serial_number}</p>
            </div>
            <div className="p-2 bg-gray-50 rounded-xl">
              <QrCode size={20} className="text-aastu-blue" />
            </div>
          </div>

          {laptop.report_reason && hasSecurityAlert && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-1.5 mb-2">
              Reason: {laptop.report_reason}
            </p>
          )}

          <div className="mt-2 flex flex-wrap gap-4 items-center">
            <div className="flex flex-col">
              <span className="text-[10px] text-gray-400 font-bold uppercase">Unique Code</span>
              <span className="text-sm font-mono font-bold text-aastu-blue tracking-wider">{laptop.qr_code || '—'}</span>
            </div>
            <div className="h-8 w-px bg-gray-100"></div>
            <div className="flex flex-col">
              <span className="text-[10px] text-gray-400 font-bold uppercase">Security Status</span>
              <span className={`text-sm font-bold ${
                hasSecurityAlert ? 'text-rose-600' : isVerified ? 'text-emerald-600' : 'text-amber-600'
              }`}>
                {hasSecurityAlert ? securityStatus : isVerified ? 'Secure' : isBlocked ? 'Blocked' : 'Awaiting Review'}
              </span>
            </div>
          </div>

          {regenerated && (
            <div className="mt-4 flex items-center gap-4 p-3 rounded-xl bg-amber-50 border border-amber-200">
              {regenerated.qrImage && (
                <img src={regenerated.qrImage} alt="New QR code" className="w-16 h-16 rounded-lg bg-white" />
              )}
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-widest text-amber-700">New gate code</span>
                <span className="text-lg font-black font-mono tracking-widest text-aastu-blue">{regenerated.qrCodeNumber}</span>
                {regenerated.qrImage && (
                  <a href={regenerated.qrImage} download="laptop-qr.png" className="text-[11px] font-bold text-aastu-blue hover:underline">
                    Download QR
                  </a>
                )}
              </div>
            </div>
          )}

          <div className="mt-auto pt-6 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(laptop)}
              className="flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-50 text-gray-700 rounded-xl font-bold text-xs hover:bg-gray-100 transition-all"
            >
              <Edit3 size={14} /> Edit Details
            </button>
            <button
              type="button"
              onClick={() => onRegenerate(laptop.id)}
              disabled={regenerating}
              className="flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-2.5 bg-aastu-blue/5 text-aastu-blue rounded-xl font-bold text-xs hover:bg-aastu-blue/10 disabled:opacity-60 transition-all"
            >
              <QrCode size={14} /> {regenerating ? 'Regenerating…' : 'New QR Code'}
            </button>
            {hasSecurityAlert ? (
              <button
                type="button"
                onClick={() => onFound(laptop)}
                className="flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-50 text-emerald-700 rounded-xl font-bold text-xs hover:bg-emerald-100 transition-all"
              >
                <CheckCircle2 size={14} /> Found it
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onReport(laptop, 'LOST')}
                  disabled={securityStatus === 'LOST'}
                  className="flex-1 min-w-[100px] flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-50 text-amber-700 rounded-xl font-bold text-xs hover:bg-amber-100 disabled:opacity-50 transition-all"
                >
                  <AlertTriangle size={14} /> Report Lost
                </button>
                <button
                  type="button"
                  onClick={() => onReport(laptop, 'STOLEN')}
                  disabled={securityStatus === 'STOLEN'}
                  className="flex-1 min-w-[100px] flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-50 text-rose-700 rounded-xl font-bold text-xs hover:bg-rose-100 disabled:opacity-50 transition-all"
                >
                  <AlertTriangle size={14} /> Report Stolen
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
