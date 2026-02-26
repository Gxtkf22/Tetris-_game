// Тетрис игра с квизом про Древний Египет

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE'];

// Фигуры тетриса
const TETROMINOES = [
    { name: 'I', blocks: [[0, 0], [1, 0], [2, 0], [3, 0]], color: '#4ECDC4' },
    { name: 'O', blocks: [[0, 0], [1, 0], [0, 1], [1, 1]], color: '#FFA07A' },
    { name: 'T', blocks: [[1, 0], [0, 1], [1, 1], [2, 1]], color: '#F7DC6F' },
    { name: 'S', blocks: [[1, 0], [2, 0], [0, 1], [1, 1]], color: '#4ECDC4' },
    { name: 'Z', blocks: [[0, 0], [1, 0], [1, 1], [2, 1]], color: '#FF6B6B' },
    { name: 'J', blocks: [[0, 0], [0, 1], [1, 1], [2, 1]], color: '#45B7D1' },
    { name: 'L', blocks: [[2, 0], [0, 1], [1, 1], [2, 1]], color: '#BB8FCE' }
];

// Состояние игры
let gameState = {
    grid: [],
    currentPiece: null,
    nextPiece: null,
    score: 0,
    level: 1,
    lines: 0,
    isGameOver: false,
    isPaused: false,
    isQuizActive: false,
    gameSpeed: 1000,
    dropInterval: null,
    usedQuestions: [],
    totalQuestions: QUIZ_QUESTIONS.length
};

// Переменные для квиза
let quizState = {
    currentQuestion: null,
    currentQuestionIndex: -1,
    quizStartTime: 0,
    quizAnswered: false,
    bonusPoints: 0,
    maxQuizTime: 10000 // 10 секунд
};

// DOM элементы
const gameCanvas = document.getElementById('gameBoard');
const nextPieceCanvas = document.getElementById('nextPiece');
const gameCtx = gameCanvas.getContext('2d');
const nextCtx = nextPieceCanvas.getContext('2d');
const scoreDisplay = document.getElementById('score');
const levelDisplay = document.getElementById('level');
const linesDisplay = document.getElementById('lines');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const quizModal = document.getElementById('quizModal');
const gameOverModal = document.getElementById('gameOverModal');
const playerNameInput = document.getElementById('playerName');
const saveRecordBtn = document.getElementById('saveRecordBtn');
const newGameBtn = document.getElementById('newGameBtn');
const clearLeaderBtn = document.getElementById('clearLeaderBtn');

// Инициализация
function init() {
    gameState.grid = Array(ROWS).fill(null).map(() => Array(COLS).fill(null));
    gameState.currentPiece = getRandomPiece();
    gameState.nextPiece = getRandomPiece();
    gameState.score = 0;
    gameState.level = 1;
    gameState.lines = 0;
    gameState.isGameOver = false;
    gameState.isPaused = false;
    gameState.isQuizActive = false;
    gameState.usedQuestions = [];
    quizState.bonusPoints = 0;
    
    updateDisplay();
    drawGame();
    drawNextPiece();
}

function getRandomPiece() {
    const piece = TETROMINOES[Math.floor(Math.random() * TETROMINOES.length)];
    return {
        ...piece,
        x: 3,
        y: 0,
        rotation: 0
    };
}

function startGame() {
    init();
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    gameCanvas.focus(); // Даём фокус canvas'у
    gameState.dropInterval = setInterval(dropPiece, gameState.gameSpeed);
}

function dropPiece() {
    if (gameState.isPaused || gameState.isQuizActive || gameState.isGameOver) return;

    gameState.currentPiece.y++;

    if (!isValidPosition(gameState.currentPiece)) {
        gameState.currentPiece.y--;
        placePiece();
        checkLines();
        
        if (gameState.isGameOver) {
            showGameOverModal();
        } else if (!gameState.isQuizActive) {
            gameState.currentPiece = gameState.nextPiece;
            gameState.nextPiece = getRandomPiece();
            
            if (!isValidPosition(gameState.currentPiece)) {
                endGame();
            }
        }
    }

    drawGame();
}

function isValidPosition(piece) {
    return piece.blocks.every(([dx, dy]) => {
        const newX = piece.x + dx;
        const newY = piece.y + dy;
        return newX >= 0 && newX < COLS && newY < ROWS && 
               (newY < 0 || gameState.grid[newY][newX] === null);
    });
}

function placePiece() {
    gameState.currentPiece.blocks.forEach(([dx, dy]) => {
        const x = gameState.currentPiece.x + dx;
        const y = gameState.currentPiece.y + dy;
        if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
            gameState.grid[y][x] = gameState.currentPiece.color;
        }
    });
}

