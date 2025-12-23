
// --- Configuration & State ---
const canvas = document.getElementById('pongCanvas');
const ctx = canvas.getContext('2d');
const playerScoreEl = document.getElementById('player-score');
const computerScoreEl = document.getElementById('computer-score');
const menuOverlay = document.getElementById('menu-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const gameOverOverlay = document.getElementById('game-over-overlay'); // New overlay
const winnerText = document.getElementById('winner-text'); // New text

let animationId;
let isPlaying = false;
let isPaused = false;
let waitingForServe = false; // New state for round pauses
let difficulty = 'medium';
const MAX_SCORE = 10; // Win condition

// logical dimensions (internal resolution)
const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;

// Entities
const ball = {
    x: GAME_WIDTH / 2,
    y: GAME_HEIGHT / 2,
    radius: 10,
    speed: 5,
    velocityX: 0,
    velocityY: 0,
    color: '#fff'
};

const user = {
    x: 10, 
    y: GAME_HEIGHT / 2 - 50,
    width: 15,
    height: 100,
    color: '#0aff00', 
    score: 0,
    speed: 10 
};

const computer = {
    x: GAME_WIDTH - 25, 
    y: GAME_HEIGHT / 2 - 50,
    width: 15,
    height: 100,
    color: '#ff00ff', 
    score: 0,
    lerpFactor: 0.1 
};

const net = {
    x: GAME_WIDTH / 2 - 1,
    y: 0,
    width: 2,
    height: 10,
    color: '#333'
};

// --- Game Logic ---

function drawRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.shadowBlur = 10;
    ctx.shadowColor = color;
}

function drawArc(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2, true);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 10;
    ctx.shadowColor = color;
}

function drawNet() {
    ctx.shadowBlur = 0; 
    ctx.fillStyle = net.color;
    for (let i = 0; i <= GAME_HEIGHT; i += 25) {
        ctx.fillRect(net.x, i, net.width, net.height);
    }
}

// Prepares ball in center but does not move it yet
function prepareServe() {
    ball.x = GAME_WIDTH / 2;
    ball.y = GAME_HEIGHT / 2;
    ball.velocityX = 0;
    ball.velocityY = 0;
    ball.speed = 4;
    waitingForServe = true;
}

// Actually launches the ball
function serveBall() {
    waitingForServe = false;
    
    // Randomize side: 1 (Right) or -1 (Left)
    const side = Math.random() > 0.5 ? 1 : -1;

    // Randomize angle between -30 and 30 degrees (approx -0.5 to 0.5 radians)
    // This ensures a flatter trajectory that is easier to reach
    const angle = (Math.random() - 0.5) * (Math.PI / 3);

    ball.velocityX = side * ball.speed * Math.cos(angle);
    ball.velocityY = ball.speed * Math.sin(angle);
}

function handleWin(winner) {
    isPlaying = false;
    winnerText.innerText = winner + " WINS!";
    if (winner === 'COMPUTER') {
        winnerText.style.textShadow = "2px 2px var(--neon-pink)";
    } else {
        winnerText.style.textShadow = "2px 2px var(--neon-green)";
    }
    gameOverOverlay.classList.remove('hidden');
}

function update() {
    if (isPaused) return;

    // Player Movement (Keyboard)
    if (keys.ArrowUp) {
        user.y -= user.speed;
    }
    if (keys.ArrowDown) {
        user.y += user.speed;
    }

    // Clamp positions
    user.y = Math.max(0, Math.min(GAME_HEIGHT - user.height, user.y));
    
    // If waiting for serve, skip ball physics and AI
    if (waitingForServe) return;

    // Move the ball
    ball.x += ball.velocityX;
    ball.y += ball.velocityY;

    // Wall Collision (Top & Bottom)
    if (ball.y - ball.radius < 0 || ball.y + ball.radius > GAME_HEIGHT) {
        ball.velocityY = -ball.velocityY;
    }

    // AI Movement
    let targetY = ball.y - computer.height / 2;
    if (difficulty === 'easy') {
        computer.y += (targetY - computer.y) * 0.05;
    } else if (difficulty === 'medium') {
        computer.y += (targetY - computer.y) * 0.1;
    } else {
        computer.y += (targetY - computer.y) * 0.2;
    }
    computer.y = Math.max(0, Math.min(GAME_HEIGHT - computer.height, computer.y));

    // Paddle Collision Detection
    let player = (ball.x < GAME_WIDTH / 2) ? user : computer;
    
    if (collision(ball, player)) {
        let collidePoint = ball.y - (player.y + player.height / 2);
        collidePoint = collidePoint / (player.height / 2);
        let angleRad = (Math.PI / 4) * collidePoint;
        let direction = (ball.x < GAME_WIDTH / 2) ? 1 : -1;
        
        ball.speed += 0.5;
        if(ball.speed > 16) ball.speed = 16; 

        ball.velocityX = direction * ball.speed * Math.cos(angleRad);
        ball.velocityY = ball.speed * Math.sin(angleRad);
    }

    // Scoring
    if (ball.x - ball.radius < 0) {
        computer.score++;
        computerScoreEl.innerText = computer.score;
        if (computer.score >= MAX_SCORE) {
            handleWin('COMPUTER');
        } else {
            prepareServe();
        }
    } else if (ball.x + ball.radius > GAME_WIDTH) {
        user.score++;
        playerScoreEl.innerText = user.score;
        if (user.score >= MAX_SCORE) {
            handleWin('PLAYER');
        } else {
            prepareServe();
        }
    }
}

