// Student Portal JavaScript

// Game state
let playerName = '';
let sessionCode = '';
let currentQuestionIndex = 0;
let score = 0;
let correctAnswers = 0;
let wrongAnswers = 0;
let streak = 0;
let maxStreak = 0;
let timePerQuestion = 7;
let timerInterval = null;
let timeLeft = 0;
let currentQuiz = null;
let questionCheckInterval = null;

// Music control
const bgMusic = document.getElementById('bgMusic');
const musicControl = document.getElementById('musicControl');
const musicIcon = document.getElementById('musicIcon');
let isMusicPlaying = false;

musicControl.addEventListener('click', () => {
    if (isMusicPlaying) {
        bgMusic.pause();
        musicIcon.textContent = '🔇';
        isMusicPlaying = false;
    } else {
        bgMusic.play().catch(e => console.log('Music autoplay blocked:', e));
        musicIcon.textContent = '🔊';
        isMusicPlaying = true;
    }
});

bgMusic.volume = 0.3;

// Screen management
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

// ===== JOIN SESSION =====

function joinSession() {
    playerName = document.getElementById('studentName').value.trim();
    sessionCode = document.getElementById('sessionCodeInput').value.trim();

    if (!playerName) {
        alert('❌ Please enter your name!');
        return;
    }

    if (!sessionCode || sessionCode.length !== 4) {
        alert('❌ Please enter a valid 4-digit session code!');
        return;
    }

    // Check if session exists
    const session = JSON.parse(localStorage.getItem('activeSession') || '{}');
    
    if (!session.code || session.code !== sessionCode) {
        alert('❌ Invalid session code! Please check and try again.');
        return;
    }

    // Add participant to session
    if (!session.participants) {
        session.participants = [];
    }
    
    if (!session.participants.includes(playerName)) {
        session.participants.push(playerName);
        localStorage.setItem('activeSession', JSON.stringify(session));
    }

    // Show waiting screen
    document.getElementById('displaySessionCode').textContent = sessionCode;
    document.getElementById('displayPlayerName').textContent = playerName;
    showScreen('waitingScreen');

    // Wait for session to start
    waitForSessionStart();
}

function waitForSessionStart() {
    const checkInterval = setInterval(() => {
        const session = JSON.parse(localStorage.getItem('activeSession') || '{}');
        
        if (!session.code) {
            clearInterval(checkInterval);
            alert('❌ Session ended by educator.');
            returnToJoin();
            return;
        }

        if (session.started) {
            clearInterval(checkInterval);
            currentQuiz = session.quiz;
            
            // Set difficulty timing
            const difficultyTimes = { easy: 10, medium: 7, hard: 5 };
            timePerQuestion = difficultyTimes[currentQuiz.difficulty] || 7;
            
            startQuiz();
        }
    }, 1000);
}

function leaveSession() {
    if (confirm('❌ Leave this session?')) {
        returnToJoin();
    }
}

function returnToJoin() {
    if (questionCheckInterval) clearInterval(questionCheckInterval);
    if (timerInterval) clearInterval(timerInterval);
    
    showScreen('joinScreen');
    document.getElementById('studentName').value = '';
    document.getElementById('sessionCodeInput').value = '';
    resetGameState();
}

// ===== QUIZ GAMEPLAY =====

function startQuiz() {
    document.getElementById('gamePlayerName').textContent = playerName;
    document.getElementById('totalQuestions').textContent = currentQuiz.questions.length;
    document.getElementById('score').textContent = '0';
    
    showScreen('gameScreen');
    
    // Auto-play music
    if (!isMusicPlaying) {
        bgMusic.play().catch(e => console.log('Autoplay blocked:', e));
        musicIcon.textContent = '🔊';
        isMusicPlaying = true;
    }
    
    loadQuestion();
}

function loadQuestion() {
    if (currentQuestionIndex >= currentQuiz.questions.length) {
        endGame();
        return;
    }

    const question = currentQuiz.questions[currentQuestionIndex];
    document.getElementById('currentQuestion').textContent = currentQuestionIndex + 1;
    document.getElementById('questionText').textContent = question.question;

    // Clear previous answers
    const answersGrid = document.getElementById('answersGrid');
    answersGrid.innerHTML = '';

    // Create answer buttons
    question.answers.forEach((answer, index) => {
        const btn = document.createElement('button');
        btn.className = 'answer-btn';
        btn.textContent = answer;
        btn.onclick = () => selectAnswer(index);
        answersGrid.appendChild(btn);
    });

    // Update streak display
    updateStreakDisplay();

    startTimer();
}

