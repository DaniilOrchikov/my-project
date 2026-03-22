import React, { createContext, useState, useContext, useEffect } from 'react'
import api from '../api'

const ActiveGamesContext = createContext()

export const useActiveGames = () => useContext(ActiveGamesContext)

export const ActiveGamesProvider = ({ children }) => {
    const [activeGame, setActiveGame] = useState(null) // для участника
    const [activeRooms, setActiveRooms] = useState([]) // для организатора

    // Загружаем активные игры из localStorage при старте
    useEffect(() => {
        const savedActiveGame = localStorage.getItem('activeGame')
        if (savedActiveGame) {
            setActiveGame(JSON.parse(savedActiveGame))
        }

        const savedActiveRooms = localStorage.getItem('activeRooms')
        if (savedActiveRooms) {
            setActiveRooms(JSON.parse(savedActiveRooms))
        }
    }, [])

    // Для участника - присоединиться к игре
    const joinGame = (roomCode, quizId, quizTitle) => {
        const gameData = { roomCode, quizId, quizTitle, joinedAt: Date.now() }
        setActiveGame(gameData)
        localStorage.setItem('activeGame', JSON.stringify(gameData))
    }

    // Для участника - завершить игру
    const leaveGame = () => {
        setActiveGame(null)
        localStorage.removeItem('activeGame')
    }

    // Для организатора - создать комнату
    const addActiveRoom = (roomCode, quizId, quizTitle) => {
        const roomData = { roomCode, quizId, quizTitle, createdAt: Date.now() }
        setActiveRooms(prev => {
            const exists = prev.some(r => r.roomCode === roomCode)
            if (exists) return prev
            const newRooms = [...prev, roomData]
            localStorage.setItem('activeRooms', JSON.stringify(newRooms))
            return newRooms
        })
    }

    // Для организатора - удалить комнату
    const removeActiveRoom = (roomCode) => {
        setActiveRooms(prev => {
            const newRooms = prev.filter(r => r.roomCode !== roomCode)
            localStorage.setItem('activeRooms', JSON.stringify(newRooms))
            return newRooms
        })
    }

    // Проверка, активна ли игра у участника
    const hasActiveGame = () => {
        return activeGame !== null
    }

    // Проверка, есть ли активные комнаты у организатора
    const hasActiveRooms = () => {
        return activeRooms.length > 0
    }

    const value = {
        activeGame,
        activeRooms,
        joinGame,
        leaveGame,
        addActiveRoom,
        removeActiveRoom,
        hasActiveGame,
        hasActiveRooms
    }

    return (
        <ActiveGamesContext.Provider value={value}>
            {children}
        </ActiveGamesContext.Provider>
    )
}