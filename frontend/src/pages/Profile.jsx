import React, { useEffect, useState } from 'react'
import { Card, Spinner, Alert, Button } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { historyAPI } from '../api'

const Profile = () => {
    const { user } = useAuth()
    const [stats, setStats] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const { data } = await historyAPI.getStats()
                setStats(data)
            } catch (err) {
                setError('Не удалось загрузить статистику')
            } finally {
                setLoading(false)
            }
        }

        if (user?.role === 'participant') {
            fetchStats()
        } else {
            setLoading(false)
        }
    }, [user])

    if (loading) return <Spinner animation="border" />
    if (error) return <Alert variant="danger">{error}</Alert>

    return (
        <Card>
            <Card.Body>
                <h3>Профиль</h3>
                <p><strong>Имя:</strong> {user.username}</p>
                <p><strong>Email:</strong> {user.email}</p>
                <p><strong>Роль:</strong> {user.role === 'organizer' ? 'Организатор' : 'Участник'}</p>

                {user.role === 'participant' && stats && (
                    <>
                        <hr />
                        <h4>Краткая статистика</h4>
                        <div className="d-flex justify-content-between mb-3">
                            <div className="text-center">
                                <h5>{stats.stats.totalGames}</h5>
                                <small>Всего игр</small>
                            </div>
                            <div className="text-center">
                                <h5>{stats.stats.totalScore}</h5>
                                <small>Всего очков</small>
                            </div>
                            <div className="text-center">
                                <h5>{stats.stats.avgScore?.toFixed(1) || 0}</h5>
                                <small>Средний балл</small>
                            </div>
                        </div>
                        <Button as={Link} to="/history" variant="outline-primary" size="sm">
                            Подробная статистика
                        </Button>
                    </>
                )}

                {user.role === 'organizer' && (
                    <>
                        <hr />
                        <Button as={Link} to="/history" variant="outline-primary" size="sm">
                            Мои проведенные квизы
                        </Button>
                    </>
                )}
            </Card.Body>
        </Card>
    )
}

export default Profile