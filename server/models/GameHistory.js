const mongoose = require('mongoose');

const GameHistorySchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    role: { type: String, enum: ['organizer', 'participant'], required: true },
    score: { type: Number, default: 0 },
    totalQuestions: { type: Number, required: true },
    correctAnswers: { type: Number, default: 0 },
    playedAt: { type: Date, default: Date.now },
    // Для участников
    answers: [{
        questionId: { type: mongoose.Schema.Types.ObjectId },
        selectedOptions: [{ type: String }],
        isCorrect: { type: Boolean },
        pointsEarned: { type: Number }
    }],
    // Для организаторов
    participantsCount: { type: Number, default: 0 },
    averageScore: { type: Number, default: 0 },
    participantsList: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        username: { type: String },
        score: { type: Number }
    }]
});

// Индексы для быстрого поиска
GameHistorySchema.index({ userId: 1, playedAt: -1 });
GameHistorySchema.index({ quizId: 1, playedAt: -1 });

module.exports = mongoose.model('GameHistory', GameHistorySchema);