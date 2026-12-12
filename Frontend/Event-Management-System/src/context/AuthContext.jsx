import React, { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext()

const API_URL = import.meta.env.VITE_API_URL || 'https://event-management-system-backend-xgg9.onrender.com/api'

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user_data')
    return savedUser ? JSON.parse(savedUser) : null
  })
  const [token, setToken] = useState(() => {
    return localStorage.getItem('user_token') || null
  })
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login') // 'login' or 'signup'

  const openAuthModal = (mode = 'login') => {
    setAuthMode(mode)
    setIsAuthModalOpen(true)
  }

  const closeAuthModal = () => {
    setIsAuthModalOpen(false)
  }

  // Login handler
  const login = async (email, password) => {
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      const rawText = await res.text()
      let data = {}
      try {
        data = rawText ? JSON.parse(rawText) : {}
      } catch {
        data = {}
      }

      if (!res.ok) {
        throw new Error(data.message || `Server error (${res.status}). Backend may be waking up, please try again.`)
      }

      setUser(data)
      setToken(data.token)
      localStorage.setItem('user_data', JSON.stringify(data))
      localStorage.setItem('user_token', data.token)
      closeAuthModal()
      return { success: true }
    } catch (err) {
      const errorMessage = err.name === 'TypeError' && err.message === 'Failed to fetch'
        ? `Cannot connect to backend server (${API_URL}). Please verify backend is running.`
        : err.message
      return { success: false, error: errorMessage }
    }
  }

  // Signup handler
  const signup = async (name, email, password, role = 'user') => {
    try {
      const res = await fetch(`${API_URL}/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, password, role }),
      })

      const rawText = await res.text()
      let data = {}
      try {
        data = rawText ? JSON.parse(rawText) : {}
      } catch {
        data = {}
      }

      if (!res.ok) {
        throw new Error(data.message || `Server error (${res.status}). Backend may be waking up, please try again.`)
      }

      setUser(data)
      setToken(data.token)
      localStorage.setItem('user_data', JSON.stringify(data))
      localStorage.setItem('user_token', data.token)
      closeAuthModal()
      return { success: true }
    } catch (err) {
      const errorMessage = err.name === 'TypeError' && err.message === 'Failed to fetch'
        ? `Cannot connect to backend server (${API_URL}). Please verify backend is running.`
        : err.message
      return { success: false, error: errorMessage }
    }
  }


  // Logout handler
  const logout = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('user_data')
    localStorage.removeItem('user_token')
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        signup,
        logout,
        isAuthModalOpen,
        authMode,
        openAuthModal,
        closeAuthModal,
        setAuthMode,
        API_URL,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
