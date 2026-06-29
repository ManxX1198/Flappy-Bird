const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestScoreEl = document.getElementById('bestScore');
const restartBtn = document.getElementById('restartBtn');
const controlsCard = document.getElementById('controlsCard');
const closeControlsBtn = document.getElementById('closeControlsBtn');

const width = canvas.width;
const height = canvas.height;
const groundHeight = 78;

const bird = {
    x: 110,
    y: height / 2,
    radius: 15,
    velocity: 0,
    rotation: 0,
};

const gravity = 0.62;
const jumpStrength = -11.6;
const pipeWidth = 94;
const basePipeGap = 190;
const basePipeSpeed = 150;
const basePipeIntervalMs = 3000;
const minPipeGap = 160;
const minPipeIntervalMs = 2200;

let pipes = [];
let clouds = [];
let score = 0;
let bestScore = Number(localStorage.getItem('flappyBestScore')) || 0;
let lastPipeTime = 0;
let lastFrameTime = 0;
let elapsedTime = 0;
let running = false;
let started = false;
let gameOver = false;

const birdImage = new Image();
let birdImageLoaded = false;
birdImage.src = '/static/multimedia/imagen/bird1.png';
birdImage.onload = () => { 
    // Procesar imagen para hacer transparente el fondo blanco
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    tempCanvas.width = birdImage.width;
    tempCanvas.height = birdImage.height;
    tempCtx.drawImage(birdImage, 0, 0);
    
    const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
    const data = imageData.data;
    
    // Hacer transparente el fondo blanco (RGB: 255, 255, 255 y colores muy claros)
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        
        // Si el píxel es blanco o muy claro, hacerlo transparente
        if (r > 240 && g > 240 && b > 240) {
            data[i + 3] = 0; // Alpha = 0 (transparente)
        }
    }
    
    tempCtx.putImageData(imageData, 0, 0);
    birdImage.src = tempCanvas.toDataURL();
    birdImageLoaded = true; 
};

function createClouds() {
    clouds = Array.from({ length: 7 }, () => ({
        x: Math.random() * width * 1.4,
        y: 30 + Math.random() * 120,
        width: 70 + Math.random() * 90,
        height: 22 + Math.random() * 20,
        speed: 12 + Math.random() * 12,
        opacity: 0.32 + Math.random() * 0.25,
    }));
}

function resetGame() {
    pipes = [];
    score = 0;
    bird.y = height / 2;
    bird.velocity = 0;
    bird.rotation = 0;
    lastPipeTime = 0;
    lastFrameTime = 0;
    elapsedTime = 0;
    running = false;
    started = false;
    gameOver = false;
    restartBtn.classList.add('hidden');
    scoreEl.textContent = score;
    bestScoreEl.textContent = bestScore;
    if (clouds.length === 0) createClouds();
    requestAnimationFrame(gameLoop);
}

function addPipe(currentGap) {
    const topHeight = 90 + Math.random() * (height - currentGap - 180);
    pipes.push({
        x: width,
        top: topHeight,
        gap: currentGap,
        passed: false,
    });
}

function drawBackground() {
    const skyGradient = ctx.createLinearGradient(0, 0, 0, height);
    skyGradient.addColorStop(0, '#8cf0ff');
    skyGradient.addColorStop(0.5, '#73d4f5');
    skyGradient.addColorStop(1, '#53b8d7');
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, width, height);

    const sunX = width * 0.82;
    const sunY = height * 0.18;
    const sunRadius = 44;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunRadius * 1.8);
    sunGlow.addColorStop(0, 'rgba(255, 250, 224, 0.9)');
    sunGlow.addColorStop(1, 'rgba(255, 250, 224, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(sunX - sunRadius * 2, sunY - sunRadius * 2, sunRadius * 4, sunRadius * 4);
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#fff5b2';
    ctx.fill();

    drawClouds();
    drawGround();
}

