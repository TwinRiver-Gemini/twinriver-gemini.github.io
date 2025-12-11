// Educator Dashboard JavaScript

// State management
let currentQuiz = {
    title: '',
    description: '',
    difficulty: 'medium',
    category: 'general',
    questions: []
};

let activeSession = null;
let editingQuizIndex = -1;
let participantCheckInterval = null;
let scoreCheckInterval = null;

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

// Screen navigation
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');

    // Load data for specific screens
    if (screenId === 'myQuizzesScreen') {
        displayMyQuizzes();
    } else if (screenId === 'launchScreen') {
        displayLaunchQuizzes();
    } else if (screenId === 'createScreen') {
        if (editingQuizIndex === -1) {
            resetQuizForm();
        }
    }
}

// ===== QUIZ CREATION =====

function addQuestion() {
    const questionText = document.getElementById('questionText').value.trim();
    const answers = [
        document.getElementById('answer1').value.trim(),
        document.getElementById('answer2').value.trim(),
        document.getElementById('answer3').value.trim(),
        document.getElementById('answer4').value.trim()
    ];
    const correctIndex = parseInt(document.getElementById('correctAnswer').value);

    if (!questionText) {
        alert('❌ Please enter a question!');
        return;
    }

    if (answers.some(a => !a)) {
        alert('❌ Please fill in all 4 answer options!');
        return;
    }

    currentQuiz.questions.push({
        question: questionText,
        answers: answers,
        correct: correctIndex
    });

    // Clear form
    document.getElementById('questionText').value = '';
    document.getElementById('answer1').value = '';
    document.getElementById('answer2').value = '';
    document.getElementById('answer3').value = '';
    document.getElementById('answer4').value = '';
    document.getElementById('correctAnswer').value = '0';

    displayQuestions();
}

function displayQuestions() {
    const list = document.getElementById('questionsList');
    list.innerHTML = '';

    if (currentQuiz.questions.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #999; padding: 30px;">No questions yet. Add your first question below!</p>';
        return;
    }

    currentQuiz.questions.forEach((q, index) => {
        const item = document.createElement('div');
        item.className = 'question-item';
        
        const answersHTML = q.answers.map((a, i) => 
            `<div class="answer-option ${i === q.correct ? 'correct' : ''}">${i + 1}. ${a}</div>`
        ).join('');

        item.innerHTML = `
            <div class="question-item-header">Q${index + 1}: ${q.question}</div>
            <div class="question-item-answers">${answersHTML}</div>
            <div class="question-item-actions">
                <button class="btn-edit" onclick="editQuestion(${index})">✏️ Edit</button>
                <button class="btn-delete" onclick="deleteQuestion(${index})">🗑️ Delete</button>
            </div>
        `;
        
        list.appendChild(item);
    });
}

function editQuestion(index) {
    const q = currentQuiz.questions[index];
    document.getElementById('questionText').value = q.question;
    document.getElementById('answer1').value = q.answers[0];
    document.getElementById('answer2').value = q.answers[1];
    document.getElementById('answer3').value = q.answers[2];
    document.getElementById('answer4').value = q.answers[3];
    document.getElementById('correctAnswer').value = q.correct;
    
    currentQuiz.questions.splice(index, 1);
    displayQuestions();
    
    document.getElementById('questionText').focus();
}

function deleteQuestion(index) {
    if (confirm('🗑️ Delete this question?')) {
        currentQuiz.questions.splice(index, 1);
        displayQuestions();
    }
}

function saveQuiz() {
    const title = document.getElementById('quizTitle').value.trim();
    const description = document.getElementById('quizDescription').value.trim();
    const difficulty = document.getElementById('quizDifficulty').value;
    const category = document.getElementById('quizCategory').value;

    if (!title) {
        alert('❌ Please enter a quiz title!');
        return;
    }

    if (currentQuiz.questions.length === 0) {
        alert('❌ Please add at least one question!');
        return;
    }

    currentQuiz.title = title;
    currentQuiz.description = description;
    currentQuiz.difficulty = difficulty;
    currentQuiz.category = category;

    const quizzes = getQuizzes();
    
    if (editingQuizIndex >= 0) {
        quizzes[editingQuizIndex] = { ...currentQuiz };
        alert('✅ Quiz updated successfully!');
        editingQuizIndex = -1;
    } else {
        quizzes.push({ ...currentQuiz });
        alert('✅ Quiz saved successfully!');
    }
    
    localStorage.setItem('educatorQuizzes', JSON.stringify(quizzes));

    resetQuizForm();
    showScreen('myQuizzesScreen');
}

