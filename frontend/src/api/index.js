import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('currentUser')
      window.location.href = '/login'
    }
    const message = error.response?.data?.detail || error.message || '请求失败'
    return Promise.reject(new Error(message))
  }
)

export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('token', token)
  } else {
    localStorage.removeItem('token')
  }
}

export const clearAuthToken = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('currentUser')
}

export const usersApi = {
  list: (role) => api.get('/users', { params: { role } }),
  get: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  login: (data) => api.post('/users/login', data),
}

export const horsesApi = {
  list: (status) => api.get('/horses', { params: { status } }),
  get: (id) => api.get(`/horses/${id}`),
  create: (data) => api.post('/horses', data),
  update: (id, data) => api.put(`/horses/${id}`, data),
  remove: (id) => api.delete(`/horses/${id}`),
}

export const healthApi = {
  list: (horseId) => api.get('/health', { params: { horse_id: horseId } }),
  get: (id) => api.get(`/health/${id}`),
  create: (data) => api.post('/health', data),
  update: (id, data) => api.put(`/health/${id}`, data),
  setRest: (recordId, data) => api.post(`/health/${recordId}/rest`, data),
}

export const coursesApi = {
  list: () => api.get('/courses'),
  get: (id) => api.get(`/courses/${id}`),
  create: (data) => api.post('/courses', data),
}

export const schedulesApi = {
  list: (params) => api.get('/schedules', { params }),
  get: (id) => api.get(`/schedules/${id}`),
  create: (data) => api.post('/schedules', data),
  update: (id, data) => api.put(`/schedules/${id}`, data),
  remove: (id) => api.delete(`/schedules/${id}`),
}

export const bookingsApi = {
  list: (params) => api.get('/bookings', { params }),
  get: (id) => api.get(`/bookings/${id}`),
  create: (data) => api.post('/bookings', data),
  update: (id, data) => api.put(`/bookings/${id}`, data),
  remove: (id) => api.delete(`/bookings/${id}`),
}

export const maintenanceApi = {
  list: (params) => api.get('/maintenance', { params }),
  getDue: () => api.get('/maintenance/due'),
  get: (id) => api.get(`/maintenance/${id}`),
  create: (data) => api.post('/maintenance', data),
  update: (id, data) => api.put(`/maintenance/${id}`, data),
}

export default api