function drawClouds() {
    clouds.forEach(cloud => {
        cloud.x -= cloud.speed * 0.6;
        if (cloud.x + cloud.width < -40) {
            cloud.x = width + 50;
            cloud.y = 30 + Math.random() * 120;
            cloud.speed = 10 + Math.random() * 16;
        }

        ctx.fillStyle = `rgba(255,255,255,${cloud.opacity})`;
        ctx.beginPath();
        ctx.arc(cloud.x + cloud.width * 0.15, cloud.y, cloud.height * 0.75, 0, Math.PI * 2);
        ctx.arc(cloud.x + cloud.width * 0.42, cloud.y - 8, cloud.height * 0.85, 0, Math.PI * 2);
        ctx.arc(cloud.x + cloud.width * 0.7, cloud.y + 2, cloud.height * 0.65, 0, Math.PI * 2);
        ctx.arc(cloud.x + cloud.width * 0.9, cloud.y, cloud.height * 0.55, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawGround() {
    const groundTop = height - groundHeight;
    const groundGradient = ctx.createLinearGradient(0, groundTop, 0, height);
    groundGradient.addColorStop(0, '#d1a26d');
    groundGradient.addColorStop(1, '#c57f47');
    ctx.fillStyle = groundGradient;
    ctx.fillRect(0, groundTop, width, groundHeight);

    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, groundTop, width, 4);

    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    for (let x = 14; x < width; x += 42) {
        ctx.fillRect(x, groundTop + 38 + (x % 84 === 0 ? 4 : 0), 18, 4);
    }
}

function drawPipes() {
    pipes.forEach(pipe => {
        const topHeight = pipe.top;
        const bottomHeight = height - groundHeight - pipe.top - pipe.gap;

        const pipeGradient = ctx.createLinearGradient(pipe.x, 0, pipe.x + pipeWidth, 0);
        pipeGradient.addColorStop(0, '#63c04e');
        pipeGradient.addColorStop(0.5, '#4da94b');
        pipeGradient.addColorStop(1, '#3d8f3f');
        ctx.fillStyle = pipeGradient;
        ctx.fillRect(pipe.x, 0, pipeWidth, topHeight);
        ctx.fillRect(pipe.x, topHeight + pipe.gap, pipeWidth, bottomHeight);

        ctx.fillStyle = '#4a8a42';
        ctx.beginPath();
        ctx.arc(pipe.x + pipeWidth / 2, topHeight, 20, Math.PI, 0, false);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pipe.x + pipeWidth / 2, topHeight + pipe.gap, 20, 0, Math.PI, false);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(pipe.x + 10, 12, 12, topHeight - 22);
        ctx.fillRect(pipe.x + 10, topHeight + pipe.gap + 10, 12, bottomHeight - 20);
    });
}

function drawBird() {
    const rotation = Math.max(-0.4, Math.min(0.8, bird.velocity * 0.04));
    ctx.save();
    ctx.translate(bird.x, bird.y);
    ctx.rotate(rotation);

    if (birdImageLoaded) {
        const size = bird.radius * 2.4;
        ctx.drawImage(birdImage, -size / 2, -size / 2, size, size);
    } else {
        ctx.fillStyle = '#ffd657';
        ctx.beginPath();
        ctx.arc(0, 0, bird.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff8a38';
        ctx.fillRect(12, -8, 16, 12);
    }

    ctx.restore();
}

function drawText() {
    if (!started && !gameOver) {
        ctx.fillStyle = 'rgba(3, 22, 45, 0.72)';
        ctx.fillRect(40, height / 2 - 80, width - 80, 128);
        ctx.fillStyle = '#fff';
        ctx.font = '24px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('Presiona Espacio para comenzar', width / 2, height / 2 - 12);
        ctx.font = '16px Segoe UI';
        ctx.fillText('Toca el lienzo o usa Espacio para saltar', width / 2, height / 2 + 22);
    }

    if (gameOver) {
        ctx.fillStyle = 'rgba(3, 22, 45, 0.82)';
        ctx.fillRect(40, height / 2 - 80, width - 80, 136);
        ctx.fillStyle = '#fff';
        ctx.font = '28px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('¡Game Over!', width / 2, height / 2 - 22);
        ctx.font = '18px Segoe UI';
        ctx.fillText(`Puntos: ${score}`, width / 2, height / 2 + 10);
        ctx.fillText(`Mejor: ${bestScore}`, width / 2, height / 2 + 38);
        ctx.fillText('Presiona Reiniciar para volver a jugar', width / 2, height / 2 + 68);
    }
}

function collisionDetected(pipe) {
    const birdLeft = bird.x - bird.radius;
    const birdRight = bird.x + bird.radius;
    const birdTop = bird.y - bird.radius;
    const birdBottom = bird.y + bird.radius;

    const pipeRight = pipe.x + pipeWidth;
    const pipeBottom = pipe.top + pipe.gap;

    const hitTop = birdRight > pipe.x && birdLeft < pipeRight && birdTop < pipe.top;
    const hitBottom = birdRight > pipe.x && birdLeft < pipeRight && birdBottom > pipeBottom;

    return hitTop || hitBottom;
}

function update(delta) {
    if (!running) return;

    elapsedTime += delta;
    bird.velocity += gravity;
    bird.y += bird.velocity;

    const difficulty = Math.min(elapsedTime / 10, 1);
    const currentPipeSpeed = basePipeSpeed + difficulty * 120;
    const currentPipeGap = Math.max(basePipeGap - difficulty * 40, minPipeGap);
    const currentPipeIntervalMs = Math.max(basePipeIntervalMs - difficulty * 400, minPipeIntervalMs);

    if (bird.y + bird.radius > height - groundHeight || bird.y - bird.radius < 0) {
        endGame();
    }

    pipes.forEach(pipe => {
        pipe.x -= currentPipeSpeed * delta;

        if (!pipe.passed && pipe.x + pipeWidth < bird.x) {
            score += 1;
            pipe.passed = true;
            scoreEl.textContent = score;
            if (score > bestScore) {
                bestScore = score;
                localStorage.setItem('flappyBestScore', bestScore);
                bestScoreEl.textContent = bestScore;
            }
        }

        if (collisionDetected(pipe)) {
            endGame();
        }
    });

    pipes = pipes.filter(pipe => pipe.x + pipeWidth > -40);
    lastPipeTime += delta * 1000;

    if (lastPipeTime >= currentPipeIntervalMs) {
        addPipe(currentPipeGap);
        lastPipeTime = 0;
    }
}

function endGame() {
    running = false;
    gameOver = true;
    restartBtn.classList.remove('hidden');
}

function draw() {
    drawBackground();
    drawPipes();
    drawBird();
    drawText();
}

function gameLoop(timestamp) {
    if (!lastFrameTime) lastFrameTime = timestamp;
    const delta = Math.min((timestamp - lastFrameTime) / 1000, 0.033);
    lastFrameTime = timestamp;

    update(delta);
    draw();

    if (running) {
        requestAnimationFrame(gameLoop);
    }
}

function startGame() {
    if (started) return;
    started = true;
    running = true;
    lastPipeTime = basePipeIntervalMs / 2;
    addPipe(basePipeGap);
    requestAnimationFrame(gameLoop);
}

function flap() {
    if (!started || !running) return;
    bird.velocity = jumpStrength;
}

window.addEventListener('keydown', event => {
    if (event.code === 'Space') {
        event.preventDefault();
        if (!started) {
            startGame();
        }
        flap();
    }
});

window.addEventListener('pointerdown', event => {
    if (event.target.closest('#restartBtn')) return;
    if (event.target.closest('#closeControlsBtn')) return;
    if (!started) {
        startGame();
    }
    flap();
});

closeControlsBtn.addEventListener('click', () => {
    controlsCard.classList.add('hidden');
});

restartBtn.addEventListener('click', resetGame);

resetGame();
