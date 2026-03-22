import React, { useState, useEffect } from 'react'
import { Alert, Button, Card, Spinner } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { useActiveGames } from '../context/ActiveGamesContext'
import api from '../api'

const ActiveGameGuard = ({ children }) => {
    const { activeGame, leaveGame } = useActiveGames()
    const [checking, setChecking] = useState(true)
    const [validGame, setValidGame] = useState(null)
    const navigate = useNavigate()

    useEffect(() => {
        const checkGameStatus = async () => {
            if (activeGame) {
                try {
                    const { data } = await api.get(`/rooms/${activeGame.roomCode}/status`)
                    if (data.status === 'finished') {
                        leaveGame()
                        setValidGame(null)
                    } else {
                        setValidGame(activeGame)
                    }
                } catch (err) {
                    // Если комната не найдена (404), очищаем активную игру
                    if (err.response?.status === 404) {
                        leaveGame()
                        setValidGame(null)
                    } else {
                        setValidGame(activeGame)
                    }
                }
            }
            setChecking(false)
        }
        checkGameStatus()
    }, [activeGame, leaveGame])

    const handleLeaveGame = async () => {
        if (validGame) {
            try {
                await api.post(`/rooms/${validGame.roomCode}/leave`)
                leaveGame()
                setValidGame(null)
                navigate('/room/join')
            } catch (err) {
                alert('Ошибка при выходе из игры')
            }
        }
    }

    const handleReturnToGame = () => {
        navigate(`/game/${validGame.roomCode}`)
    }

    if (checking) {
        return (
            <div className="text-center mt-5">
                <Spinner animation="border" />
            </div>
        )
    }

    if (validGame) {
        return (
            <Card className="text-center">
                <Card.Body>
                    <Card.Title>У вас есть активная игра!</Card.Title>
                    <Card.Text>
                        Вы уже участвуете в квизе "{validGame.quizTitle}".
                        Вы можете вернуться к нему или покинуть игру.
                    </Card.Text>
                    <div className="d-flex justify-content-center gap-3">
                        <Button
                            variant="primary"
                            onClick={handleReturnToGame}
                        >
                            Вернуться к игре
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleLeaveGame}
                        >
                            Покинуть игру
                        </Button>
                    </div>
                </Card.Body>
            </Card>
        )
    }

    return children
}

export default ActiveGameGuard