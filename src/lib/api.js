import axios from 'axios'

const api = axios.create({
  // Koresha Vite Proxy aho guhamagara backend direct
  baseURL: '/api',

  timeout: 15000,

  // Emerera browser gukoresha session cookies
  withCredentials: true,

  headers: {
    'Content-Type': 'application/json',
  },
})

export default api