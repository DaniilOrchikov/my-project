import React, { useEffect, useState } from 'react'
import { Table, Button, Spinner, Alert, Card, Badge } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import { useActiveGames } from '../context/ActiveGamesContext'

const Dashboard = () => {
    const [quizzes, setQuizzes] = useState([])
    const [activeRooms, setActiveRooms] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const navigate = useNavigate()
    const { addActiveRoom, removeActiveRoom } = useActiveGames()

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [quizzesRes, roomsRes] = await Promise.all([
                    api.get('/quizzes/my'),
                    api.get('/rooms/my/active')
                ])
                setQuizzes(quizzesRes.data)
                setActiveRooms(roomsRes.data)
                // Синхронизируем с localStorage
                roomsRes.data.forEach(room => {
                    addActiveRoom(room.code, room.quizId._id, room.quizId.title)
                })
            } catch (err) {
                setError('Не удалось загрузить данные')
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [addActiveRoom])

    const handleStart = async (quizId, quizTitle) => {
        try {
            const { data } = await api.post('/rooms/create', { quizId })
            addActiveRoom(data.code, quizId, quizTitle)
            navigate(`/room/host/${data.code}`)
        } catch (err) {
            alert(err.response?.data?.message || 'Ошибка создания комнаты')
        }
    }

    const handleStopRoom = async (roomCode) => {
        if (window.confirm('Остановить ожидание игроков? Комната будет закрыта.')) {
            try {
                await api.post(`/rooms/${roomCode}/stop`)
                removeActiveRoom(roomCode)
                setActiveRooms(prev => prev.filter(r => r.code !== roomCode))
            } catch (err) {
                alert('Ошибка при остановке комнаты')
            }
        }
    }

    const handleDelete = async (id) => {
        if (window.confirm('Удалить квиз?')) {
            try {
                await api.delete(`/quizzes/${id}`)
                setQuizzes(quizzes.filter(q => q._id !== id))
            } catch (err) {
                alert('Ошибка удаления')
            }
        }
    }

    if (loading) return <Spinner animation="border" />
    if (error) return <Alert variant="danger">{error}</Alert>

    const waitingRooms = activeRooms.filter(room => room.status === 'waiting')
    const activeRunningRooms = activeRooms.filter(room => room.status === 'active')

    return (
        <div>
            <h2>Мои квизы</h2>

            {waitingRooms.length > 0 && (
                <Card className="mb-4">
                    <Card.Body>
                        <h5>Активные комнаты (ожидание)</h5>
                        <Table striped bordered hover size="sm">
                            <thead>
                            <tr>
                                <th>Код комнаты</th>
                                <th>Квиз</th>
                                <th>Создана</th>
                                <th>Действия</th>
                            </tr>
                            </thead>
                            <tbody>
                            {waitingRooms.map(room => (
                                <tr key={room.code}>
                                    <td><Badge bg="primary">{room.code}</Badge></td>
                                    <td>{room.quizId.title}</td>
                                    <td>{new Date(room.createdAt).toLocaleString()}</td>
                                    <td>
                                        <Button
                                            variant="success"
                                            size="sm"
                                            onClick={() => navigate(`/room/host/${room.code}`)}
                                            className="me-2"
                                        >
                                            Продолжить
                                        </Button>
                                        <Button
                                            variant="danger"
                                            size="sm"
                                            onClick={() => handleStopRoom(room.code)}
                                        >
                                            Остановить
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </Table>
                    </Card.Body>
                </Card>
            )}

            {activeRunningRooms.length > 0 && (
                <Card className="mb-4">
                    <Card.Body>
                        <h5>Активные игры (идут)</h5>
                        <Table striped bordered hover size="sm">
                            <thead>
                            <tr>
                                <th>Код комнаты</th>
                                <th>Квиз</th>
                                <th>Начата</th>
                                <th>Действия</th>
                            </tr>
                            </thead>
                            <tbody>
                            {activeRunningRooms.map(room => (
                                <tr key={room.code}>
                                    <td><Badge bg="warning">{room.code}</Badge></td>
                                    <td>{room.quizId.title}</td>
                                    <td>{new Date(room.startTime).toLocaleString()}</td>
                                    <td>
                                        <Button
                                            variant="success"
                                            size="sm"
                                            onClick={() => navigate(`/room/host/${room.code}`)}
                                        >
                                            Продолжить
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </Table>
                    </Card.Body>
                </Card>
            )}

            {quizzes.length === 0 ? (
                <Alert variant="info">У вас пока нет квизов. Создайте новый!</Alert>
            ) : (
                <Table striped bordered hover>
                    <thead>
                    <tr>
                        <th>Название</th>
                        <th>Категория</th>
                        <th>Вопросов</th>
                        <th>Действия</th>
                    </tr>
                    </thead>
                    <tbody>
                    {quizzes.map(quiz => (
                        <tr key={quiz._id}>
                            <td>{quiz.title}</td>
                            <td>{quiz.category || '-'}</td>
                            <td>{quiz.questions.length}</td>
                            <td>
                                <Button
                                    variant="success"
                                    size="sm"
                                    onClick={() => handleStart(quiz._id, quiz.title)}
                                    className="me-2"
                                >
                                    Запустить
                                </Button>
                                <Button
                                    variant="warning"
                                    size="sm"
                                    as={Link}
                                    to={`/quiz/edit/${quiz._id}`}
                                    className="me-2"
                                >
                                    Редактировать
                                </Button>
                                <Button
                                    variant="danger"
                                    size="sm"
                                    onClick={() => handleDelete(quiz._id)}
                                >
                                    Удалить
                                </Button>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </Table>
            )}
        </div>
    )
}

export default Dashboard