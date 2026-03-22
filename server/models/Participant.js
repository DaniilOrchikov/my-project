const mongoose = require('mongoose');

const AnswerSchema = new mongoose.Schema({
    questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    selectedOptions: [{ type: String }],
    isCorrect: { type: Boolean },
    pointsEarned: { type: Number, default: 0 },
    timestamp: { type: Date, default: Date.now }
});

const ParticipantSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    score: { type: Number, default: 0 },
    answers: [AnswerSchema],
    joinedAt: { type: Date, default: Date.now },
    gameHistoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'GameHistory' } // связь с историей
});

module.exports = mongoose.model('Participant', ParticipantSchema);