function resetQuizForm() {
    currentQuiz = {
        title: '',
        description: '',
        difficulty: 'medium',
        category: 'general',
        questions: []
    };
    
    document.getElementById('quizTitle').value = '';
    document.getElementById('quizDescription').value = '';
    document.getElementById('quizDifficulty').value = 'medium';
    document.getElementById('quizCategory').value = 'general';
    displayQuestions();
}

// ===== MY QUIZZES MANAGEMENT =====

function getQuizzes() {
    return JSON.parse(localStorage.getItem('educatorQuizzes') || '[]');
}

function displayMyQuizzes() {
    const quizzes = getQuizzes();
    const list = document.getElementById('quizzesList');
    list.innerHTML = '';

    if (quizzes.length === 0) {
        list.innerHTML = '<div style="text-align: center; padding: 60px; color: #999; font-size: 1.2em;">📚 No quizzes yet. Create your first quiz to get started!</div>';
        return;
    }

    quizzes.forEach((quiz, index) => {
        const card = document.createElement('div');
        card.className = 'quiz-card';
        card.innerHTML = `
            <h3>${quiz.title}</h3>
            <div class="quiz-meta">
                📝 ${quiz.questions.length} question${quiz.questions.length !== 1 ? 's' : ''}<br>
                ⏱️ ${quiz.difficulty.charAt(0).toUpperCase() + quiz.difficulty.slice(1)}<br>
                📂 ${quiz.category.charAt(0).toUpperCase() + quiz.category.slice(1)}
                ${quiz.description ? '<br>📄 ' + quiz.description : ''}
            </div>
            <div class="quiz-actions">
                <button class="btn-edit" onclick="loadQuizForEdit(${index})" style="background: #fbbf24; color: white;">✏️ Edit</button>
                <button class="btn-launch" onclick="quickLaunchQuiz(${index})" style="background: linear-gradient(135deg, #10b981, #059669); color: white;">🚀 Launch</button>
                <button class="btn-delete" onclick="deleteQuiz(${index})" style="background: #ef4444; color: white;">🗑️ Delete</button>
            </div>
        `;
        list.appendChild(card);
    });
}

function loadQuizForEdit(index) {
    const quizzes = getQuizzes();
    currentQuiz = JSON.parse(JSON.stringify(quizzes[index]));
    editingQuizIndex = index;

    document.getElementById('quizTitle').value = currentQuiz.title;
    document.getElementById('quizDescription').value = currentQuiz.description;
    document.getElementById('quizDifficulty').value = currentQuiz.difficulty;
    document.getElementById('quizCategory').value = currentQuiz.category;

    displayQuestions();
    showScreen('createScreen');
}

function deleteQuiz(index) {
    if (confirm('🗑️ Are you sure you want to delete this quiz? This cannot be undone.')) {
        const quizzes = getQuizzes();
        quizzes.splice(index, 1);
        localStorage.setItem('educatorQuizzes', JSON.stringify(quizzes));
        displayMyQuizzes();
    }
}

function quickLaunchQuiz(index) {
    showScreen('launchScreen');
    setTimeout(() => {
        const quizzes = getQuizzes();
        selectQuizForLaunch(index, quizzes[index]);
    }, 100);
}

// ===== LAUNCH SESSION =====

function displayLaunchQuizzes() {
    const quizzes = getQuizzes();
    const list = document.getElementById('launchQuizList');
    list.innerHTML = '';

    if (quizzes.length === 0) {
        list.innerHTML = '<div style="text-align: center; padding: 30px; color: #999;">📚 No quizzes available. Create a quiz first!</div>';
        return;
    }

    quizzes.forEach((quiz, index) => {
        const item = document.createElement('div');
        item.className = 'launch-quiz-item';
        item.innerHTML = `
            <strong style="font-size: 1.2em;">${quiz.title}</strong><br>
            <span style="color: #666; margin-top: 5px; display: inline-block;">
                ${quiz.questions.length} questions • ${quiz.difficulty} • ${quiz.category}
            </span>
        `;
        item.onclick = () => selectQuizForLaunch(index, quiz);
        list.appendChild(item);
    });
}

function selectQuizForLaunch(index, quiz) {
    document.querySelectorAll('.launch-quiz-item').forEach(item => item.classList.remove('selected'));
    const items = document.querySelectorAll('.launch-quiz-item');
    if (items[index]) {
        items[index].classList.add('selected');
    }

    // Generate 4-digit session code
    const sessionCode = String(Math.floor(1000 + Math.random() * 9000));
    
    activeSession = {
        code: sessionCode,
        quiz: quiz,
        participants: [],
        scores: {},
        started: false,
        currentQuestion: 0
    };

    localStorage.setItem('activeSession', JSON.stringify(activeSession));

    document.getElementById('sessionCode').textContent = sessionCode;
    document.getElementById('totalQuestions').textContent = quiz.questions.length;
    document.getElementById('sessionPanel').style.display = 'block';
    document.getElementById('startBtn').style.display = 'block';
    document.getElementById('nextBtn').style.display = 'none';
    
    startParticipantMonitoring();
}

