import React, { useState, useEffect } from 'react'
import { Form, Button, Card, Alert, Row, Col } from 'react-bootstrap'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api.js'

const QuizForm = ({ isEdit }) => {
    const { id } = useParams()
    const navigate = useNavigate()
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        category: '',
        questions: []
    })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (isEdit && id) {
            const fetchQuiz = async () => {
                try {
                    const { data } = await api.get(`/quizzes/${id}`)
                    setFormData({
                        title: data.title,
                        description: data.description || '',
                        category: data.category || '',
                        questions: data.questions.map(q => ({
                            ...q,
                            correctAnswers: q.correctAnswers || [],
                            scoringType: q.scoringType || 'all_or_nothing'
                        }))
                    })
                } catch (err) {
                    setError('Не удалось загрузить квиз')
                }
            }
            fetchQuiz()
        }
    }, [isEdit, id])

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
    }

    const handleQuestionChange = (idx, field, value) => {
        const newQuestions = [...formData.questions]
        newQuestions[idx][field] = value
        setFormData({ ...formData, questions: newQuestions })
    }

    const handleOptionChange = (qIdx, optIdx, value) => {
        const newQuestions = [...formData.questions]
        newQuestions[qIdx].options[optIdx] = value
        setFormData({ ...formData, questions: newQuestions })
    }

    const handleCorrectAnswerChange = (qIdx, optionValue, isMultiple) => {
        const newQuestions = [...formData.questions]
        const question = newQuestions[qIdx]
        if (isMultiple) {
            if (question.correctAnswers.includes(optionValue)) {
                question.correctAnswers = question.correctAnswers.filter(a => a !== optionValue)
            } else {
                question.correctAnswers.push(optionValue)
            }
        } else {
            question.correctAnswers = [optionValue]
        }
        setFormData({ ...formData, questions: newQuestions })
    }

    const addQuestion = () => {
        setFormData({
            ...formData,
            questions: [
                ...formData.questions,
                {
                    type: 'text',
                    text: '',
                    imageUrl: '',
                    options: ['', ''],
                    correctAnswers: [],
                    points: 1,
                    timeLimit: 30,
                    scoringType: 'all_or_nothing'
                }
            ]
        })
    }

    const removeQuestion = (idx) => {
        const newQuestions = [...formData.questions]
        newQuestions.splice(idx, 1)
        setFormData({ ...formData, questions: newQuestions })
    }

    const addOption = (qIdx) => {
        const newQuestions = [...formData.questions]
        newQuestions[qIdx].options.push('')
        setFormData({ ...formData, questions: newQuestions })
    }

    const removeOption = (qIdx, optIdx) => {
        const newQuestions = [...formData.questions]
        newQuestions[qIdx].options.splice(optIdx, 1)
        setFormData({ ...formData, questions: newQuestions })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        try {
            if (isEdit) {
                await api.put(`/quizzes/${id}`, formData)
            } else {
                await api.post('/quizzes', formData)
            }
            navigate('/')
        } catch (err) {
            setError(err.response?.data?.message || 'Ошибка сохранения')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Card>
            <Card.Body>
                <h2>{isEdit ? 'Редактировать квиз' : 'Создать квиз'}</h2>
                {error && <Alert variant="danger">{error}</Alert>}
                <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-3">
                        <Form.Label>Название *</Form.Label>
                        <Form.Control name="title" value={formData.title} onChange={handleChange} required />
                    </Form.Group>
                    <Form.Group className="mb-3">
                        <Form.Label>Описание</Form.Label>
                        <Form.Control as="textarea" rows={2} name="description" value={formData.description} onChange={handleChange} />
                    </Form.Group>
                    <Form.Group className="mb-3">
                        <Form.Label>Категория</Form.Label>
                        <Form.Control name="category" value={formData.category} onChange={handleChange} />
                    </Form.Group>

                    <h4>Вопросы</h4>
                    {formData.questions.map((q, qIdx) => (
                        <Card key={qIdx} className="mb-3">
                            <Card.Body>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label>Текст вопроса *</Form.Label>
                                            <Form.Control
                                                value={q.text}
                                                onChange={(e) => handleQuestionChange(qIdx, 'text', e.target.value)}
                                                required
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Тип</Form.Label>
                                            <Form.Select
                                                value={q.type}
                                                onChange={(e) => handleQuestionChange(qIdx, 'type', e.target.value)}
                                            >
                                                <option value="text">Текст</option>
                                                <option value="image">Изображение</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    {q.type === 'image' && (
                                        <Col md={3}>
                                            <Form.Group>
                                                <Form.Label>URL изображения</Form.Label>
                                                <Form.Control
                                                    value={q.imageUrl}
                                                    onChange={(e) => handleQuestionChange(qIdx, 'imageUrl', e.target.value)}
                                                />
                                            </Form.Group>
                                        </Col>
                                    )}
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Баллы</Form.Label>
                                            <Form.Control
                                                type="number"
                                                value={q.points}
                                                onChange={(e) => handleQuestionChange(qIdx, 'points', parseInt(e.target.value))}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Время (сек)</Form.Label>
                                            <Form.Control
                                                type="number"
                                                value={q.timeLimit}
                                                onChange={(e) => handleQuestionChange(qIdx, 'timeLimit', parseInt(e.target.value))}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {q.correctAnswers?.length > 1 && (
                                    <Row className="mt-2">
                                        <Col md={6}>
                                            <Form.Group>
                                                <Form.Label>Тип начисления баллов</Form.Label>
                                                <Form.Select
                                                    value={q.scoringType}
                                                    onChange={(e) => handleQuestionChange(qIdx, 'scoringType', e.target.value)}
                                                >
                                                    <option value="all_or_nothing">Все или ничего (полные баллы только за все правильные варианты)</option>
                                                    <option value="partial">Частичное начисление (баллы пропорционально правильным вариантам)</option>
                                                </Form.Select>
                                                <Form.Text className="text-muted">
                                                    {q.scoringType === 'partial'
                                                        ? 'Баллы начисляются пропорционально количеству правильно выбранных вариантов'
                                                        : 'Баллы начисляются только если выбраны все правильные варианты и не выбраны неправильные'}
                                                </Form.Text>
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                )}

                                <Form.Group className="mt-2">
                                    <Form.Label>Варианты ответа *</Form.Label>
                                    {q.options.map((opt, optIdx) => (
                                        <div key={optIdx} className="d-flex mb-2">
                                            <Form.Control
                                                value={opt}
                                                onChange={(e) => handleOptionChange(qIdx, optIdx, e.target.value)}
                                                placeholder={`Вариант ${optIdx + 1}`}
                                                required
                                            />
                                            <Button
                                                variant="outline-danger"
                                                size="sm"
                                                className="ms-2"
                                                onClick={() => removeOption(qIdx, optIdx)}
                                                disabled={q.options.length <= 2}
                                            >
                                                X
                                            </Button>
                                        </div>
                                    ))}
                                    <Button variant="secondary" size="sm" onClick={() => addOption(qIdx)}>+ Добавить вариант</Button>
                                </Form.Group>

                                <Form.Group className="mt-2">
                                    <Form.Label>Правильные ответы</Form.Label>
                                    {q.options.map((opt, optIdx) => (
                                        <Form.Check
                                            key={optIdx}
                                            type={q.correctAnswers.length === 1 ? 'radio' : 'checkbox'}
                                            label={opt}
                                            name={`correct-${qIdx}`}
                                            checked={q.correctAnswers.includes(opt)}
                                            onChange={() => handleCorrectAnswerChange(qIdx, opt, q.correctAnswers.length !== 1)}
                                        />
                                    ))}
                                </Form.Group>

                                <Button variant="danger" size="sm" onClick={() => removeQuestion(qIdx)}>Удалить вопрос</Button>
                            </Card.Body>
                        </Card>
                    ))}

                    <Button variant="secondary" onClick={addQuestion} className="mb-3">+ Добавить вопрос</Button>
                    <div>
                        <Button type="submit" variant="primary" disabled={loading}>
                            {loading ? 'Сохранение...' : (isEdit ? 'Сохранить' : 'Создать')}
                        </Button>
                        <Button variant="link" onClick={() => navigate('/')}>Отмена</Button>
                    </div>
                </Form>
            </Card.Body>
        </Card>
    )
}

export default QuizForm