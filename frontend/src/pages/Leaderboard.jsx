import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Card, Spinner, Alert } from 'react-bootstrap'
import api from '../api'

const Leaderboard = () => {
    const { roomCode } = useParams()
    const [leaderboard, setLeaderboard] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const fetchLeaderboard = async () => {
            try {
                const { data } = await api.get(`/rooms/${roomCode}/leaderboard`)
                setLeaderboard(data)
            } catch (err) {
                setError('Не удалось загрузить результаты')
            } finally {
                setLoading(false)
            }
        }
        fetchLeaderboard()
    }, [roomCode])

    if (loading) return <Spinner animation="border" />
    if (error) return <Alert variant="danger">{error}</Alert>

    return (
        <Card>
            <Card.Body>
                <h3>Лидерборд</h3>
                <ol>
                    {leaderboard.map((p, idx) => (
                        <li key={idx}>{p.username}: {p.score} очков</li>
                    ))}
                </ol>
            </Card.Body>
        </Card>
    )
}

export default Leaderboard