function checkLines() {
    const completedLines = [];
    
    for (let row = 0; row < ROWS; row++) {
        if (gameState.grid[row].every(cell => cell !== null)) {
            completedLines.push(row);
        }
    }

    if (completedLines.length > 0) {
        // Пауза перед показом квиза
        gameState.isPaused = true;
        pauseBtn.disabled = true;
        
        // Удаляем завершённые линии
        completedLines.forEach(row => {
            gameState.grid.splice(row, 1);
            gameState.grid.unshift(Array(COLS).fill(null));
        });

        // Обновляем счёт
        const linePoints = [100, 300, 500, 800];
        const points = linePoints[completedLines.length - 1] || 800;
        gameState.score += points;
        gameState.lines += completedLines.length;

        // Обновляем уровень каждые 10 линий
        const newLevel = Math.floor(gameState.lines / 10) + 1;
        if (newLevel > gameState.level) {
            gameState.level = newLevel;
            gameState.gameSpeed = Math.max(200, 1000 - (gameState.level - 1) * 50);
            clearInterval(gameState.dropInterval);
            gameState.dropInterval = setInterval(dropPiece, gameState.gameSpeed);
        }

        updateDisplay();
        drawGame();

        // Показываем квиз
        showQuiz();
    }
}

function showQuiz() {
    gameState.isQuizActive = true;
    
    // Выбираем случайный неиспользованный вопрос
    let availableQuestions = QUIZ_QUESTIONS.filter((_, index) => 
        !gameState.usedQuestions.includes(index)
    );

    if (availableQuestions.length === 0) {
        // Если все вопросы использованы, перезагружаем
        gameState.usedQuestions = [];
        availableQuestions = QUIZ_QUESTIONS;
    }

    const randomIndex = Math.floor(Math.random() * availableQuestions.length);
    quizState.currentQuestion = availableQuestions[randomIndex];
    quizState.currentQuestionIndex = QUIZ_QUESTIONS.indexOf(quizState.currentQuestion);
    gameState.usedQuestions.push(quizState.currentQuestionIndex);
    
    quizState.quizAnswered = false;
    quizState.quizStartTime = Date.now();
    quizState.bonusPoints = 0;

    // Заполняем вопрос и ответы
    document.getElementById('questionText').textContent = quizState.currentQuestion.question;
    const answersContainer = document.getElementById('answersContainer');
    answersContainer.innerHTML = '';

    // Перемешиваем ответы
    const shuffledAnswers = [...quizState.currentQuestion.answers].map((answer, index) => ({
        text: answer,
        isCorrect: index === quizState.currentQuestion.correct
    }));
    
    shuffledAnswers.sort(() => Math.random() - 0.5);

    shuffledAnswers.forEach((answer, index) => {
        const btn = document.createElement('button');
        btn.className = 'answer-btn';
        btn.textContent = answer.text;
        btn.addEventListener('click', () => answerQuestion(answer.isCorrect, btn, shuffledAnswers));
        answersContainer.appendChild(btn);
    });

    // Запускаем таймер для бонуса
    updateQuizTimer();
    quizModal.classList.remove('hidden');
}

function updateQuizTimer() {
    const timerInterval = setInterval(() => {
        if (!quizState.quizAnswered) {
            const elapsed = Date.now() - quizState.quizStartTime;
            const remaining = Math.max(0, quizState.maxQuizTime - elapsed);
            const percentage = (remaining / quizState.maxQuizTime) * 100;

            document.getElementById('timerFill').style.width = percentage + '%';
            document.getElementById('timerText').textContent = Math.ceil(remaining / 1000);

            // Если время истекло
            if (remaining <= 0) {
                clearInterval(timerInterval);
                if (!quizState.quizAnswered) {
                    answerQuestion(false, null, []);
                }
            }
        } else {
            clearInterval(timerInterval);
        }
    }, 100);
}

function answerQuestion(isCorrect, button, answers) {
    if (quizState.quizAnswered) return;

    quizState.quizAnswered = true;

    // Вычисляем бонус за скорость
    const elapsed = Date.now() - quizState.quizStartTime;
    if (isCorrect) {
        const remainingTime = quizState.maxQuizTime - elapsed;
        quizState.bonusPoints = Math.max(0, Math.floor((remainingTime / quizState.maxQuizTime) * 50));
        gameState.score += quizState.bonusPoints;
    }

    // Отмечаем правильный/неправильный ответ
    const answerBtns = document.querySelectorAll('.answer-btn');
    answerBtns.forEach(btn => {
        btn.disabled = true;
        if (btn.textContent === quizState.currentQuestion.answers[quizState.currentQuestion.correct]) {
            btn.classList.add('correct');
        }
        if (button && btn === button && !isCorrect) {
            btn.classList.add('incorrect');
        }
    });

    // Показываем бонус
    if (isCorrect && quizState.bonusPoints > 0) {
        document.getElementById('bonusPoints').textContent = quizState.bonusPoints;
        document.getElementById('bonusInfo').style.display = 'block';
    } else {
        document.getElementById('bonusInfo').style.display = 'none';
    }

    updateDisplay();

    // Закрываем квиз через 1.5 секунды
    setTimeout(() => {
        quizModal.classList.add('hidden');
        gameState.isQuizActive = false;
        gameState.isPaused = false;
        pauseBtn.disabled = false;
        document.getElementById('bonusInfo').style.display = 'none';
        drawGame();
    }, 1500);
}

