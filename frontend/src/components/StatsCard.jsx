import React from 'react'
import { Card, Row, Col } from 'react-bootstrap'
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js'
import { Pie, Bar } from 'react-chartjs-2'

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title)

const StatsCard = ({ stats, recentGames }) => {
    const winRate = stats.totalQuestions > 0
        ? ((stats.totalCorrect / stats.totalQuestions) * 100).toFixed(1)
        : 0

    const pieData = {
        labels: ['Правильные ответы', 'Неправильные ответы'],
        datasets: [
            {
                data: [stats.totalCorrect, stats.totalQuestions - stats.totalCorrect],
                backgroundColor: ['#28a745', '#dc3545'],
                borderWidth: 1
            }
        ]
    }

    const barData = {
        labels: recentGames.map(g => new Date(g.playedAt).toLocaleDateString('ru-RU')),
        datasets: [
            {
                label: 'Набранные очки',
                data: recentGames.map(g => g.score),
                backgroundColor: '#007bff',
                borderColor: '#0056b3',
                borderWidth: 1
            }
        ]
    }

    const options = {
        responsive: true,
        plugins: {
            legend: {
                position: 'top',
            },
            title: {
                display: false
            }
        }
    }

    return (
        <Card>
            <Card.Body>
                <h5>Ваша статистика</h5>
                <Row className="mb-4">
                    <Col md={3} className="text-center mb-3">
                        <h3>{stats.totalGames}</h3>
                        <small>Всего игр</small>
                    </Col>
                    <Col md={3} className="text-center mb-3">
                        <h3>{stats.totalScore}</h3>
                        <small>Всего очков</small>
                    </Col>
                    <Col md={3} className="text-center mb-3">
                        <h3>{stats.avgScore.toFixed(1)}</h3>
                        <small>Средний балл</small>
                    </Col>
                    <Col md={3} className="text-center mb-3">
                        <h3>{winRate}%</h3>
                        <small>Точность</small>
                    </Col>
                </Row>

                {stats.totalGames > 0 && (
                    <>
                        <Row>
                            <Col md={6} className="mb-4">
                                <h6 className="text-center">Соотношение ответов</h6>
                                <Pie data={pieData} />
                            </Col>
                            {recentGames.length > 0 && (
                                <Col md={6}>
                                    <h6 className="text-center">Динамика результатов</h6>
                                    <Bar data={barData} options={options} />
                                </Col>
                            )}
                        </Row>
                    </>
                )}
            </Card.Body>
        </Card>
    )
}

export default StatsCard