function startTimer() {
    timeLeft = timePerQuestion;
    const timerText = document.getElementById('timerText');
    const timerBar = document.getElementById('timerBar');
    
    timerText.textContent = timeLeft;
    timerBar.style.width = '100%';
    timerBar.classList.remove('warning', 'danger');

    clearInterval(timerInterval);
    
    timerInterval = setInterval(() => {
        timeLeft--;
        timerText.textContent = timeLeft;
        
        const percentage = (timeLeft / timePerQuestion) * 100;
        timerBar.style.width = percentage + '%';

        if (percentage <= 30) {
            timerBar.classList.add('danger');
            timerBar.classList.remove('warning');
        } else if (percentage <= 50) {
            timerBar.classList.add('warning');
            timerBar.classList.remove('danger');
        }

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            handleTimeout();
        }
    }, 1000);
}

function selectAnswer(selectedIndex) {
    clearInterval(timerInterval);

    const question = currentQuiz.questions[currentQuestionIndex];
    const buttons = document.querySelectorAll('.answer-btn');
    
    buttons.forEach(btn => btn.disabled = true);

    const timeBonus = Math.floor((timeLeft / timePerQuestion) * 100);
    const isCorrect = selectedIndex === question.correct;

    if (isCorrect) {
        buttons[selectedIndex].classList.add('correct');
        const points = 1000 + timeBonus + (streak * 100);
        score += points;
        correctAnswers++;
        streak++;
        
        if (streak > maxStreak) {
            maxStreak = streak;
        }
        
        updateStreakDisplay();
    } else {
        buttons[selectedIndex].classList.add('wrong');
        buttons[question.correct].classList.add('correct');
        wrongAnswers++;
        streak = 0;
        updateStreakDisplay();
    }

    document.getElementById('score').textContent = score.toLocaleString();

    // Save score to session
    savePlayerScore();

    // Move to interim leaderboard
    setTimeout(() => {
        currentQuestionIndex++;
        showInterimLeaderboard();
    }, 2000);
}

function handleTimeout() {
    const question = currentQuiz.questions[currentQuestionIndex];
    const buttons = document.querySelectorAll('.answer-btn');
    
    buttons.forEach(btn => btn.disabled = true);
    buttons[question.correct].classList.add('correct');
    
    wrongAnswers++;
    streak = 0;
    updateStreakDisplay();

    // Save score to session
    savePlayerScore();

    // Move to interim leaderboard
    setTimeout(() => {
        currentQuestionIndex++;
        showInterimLeaderboard();
    }, 2000);
}

function updateStreakDisplay() {
    const streakDisplay = document.getElementById('streakDisplay');
    if (streak > 0) {
        streakDisplay.textContent = `🔥 ${streak} Streak!`;
        streakDisplay.style.display = 'block';
    } else {
        streakDisplay.style.display = 'none';
    }
}

function savePlayerScore() {
    const session = JSON.parse(localStorage.getItem('activeSession') || '{}');
    if (!session.scores) session.scores = {};
    
    session.scores[playerName] = {
        score: score,
        correct: correctAnswers,
        wrong: wrongAnswers,
        accuracy: (correctAnswers + wrongAnswers) > 0 
            ? Math.round((correctAnswers / (correctAnswers + wrongAnswers)) * 100) 
            : 0
    };
    
    localStorage.setItem('activeSession', JSON.stringify(session));
}

// ===== INTERIM LEADERBOARD =====

