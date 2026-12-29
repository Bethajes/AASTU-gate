import API from './axios'

/** Uploads a student photo file and resolves to its stored path. */
export async function uploadStudentPhoto(file) {
  const body = new FormData()
  body.append('photo', file)
  const res = await API.post('/students/upload-photo', body, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res.data.photo
}

/** Student IDs contain a slash, so they are encoded in the path. */
export const updateStudent = (id, fields) => API.put(`/students/${encodeURIComponent(id)}`, fields)
