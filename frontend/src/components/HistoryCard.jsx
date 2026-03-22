import React from 'react'
import { Card, Badge, Button } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'

const HistoryCard = ({ game, type }) => {
    const navigate = useNavigate()

    const formatDate = (date) => {
        return new Date(date).toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    const getScoreColor = (score, totalQuestions) => {
        const percentage = (score / (totalQuestions * 2)) * 100 // max 2 балла за вопрос
        if (percentage >= 80) return 'success'
        if (percentage >= 60) return 'warning'
        return 'danger'
    }

    if (type === 'organizer') {
        return (
            <Card className="mb-3">
                <Card.Body>
                    <Card.Title>{game.quizId?.title || 'Квиз'}</Card.Title>
                    <Card.Subtitle className="mb-2 text-muted">
                        {formatDate(game.playedAt)}
                    </Card.Subtitle>
                    <div className="mb-2">
                        <Badge bg="info" className="me-2">Участников: {game.participantsCount}</Badge>
                        <Badge bg="secondary">Средний балл: {Math.round(game.averageScore)}</Badge>
                    </div>
                    <Card.Text>
                        <small>Всего вопросов: {game.totalQuestions}</small>
                    </Card.Text>
                    <Button
                        variant="outline-primary"
                        size="sm"
                        onClick={() => navigate(`/history/game/${game._id}`)}
                    >
                        Подробнее
                    </Button>
                </Card.Body>
            </Card>
        )
    }

    return (
        <Card className="mb-3">
            <Card.Body>
                <Card.Title>{game.quizId?.title || 'Квиз'}</Card.Title>
                <Card.Subtitle className="mb-2 text-muted">
                    {formatDate(game.playedAt)}
                </Card.Subtitle>
                <div className="mb-2">
                    <Badge
                        bg={getScoreColor(game.score, game.totalQuestions)}
                        className="me-2"
                    >
                        Счёт: {game.score} / {game.totalQuestions * 2}
                    </Badge>
                    <Badge bg="primary">
                        Правильно: {game.correctAnswers} / {game.totalQuestions}
                    </Badge>
                </div>
                <Card.Text>
                    <small>Код комнаты: {game.roomId?.code || '—'}</small>
                </Card.Text>
                <Button
                    variant="outline-primary"
                    size="sm"
                    onClick={() => navigate(`/history/game/${game._id}`)}
                >
                    Подробнее
                </Button>
            </Card.Body>
        </Card>
    )
}

export default HistoryCard