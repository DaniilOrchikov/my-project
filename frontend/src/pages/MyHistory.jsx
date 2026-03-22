import React, { useState, useEffect } from 'react'
import { Container, Row, Col, Spinner, Alert, Card, Button } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { historyAPI } from '../api'
import HistoryCard from '../components/HistoryCard'
import StatsCard from '../components/StatsCard'

const MyHistory = () => {
    const [history, setHistory] = useState([])
    const [stats, setStats] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [historyRes, statsRes] = await Promise.all([
                    historyAPI.getMyHistory(),
                    historyAPI.getStats()
                ])
                setHistory(historyRes.data)
                setStats(statsRes.data)
            } catch (err) {
                setError('Не удалось загрузить историю')
                console.error(err)
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [])

    if (loading) return (
        <div className="text-center mt-5">
            <Spinner animation="border" />
        </div>
    )

    if (error) return <Alert variant="danger">{error}</Alert>

    return (
        <Container>
            <h2 className="mb-4">Моя история</h2>

            {stats && (
                <Row className="mb-4">
                    <Col>
                        <StatsCard stats={stats.stats} recentGames={stats.recentGames} />
                    </Col>
                </Row>
            )}

            <Row>
                <Col>
                    <h4 className="mb-3">Последние игры</h4>
                    {history.length === 0 ? (
                        <Alert variant="info">
                            У вас пока нет завершенных игр. Присоединитесь к какому-нибудь квизу!
                        </Alert>
                    ) : (
                        history.map(game => (
                            <HistoryCard key={game._id} game={game} type="participant" />
                        ))
                    )}
                </Col>
            </Row>
        </Container>
    )
}

export default MyHistory