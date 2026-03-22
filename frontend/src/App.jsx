import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ActiveGamesProvider } from './context/ActiveGamesContext'
import Navbar from './components/Navbar'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import QuizCreate from './pages/QuizCreate'
import QuizEdit from './pages/QuizEdit'
import RoomHost from './pages/RoomHost'
import RoomJoin from './pages/RoomJoin'
import QuizGame from './pages/QuizGame'
import Profile from './pages/Profile'
import Leaderboard from './pages/Leaderboard'
import MyHistory from './pages/MyHistory'
import OrganizerHistory from './pages/OrganizerHistory'
import GameDetails from './pages/GameDetails'
import ActiveGameGuard from './components/ActiveGameGuard'

const ProtectedRoute = ({ children, roles = [] }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return (
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Загрузка...</span>
          </div>
        </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (roles.length && !roles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return children
}

const AppContent = () => {
  const { user } = useAuth()

  return (
      <>
        <Navbar />
        <div className="container mt-4">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route path="/" element={
              <ProtectedRoute>
                {user?.role === 'organizer' ? <Dashboard /> : <Navigate to="/room/join" replace />}
              </ProtectedRoute>
            } />

            <Route path="/quiz/create" element={
              <ProtectedRoute roles={['organizer']}>
                <QuizCreate />
              </ProtectedRoute>
            } />
            <Route path="/quiz/edit/:id" element={
              <ProtectedRoute roles={['organizer']}>
                <QuizEdit />
              </ProtectedRoute>
            } />
            <Route path="/room/host/:roomCode" element={
              <ProtectedRoute roles={['organizer']}>
                <RoomHost />
              </ProtectedRoute>
            } />

            <Route path="/room/join" element={
              <ProtectedRoute roles={['participant']}>
                <ActiveGameGuard>
                  <RoomJoin />
                </ActiveGameGuard>
              </ProtectedRoute>
            } />

            <Route path="/game/:roomCode" element={
              <ProtectedRoute>
                <QuizGame />
              </ProtectedRoute>
            } />
            <Route path="/leaderboard/:roomCode" element={
              <ProtectedRoute>
                <Leaderboard />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />

            <Route path="/history" element={
              <ProtectedRoute>
                {user?.role === 'organizer' ? <OrganizerHistory /> : <MyHistory />}
              </ProtectedRoute>
            } />
            <Route path="/history/game/:gameId" element={
              <ProtectedRoute>
                <GameDetails />
              </ProtectedRoute>
            } />

            <Route path="*" element={
              <div className="text-center mt-5">
                <h1>404</h1>
                <p>Страница не найдена</p>
              </div>
            } />
          </Routes>
        </div>
      </>
  )
}

function App() {
  return (
      <AuthProvider>
        <ActiveGamesProvider>
          <AppContent />
        </ActiveGamesProvider>
      </AuthProvider>
  )
}

export default App