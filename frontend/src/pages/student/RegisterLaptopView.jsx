import { useEffect, useState } from 'react'
import { CheckCircle2, Copy, Download, Laptop, QrCode, Save, Upload, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import API from '../../api/axios'
import { buildPhotoUrl } from '../../utils/photoUrl'

export default function RegisterLaptopView() {
  const location = useLocation()
  const navigate = useNavigate()
  const editData = location.state?.edit || null

  const [form, setForm] = useState({
    serialNumber: editData?.serial_number || '',
    brand: editData?.brand || '',
    model: editData?.model || '',
    photo: null,
  })
  const [photoPreview, setPhotoPreview] = useState(
    editData?.photo_url ? buildPhotoUrl(editData.photo_url) : null
  )
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setForm({
      serialNumber: editData?.serial_number || '',
      brand: editData?.brand || '',
      model: editData?.model || '',
      photo: null,
    })
    setPhotoPreview(editData?.photo_url ? buildPhotoUrl(editData.photo_url) : null)
    setError('')
    setSuccess(false)
    setResult(null)
    setCopied(false)
  }, [editData])

  const resetForNew = () => {
    setForm({ serialNumber: '', brand: '', model: '', photo: null })
    setPhotoPreview(null)
    setResult(null)
    setError('')
    setSuccess(false)
    setCopied(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const formData = new FormData()
      formData.append('serialNumber', form.serialNumber)
      formData.append('brand', form.brand)
      formData.append('model', form.model)
      if (form.photo) formData.append('photo', form.photo)

      if (editData) {
        const res = await API.put(`/laptops/${editData.id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        setResult(res.data)
      } else {
        const res = await API.post('/laptops/register', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        setResult(res.data)
      }
      setSuccess(true)
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to process laptop registration. Please check your inputs.'
      )
    } finally {
      setLoading(false)
    }
  }

  const qrImage = result?.qrImage || null
  const qrCode = result?.qrCodeNumber || result?.laptop?.qr_code || editData?.qr_code || ''

  const copyCode = async () => {
    if (!qrCode) return
    try {
      await navigator.clipboard.writeText(qrCode)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  if (success) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden text-center">
          <div className="bg-emerald-500 p-8 text-white">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={48} />
            </div>
            <h2 className="text-2xl font-bold">
              {editData ? 'Update Successful!' : 'Registration Successful!'}
            </h2>
            <p className="text-emerald-50 opacity-90 mt-2">
              {editData
                ? 'Your laptop details have been updated. A guard will re-verify the device before campus entry.'
                : 'Your laptop has been registered and is awaiting security verification.'}
            </p>
          </div>

          <div className="p-8 space-y-8">
            <div className="flex flex-col items-center">
              <p className="text-sm text-gray-500 mb-6">
                {editData
                  ? 'Your unique gate code stays the same after editing your details.'
                  : 'Print or save this QR code and attach it to your laptop.'}
              </p>

              {qrImage ? (
                <div className="p-4 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
                  <img src={qrImage} alt="Laptop QR Code" className="w-48 h-48 mx-auto" />
                </div>
              ) : (
                <div className="w-24 h-24 rounded-3xl bg-blue-50 text-aastu-blue flex items-center justify-center">
                  <QrCode size={44} />
                </div>
              )}

              {qrCode && (
                <div className="mt-6 bg-amber-50 p-4 rounded-2xl border border-amber-100 max-w-sm">
                  <p className="text-xs text-amber-700 font-medium">
                    <strong>Guard Tip:</strong> If the scanner fails, provide this 8-digit code:
                  </p>
                  <div className="text-2xl font-black text-amber-800 tracking-[0.5em] mt-2 font-mono">
                    {qrCode}
                  </div>
                  <button
                    type="button"
                    onClick={copyCode}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-aastu-blue hover:underline"
                  >
                    <Copy size={13} /> {copied ? 'Copied' : 'Copy code'}
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              {qrImage && (
                <a
                  href={qrImage}
                  download="laptop-qr.png"
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-aastu-blue text-white rounded-xl font-bold shadow-lg shadow-aastu-blue/20 hover:bg-blue-700 transition-all"
                >
                  <Download size={20} /> Download QR
                </a>
              )}
              {!editData && (
                <button
                  type="button"
                  onClick={resetForNew}
                  className="flex-1 px-6 py-3 bg-white text-aastu-blue border border-aastu-blue/20 rounded-xl font-bold hover:bg-blue-50 transition-all"
                >
                  Register Another Laptop
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/student/laptops')}
                className="flex-1 px-6 py-3 bg-gray-50 text-gray-700 rounded-xl font-bold hover:bg-gray-100 transition-all"
              >
                Back to Laptops
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">
          {editData ? 'Edit Laptop Details' : 'Register New Laptop'}
        </h1>
        <p className="text-sm text-gray-500">
          {editData
            ? 'Update your device information in the security system.'
            : 'Secure your device by registering it in the AASTU campus security system.'}
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {editData && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800 text-sm leading-relaxed">
              Editing resets verification to <strong>Pending</strong>. A guard will need to re-verify the
              device before campus entry is allowed.
            </div>
          )}

          {error && (
            <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-sm font-medium flex items-center gap-3">
              <X className="bg-rose-500 text-white rounded-full p-0.5" size={16} />
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-gray-400 ml-1">
                Serial Number
              </label>
              <input
                required
                type="text"
                placeholder="e.g. SN-DELL-12345"
                value={form.serialNumber}
                onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-transparent rounded-2xl focus:bg-white focus:border-aastu-blue/20 focus:outline-none transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-gray-400 ml-1">
                Brand Name
              </label>
              <input
                required
                type="text"
                placeholder="e.g. Dell, HP, Apple"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-transparent rounded-2xl focus:bg-white focus:border-aastu-blue/20 focus:outline-none transition-all"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-gray-400 ml-1">
              Laptop Model
            </label>
            <input
              required
              type="text"
              placeholder="e.g. Latitude 5520, MacBook Pro 14"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              className="w-full px-4 py-3 bg-gray-50 border border-transparent rounded-2xl focus:bg-white focus:border-aastu-blue/20 focus:outline-none transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-gray-400 ml-1">
              Device Photo {editData ? '(optional replacement)' : ''}
            </label>
            <div
              className={`relative border-2 border-dashed rounded-3xl p-8 transition-all text-center ${
                photoPreview ? 'border-aastu-blue bg-blue-50/30' : 'border-gray-200 hover:border-aastu-blue/50'
              }`}
            >
              {photoPreview ? (
                <div className="relative inline-block">
                  <img src={photoPreview} alt="Preview" className="max-h-64 rounded-2xl shadow-lg" />
                  <button
                    type="button"
                    onClick={() => {
                      setForm({ ...form, photo: null })
                      setPhotoPreview(null)
                    }}
                    className="absolute -top-2 -right-2 p-1.5 bg-rose-500 text-white rounded-full shadow-lg hover:bg-rose-600 transition-all"
                    aria-label="Remove photo"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <label className="cursor-pointer flex flex-col items-center gap-4">
                  <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400">
                    <Upload size={32} />
                  </div>
                  <div>
                    <p className="font-bold text-gray-700">Click to upload laptop photo</p>
                    <p className="text-xs text-gray-400 mt-1">PNG, JPG or JPEG (Max. 5MB)</p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files[0]
                      if (file) {
                        setForm({ ...form, photo: file })
                        setPhotoPreview(URL.createObjectURL(file))
                      }
                    }}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-aastu-blue text-white rounded-2xl font-bold text-lg shadow-xl shadow-aastu-blue/20 hover:bg-blue-700 disabled:bg-gray-300 disabled:shadow-none transition-all flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Processing...
                </>
              ) : (
                <>
                  {editData ? <Save size={20} /> : <Laptop size={20} />}
                  {editData ? 'Save Changes' : 'Register Device'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100 flex items-start gap-4">
        <div className="p-2 bg-amber-100 rounded-xl text-amber-600">
          <QrCode size={20} />
        </div>
        <div>
          <h4 className="text-sm font-bold text-amber-800">Verification Process</h4>
          <p className="text-xs text-amber-700 leading-relaxed mt-1">
            After registration, your device will be in <strong>Pending</strong> status. A security guard
            must verify the physical device against the registered details at any campus gate before it
            is fully activated.
          </p>
        </div>
      </div>
    </div>
  )
}