function movePiece(dx) {
    if (gameState.isPaused || gameState.isQuizActive || gameState.isGameOver) return;

    gameState.currentPiece.x += dx;
    if (!isValidPosition(gameState.currentPiece)) {
        gameState.currentPiece.x -= dx;
    }
    drawGame();
}

function rotatePiece() {
    if (gameState.isPaused || gameState.isQuizActive || gameState.isGameOver) return;
    if (!gameState.currentPiece) return;

    // Для квадрата нет смысла поворачивать
    if (gameState.currentPiece.name === 'O') return;

    const originalBlocks = gameState.currentPiece.blocks.map(b => [...b]);

    // Правильный поворот на 90 градусов по часовой стрелке: (x, y) -> (y, -x)
    let rotated = gameState.currentPiece.blocks.map(([x, y]) => [y, -x]);

    // Нормализуем координаты (сдвигаем в положительное пространство)
    const minX = Math.min(...rotated.map(([x]) => x));
    const minY = Math.min(...rotated.map(([, y]) => y));
    rotated = rotated.map(([x, y]) => [x - minX, y - minY]);

    gameState.currentPiece.blocks = rotated;

    // Если позиция невалидна, пробуем смещение (SRS - Super Rotation System)
    if (!isValidPosition(gameState.currentPiece)) {
        // Пробуем смещение влево
        gameState.currentPiece.x -= 1;
        if (!isValidPosition(gameState.currentPiece)) {
            // Пробуем смещение вправо
            gameState.currentPiece.x += 2;
            if (!isValidPosition(gameState.currentPiece)) {
                // Пробуем смещение вверх
                gameState.currentPiece.x -= 1;
                gameState.currentPiece.y -= 1;
                if (!isValidPosition(gameState.currentPiece)) {
                    // Ничего не сработало, возвращаемся в исходное состояние
                    gameState.currentPiece.blocks = originalBlocks;
                    gameState.currentPiece.y += 1;
                }
            }
        }
    }

    drawGame();
}

function drawGame() {
    // Очищаем доску
    gameCtx.fillStyle = '#f5f5f5';
    gameCtx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);

    // Сетка
    gameCtx.strokeStyle = '#ddd';
    gameCtx.lineWidth = 0.5;
    for (let i = 0; i <= COLS; i++) {
        gameCtx.beginPath();
        gameCtx.moveTo(i * BLOCK_SIZE, 0);
        gameCtx.lineTo(i * BLOCK_SIZE, gameCanvas.height);
        gameCtx.stroke();
    }
    for (let i = 0; i <= ROWS; i++) {
        gameCtx.beginPath();
        gameCtx.moveTo(0, i * BLOCK_SIZE);
        gameCtx.lineTo(gameCanvas.width, i * BLOCK_SIZE);
        gameCtx.stroke();
    }

    // Рисуем сетку
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (gameState.grid[row][col]) {
                drawBlock(gameCtx, col, row, gameState.grid[row][col]);
            }
        }
    }

    // Рисуем текущую фигуру
    if (gameState.currentPiece) {
        gameState.currentPiece.blocks.forEach(([dx, dy]) => {
            const x = gameState.currentPiece.x + dx;
            const y = gameState.currentPiece.y + dy;
            if (y >= 0) {
                drawBlock(gameCtx, x, y, gameState.currentPiece.color);
            }
        });
    }
}

function drawBlock(ctx, col, row, color) {
    const x = col * BLOCK_SIZE;
    const y = row * BLOCK_SIZE;
    
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
    
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1, y + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
}

function drawNextPiece() {
    nextCtx.fillStyle = '#fff';
    nextCtx.fillRect(0, 0, nextPieceCanvas.width, nextPieceCanvas.height);

    if (gameState.nextPiece) {
        const blockSize = 20;
        const offsetX = 15;
        const offsetY = 15;

        gameState.nextPiece.blocks.forEach(([dx, dy]) => {
            nextCtx.fillStyle = gameState.nextPiece.color;
            nextCtx.fillRect(
                offsetX + dx * blockSize,
                offsetY + dy * blockSize,
                blockSize - 2,
                blockSize - 2
            );
        });
    }
}

