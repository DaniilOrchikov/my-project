import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Card, Button, Alert, ProgressBar, Badge, Row, Col, Spinner } from 'react-bootstrap'
import { socket } from '../api'
import api from '../api'
import { useActiveGames } from '../context/ActiveGamesContext'

const QuizGame = () => {
    const { roomCode } = useParams()
    const navigate = useNavigate()
    const { leaveGame } = useActiveGames()
    const [connected, setConnected] = useState(false)
    const [currentQuestion, setCurrentQuestion] = useState(null)
    const [questionIndex, setQuestionIndex] = useState(null)
    const [selectedOptions, setSelectedOptions] = useState([])
    const [timeLeft, setTimeLeft] = useState(0)
    const [leaderboard, setLeaderboard] = useState(null)
    const [error, setError] = useState('')
    const [participantsStatus, setParticipantsStatus] = useState({ participants: [], total: 0, answered: 0 })
    const [hasAnswered, setHasAnswered] = useState(false)
    const [showStatus, setShowStatus] = useState(false)
    const [gameStarted, setGameStarted] = useState(false)
    const [waitingForStart, setWaitingForStart] = useState(true)
    const socketRef = useRef(null)
    const timerRef = useRef(null)
    const isLeavingRef = useRef(false) // Предотвращаем множественные перенаправления

    // Проверяем статус комнаты при загрузке
    useEffect(() => {
        const checkRoomStatus = async () => {
            try {
                const { data } = await api.get(`/rooms/${roomCode}/status`)
                if (data.status === 'finished') {
                    if (!isLeavingRef.current) {
                        isLeavingRef.current = true
                        leaveGame()
                        navigate('/history')
                    }
                    return
                }
                if (data.status === 'active') {
                    setGameStarted(true)
                    setWaitingForStart(false)
                }
            } catch (err) {
                if (err.response?.status === 404) {
                    if (!isLeavingRef.current) {
                        isLeavingRef.current = true
                        alert('Комната была закрыта организатором')
                        leaveGame()
                        navigate('/room/join')
                    }
                } else {
                    setError('Не удалось загрузить статус комнаты')
                }
            }
        }
        checkRoomStatus()
    }, [roomCode, navigate, leaveGame])

    const handleLeaveGame = async () => {
        if (window.confirm('Вы уверены, что хотите покинуть игру?')) {
            if (isLeavingRef.current) return
            isLeavingRef.current = true
            try {
                await api.post(`/rooms/${roomCode}/leave`)
                leaveGame()
                if (socketRef.current) {
                    socketRef.current.disconnect()
                }
                navigate('/room/join')
            } catch (err) {
                console.error('Leave error:', err)
                setError(err.response?.data?.message || 'Ошибка при выходе из игры')
                isLeavingRef.current = false
            }
        }
    }

    const handleRoomClosed = (data) => {
        // Предотвращаем множественные вызовы
        if (isLeavingRef.current) return
        isLeavingRef.current = true

        console.log('Room closed event received:', data)

        // Очищаем таймеры
        if (timerRef.current) clearInterval(timerRef.current)

        // Показываем сообщение
        alert(data.message || 'Комната была закрыта организатором')

        // Очищаем активную игру
        leaveGame()

        // Отключаем сокет
        if (socketRef.current) {
            socketRef.current.disconnect()
        }

        // Перенаправляем на страницу присоединения
        navigate('/room/join')
    }

    useEffect(() => {
        const token = localStorage.getItem('token')
        if (!token) {
            navigate('/login')
            return
        }
        const sock = socket(token)
        socketRef.current = sock

        sock.on('connect', () => {
            console.log('Connected')
            setConnected(true)
            sock.emit('join-room', { roomCode })
        })

        sock.on('joined', (data) => {
            console.log('Joined room', data)
        })

        sock.on('participants-list', (data) => {
            setParticipantsStatus({
                participants: data.participants,
                total: data.total,
                answered: 0
            })
        })

        sock.on('participants-status', (data) => {
            setParticipantsStatus(data)
        })

        sock.on('question', (data) => {
            setCurrentQuestion(data.question)
            setQuestionIndex(data.index)
            setSelectedOptions([])
            setTimeLeft(data.timeLeft || data.question.timeLimit)
            setHasAnswered(false)
            setShowStatus(false)
            setGameStarted(true)
            setWaitingForStart(false)

            if (timerRef.current) clearInterval(timerRef.current)
            timerRef.current = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(timerRef.current)
                        return 0
                    }
                    return prev - 1
                })
            }, 1000)
        })

        sock.on('timer-update', (data) => {
            setTimeLeft(data.timeLeft)
        })

        sock.on('answer-result', () => {
            setHasAnswered(true)
            setShowStatus(true)
        })

        sock.on('quiz-started', () => {
            setGameStarted(true)
            setWaitingForStart(false)
        })

        sock.on('quiz-ended', (data) => {
            if (isLeavingRef.current) return
            setLeaderboard(data.leaderboard)
            leaveGame()
        })

        sock.on('room-closed', handleRoomClosed)

        sock.on('error', (err) => {
            setError(err.message)
        })

        return () => {
            sock.disconnect()
            if (timerRef.current) clearInterval(timerRef.current)
        }
    }, [roomCode, navigate, leaveGame])

    const handleAnswer = () => {
        if (!currentQuestion) return
        if (selectedOptions.length === 0) return
        if (hasAnswered) return
        socketRef.current.emit('submit-answer', {
            roomCode,
            questionIndex,
            selectedOptions
        })
    }

    const handleOptionChange = (option) => {
        if (hasAnswered) return
        if (currentQuestion?.correctAnswers?.length === 1) {
            setSelectedOptions([option])
        } else {
            setSelectedOptions(prev =>
                prev.includes(option) ? prev.filter(o => o !== option) : [...prev, option]
            )
        }
    }

    if (error) return <Alert variant="danger">{error}</Alert>
    if (!connected) return <div>Подключение...</div>

    if (leaderboard) {
        return (
            <Card>
                <Card.Body>
                    <h3>Результаты</h3>
                    <ol>
                        {leaderboard.map((p, idx) => (
                            <li key={idx}>{p.username}: {p.score} очков</li>
                        ))}
                    </ol>
                    <Button variant="primary" onClick={() => navigate('/')}>На главную</Button>
                </Card.Body>
            </Card>
        )
    }

    if (waitingForStart && !gameStarted) {
        return (
            <Card>
                <Card.Body className="text-center">
                    <div className="d-flex justify-content-between align-items-start mb-4">
                        <h4>Ожидание начала игры</h4>
                        <Button variant="outline-danger" size="sm" onClick={handleLeaveGame}>
                            Выйти
                        </Button>
                    </div>
                    <div className="mt-4">
                        <Spinner animation="border" variant="primary" />
                        <p className="mt-3">Организатор скоро начнет квиз...</p>
                        <p className="text-muted">Код комнаты: <strong>{roomCode}</strong></p>
                    </div>
                    {participantsStatus.participants.length > 0 && (
                        <div className="mt-4">
                            <h6>Участники ({participantsStatus.participants.length}):</h6>
                            <div className="d-flex flex-wrap gap-2 justify-content-center">
                                {participantsStatus.participants.map((p, idx) => (
                                    <Badge key={idx} bg="secondary" className="p-2">
                                        {p.username}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}
                </Card.Body>
            </Card>
        )
    }

    if (!currentQuestion) return <div>Ожидание вопроса...</div>

    const isMultiple = currentQuestion.correctAnswers?.length !== 1
    const progressPercent = (timeLeft / currentQuestion.timeLimit) * 100

    return (
        <Row>
            <Col md={8}>
                <Card>
                    <Card.Body>
                        <div className="d-flex justify-content-between align-items-start mb-3">
                            <h4>Вопрос {questionIndex + 1}</h4>
                            <Button variant="outline-danger" size="sm" onClick={handleLeaveGame}>
                                Выйти
                            </Button>
                        </div>
                        <p>{currentQuestion.text}</p>
                        {currentQuestion.imageUrl && <img src={currentQuestion.imageUrl} alt="question" style={{ maxWidth: '100%' }} />}

                        <ProgressBar
                            now={progressPercent}
                            label={`${timeLeft} сек`}
                            className="mb-3"
                            variant={timeLeft < 10 ? 'danger' : timeLeft < 20 ? 'warning' : 'info'}
                        />

                        <div>
                            {currentQuestion.options.map((opt, idx) => (
                                <div key={idx} className="mb-2">
                                    <input
                                        type={isMultiple ? 'checkbox' : 'radio'}
                                        name="answer"
                                        checked={selectedOptions.includes(opt)}
                                        onChange={() => handleOptionChange(opt)}
                                        disabled={hasAnswered}
                                    />{' '}
                                    {opt}
                                </div>
                            ))}
                        </div>

                        <Button
                            onClick={handleAnswer}
                            disabled={!selectedOptions.length || hasAnswered}
                            variant="primary"
                        >
                            {hasAnswered ? 'Ответ отправлен' : 'Ответить'}
                        </Button>
                    </Card.Body>
                </Card>
            </Col>

            {showStatus && (
                <Col md={4}>
                    <Card>
                        <Card.Body>
                            <h5>Статус игроков</h5>
                            <div className="mb-3">
                                <Badge bg="primary" className="me-2">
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
                                        <Badge bg={p.hasAnswered ? 'success' : 'secondary'}>
                                            {p.hasAnswered ? 'Ответил' : 'Отвечает'}
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            )}
        </Row>
    )
}

export default QuizGame