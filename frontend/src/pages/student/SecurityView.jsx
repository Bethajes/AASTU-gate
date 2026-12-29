import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Laptop,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import API from '../../api/axios'
import { formatDateTime } from '../../utils/time'

export default function SecurityView() {
  const [laptops, setLaptops] = useState([])
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchSecurityData = useCallback(async () => {
    try {
      setError('')
      setLoading(true)
      const [laptopsRes, activityRes] = await Promise.all([
        API.get('/laptops/my'),
        API.get('/laptops/my/activity').catch(() => ({ data: [] })),
      ])
      setLaptops(Array.isArray(laptopsRes.data) ? laptopsRes.data : [])
      setActivity(Array.isArray(activityRes.data) ? activityRes.data : [])
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load security status.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSecurityData()
  }, [fetchSecurityData])

  const summary = useMemo(() => {
    const onCampus = laptops.filter((laptop) => laptop.is_in_campus).length
    const verified = laptops.filter((laptop) => laptop.verification_status === 'VERIFIED').length
    const alerts = laptops.filter(
      (laptop) =>
        ['LOST', 'STOLEN'].includes(laptop.security_status) ||
        laptop.verification_status === 'BLOCKED'
    ).length
    return { total: laptops.length, onCampus, verified, alerts }
  }, [laptops])

  const latestScan = activity[0] || null
  const allSecure = summary.total > 0 && summary.alerts === 0

  const statusBadge = summary.alerts > 0
    ? { label: `${summary.alerts} Alert${summary.alerts !== 1 ? 's' : ''}`, className: 'bg-rose-50 text-rose-600' }
    : summary.total === 0
      ? { label: 'No Devices Registered', className: 'bg-gray-100 text-gray-500' }
      : allSecure
        ? { label: 'All Devices Secure', className: 'bg-emerald-50 text-emerald-600' }
        : { label: 'Pending Verification', className: 'bg-amber-50 text-amber-600' }

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-16 bg-gray-100 rounded-2xl"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-40 bg-gray-100 rounded-3xl"></div>
          ))}
        </div>
        <div className="h-72 bg-gray-100 rounded-3xl"></div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Security Status</h1>
          <p className="text-sm text-gray-500">Monitor your device movement and gate verification history</p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`px-4 py-2 rounded-xl flex items-center gap-2 ${statusBadge.className}`}>
            <div className="w-2 h-2 bg-current rounded-full"></div>
            <span className="text-xs font-bold uppercase tracking-wider">{statusBadge.label}</span>
          </div>
          <button
            type="button"
            onClick={fetchSecurityData}
            className="p-2.5 bg-white border border-gray-100 rounded-xl text-gray-500 hover:text-aastu-blue hover:border-aastu-blue/20 transition-all"
            aria-label="Refresh security status"
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-sm font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-4">
            <Activity size={20} />
          </div>
          <h3 className="font-bold text-gray-800">Current Presence</h3>
          <p className="text-2xl font-black text-aastu-blue mt-1">
            {summary.total === 0
              ? 'No Devices'
              : summary.onCampus > 0
                ? `${summary.onCampus} On Campus`
                : 'Off Campus'}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {summary.total === 0
              ? 'Register a laptop to start tracking'
              : `Across ${summary.total} registered device${summary.total === 1 ? '' : 's'}`}
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-4">
            <Clock size={20} />
          </div>
          <h3 className="font-bold text-gray-800">Last Gate Scan</h3>
          <p className="text-lg font-black text-indigo-600 mt-1 leading-snug">
            {latestScan ? `${latestScan.action} · ${latestScan.brand || ''} ${latestScan.model || ''}`.trim() : 'No scans yet'}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {latestScan ? formatDateTime(latestScan.scanned_at) : 'Your gate activity will appear here'}
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${
              summary.alerts > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            {summary.alerts > 0 ? <AlertTriangle size={20} /> : <ShieldCheck size={20} />}
          </div>
          <h3 className="font-bold text-gray-800">Security Overview</h3>
          <p className={`text-2xl font-black mt-1 ${summary.alerts > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {summary.alerts > 0 ? `${summary.alerts} Alert${summary.alerts !== 1 ? 's' : ''}` : summary.total > 0 ? 'Clear' : '—'}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {summary.verified} of {summary.total} device{summary.total === 1 ? '' : 's'} verified
          </p>
        </div>
      </div>

      {laptops.length > 0 && (
        <section className="space-y-6">
          <h2 className="text-xl font-bold text-gray-800">Registered Devices</h2>
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden divide-y divide-gray-50">
            {laptops.map((laptop) => {
              const hasAlert = ['LOST', 'STOLEN'].includes(laptop.security_status)
              return (
                <div key={laptop.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                        hasAlert ? 'bg-rose-50 text-rose-600' : 'bg-gray-50 text-aastu-blue'
                      }`}
                    >
                      {hasAlert ? <AlertTriangle size={20} /> : <Laptop size={20} />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-gray-800 text-sm truncate">
                        {laptop.brand} {laptop.model}
                      </p>
                      <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider truncate">
                        {laptop.serial_number}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                        laptop.verification_status === 'VERIFIED'
                          ? 'bg-emerald-50 text-emerald-600'
                          : laptop.verification_status === 'BLOCKED'
                            ? 'bg-rose-50 text-rose-600'
                            : 'bg-amber-50 text-amber-600'
                      }`}
                    >
                      {laptop.verification_status || 'PENDING'}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                        hasAlert ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
                      }`}
                    >
                      {laptop.security_status || 'ACTIVE'}
                    </span>
                    <span className="px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-gray-50 text-gray-500 flex items-center gap-1">
                      <MapPin size={11} /> {laptop.is_in_campus ? 'On Campus' : 'Off Campus'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="space-y-6">
        <h2 className="text-xl font-bold text-gray-800">Recent Gate Activity</h2>
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          {activity.length > 0 ? (
            <div className="divide-y divide-gray-50">
              {activity.map((log) => {
                const isEntry = log.action === 'ENTRY'
                const isExit = log.action === 'EXIT'
                return (
                  <div
                    key={log.id}
                    className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/50 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                          isEntry
                            ? 'bg-emerald-50 text-emerald-600'
                            : isExit
                              ? 'bg-blue-50 text-blue-600'
                              : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        <ArrowUpRight size={20} className={isExit ? 'rotate-180' : 'rotate-0'} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-gray-800">
                            {log.brand} {log.model}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-tighter ${
                              isEntry
                                ? 'bg-emerald-100 text-emerald-700'
                                : isExit
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {log.action}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 mt-1">
                          <p className="text-xs text-gray-500 flex items-center gap-1">
                            <Clock size={12} /> {formatDateTime(log.scanned_at)}
                          </p>
                          <p className="text-xs text-gray-500 flex items-center gap-1">
                            <MapPin size={12} /> {log.serial_number}
                          </p>
                          {log.scanned_by_name && (
                            <p className="text-xs text-gray-500">Guard: {log.scanned_by_name}</p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-3 py-1 bg-gray-50 text-gray-500 rounded-lg text-[10px] font-bold uppercase tracking-widest border border-gray-100">
                        {log.scan_type || 'GATE'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="p-16 text-center">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Activity className="text-gray-200" size={30} />
              </div>
              <p className="font-bold text-gray-700">No gate activity yet</p>
              <p className="text-sm text-gray-400 mt-1">
                Entry, exit, and verification scans for your laptops will appear here.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
