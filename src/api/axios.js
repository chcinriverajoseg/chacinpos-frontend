import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
  headers: {
    'Content-Type': 'application/json',
  },
})
api.interceptors.request.use((config) => {
  try {
    const storage = localStorage.getItem('chacinpos-storage')
    if (storage) {
      const parsed = JSON.parse(storage)
      const token = parsed?.state?.token
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    }
  } catch (e) {
    console.error('Error leyendo token:', e)
  }
  return config
})

// Interceptor — maneja errores globales
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Un login con clave incorrecta también responde 401: ahí no hay que recargar la página
    const esLogin = String(error.config?.url || '').includes('/auth/login')
    if (error.response?.status === 401 && !esLogin) {
      // El motivo (plan vencido, negocio suspendido, usuario desactivado) se muestra en el login
      try { sessionStorage.setItem('chacinpos-aviso', error.response.data?.error || '') } catch {}
      localStorage.removeItem('chacinpos-storage')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api