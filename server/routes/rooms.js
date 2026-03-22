const express = require('express');
const auth = require('../middleware/auth');
const Room = require('../models/Room');
const Quiz = require('../models/Quiz');
const Participant = require('../models/Participant');
const generateRoomCode = require('../utils/generateRoomCode');
const mongoose = require('mongoose');

const router = express.Router();

// Создать комнату для квиза (только организатор)
router.post('/create', auth, async (req, res) => {
    if (req.user.role !== 'organizer') {
        return res.status(403).json({ message: 'Доступ только для организаторов' });
    }

    try {
        const { quizId } = req.body;

        // Валидация quizId
        if (!quizId || !mongoose.Types.ObjectId.isValid(quizId)) {
            return res.status(400).json({ message: 'Неверный формат ID квиза' });
        }

        const quiz = await Quiz.findById(quizId);
        if (!quiz) {
            return res.status(404).json({ message: 'Квиз не найден' });
        }
        if (quiz.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Вы не являетесь создателем этого квиза' });
        }

        let code;
        let existingRoom;
        do {
            code = generateRoomCode();
            existingRoom = await Room.findOne({ code });
        } while (existingRoom);

        const room = new Room({
            code,
            quizId: quiz._id,
            hostId: req.user._id,
            status: 'waiting'
        });
        await room.save();
        res.status(201).json({ code, roomId: room._id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

// Подключиться к комнате (участник)
router.post('/join', auth, async (req, res) => {
    try {
        const { code } = req.body;
        const room = await Room.findOne({ code }).populate('quizId');


        if (!room) {
            return res.status(404).json({ message: 'Комната не найдена' });
        }

        const activeParticipant = await Participant.findOne({
            userId: req.user._id,
            roomId: { $ne: room._id }
        }).populate('roomId');

        if (activeParticipant && activeParticipant.roomId.status === 'active') {
            return res.status(400).json({ message: 'Вы уже участвуете в активной игре. Завершите её или покиньте.' });
        }

        if (room.status !== 'waiting') {
            return res.status(400).json({ message: 'Квиз уже начался или завершен' });
        }

        // Проверить, не присоединился ли уже пользователь
        const existingParticipant = await Participant.findOne({ userId: req.user._id, roomId: room._id });
        if (existingParticipant) {
            return res.status(400).json({ message: 'Вы уже в этой комнате' });
        }

        const participant = new Participant({
            userId: req.user._id,
            roomId: room._id,
            score: 0,
            answers: []
        });
        await participant.save();

        room.participants.push(participant._id);
        await room.save();

        res.json({ roomId: room._id, quiz: room.quizId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

// Получить лидерборд для комнаты
router.get('/:code/leaderboard', auth, async (req, res) => {
    try {
        const room = await Room.findOne({ code: req.params.code });
        if (!room) {
            return res.status(404).json({ message: 'Комната не найдена' });
        }

        const participants = await Participant.find({ roomId: room._id })
            .populate('userId', 'username')
            .sort({ score: -1 });
        const leaderboard = participants.map(p => ({
            username: p.userId.username,
            score: p.score
        }));
        res.json(leaderboard);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

router.post('/:code/stop', auth, async (req, res) => {
    try {
        if (req.user.role !== 'organizer') {
            return res.status(403).json({ message: 'Только для организаторов' });
        }

        const room = await Room.findOne({ code: req.params.code });
        if (!room) {
            return res.status(404).json({ message: 'Комната не найдена' });
        }

        if (room.hostId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Вы не являетесь организатором этой комнаты' });
        }

        if (room.status !== 'waiting') {
            return res.status(400).json({ message: 'Нельзя остановить уже начатый квиз' });
        }

        // Удаляем всех участников
        await Participant.deleteMany({ roomId: room._id });

        // Удаляем комнату
        await room.deleteOne();

        res.json({ message: 'Комната остановлена' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

// Получить статус комнаты
router.get('/:code/status', auth, async (req, res) => {
    try {
        const room = await Room.findOne({ code: req.params.code })
            .populate('quizId')
            .populate('participants');

        if (!room) {
            return res.status(404).json({ message: 'Комната не найдена' });
        }

        // Проверка прав: организатор или участник
        const isOrganizer = room.hostId.toString() === req.user._id.toString();
        const isParticipant = await Participant.findOne({ userId: req.user._id, roomId: room._id });

        if (!isOrganizer && !isParticipant) {
            return res.status(403).json({ message: 'Нет доступа' });
        }

        res.json({
            status: room.status,
            code: room.code,
            quiz: room.quizId,
            currentQuestionIndex: room.currentQuestionIndex,
            participantsCount: room.participants.length,
            // Если организатор, возвращаем дополнительную информацию
            ...(isOrganizer && {
                participants: await Participant.find({ roomId: room._id })
                    .populate('userId', 'username')
                    .select('score answers')
            })
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

// Выход участника из комнаты
router.post('/:code/leave', auth, async (req, res) => {
    try {
        const room = await Room.findOne({ code: req.params.code });
        if (!room) {
            return res.status(404).json({ message: 'Комната не найдена' });
        }

        const participant = await Participant.findOneAndDelete({ userId: req.user._id, roomId: room._id });
        if (!participant) {
            return res.status(404).json({ message: 'Вы не участник этой комнаты' });
        }

        // Удаляем из списка участников комнаты
        room.participants = room.participants.filter(p => p.toString() !== participant._id.toString());
        await room.save();

        // Если комната активна, уведомляем через сокет
        const activeRoom = activeRooms.get(room._id.toString());
        if (activeRoom) {
            const userId = req.user._id.toString();
            if (activeRoom.participants.has(userId)) {
                activeRoom.participants.delete(userId);
                activeRoom.totalParticipants = activeRoom.participants.size;
                if (activeRoom.answersStatus.has(userId)) {
                    activeRoom.answersStatus.delete(userId);
                }

                // Отправляем обновленный список всем в комнате
                const participantsStatus = Array.from(activeRoom.participants.values())
                    .filter(p => p.userId !== room.hostId.toString())
                    .map(p => ({
                        username: p.username,
                        hasAnswered: p.hasAnswered
                    }));

                const io = req.app.get('io');
                io.to(room._id.toString()).emit('participants-status', {
                    participants: participantsStatus,
                    total: activeRoom.totalParticipants - 1,
                    answered: activeRoom.answersStatus.size
                });

                io.to(room._id.toString()).emit('participant-left', {
                    username: req.user.username
                });
            }
        }

        res.json({ message: 'Вы покинули комнату' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

// Получить все активные комнаты организатора
router.get('/my/active', auth, async (req, res) => {
    try {
        if (req.user.role !== 'organizer') {
            return res.status(403).json({ message: 'Только для организаторов' });
        }

        const rooms = await Room.find({
            hostId: req.user._id,
            status: { $in: ['waiting', 'active'] }
        }).populate('quizId', 'title');

        res.json(rooms);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

module.exports = router;