const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema({
    type: { type: String, enum: ['text', 'image'], required: true },
    text: { type: String, required: true },
    imageUrl: { type: String },
    options: [{ type: String, required: true }],
    correctAnswers: [{ type: String, required: true }],
    points: { type: Number, default: 1 },
    timeLimit: { type: Number, default: 30 },
    scoringType: { type: String, enum: ['all_or_nothing', 'partial'], default: 'all_or_nothing' } // новый тип начисления баллов
});

const QuizSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String },
    category: { type: String },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    questions: [QuestionSchema],
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Quiz', QuizSchema);