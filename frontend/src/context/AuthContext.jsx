import React, { createContext, useState, useContext, useEffect } from 'react'
import api from '../api'

const AuthContext = createContext()

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [token, setToken] = useState(localStorage.getItem('token'))

    useEffect(() => {
        if (token) {
            api.defaults.headers.common['Authorization'] = `Bearer ${token}`
            fetchUser()
        } else {
            setLoading(false)
        }
    }, [token])

    const fetchUser = async () => {
        try {
            const { data } = await api.get('/auth/me')
            setUser(data)
        } catch (error) {
            console.error('Failed to fetch user', error)
            localStorage.removeItem('token')
            delete api.defaults.headers.common['Authorization']
            setToken(null)
            setUser(null)
        } finally {
            setLoading(false)
        }
    }

    const login = async (email, password) => {
        try {
            const { data } = await api.post('/auth/login', { email, password })
            localStorage.setItem('token', data.token)
            api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`
            setToken(data.token)
            setUser(data.user)
            return { success: true, user: data.user }
        } catch (error) {
            console.error('Login error:', error)
            return { success: false, error: error.response?.data?.message || 'Ошибка входа' }
        }
    }

    const register = async (userData) => {
        try {
            const { data } = await api.post('/auth/register', userData)
            localStorage.setItem('token', data.token)
            api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`
            setToken(data.token)
            setUser(data.user)
            return { success: true, user: data.user }
        } catch (error) {
            console.error('Registration error:', error)
            return { success: false, error: error.response?.data?.message || 'Ошибка регистрации' }
        }
    }

    const logout = () => {
        localStorage.removeItem('token')
        delete api.defaults.headers.common['Authorization']
        setToken(null)
        setUser(null)
    }

    const value = {
        user,
        token,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!user
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )
}