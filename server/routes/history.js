const express = require('express');
const auth = require('../middleware/auth');
const GameHistory = require('../models/GameHistory');
const Quiz = require('../models/Quiz');
const Room = require('../models/Room');
const Participant = require('../models/Participant');

const router = express.Router();

// Получить историю текущего пользователя
router.get('/my', auth, async (req, res) => {
    try {
        const history = await GameHistory.find({ userId: req.user._id })
            .populate('quizId', 'title description category')
            .populate('roomId', 'code startTime')
            .sort({ playedAt: -1 })
            .limit(50);

        res.json(history);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка загрузки истории' });
    }
});

// Получить детальную информацию о конкретной игре
router.get('/game/:gameId', auth, async (req, res) => {
    try {
        const game = await GameHistory.findById(req.params.gameId)
            .populate('quizId', 'title description category')
            .populate('roomId', 'code startTime');

        if (!game) {
            return res.status(404).json({ message: 'Игра не найдена' });
        }

        // Проверяем, что игра принадлежит пользователю
        if (game.userId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Нет доступа к этой игре' });
        }

        // Если это организатор и у нас нет participantsList, загружаем из базы
        if (game.role === 'organizer' && (!game.participantsList || game.participantsList.length === 0)) {
            const participants = await Participant.find({ roomId: game.roomId })
                .populate('userId', 'username')
                .lean();

            game.participantsList = participants.map(p => ({
                userId: p.userId._id,
                username: p.userId.username,
                score: p.score
            }));

            // Сохраняем обновленный список
            await game.save();
        }

        res.json(game);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка загрузки деталей игры' });
    }
});

// Получить статистику по всем играм пользователя
router.get('/stats', auth, async (req, res) => {
    try {
        const stats = await GameHistory.aggregate([
            { $match: { userId: req.user._id } },
            { $group: {
                    _id: null,
                    totalGames: { $sum: 1 },
                    totalScore: { $sum: '$score' },
                    avgScore: { $avg: '$score' },
                    totalCorrect: { $sum: '$correctAnswers' },
                    totalQuestions: { $sum: '$totalQuestions' },
                    bestScore: { $max: '$score' }
                }}
        ]);

        const recentGames = await GameHistory.find({ userId: req.user._id })
            .sort({ playedAt: -1 })
            .limit(5)
            .populate('quizId', 'title');

        res.json({
            stats: stats[0] || { totalGames: 0, totalScore: 0, avgScore: 0, totalCorrect: 0, totalQuestions: 0, bestScore: 0 },
            recentGames
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка загрузки статистики' });
    }
});

// Получить историю проведенных квизов для организатора
router.get('/organized', auth, async (req, res) => {
    try {
        if (req.user.role !== 'organizer') {
            return res.status(403).json({ message: 'Только для организаторов' });
        }

        const history = await GameHistory.find({
            userId: req.user._id,
            role: 'organizer'
        })
            .populate('quizId', 'title description category')
            .sort({ playedAt: -1 })
            .limit(50);

        res.json(history);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка загрузки истории' });
    }
});

module.exports = router;