function collision(b, p) {
    b.top = b.y - b.radius;
    b.bottom = b.y + b.radius;
    b.left = b.x - b.radius;
    b.right = b.x + b.radius;

    p.top = p.y;
    p.bottom = p.y + p.height;
    p.left = p.x;
    p.right = p.x + p.width;

    return p.left < b.right && p.top < b.bottom && p.right > b.left && p.bottom > b.top;
}

function draw() {
    ctx.fillStyle = "#000";
    ctx.shadowBlur = 0; 
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    drawNet();
    drawRect(user.x, user.y, user.width, user.height, user.color);
    drawRect(computer.x, computer.y, computer.width, computer.height, computer.color);
    drawArc(ball.x, ball.y, ball.radius, ball.color);

    // Draw "Press Key" message if waiting
    if (waitingForServe && isPlaying) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
        ctx.font = "20px 'Press Start 2P'";
        ctx.textAlign = "center";
        ctx.shadowBlur = 0;
        ctx.fillText("PRESS ANY KEY TO SERVE", GAME_WIDTH / 2, GAME_HEIGHT / 2 + 50);
    }
}

function gameLoop() {
    if (isPlaying) {
        update();
        draw();
        animationId = requestAnimationFrame(gameLoop);
    }
}

// --- Input Handling ---

const keys = {
    ArrowUp: false,
    ArrowDown: false
};

window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        keys[e.key] = true;
    }
    
    if (e.key === 'Escape') {
        if (isPlaying) {
            if (isPaused) resumeGame();
            else togglePause();
        }
    }

    // Launch ball if waiting
    if (waitingForServe && isPlaying && !isPaused && e.key !== 'Escape') {
        serveBall();
    }
});

window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        keys[e.key] = false;
    }
});

canvas.addEventListener('touchmove', (e) => {
    if (!isPlaying || isPaused) return;
    e.preventDefault(); 
    const rect = canvas.getBoundingClientRect();
    const scaleY = GAME_HEIGHT / rect.height;
    const relativeY = (e.touches[0].clientY - rect.top) * scaleY;
    user.y = relativeY - user.height / 2;
}, { passive: false });

// Touch to serve
canvas.addEventListener('touchstart', (e) => {
    if (waitingForServe && isPlaying && !isPaused) {
        serveBall();
    }
}, { passive: false });


// --- Game Control ---

window.startGame = function(selectedDifficulty) {
    difficulty = selectedDifficulty;
    menuOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    
    user.score = 0;
    computer.score = 0;
    playerScoreEl.innerText = '0';
    computerScoreEl.innerText = '0';
    
    isPlaying = true;
    isPaused = false;
    prepareServe();
    gameLoop();
};

window.restartGame = function() {
    startGame(difficulty);
}

window.resumeGame = function() {
    pauseOverlay.classList.add('hidden');
    isPaused = false;
};

window.resetGame = function() {
    isPlaying = false;
    cancelAnimationFrame(animationId);
    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    menuOverlay.classList.remove('hidden');
    
    ctx.clearRect(0,0, GAME_WIDTH, GAME_HEIGHT);
};

function togglePause() {
    isPaused = true;
    pauseOverlay.classList.remove('hidden');
}

// Initial Draw
draw();


