import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Card, Spinner, Alert, Button, Table, Badge, Row, Col } from 'react-bootstrap'
import { historyAPI } from '../api'

const GameDetails = () => {
    const { gameId } = useParams()
    const navigate = useNavigate()
    const [game, setGame] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const fetchGame = async () => {
            try {
                const { data } = await historyAPI.getGameDetails(gameId)
                setGame(data)
            } catch (err) {
                setError('Не удалось загрузить детали игры')
                console.error(err)
            } finally {
                setLoading(false)
            }
        }
        fetchGame()
    }, [gameId])

    if (loading) return (
        <div className="text-center mt-5">
            <Spinner animation="border" />
        </div>
    )

    if (error) return <Alert variant="danger">{error}</Alert>

    const formatDate = (date) => {
        return new Date(date).toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    return (
        <div>
            <Button variant="link" onClick={() => navigate(-1)} className="mb-3">
                ← Назад
            </Button>

            <Card className="mb-4">
                <Card.Body>
                    <h2>{game.quizId?.title || 'Квиз'}</h2>
                    <p className="text-muted">
                        Проведен: {formatDate(game.playedAt)}
                        {game.roomId?.code && <span className="ms-3">Код: {game.roomId.code}</span>}
                    </p>

                    {game.role === 'participant' ? (
                        <>
                            <Row className="mb-4">
                                <Col md={4}>
                                    <Card bg="light" className="text-center">
                                        <Card.Body>
                                            <h4>{game.score}</h4>
                                            <small>Набрано очков</small>
                                        </Card.Body>
                                    </Card>
                                </Col>
                                <Col md={4}>
                                    <Card bg="light" className="text-center">
                                        <Card.Body>
                                            <h4>{game.correctAnswers} / {game.totalQuestions}</h4>
                                            <small>Правильных ответов</small>
                                        </Card.Body>
                                    </Card>
                                </Col>
                                <Col md={4}>
                                    <Card bg="light" className="text-center">
                                        <Card.Body>
                                            <h4>{((game.correctAnswers / game.totalQuestions) * 100).toFixed(1)}%</h4>
                                            <small>Точность</small>
                                        </Card.Body>
                                    </Card>
                                </Col>
                            </Row>

                            <h5>Детали ответов</h5>
                            <Table striped bordered>
                                <thead>
                                <tr>
                                    <th>Вопрос</th>
                                    <th>Ваш ответ</th>
                                    <th>Результат</th>
                                    <th>Очки</th>
                                </tr>
                                </thead>
                                <tbody>
                                {game.answers?.map((answer, idx) => (
                                    <tr key={idx}>
                                        <td>Вопрос {idx + 1}</td>
                                        <td>{answer.selectedOptions?.join(', ') || '—'}</td>
                                        <td>
                                            {answer.isCorrect ? (
                                                <Badge bg="success">Правильно</Badge>
                                            ) : (
                                                <Badge bg="danger">Неправильно</Badge>
                                            )}
                                        </td>
                                        <td>{answer.pointsEarned || 0}</td>
                                    </tr>
                                ))}
                                </tbody>
                            </Table>
                        </>
                    ) : (
                        <>
                            <Row className="mb-4">
                                <Col md={4}>
                                    <Card bg="light" className="text-center">
                                        <Card.Body>
                                            <h4>{game.participantsCount}</h4>
                                            <small>Участников</small>
                                        </Card.Body>
                                    </Card>
                                </Col>
                                <Col md={4}>
                                    <Card bg="light" className="text-center">
                                        <Card.Body>
                                            <h4>{game.averageScore?.toFixed(1) || 0}</h4>
                                            <small>Средний балл</small>
                                        </Card.Body>
                                    </Card>
                                </Col>
                                <Col md={4}>
                                    <Card bg="light" className="text-center">
                                        <Card.Body>
                                            <h4>{game.totalQuestions}</h4>
                                            <small>Всего вопросов</small>
                                        </Card.Body>
                                    </Card>
                                </Col>
                            </Row>

                            <h5>Участники и результаты</h5>
                            {game.participantsList && game.participantsList.length > 0 ? (
                                <Table striped bordered hover>
                                    <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Участник</th>
                                        <th>Набрано очков</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {game.participantsList
                                        .sort((a, b) => b.score - a.score)
                                        .map((participant, idx) => (
                                            <tr key={idx}>
                                                <td>{idx + 1}</td>
                                                <td>{participant.username}</td>
                                                <td>
                                                    <Badge bg={participant.score > 0 ? 'success' : 'secondary'}>
                                                        {participant.score}
                                                    </Badge>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            ) : (
                                <Alert variant="info">Нет данных об участниках</Alert>
                            )}
                        </>
                    )}
                </Card.Body>
            </Card>
        </div>
    )
}

export default GameDetails