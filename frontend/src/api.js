import axios from 'axios'
import io from 'socket.io-client'

const api = axios.create({
    baseURL: '/api',
    headers: { 'Content-Type': 'application/json' }
})

// Интерсептор для добавления токена
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token')
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
        return config
    },
    (error) => {
        return Promise.reject(error)
    }
)

// Интерсептор для обработки ошибок
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token')
            delete api.defaults.headers.common['Authorization']
            window.location.href = '/login'
        }
        return Promise.reject(error)
    }
)

export const socket = (token) => {
    return io('/', {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000
    })
}

// API для работы с историей
export const historyAPI = {
    getMyHistory: () => api.get('/history/my'),
    getOrganizedHistory: () => api.get('/history/organized'),
    getGameDetails: (gameId) => api.get(`/history/game/${gameId}`),
    getStats: () => api.get('/history/stats')
}

export default api