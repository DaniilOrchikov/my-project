import React, { useState, useEffect } from 'react'
import { Form, Button, Card, Alert, Spinner } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import { useActiveGames } from '../context/ActiveGamesContext'

const RoomJoin = () => {
    const [code, setCode] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [activeGameInfo, setActiveGameInfo] = useState(null)
    const [checking, setChecking] = useState(true)
    const navigate = useNavigate()
    const { activeGame, joinGame, leaveGame } = useActiveGames()

    useEffect(() => {
        const checkActiveGame = async () => {
            if (activeGame) {
                try {
                    const { data } = await api.get(`/rooms/${activeGame.roomCode}/status`)
                    if (data.status === 'finished') {
                        leaveGame()
                        setActiveGameInfo(null)
                    } else {
                        setActiveGameInfo(activeGame)
                    }
                } catch (err) {
                    // Если комната не найдена (404), очищаем активную игру
                    if (err.response?.status === 404) {
                        leaveGame()
                        setActiveGameInfo(null)
                    } else {
                        setActiveGameInfo(activeGame)
                    }
                }
            }
            setChecking(false)
        }
        checkActiveGame()
    }, [activeGame, leaveGame])

    const handleReturnToGame = () => {
        navigate(`/game/${activeGameInfo.roomCode}`)
    }

    const handleLeaveGame = async () => {
        if (activeGameInfo && window.confirm('Вы уверены, что хотите покинуть игру?')) {
            try {
                await api.post(`/rooms/${activeGameInfo.roomCode}/leave`)
                leaveGame()
                setActiveGameInfo(null)
            } catch (err) {
                setError(err.response?.data?.message || 'Ошибка при выходе из игры')
            }
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        try {
            const { data } = await api.post('/rooms/join', { code: code.toUpperCase() })
            joinGame(code.toUpperCase(), data.quiz._id, data.quiz.title)
            navigate(`/game/${code.toUpperCase()}`)
        } catch (err) {
            setError(err.response?.data?.message || 'Ошибка подключения')
        } finally {
            setLoading(false)
        }
    }

    if (checking) {
        return (
            <div className="text-center mt-5">
                <Spinner animation="border" />
            </div>
        )
    }

    if (activeGameInfo) {
        return (
            <Card style={{ maxWidth: '500px', margin: 'auto' }}>
                <Card.Body className="text-center">
                    <h3>У вас есть активная игра!</h3>
                    <Card.Text className="mt-3">
                        <strong>Квиз:</strong> {activeGameInfo.quizTitle}<br />
                        <strong>Код комнаты:</strong> {activeGameInfo.roomCode}
                    </Card.Text>
                    <div className="d-flex justify-content-center gap-3 mt-4">
                        <Button variant="primary" onClick={handleReturnToGame}>
                            Вернуться к игре
                        </Button>
                        <Button variant="danger" onClick={handleLeaveGame}>
                            Покинуть игру
                        </Button>
                    </div>
                </Card.Body>
            </Card>
        )
    }

    return (
        <Card style={{ maxWidth: '400px', margin: 'auto' }}>
            <Card.Body>
                <h2 className="text-center">Присоединиться к квизу</h2>
                {error && <Alert variant="danger">{error}</Alert>}
                <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-3">
                        <Form.Label>Код комнаты</Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="6-значный код"
                            value={code}
                            onChange={(e) => setCode(e.target.value.toUpperCase())}
                            required
                            disabled={loading}
                        />
                    </Form.Group>
                    <Button type="submit" variant="primary" className="w-100" disabled={loading}>
                        {loading ? 'Подключение...' : 'Присоединиться'}
                    </Button>
                </Form>
            </Card.Body>
        </Card>
    )
}

export default RoomJoin