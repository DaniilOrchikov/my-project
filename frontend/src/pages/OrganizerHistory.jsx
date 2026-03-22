import React, { useState, useEffect } from 'react'
import { Container, Spinner, Alert } from 'react-bootstrap'
import { historyAPI } from '../api'
import HistoryCard from '../components/HistoryCard'

const OrganizerHistory = () => {
    const [history, setHistory] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const { data } = await historyAPI.getOrganizedHistory()
                setHistory(data)
            } catch (err) {
                setError('Не удалось загрузить историю')
                console.error(err)
            } finally {
                setLoading(false)
            }
        }
        fetchHistory()
    }, [])

    if (loading) return (
        <div className="text-center mt-5">
            <Spinner animation="border" />
        </div>
    )

    if (error) return <Alert variant="danger">{error}</Alert>

    return (
        <Container>
            <h2 className="mb-4">Проведенные квизы</h2>
            {history.length === 0 ? (
                <Alert variant="info">
                    Вы еще не провели ни одного квиза. Создайте квиз и запустите его!
                </Alert>
            ) : (
                history.map(game => (
                    <HistoryCard key={game._id} game={game} type="organizer" />
                ))
            )}
        </Container>
    )
}

export default OrganizerHistory