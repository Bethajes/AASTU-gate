import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import API from '../../api/axios'
import Alert from '../../components/student/Alert'
import PageHeader from '../../components/student/PageHeader'
import PhotoPicker from '../../components/ui/PhotoPicker'
import { formatGateCode } from '../../utils/laptopStatus'
import { buildPhotoUrl } from '../../utils/photoUrl'

const primary =
  'w-full min-h-[52px] px-5 inline-flex items-center justify-center gap-2 rounded-xl bg-aastu-blue text-white font-semibold hover:bg-blue-800 disabled:opacity-60'
const plain =
  'w-full min-h-[50px] px-5 inline-flex items-center justify-center rounded-xl border border-slate-300 font-semibold hover:bg-slate-50'

/** Remounts the form when the student switches between editing and registering. */
export default function RegisterLaptopView() {
  const location = useLocation()
  const laptop = location.state?.edit || null
  return <LaptopForm key={laptop?.id || 'new'} laptop={laptop} />
}

function LaptopForm({ laptop }) {
  const editing = Boolean(laptop)
  const emptyForm = { serialNumber: '', brand: '', model: '' }
  const [form, setForm] = useState(
    editing ? { serialNumber: laptop.serial_number, brand: laptop.brand, model: laptop.model } : emptyForm
  )
  const [photo, setPhoto] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const fields = [
    { name: 'brand', label: 'Brand', placeholder: 'e.g. Dell, HP, Apple' },
    { name: 'model', label: 'Model', placeholder: 'e.g. Latitude 5520' },
    {
      name: 'serialNumber',
      label: 'Serial number',
      placeholder: 'e.g. 5CD1234ABC',
      hint: 'Look at the sticker under the laptop, or in its system settings.',
    },
  ]

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const data = new FormData()
      Object.entries(form).forEach(([key, value]) => data.append(key, value.trim()))
      if (photo) data.append('photo', photo)
      const config = { headers: { 'Content-Type': 'multipart/form-data' } }
      const res = editing
        ? await API.put(`/laptops/${laptop.id}`, data, config)
        : await API.post('/laptops/register', data, config)
      setResult(res.data)
      window.scrollTo(0, 0)
    } catch (err) {
      setError(err.response?.data?.message || 'The laptop could not be saved. Check your connection and try again.')
    } finally {
      setSaving(false)
    }
  }

  const resetForNew = () => {
    setForm(emptyForm)
    setPhoto(null)
    setResult(null)
  }

  if (result) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 text-center">
        <CheckCircle2 size={44} className="mx-auto text-emerald-600" aria-hidden="true" />
        <h1 className="mt-2 text-2xl font-bold text-slate-900">{editing ? 'Changes saved' : 'Laptop registered'}</h1>
        <p className="mt-1.5 text-slate-600">
          {editing
            ? 'A guard has to check the laptop again before it can go through the gate. Your code stays the same.'
            : 'At your next visit to the gate, a guard checks the laptop once. After that you only show this code.'}
        </p>

        {result.qrImage && (
          <>
            <img src={result.qrImage} alt="QR code for this laptop" className="w-56 mx-auto mt-2" />
            <p className="text-2xl font-bold tracking-wider tabular-nums text-aastu-deep">
              {formatGateCode(result.qrCodeNumber)}
            </p>
          </>
        )}

        <div className="grid gap-2.5 mt-5">
          {result.qrImage && (
            <a href={result.qrImage} download={`gate-pass-${result.qrCodeNumber}.png`} className={primary}>
              Save QR code
            </a>
          )}
          <Link to="/student/laptops" className={plain}>Go to my laptops</Link>
          {!editing && (
            <button type="button" onClick={resetForNew} className={plain}>Register another laptop</button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <PageHeader
        title={editing ? 'Edit laptop' : 'Register a laptop'}
        description={
          editing
            ? 'After a change, a guard has to check the laptop again before it can go through the gate.'
            : 'You get a QR code to show at the gate.'
        }
      />

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4">
        {fields.map((field) => (
          <div key={field.name}>
            <label htmlFor={`laptop-${field.name}`} className="block mb-1.5 text-sm font-semibold text-slate-700">
              {field.label}
            </label>
            <input
              id={`laptop-${field.name}`}
              type="text"
              required
              value={form[field.name]}
              onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
              placeholder={field.placeholder}
              autoComplete="off"
              aria-describedby={field.hint ? `laptop-${field.name}-hint` : undefined}
              className="w-full min-h-[50px] px-3.5 rounded-xl border border-slate-300 bg-white placeholder:text-slate-500"
            />
            {field.hint && (
              <p id={`laptop-${field.name}-hint`} className="mt-1.5 text-sm text-slate-600">{field.hint}</p>
            )}
          </div>
        ))}

        <PhotoPicker
          label="Laptop photo"
          value={photo}
          onChange={setPhoto}
          existingUrl={buildPhotoUrl(laptop?.photo_url)}
          disabled={saving}
        />

        {error && <Alert>{error}</Alert>}

        <button type="submit" disabled={saving} className={primary}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Register laptop'}
        </button>
        {editing && <Link to="/student/laptops" className={plain}>Cancel</Link>}
      </form>
    </div>
  )
}
