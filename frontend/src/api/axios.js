import axios from 'axios'
import { DEPLOYED_API_URL } from './backendUrl'

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]'])
const isLocalHost = LOCAL_HOSTNAMES.has(window.location.hostname)

const API = axios.create({
  // In local development, requests go through the Vite proxy (vite.config.js)
  // to the local backend. Deployed builds use Render (see backendUrl.js).
  baseURL: isLocalHost ? '/api' : DEPLOYED_API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

API.interceptors.request.use((req) => {
  const token = localStorage.getItem('token')
  if (token) {
    req.headers.Authorization = `Bearer ${token}`
  }
  return req
})

export default API