function updateDisplay() {
    scoreDisplay.textContent = gameState.score;
    levelDisplay.textContent = gameState.level;
    linesDisplay.textContent = gameState.lines;
    drawNextPiece();
}

function endGame() {
    gameState.isGameOver = true;
    clearInterval(gameState.dropInterval);
    pauseBtn.disabled = true;
    startBtn.disabled = false;
    startBtn.textContent = 'Заново';
}

function showGameOverModal() {
    document.getElementById('finalScore').textContent = gameState.score;
    document.getElementById('finalLines').textContent = gameState.lines;
    document.getElementById('finalLevel').textContent = gameState.level;
    gameOverModal.classList.remove('hidden');
    playerNameInput.focus();
}

function saveRecord() {
    const playerName = playerNameInput.value.trim();
    if (!playerName) {
        alert('Пожалуйста, введите имя!');
        return;
    }

    let leaderboard = JSON.parse(localStorage.getItem('leaderboard')) || [];
    leaderboard.push({
        name: playerName,
        score: gameState.score,
        lines: gameState.lines,
        level: gameState.level,
        date: new Date().toLocaleDateString('ru-RU')
    });

    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard = leaderboard.slice(0, 10); // Храним только топ 10

    localStorage.setItem('leaderboard', JSON.stringify(leaderboard));

    document.getElementById('recordMessage').classList.remove('hidden');
    document.getElementById('recordMessage').classList.add('success');
    document.getElementById('recordMessage').textContent = '✅ Рекорд сохранён!';

    setTimeout(() => {
        newGame();
    }, 2000);
}

function newGame() {
    gameOverModal.classList.add('hidden');
    playerNameInput.value = '';
    document.getElementById('recordMessage').classList.add('hidden');
    startBtn.disabled = false;
    startBtn.textContent = 'Начать игру';
    updateLeaderboard();
}

function updateLeaderboard() {
    const leaderboard = JSON.parse(localStorage.getItem('leaderboard')) || [];
    const leaderboardDiv = document.getElementById('leaderboard');

    if (leaderboard.length === 0) {
        leaderboardDiv.innerHTML = '<p class="empty-message">Пока нет рекордов. Начните игру!</p>';
        return;
    }

    let html = '<table><thead><tr><th>№</th><th>Имя</th><th>Очки</th><th>Линий</th><th>Дата</th></tr></thead><tbody>';

    leaderboard.forEach((record, index) => {
        const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '•';
        html += `<tr>
            <td><span class="medal">${medal}</span>${index + 1}</td>
            <td>${record.name}</td>
            <td><strong>${record.score}</strong></td>
            <td>${record.lines}</td>
            <td>${record.date}</td>
        </tr>`;
    });

    html += '</tbody></table>';
    leaderboardDiv.innerHTML = html;
}

function clearLeaderboard() {
    if (confirm('Вы уверены, что хотите удалить все рекорды?')) {
        localStorage.removeItem('leaderboard');
        updateLeaderboard();
    }
}

// Клавиатура
document.addEventListener('keydown', (e) => {
    if (gameState.isQuizActive || gameState.isGameOver) return;

    switch(e.key) {
        case 'ArrowLeft':
            e.preventDefault();
            movePiece(-1);
            break;
        case 'ArrowRight':
            e.preventDefault();
            movePiece(1);
            break;
        case 'ArrowDown':
            e.preventDefault();
            dropPiece();
            break;
        case 'ArrowUp':
            e.preventDefault();
            if (!gameState.isPaused && gameState.currentPiece) {
                rotatePiece();
            }
            break;
        case 'Escape':
            if (!gameState.isGameOver) {
                gameState.isPaused = !gameState.isPaused;
                pauseBtn.textContent = gameState.isPaused ? 'Продолжить' : 'Пауза';
            }
            break;
    }
});

// События кнопок
startBtn.addEventListener('click', () => {
    startGame();
    gameCanvas.focus(); // Убеждаемся, что фокус на canvas
});

pauseBtn.addEventListener('click', () => {
    gameState.isPaused = !gameState.isPaused;
    pauseBtn.textContent = gameState.isPaused ? 'Продолжить' : 'Пауза';
    gameCanvas.focus(); // Возвращаем фокус на canvas
});

saveRecordBtn.addEventListener('click', saveRecord);
newGameBtn.addEventListener('click', newGame);
clearLeaderBtn.addEventListener('click', clearLeaderboard);

// Инициализируем таблицу лидеров при загрузке
updateLeaderboard();
