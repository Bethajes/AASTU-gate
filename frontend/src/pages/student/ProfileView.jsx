import { useRef, useState } from 'react'
import { BadgeCheck, Camera, GraduationCap, Mail, ShieldCheck, User } from 'lucide-react'
import API from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import { buildPhotoUrl } from '../../utils/photoUrl'

export default function ProfileView() {
  const { user, updateUser } = useAuth()
  const photoSrc = buildPhotoUrl(user?.photo)
  const fileInputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setError('')
    setSuccess('')

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    const validExtension = /\.(jpe?g|png|webp)$/i.test(file.name || '')
    if ((file.type && !allowedTypes.includes(file.type)) || !validExtension) {
      setError('Please upload a JPG, PNG, or WEBP image')
      e.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Photo must be 5MB or smaller')
      e.target.value = ''
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('photo', file)
      const res = await API.post('/students/me/photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      updateUser({ photo: res.data.photo })
      setSuccess('Photo updated successfully')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload photo')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const details = [
    { label: 'Full Name', value: user?.name, icon: User },
    { label: 'Student ID', value: user?.studentId, icon: BadgeCheck },
    { label: 'University Email', value: user?.email, icon: Mail },
    { label: 'Department', value: user?.department, icon: GraduationCap },
    { label: 'Account Role', value: user?.role === 'STUDENT' ? 'Student' : user?.role, icon: ShieldCheck },
  ]

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">My Profile</h1>
        <p className="text-sm text-gray-500">Your student account information used for laptop registration</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden text-center p-8">
            <div className="relative inline-block mb-6">
              {photoSrc ? (
                <img
                  src={photoSrc}
                  alt={user?.name || 'Student'}
                  className="w-32 h-32 rounded-full object-cover shadow-lg ring-4 ring-white"
                />
              ) : (
                <div className="w-32 h-32 bg-gradient-to-br from-aastu-blue to-blue-700 rounded-full flex items-center justify-center text-white text-4xl font-bold shadow-lg ring-4 ring-white">
                  {user?.name?.charAt(0) || <User size={64} />}
                </div>
              )}
            </div>
            <h2 className="text-xl font-bold text-gray-800">{user?.name || 'Student'}</h2>
            <p className="text-sm text-gray-500 font-medium mt-1">{user?.studentId || '—'}</p>
            <div className="mt-6 pt-6 border-t border-gray-50 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-aastu-blue text-white rounded-xl text-sm font-bold hover:bg-blue-800 disabled:opacity-60 transition-all"
              >
                <Camera size={16} />
                {uploading ? 'Uploading...' : photoSrc ? 'Change Photo' : 'Upload Photo'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                className="hidden"
                aria-label="Upload profile photo"
              />
              {error && <p role="alert" className="text-xs text-rose-600 font-medium">{error}</p>}
              {success && <p className="text-xs text-emerald-600 font-medium">{success}</p>}
              <span className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-xs font-bold uppercase tracking-wider">
                Active Student Account
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-50">
              <h3 className="font-bold text-gray-800">Account Information</h3>
            </div>
            <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
              {details.map(({ label, value, icon: Icon }) => (
                <div key={label} className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                    <Icon size={12} /> {label}
                  </label>
                  <p className="font-bold text-gray-700 break-words">{value || 'Not provided'}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-blue-50 rounded-3xl border border-blue-100 p-6">
            <p className="text-sm text-blue-800 leading-relaxed">
              Your profile details come from your university student record. You can upload or update your own
              photo here. Contact the campus security office if your name, student ID, or department needs to be
              corrected.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
