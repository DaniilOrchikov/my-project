require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const quizRoutes = require('./routes/quizzes');
const roomRoutes = require('./routes/rooms');
const historyRoutes = require('./routes/history');
const quizSocket = require('./socket/quizSocket');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*', // В продакшене замените на домен фронтенда
        methods: ['GET', 'POST']
    }
});

app.set('io', io);

// Подключение к БД
connectDB();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Маршруты API
app.use('/api/auth', authRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/history', historyRoutes);
app.use((err, req, res) => {
    console.error(err.stack);

    if (err.name === 'CastError' && err.kind === 'ObjectId') {
        return res.status(400).json({ message: 'Неверный формат идентификатора' });
    }

    res.status(500).json({ message: 'Внутренняя ошибка сервера' });
});

// WebSocket
quizSocket(io);

// Запуск сервера
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});