import React from 'react'
import { Navbar as BSNavbar, Nav, Container, Button, Badge } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Navbar = () => {
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    const handleLogout = () => {
        logout()
        navigate('/login')
    }

    return (
        <BSNavbar bg="dark" variant="dark" expand="lg" sticky="top">
            <Container>
                <BSNavbar.Brand as={Link} to="/">
                    <strong>🎯 Quiz App</strong>
                </BSNavbar.Brand>
                <BSNavbar.Toggle aria-controls="basic-navbar-nav" />
                <BSNavbar.Collapse id="basic-navbar-nav">
                    {user && (
                        <Nav className="me-auto">
                            {user.role === 'organizer' ? (
                                <>
                                    <Nav.Link as={Link} to="/">
                                        <i className="bi bi-grid-3x3-gap-fill"></i> Мои квизы
                                    </Nav.Link>
                                    <Nav.Link as={Link} to="/quiz/create">
                                        <i className="bi bi-plus-circle"></i> Создать квиз
                                    </Nav.Link>
                                </>
                            ) : (
                                <>
                                    <Nav.Link as={Link} to="/room/join">
                                        <i className="bi bi-door-open"></i> Присоединиться
                                    </Nav.Link>
                                </>
                            )}
                            <Nav.Link as={Link} to="/history">
                                <i className="bi bi-clock-history"></i> История
                            </Nav.Link>
                            <Nav.Link as={Link} to="/profile">
                                <i className="bi bi-person"></i> Профиль
                            </Nav.Link>
                        </Nav>
                    )}

                    {user ? (
                        <Nav>
                            <Nav.Link disabled className="text-light">
                                <i className="bi bi-person-circle"></i> {user.username}
                                <Badge bg={user.role === 'organizer' ? 'info' : 'secondary'} className="ms-2">
                                    {user.role === 'organizer' ? 'Организатор' : 'Участник'}
                                </Badge>
                            </Nav.Link>
                            <Button
                                variant="outline-light"
                                size="sm"
                                onClick={handleLogout}
                                className="ms-2"
                            >
                                <i className="bi bi-box-arrow-right"></i> Выйти
                            </Button>
                        </Nav>
                    ) : (
                        <Nav>
                            <Nav.Link as={Link} to="/login">Войти</Nav.Link>
                            <Nav.Link as={Link} to="/register">Регистрация</Nav.Link>
                        </Nav>
                    )}
                </BSNavbar.Collapse>
            </Container>
        </BSNavbar>
    )
}

export default Navbar