function showInterimLeaderboard() {
    document.getElementById('interimQuestionNum').textContent = currentQuestionIndex;
    
    // Get all player scores
    const session = JSON.parse(localStorage.getItem('activeSession') || '{}');
    const scores = session.scores || {};
    
    // Sort by score
    const sortedPlayers = Object.entries(scores).sort((a, b) => b[1].score - a[1].score);
    
    const leaderboardList = document.getElementById('interimLeaderboard');
    leaderboardList.innerHTML = '';
    
    if (sortedPlayers.length === 0) {
        leaderboardList.innerHTML = '<p style="text-align: center; color: #999; padding: 30px;">No scores yet...</p>';
    } else {
        sortedPlayers.forEach(([name, data], index) => {
            const item = document.createElement('div');
            item.className = 'leaderboard-item';
            if (index === 0) item.classList.add('top-1');
            else if (index === 1) item.classList.add('top-2');
            else if (index === 2) item.classList.add('top-3');
            
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '';
            const isCurrentPlayer = name === playerName;
            
            item.innerHTML = `
                <span class="leaderboard-rank">${medal || `#${index + 1}`}</span>
                <span class="leaderboard-name" style="${isCurrentPlayer ? 'font-weight: 700; text-decoration: underline;' : ''}">${name} ${isCurrentPlayer ? '(You)' : ''}</span>
                <span class="leaderboard-score">${data.score.toLocaleString()}</span>
            `;
            
            leaderboardList.appendChild(item);
        });
    }
    
    showScreen('interimScreen');
    
    // Wait for educator to advance
    waitForNextQuestion();
}

function waitForNextQuestion() {
    if (questionCheckInterval) clearInterval(questionCheckInterval);
    
    questionCheckInterval = setInterval(() => {
        const session = JSON.parse(localStorage.getItem('activeSession') || '{}');
        
        if (!session.started || !session.code) {
            clearInterval(questionCheckInterval);
            alert('📊 Quiz ended by educator. View your final results!');
            endGame();
            return;
        }
        
        // Check if educator has advanced to next question
        if (session.currentQuestion !== undefined && session.currentQuestion >= currentQuestionIndex) {
            clearInterval(questionCheckInterval);
            
            if (currentQuestionIndex >= currentQuiz.questions.length) {
                endGame();
            } else {
                loadQuestion();
                showScreen('gameScreen');
            }
        }
    }, 500);
}

// ===== FINAL RESULTS =====

function endGame() {
    if (questionCheckInterval) clearInterval(questionCheckInterval);
    if (timerInterval) clearInterval(timerInterval);
    
    // Display results
    document.getElementById('finalPlayerName').textContent = playerName;
    document.getElementById('finalScore').textContent = score.toLocaleString();
    document.getElementById('correctAnswers').textContent = correctAnswers;
    document.getElementById('wrongAnswers').textContent = wrongAnswers;
    
    const totalQuestions = correctAnswers + wrongAnswers;
    const accuracy = totalQuestions > 0 
        ? Math.round((correctAnswers / totalQuestions) * 100) 
        : 0;
    document.getElementById('accuracy').textContent = accuracy + '%';
    document.getElementById('bestStreak').textContent = maxStreak;

    displayFinalLeaderboard();
    showScreen('resultsScreen');
}

function displayFinalLeaderboard() {
    const session = JSON.parse(localStorage.getItem('activeSession') || '{}');
    const scores = session.scores || {};
    
    const sortedPlayers = Object.entries(scores).sort((a, b) => b[1].score - a[1].score);
    
    const leaderboard = document.getElementById('finalLeaderboard');
    leaderboard.innerHTML = '';

    if (sortedPlayers.length === 0) {
        leaderboard.innerHTML = '<p style="text-align: center; padding: 30px; color: #999;">No results available</p>';
        return;
    }

    sortedPlayers.forEach(([name, data], index) => {
        const item = document.createElement('div');
        item.className = 'leaderboard-item';
        
        if (index === 0) item.classList.add('top-1');
        else if (index === 1) item.classList.add('top-2');
        else if (index === 2) item.classList.add('top-3');

        const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '';
        const isCurrentPlayer = name === playerName;
        
        item.innerHTML = `
            <span class="leaderboard-rank">${medal || `#${index + 1}`}</span>
            <span class="leaderboard-name" style="${isCurrentPlayer ? 'font-weight: 700; text-decoration: underline;' : ''}">${name} ${isCurrentPlayer ? '(You)' : ''}</span>
            <span class="leaderboard-score">${data.score.toLocaleString()}</span>
        `;
        
        leaderboard.appendChild(item);
    });
}

function resetGameState() {
    currentQuestionIndex = 0;
    score = 0;
    correctAnswers = 0;
    wrongAnswers = 0;
    streak = 0;
    maxStreak = 0;
    currentQuiz = null;
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    console.log('Student Portal Ready!');
});
