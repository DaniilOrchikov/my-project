import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button, Alert, Card, Spinner, Badge } from 'react-bootstrap'
import { useAuth } from '../context/AuthContext'
import { useActiveGames } from '../context/ActiveGamesContext'
import { socket } from '../api'
import api from '../api'

const RoomHost = () => {
    const { roomCode } = useParams()
    const { user } = useAuth()
    const navigate = useNavigate()
    const { removeActiveRoom } = useActiveGames()
    const [room, setRoom] = useState(null)
    const [connected, setConnected] = useState(false)
    const [error, setError] = useState('')
    const [started, setStarted] = useState(false)
    const [participants, setParticipants] = useState([])
    const [currentQuestion, setCurrentQuestion] = useState(null)
    const [questionIndex, setQuestionIndex] = useState(null)
    const [totalQuestions, setTotalQuestions] = useState(0)
    const [timeLeft, setTimeLeft] = useState(0)
    const [participantsStatus, setParticipantsStatus] = useState({ participants: [], total: 0, answered: 0 })
    const [loading, setLoading] = useState(true)
    const socketRef = useRef(null)

    useEffect(() => {
        const fetchRoomStatus = async () => {
            try {
                const { data } = await api.get(`/rooms/${roomCode}/status`)
                setRoom(data)
                setTotalQuestions(data.quiz?.questions?.length || 0)
                if (data.status === 'active') {
                    setStarted(true)
                } else {
                    setParticipants(data.participants || [])
                    setParticipantsStatus({
                        participants: data.participants || [],
                        total: data.participants?.length || 0,
                        answered: 0
                    })
                }
            } catch (err) {
                setError('Не удалось загрузить состояние комнаты')
            } finally {
                setLoading(false)
            }
        }

        fetchRoomStatus()
    }, [roomCode])

    useEffect(() => {
        const token = localStorage.getItem('token')
        if (!token) return
        const sock = socket(token)
        socketRef.current = sock

        sock.on('connect', () => {
            console.log('Socket connected')
            setConnected(true)
            sock.emit('join-room', { roomCode })
        })

        sock.on('host-connected', (data) => {
            console.log('Host connected', data);
            setRoom(data);
            setTotalQuestions(data.quiz?.questions?.length || 0);
            if (data.participants) {
                setParticipants(data.participants);
                setParticipantsStatus({
                    participants: data.participants,
                    total: data.participants.length,
                    answered: data.participants.filter(p => p.hasAnswered).length
                });
            }
        });

        sock.on('host-active-state', (data) => {
            setStarted(true)
            if (data.currentQuestion) {
                setCurrentQuestion(data.currentQuestion)
                setQuestionIndex(data.currentQuestionIndex)
                setTimeLeft(data.timeLeft)
            }
            setParticipantsStatus({
                participants: data.participants,
                total: data.totalParticipants,
                answered: data.answeredCount
            })
        })

        sock.on('participant-joined', (data) => {
            setParticipants(prev => [...prev, { username: data.username, hasAnswered: false }])
            setParticipantsStatus(prev => ({
                participants: [...prev.participants, { username: data.username, hasAnswered: false }],
                total: prev.total + 1,
                answered: prev.answered
            }))
        })

        sock.on('participant-left', (data) => {
            setParticipants(prev => prev.filter(p => p.username !== data.username));
            setParticipantsStatus(prev => ({
                participants: prev.participants.filter(p => p.username !== data.username),
                total: prev.total - 1,
                answered: prev.answered
            }));
        });

        sock.on('participants-status', (data) => {
            setParticipantsStatus(data)
            setParticipants(data.participants)
        })

        sock.on('question', (data) => {
            setCurrentQuestion(data.question)
            setQuestionIndex(data.index)
            setTimeLeft(data.timeLeft || data.question.timeLimit)
        })

        sock.on('timer-update', (data) => {
            setTimeLeft(data.timeLeft)
        })

        sock.on('quiz-started', (data) => {
            setStarted(true)
            setTotalQuestions(data.totalQuestions)
        })

        sock.on('quiz-ended', (data) => {
            removeActiveRoom(roomCode)
            navigate(`/leaderboard/${roomCode}`)
        })

        sock.on('room-closed', (data) => {
            alert(data.message)
            removeActiveRoom(roomCode)
            navigate('/')
        })

        sock.on('error', (err) => {
            setError(err.message)
        })

        return () => {
            sock.disconnect()
        }
    }, [roomCode, navigate, removeActiveRoom])

    const startQuiz = () => {
        if (socketRef.current) {
            socketRef.current.emit('start-quiz', { roomCode })
        }
    }

    const stopRoom = async () => {
        if (window.confirm('Остановить ожидание игроков? Комната будет закрыта.')) {
            try {
                // Сначала отправляем событие через сокет, чтобы игроки получили уведомление
                if (socketRef.current) {
                    socketRef.current.emit('room-stopped', { roomCode })
                }

                // Затем делаем API запрос на удаление комнаты
                await api.post(`/rooms/${roomCode}/stop`)

                removeActiveRoom(roomCode)
                navigate('/')
            } catch (err) {
                alert(err.response?.data?.message || 'Ошибка при остановке комнаты')
            }
        }
    }

    if (error) return <Alert variant="danger">{error}</Alert>
    if (loading || !connected) return <Spinner animation="border" />

    return (
        <Card>
            <Card.Body>
                <h2>Комната: {roomCode}</h2>
                <p>Квиз: {room?.quiz?.title || 'Загрузка...'}</p>

                {started ? (
                    <>
                        <Alert variant="info" className="mb-3">
                            Квиз в процессе!
                        </Alert>

                        {currentQuestion && (
                            <Card className="mb-3">
                                <Card.Body>
                                    <h5>Текущий вопрос {questionIndex + 1} из {totalQuestions}</h5>
                                    <p><strong>Вопрос:</strong> {currentQuestion.text}</p>
                                    {currentQuestion.imageUrl && (
                                        <img src={currentQuestion.imageUrl} alt="question" style={{ maxWidth: '200px' }} />
                                    )}
                                    <div className="mt-2">
                                        <Badge bg="warning" text="dark">
                                            Осталось времени: {timeLeft} сек
                                        </Badge>
                                    </div>
                                </Card.Body>
                            </Card>
                        )}

                        <Card>
                            <Card.Body>
                                <h5>Статус участников</h5>
                                <div className="mb-3">
                                    <Badge bg="success" className="me-2">
                                        Ответили: {participantsStatus.answered}/{participantsStatus.total}
                                    </Badge>
                                    <Badge bg="secondary">
                                        Ожидают: {participantsStatus.total - participantsStatus.answered}
                                    </Badge>
                                </div>
                                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                    {participantsStatus.participants.map((p, idx) => (
                                        <div key={idx} className="d-flex justify-content-between align-items-center mb-2 p-2 border rounded">
                                            <span>{p.username}</span>
                                            <Badge bg={p.hasAnswered ? 'success' : 'warning'} text={p.hasAnswered ? 'light' : 'dark'}>
                                                {p.hasAnswered ? 'Ответил' : 'Отвечает'}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            </Card.Body>
                        </Card>
                    </>
                ) : (
                    <>
                        <p>Ожидание участников...</p>
                        <div className="mb-3">
                            <h5>Участники ({participants.length})</h5>
                            {participants.length === 0 ? (
                                <Alert variant="info">Пока нет участников. Ждите, когда игроки присоединятся...</Alert>
                            ) : (
                                <ul className="list-group">
                                    {participants.map((p, idx) => (
                                        <li key={idx} className="list-group-item d-flex justify-content-between align-items-center">
                                            {p.username}
                                            <Badge bg="success" pill>Готов</Badge>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        <div className="d-flex gap-2">
                            <Button
                                variant="success"
                                onClick={startQuiz}
                                disabled={participants.length === 0}
                                size="lg"
                            >
                                Начать квиз ({participants.length} участников)
                            </Button>
                            <Button
                                variant="danger"
                                onClick={stopRoom}
                                size="lg"
                            >
                                Остановить ожидание
                            </Button>
                        </div>
                    </>
                )}
            </Card.Body>
        </Card>
    )
}

export default RoomHost