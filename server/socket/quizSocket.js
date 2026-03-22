const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Room = require('../models/Room');
const Participant = require('../models/Participant');
const Quiz = require('../models/Quiz');
const GameHistory = require('../models/GameHistory');

const activeRooms = new Map();

module.exports = (io) => {
    io.use(async (socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) return next(new Error('Authentication error'));
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.userId);
            if (!user) return next(new Error('User not found'));
            socket.user = user;
            next();
        } catch (err) {
            next(new Error('Invalid token'));
        }
    });

    io.on('connection', (socket) => {
        console.log(`User ${socket.user.username} connected`);
        let currentRoomId = null;

        socket.on('join-room', async ({ roomCode }) => {
            try {
                const room = await Room.findOne({ code: roomCode }).populate('quizId');
                if (!room) {
                    socket.emit('error', { message: 'Комната не найдена' });
                    return;
                }

                const participant = await Participant.findOne({ userId: socket.user._id, roomId: room._id });

                if (socket.user.role === 'organizer' && room.hostId.toString() === socket.user._id.toString()) {
                    currentRoomId = room._id.toString();
                    socket.join(currentRoomId);

                    if (!activeRooms.has(currentRoomId)) {
                        const participants = await Participant.find({ roomId: room._id }).populate('userId', 'username');
                        const participantsMap = new Map();
                        const answersStatus = new Map();
                        participants.forEach(p => {
                            participantsMap.set(p.userId._id.toString(), {
                                socketId: null,
                                userId: p.userId._id.toString(),
                                username: p.userId.username,
                                hasAnswered: false
                            });
                            answersStatus.set(p.userId._id.toString(), false);
                        });

                        activeRooms.set(currentRoomId, {
                            room,
                            participants: participantsMap,
                            answersStatus,
                            currentQuestionIndex: room.currentQuestionIndex,
                            timer: null,
                            timerInterval: null,
                            totalParticipants: participants.length
                        });
                    }

                    const activeRoom = activeRooms.get(currentRoomId);

                    // Обновляем socketId организатора
                    if (activeRoom.participants.has(socket.user._id.toString())) {
                        activeRoom.participants.get(socket.user._id.toString()).socketId = socket.id;
                    } else {
                        activeRoom.participants.set(socket.user._id.toString(), {
                            socketId: socket.id,
                            userId: socket.user._id.toString(),
                            username: socket.user.username,
                            hasAnswered: false
                        });
                    }

                    socket.emit('host-connected', {
                        roomCode,
                        quiz: room.quizId,
                        participants: Array.from(activeRoom.participants.values())
                            .filter(p => p.userId !== socket.user._id.toString())
                            .map(p => ({
                                username: p.username,
                                hasAnswered: p.hasAnswered
                            }))
                    });

                    if (room.status === 'active') {
                        const quiz = room.quizId;
                        const currentIndex = activeRoom.currentQuestionIndex;
                        const question = quiz.questions[currentIndex];

                        socket.emit('host-active-state', {
                            status: 'active',
                            currentQuestionIndex: currentIndex,
                            currentQuestion: question ? {
                                type: question.type,
                                text: question.text,
                                imageUrl: question.imageUrl,
                                options: question.options,
                                timeLimit: question.timeLimit
                            } : null,
                            timeLeft: activeRoom.timeLeft,
                            participants: Array.from(activeRoom.participants.values())
                                .filter(p => p.userId !== socket.user._id.toString())
                                .map(p => ({
                                    username: p.username,
                                    hasAnswered: p.hasAnswered
                                })),
                            totalParticipants: activeRoom.totalParticipants,
                            answeredCount: activeRoom.answersStatus.size
                        });
                    }
                    return;
                }

                if (participant && socket.user.role === 'participant') {
                    currentRoomId = room._id.toString();
                    socket.join(currentRoomId);

                    const activeRoom = activeRooms.get(currentRoomId);
                    if (activeRoom) {
                        if (activeRoom.participants.has(socket.user._id.toString())) {
                            activeRoom.participants.get(socket.user._id.toString()).socketId = socket.id;
                            activeRoom.participants.get(socket.user._id.toString()).hasAnswered = false;
                            activeRoom.answersStatus.delete(socket.user._id.toString());
                        } else {
                            activeRoom.participants.set(socket.user._id.toString(), {
                                socketId: socket.id,
                                userId: socket.user._id.toString(),
                                username: socket.user.username,
                                hasAnswered: false
                            });
                            activeRoom.totalParticipants = activeRoom.participants.size;
                        }

                        // Уведомляем организатора о новом участнике
                        const organizerSocket = Array.from(activeRoom.participants.values()).find(p => p.userId !== socket.user._id.toString());
                        if (organizerSocket && organizerSocket.socketId) {
                            io.to(organizerSocket.socketId).emit('participant-joined', {
                                username: socket.user.username
                            });
                        }

                        // Отправляем участнику текущий список участников
                        const participantsList = Array.from(activeRoom.participants.values())
                            .filter(p => p.userId !== socket.user._id.toString())
                            .map(p => ({
                                username: p.username,
                                hasAnswered: p.hasAnswered
                            }));

                        socket.emit('participants-list', {
                            participants: participantsList,
                            total: activeRoom.totalParticipants
                        });
                    }

                    socket.emit('joined', { roomCode, quiz: room.quizId });

                    if (room.status === 'active') {
                        const activeRoom = activeRooms.get(currentRoomId);
                        const quiz = room.quizId;
                        const currentQIndex = activeRoom?.currentQuestionIndex || 0;
                        if (currentQIndex < quiz.questions.length) {
                            const question = quiz.questions[currentQIndex];
                            socket.emit('question', {
                                index: currentQIndex,
                                question: {
                                    type: question.type,
                                    text: question.text,
                                    imageUrl: question.imageUrl,
                                    options: question.options,
                                    timeLimit: question.timeLimit
                                },
                                timeLeft: activeRoom?.timeLeft || question.timeLimit
                            });
                        }
                    }
                    return;
                }

                socket.emit('error', { message: 'Вы не присоединились к этой комнате' });
            } catch (err) {
                console.error(err);
                socket.emit('error', { message: 'Ошибка при подключении к комнате' });
            }
        });

        socket.on('start-quiz', async ({ roomCode }) => {
            try {
                const room = await Room.findOne({ code: roomCode }).populate('quizId');
                if (!room) {
                    socket.emit('error', { message: 'Комната не найдена' });
                    return;
                }
                if (room.hostId.toString() !== socket.user._id.toString()) {
                    socket.emit('error', { message: 'Только организатор может запустить квиз' });
                    return;
                }
                if (room.status !== 'waiting') {
                    socket.emit('error', { message: 'Квиз уже запущен или завершен' });
                    return;
                }

                room.status = 'active';
                room.startTime = new Date();
                await room.save();

                const activeRoom = activeRooms.get(room._id.toString());
                if (activeRoom) {
                    activeRoom.room = room;
                    activeRoom.currentQuestionIndex = 0;
                    activeRoom.answersStatus.clear();
                    for (let [userId, participant] of activeRoom.participants) {
                        if (userId !== socket.user._id.toString()) {
                            participant.hasAnswered = false;
                        }
                    }
                }

                io.to(room._id.toString()).emit('quiz-started', {
                    totalQuestions: room.quizId.questions.length,
                    startTime: room.startTime
                });

                sendNextQuestion(room._id.toString());
            } catch (err) {
                console.error(err);
                socket.emit('error', { message: 'Ошибка при запуске квиза' });
            }
        });

        socket.on('submit-answer', async ({ roomCode, questionIndex, selectedOptions }) => {
            try {
                const room = await Room.findOne({ code: roomCode }).populate('quizId');
                if (!room) return;
                const activeRoom = activeRooms.get(room._id.toString());
                if (!activeRoom) return;
                if (room.status !== 'active') return;

                const currentIndex = activeRoom.currentQuestionIndex;
                if (questionIndex !== currentIndex) {
                    socket.emit('error', { message: 'Вопрос уже завершен' });
                    return;
                }

                const participant = await Participant.findOne({ userId: socket.user._id, roomId: room._id });
                if (!participant) return;

                const alreadyAnswered = participant.answers.some(a => a.questionId.toString() === room.quizId.questions[currentIndex]._id.toString());
                if (alreadyAnswered) {
                    socket.emit('error', { message: 'Вы уже ответили на этот вопрос' });
                    return;
                }

                const question = room.quizId.questions[currentIndex];
                let isCorrect = false;
                let pointsEarned = 0;

                if (question.correctAnswers.length === 1) {
                    isCorrect = selectedOptions.length === 1 && question.correctAnswers[0] === selectedOptions[0];
                    pointsEarned = isCorrect ? question.points : 0;
                } else {
                    const selectedSet = new Set(selectedOptions);
                    const correctSet = new Set(question.correctAnswers);
                    const correctSelected = selectedOptions.filter(opt => correctSet.has(opt)).length;
                    const incorrectSelected = selectedOptions.filter(opt => !correctSet.has(opt)).length;
                    const totalCorrect = question.correctAnswers.length;

                    if (question.scoringType === 'partial') {
                        const positiveScore = (correctSelected / totalCorrect) * question.points;
                        const negativeScore = (incorrectSelected / question.options.length) * question.points;
                        pointsEarned = Math.max(0, positiveScore - negativeScore);
                        isCorrect = pointsEarned > 0;
                    } else {
                        const allCorrectSelected = correctSelected === totalCorrect && incorrectSelected === 0;
                        isCorrect = allCorrectSelected;
                        pointsEarned = isCorrect ? question.points : 0;
                    }
                }

                participant.answers.push({
                    questionId: question._id,
                    selectedOptions,
                    isCorrect,
                    pointsEarned
                });
                participant.score += pointsEarned;
                await participant.save();

                socket.emit('answer-result', { isCorrect, pointsEarned });

                const userId = socket.user._id.toString();
                if (!activeRoom.answersStatus.has(userId)) {
                    activeRoom.answersStatus.set(userId, true);
                }
                if (activeRoom.participants.has(userId)) {
                    activeRoom.participants.get(userId).hasAnswered = true;
                }

                const participantsStatus = Array.from(activeRoom.participants.values())
                    .filter(p => p.userId !== socket.user._id.toString())
                    .map(p => ({
                        username: p.username,
                        hasAnswered: p.hasAnswered
                    }));

                io.to(room._id.toString()).emit('participants-status', {
                    participants: participantsStatus,
                    total: activeRoom.totalParticipants - 1, // минус организатор
                    answered: activeRoom.answersStatus.size
                });

                if (activeRoom.answersStatus.size === activeRoom.totalParticipants - 1) { // минус организатор
                    if (activeRoom.timer) clearTimeout(activeRoom.timer);
                    if (activeRoom.timerInterval) clearInterval(activeRoom.timerInterval);
                    activeRoom.currentQuestionIndex++;
                    await Room.updateOne({ _id: room._id }, { currentQuestionIndex: activeRoom.currentQuestionIndex });
                    sendNextQuestion(room._id.toString());
                }
            } catch (err) {
                console.error(err);
                socket.emit('error', { message: 'Ошибка при отправке ответа' });
            }
        });

        socket.on('room-stopped', async ({ roomCode }) => {
            try {
                const room = await Room.findOne({ code: roomCode });
                if (!room) return;

                const roomId = room._id.toString();
                const activeRoom = activeRooms.get(roomId);

                if (activeRoom) {
                    // Отправляем всем, кроме отправителя (организатора)
                    socket.broadcast.to(roomId).emit('room-closed', {
                        message: 'Организатор остановил ожидание игры'
                    });

                    if (activeRoom.timer) clearTimeout(activeRoom.timer);
                    if (activeRoom.timerInterval) clearInterval(activeRoom.timerInterval);

                    activeRooms.delete(roomId);
                }
            } catch (err) {
                console.error(err);
            }
        });

        socket.on('disconnect', () => {
            if (currentRoomId) {
                const activeRoom = activeRooms.get(currentRoomId);
                if (activeRoom) {
                    const userId = socket.user._id.toString();
                    if (activeRoom.participants.has(userId)) {
                        activeRoom.participants.get(userId).socketId = null;
                        // Не удаляем участника из игры при отключении сокета
                    }
                }
            }
            console.log(`User ${socket.user.username} disconnected`);
        });

        async function sendNextQuestion(roomId) {
            const activeRoom = activeRooms.get(roomId);
            if (!activeRoom) return;

            const room = activeRoom.room;
            const quiz = room.quizId;
            const currentIndex = activeRoom.currentQuestionIndex;

            if (currentIndex >= quiz.questions.length) {
                await endQuiz(roomId);
                return;
            }

            const question = quiz.questions[currentIndex];
            const timeLimit = question.timeLimit || 30;

            activeRoom.answersStatus.clear();
            for (let [userId, participant] of activeRoom.participants) {
                if (userId !== room.hostId.toString()) {
                    participant.hasAnswered = false;
                }
            }
            activeRoom.timeLeft = timeLimit;

            io.to(roomId).emit('question', {
                index: currentIndex,
                question: {
                    type: question.type,
                    text: question.text,
                    imageUrl: question.imageUrl,
                    options: question.options,
                    timeLimit
                },
                timeLeft: timeLimit
            });

            const participantsStatus = Array.from(activeRoom.participants.values())
                .filter(p => p.userId !== room.hostId.toString())
                .map(p => ({
                    username: p.username,
                    hasAnswered: false
                }));

            io.to(roomId).emit('participants-status', {
                participants: participantsStatus,
                total: activeRoom.totalParticipants - 1,
                answered: 0
            });

            activeRoom.timerInterval = setInterval(() => {
                if (activeRoom.timeLeft > 0) {
                    activeRoom.timeLeft--;
                    io.to(roomId).emit('timer-update', { timeLeft: activeRoom.timeLeft });
                }
            }, 1000);

            activeRoom.timer = setTimeout(async () => {
                clearInterval(activeRoom.timerInterval);
                const currentRoom = await Room.findById(roomId);
                if (currentRoom && currentRoom.status === 'active') {
                    activeRoom.currentQuestionIndex++;
                    await Room.updateOne({ _id: roomId }, { currentQuestionIndex: activeRoom.currentQuestionIndex });
                    sendNextQuestion(roomId);
                }
            }, timeLimit * 1000);
        }

        async function endQuiz(roomId) {
            const activeRoom = activeRooms.get(roomId);
            if (!activeRoom) return;

            const room = activeRoom.room;
            if (room.status === 'finished') return;

            if (activeRoom.timer) clearTimeout(activeRoom.timer);
            if (activeRoom.timerInterval) clearInterval(activeRoom.timerInterval);

            const participants = await Participant.find({ roomId: room._id })
                .populate('userId', 'username')
                .lean();

            const quiz = room.quizId;
            const totalQuestions = quiz.questions.length;

            for (const participant of participants) {
                const correctAnswers = participant.answers.filter(a => a.isCorrect).length;
                const gameHistory = new GameHistory({
                    userId: participant.userId._id,
                    quizId: quiz._id,
                    roomId: room._id,
                    role: 'participant',
                    score: participant.score,
                    totalQuestions: totalQuestions,
                    correctAnswers: correctAnswers,
                    answers: participant.answers.map(a => ({
                        questionId: a.questionId,
                        selectedOptions: a.selectedOptions,
                        isCorrect: a.isCorrect,
                        pointsEarned: a.pointsEarned
                    })),
                    playedAt: new Date()
                });
                await gameHistory.save();
                await Participant.findByIdAndUpdate(participant._id, { gameHistoryId: gameHistory._id });
            }

            const participantsList = participants.map(p => ({
                userId: p.userId._id,
                username: p.userId.username,
                score: p.score
            }));

            const organizerHistory = new GameHistory({
                userId: room.hostId,
                quizId: quiz._id,
                roomId: room._id,
                role: 'organizer',
                score: 0,
                totalQuestions: totalQuestions,
                correctAnswers: 0,
                participantsCount: participants.length,
                averageScore: participants.reduce((sum, p) => sum + p.score, 0) / (participants.length || 1),
                participantsList: participantsList,
                playedAt: new Date()
            });
            await organizerHistory.save();

            room.status = 'finished';
            await room.save();

            const leaderboard = participants.map(p => ({
                username: p.userId.username,
                score: p.score
            })).sort((a, b) => b.score - a.score);

            io.to(roomId).emit('quiz-ended', { leaderboard, gameId: organizerHistory._id });
            activeRooms.delete(roomId);
        }
    });
};