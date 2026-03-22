const express = require('express');
const auth = require('../middleware/auth');
const Quiz = require('../models/Quiz');

const router = express.Router();

// Создать квиз (только организатор)
router.post('/', auth, async (req, res) => {
    if (req.user.role !== 'organizer') {
        return res.status(403).json({ message: 'Доступ только для организаторов' });
    }

    try {
        const { title, description, category, questions } = req.body;
        const quiz = new Quiz({
            title,
            description,
            category,
            createdBy: req.user._id,
            questions
        });
        await quiz.save();
        res.status(201).json(quiz);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

// Получить все квизы текущего организатора
router.get('/my', auth, async (req, res) => {
    if (req.user.role !== 'organizer') {
        return res.status(403).json({ message: 'Доступ только для организаторов' });
    }

    try {
        const quizzes = await Quiz.find({ createdBy: req.user._id });
        res.json(quizzes);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

// Получить квиз по ID
router.get('/:id', auth, async (req, res) => {
    try {
        const quiz = await Quiz.findById(req.params.id);
        if (!quiz) {
            return res.status(404).json({ message: 'Квиз не найден' });
        }
        // Разрешить доступ только создателю или если участник? Для простоты пока всем авторизованным
        // Но можно добавить проверку роли
        res.json(quiz);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

// Обновить квиз (только создатель)
router.put('/:id', auth, async (req, res) => {
    try {
        const quiz = await Quiz.findById(req.params.id);
        if (!quiz) {
            return res.status(404).json({ message: 'Квиз не найден' });
        }
        if (quiz.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Вы не можете редактировать этот квиз' });
        }

        const { title, description, category, questions } = req.body;
        quiz.title = title || quiz.title;
        quiz.description = description || quiz.description;
        quiz.category = category || quiz.category;
        quiz.questions = questions || quiz.questions;
        await quiz.save();
        res.json(quiz);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

// Удалить квиз
router.delete('/:id', auth, async (req, res) => {
    try {
        const quiz = await Quiz.findById(req.params.id);
        if (!quiz) {
            return res.status(404).json({ message: 'Квиз не найден' });
        }
        if (quiz.createdBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Вы не можете удалить этот квиз' });
        }

        await quiz.deleteOne();
        res.json({ message: 'Квиз удален' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Ошибка сервера' });
    }
});

module.exports = router;