function startParticipantMonitoring() {
    if (participantCheckInterval) {
        clearInterval(participantCheckInterval);
    }

    participantCheckInterval = setInterval(() => {
        if (activeSession) {
            const session = JSON.parse(localStorage.getItem('activeSession') || '{}');
            if (session.code === activeSession.code && session.participants) {
                activeSession.participants = session.participants;
                displayParticipants();
            }
        }
    }, 1000);
}

function displayParticipants() {
    const list = document.getElementById('participantsList');
    const count = document.getElementById('participantCount');
    
    count.textContent = activeSession.participants.length;
    list.innerHTML = '';

    if (activeSession.participants.length === 0) {
        list.innerHTML = '<p style="color: #999; padding: 15px; text-align: center;">Waiting for students to join...</p>';
        return;
    }

    activeSession.participants.forEach(name => {
        const badge = document.createElement('div');
        badge.className = 'participant-badge';
        badge.textContent = name;
        list.appendChild(badge);
    });
}

function startSession() {
    if (!activeSession || activeSession.participants.length === 0) {
        alert('⚠️ Please wait for at least one participant to join!');
        return;
    }

    activeSession.started = true;
    activeSession.currentQuestion = 0;
    localStorage.setItem('activeSession', JSON.stringify(activeSession));
    
    document.getElementById('sessionStatus').textContent = 'In Progress';
    document.getElementById('sessionStatus').style.background = '#10b981';
    document.getElementById('currentQuestionNum').textContent = '1';
    document.getElementById('startBtn').style.display = 'none';
    document.getElementById('nextBtn').style.display = 'block';
    
    startScoreMonitoring();
    
    alert('✅ Quiz session started! Students can now answer questions.');
}

function nextQuestion() {
    if (!activeSession) return;
    
    activeSession.currentQuestion++;
    
    if (activeSession.currentQuestion >= activeSession.quiz.questions.length) {
        alert('🎉 Quiz complete! All questions have been answered.');
        activeSession.started = false;
        localStorage.setItem('activeSession', JSON.stringify(activeSession));
        document.getElementById('sessionStatus').textContent = 'Completed';
        document.getElementById('sessionStatus').style.background = '#8b5cf6';
        document.getElementById('nextBtn').style.display = 'none';
        return;
    }
    
    localStorage.setItem('activeSession', JSON.stringify(activeSession));
    document.getElementById('currentQuestionNum').textContent = (activeSession.currentQuestion + 1);
}

function startScoreMonitoring() {
    if (scoreCheckInterval) {
        clearInterval(scoreCheckInterval);
    }

    scoreCheckInterval = setInterval(() => {
        const session = JSON.parse(localStorage.getItem('activeSession') || '{}');
        
        if (!session.started) {
            clearInterval(scoreCheckInterval);
            return;
        }
        
        if (session.scores) {
            updateLiveLeaderboard(session.scores);
        }
    }, 1000);
}

function updateLiveLeaderboard(scores) {
    const leaderboard = document.getElementById('liveLeaderboard');
    if (!leaderboard) return;
    
    const sortedPlayers = Object.entries(scores).sort((a, b) => b[1].score - a[1].score);
    
    leaderboard.innerHTML = '';
    
    if (sortedPlayers.length === 0) {
        leaderboard.innerHTML = '<p style="text-align: center; color: #999; padding: 20px;">Waiting for answers...</p>';
        return;
    }
    
    sortedPlayers.slice(0, 10).forEach(([name, data], index) => {
        const item = document.createElement('div');
        item.className = 'leaderboard-item';
        if (index === 0) item.classList.add('top-1');
        else if (index === 1) item.classList.add('top-2');
        else if (index === 2) item.classList.add('top-3');
        
        const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;
        
        item.innerHTML = `
            <span class="leaderboard-rank">${medal}</span>
            <span class="leaderboard-name">${name}</span>
            <span class="leaderboard-score">${data.score.toLocaleString()}</span>
        `;
        
        leaderboard.appendChild(item);
    });
}

function endSession() {
    if (confirm('❌ End this session? Students will be disconnected.')) {
        if (participantCheckInterval) clearInterval(participantCheckInterval);
        if (scoreCheckInterval) clearInterval(scoreCheckInterval);
        
        localStorage.removeItem('activeSession');
        activeSession = null;
        document.getElementById('sessionPanel').style.display = 'none';
        
        showScreen('dashboardScreen');
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    // Check if there's an active session to resume
    const session = localStorage.getItem('activeSession');
    if (session) {
        try {
            activeSession = JSON.parse(session);
        } catch (e) {
            console.error('Error loading session:', e);
        }
    }
});
