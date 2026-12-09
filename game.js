const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let level = 1;
let bestLevel = 1;
try { bestLevel = Math.max(1, Math.min(8, Number(localStorage.getItem("quartz-bellows-best-level")) || 1)); } catch (error) { /* Storage may be unavailable. */ }
let heat = 50;
let air = 60;
let split = 50;
let progress = 0;
let gameRunning = true;
let paused = false;
let compressed = false;
let lastTime = 0;
let levelTransitionTimer = null;
let perfectBalanceTime = 0;
const introSparkles = Array.from({ length: 72 }, () => ({ x: Math.random() * 900, y: Math.random() * 500, phase: Math.random() * Math.PI * 2, size: 1 + Math.random() * 2.2 }));
let introStartedAt = performance.now();

const maxLevels = 8;

const levelData = [
    { target: 5, decay: 2, power: 12, shards: 0 },
    { target: 6, decay: 2.5, power: 13, shards: 1 },
    { target: 7, decay: 3, power: 14, shards: 2 },
    { target: 8, decay: 3, power: 15, shards: 2 },
    { target: 9, decay: 3.5, power: 16, shards: 3 },
    { target: 10, decay: 4, power: 17, shards: 3 },
    { target: 11, decay: 4, power: 18, shards: 4 },
    { target: 12, decay: 4.5, power: 19, shards: 5 }
];

const shards = [
    { x: 450, y: 160 },
    { x: 350, y: 260 },
    { x: 550, y: 260 },
    { x: 410, y: 350 },
    { x: 500, y: 350 }
];

function updateDisplay() {
    document.getElementById("level").textContent =
        level + " / 8";
    const bestLevelDisplay = document.getElementById("bestLevel");
    if (bestLevelDisplay) bestLevelDisplay.textContent = bestLevel + " / 8";

    const targetProgress = levelData[level - 1].target;
    const progressPercent = Math.max(0, Math.min(100, Math.round(progress / targetProgress * 100)));
    const progressText = document.getElementById("progressText");
    const progressTrack = document.getElementById("progressTrack");
    const progressFill = document.getElementById("progressFill");
    if (progressText) progressText.textContent = progressPercent + "%";
    if (progressTrack) progressTrack.setAttribute("aria-valuenow", String(progressPercent));
    if (progressFill) progressFill.style.width = progressPercent + "%";

    const heatValue = document.getElementById("heat");
    const roundedHeat = Math.round(heat);
    heatValue.textContent = roundedHeat + "%";
    heatValue.dataset.status = roundedHeat >= 70 ? "optimal" : roundedHeat <= 30 ? "critical" : "warming";
    heatValue.style.color = roundedHeat >= 70 ? "#9dffbd" : roundedHeat <= 30 ? "#ff8b9b" : "#ffe0a6";
    heatValue.style.textShadow = roundedHeat >= 70 ? "0 0 14px #75ffae88" : roundedHeat <= 30 ? "0 0 14px #ff718888" : "0 0 14px #ffd07855";
    heatValue.setAttribute("aria-label", "Forge heat " + roundedHeat + " percent, " + heatValue.dataset.status);

    const airValue = document.getElementById("air");
    const roundedAir = Math.round(air);
    airValue.textContent = roundedAir + "%";
    airValue.dataset.status = roundedAir <= 15 ? "critical" : roundedAir >= 60 ? "healthy" : "low";
    airValue.style.color = roundedAir <= 15 ? "#ff8b9b" : roundedAir >= 60 ? "#9dffbd" : "#ffe0a6";
    airValue.style.textShadow = roundedAir <= 15 ? "0 0 14px #ff718888" : roundedAir >= 60 ? "0 0 14px #75ffae88" : "0 0 14px #ffd07855";
    airValue.setAttribute("aria-label", "Air pressure " + roundedAir + " percent, " + airValue.dataset.status);
}

function compressAir() {
    if (!gameRunning || air <= 0) return;

    compressed = true;

    const power = levelData[level - 1].power;

    air = Math.max(0, air - 5);

    heat = Math.min(100, heat + power * 0.25);

    updateDisplay();
}

function releaseAir() {
    compressed = false;
}

function moveLeft() {
    if (gameRunning) {
        split = Math.max(20, split - 5);
    }
}

function moveRight() {
    if (gameRunning) {
        split = Math.min(80, split + 5);
    }
}

const compressButton = document.getElementById("compress");

// Keep the press state reliable on touchscreens, even if the pointer leaves
// the button while the player is holding it.
compressButton.addEventListener("pointerdown", event => {
    event.preventDefault();
    if (compressButton.setPointerCapture) {
        compressButton.setPointerCapture(event.pointerId);
    }
    compressAir();
});
compressButton.addEventListener("pointerup", releaseAir);
compressButton.addEventListener("pointercancel", releaseAir);
compressButton.addEventListener("lostpointercapture", releaseAir);

document.getElementById("left")
    .addEventListener("click", moveLeft);

document.getElementById("right")
    .addEventListener("click", moveRight);



// Keyboard controls: hold Space to compress, use arrows/A-D to balance flow, R to restart.
window.addEventListener('keydown', event => {
    if (event.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'arrowleft' || key === 'arrowright') event.preventDefault();
    if (key === ' ' && !event.repeat) compressAir();
    if (!event.repeat && (key === 'arrowleft' || key === 'a')) moveLeft();
    if (!event.repeat && (key === 'arrowright' || key === 'd')) moveRight();
    if (key === 'r' && !event.repeat) restartLevel();
});
window.addEventListener('keyup', event => {
    if (event.key === ' ') releaseAir();
});
window.addEventListener("blur", releaseAir);
document.addEventListener("visibilitychange", () => {
    if (document.hidden) releaseAir();
});
document.getElementById("restart").addEventListener("click", restartLevel);
document.getElementById("pause").addEventListener("click", togglePause);
window.addEventListener("keydown", event => {
    if (event.key.toLowerCase() === "p" && !event.repeat && !(event.target && ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(event.target.tagName))) togglePause();
});

function togglePause() {
    if (!gameRunning) return;
    paused = !paused;
    compressed = false;
    document.getElementById("pause").textContent = paused ? "RESUME" : "PAUSE";
    document.getElementById("message").textContent = paused ? "FORGE PAUSED — Press P or RESUME to continue." : "Maintain forge temperature above 70%!";
}

function restartLevel() {
    if (levelTransitionTimer !== null) {
        clearTimeout(levelTransitionTimer);
        levelTransitionTimer = null;
    }

    heat = 50;
    air = 60;
    split = 50;
    progress = 0;
    perfectBalanceTime = 0;
    compressed = false;
    gameRunning = true;
    paused = false;
    document.getElementById("pause").textContent = "PAUSE";

    document.getElementById("message").textContent =
        "Maintain forge temperature above 70%!";

    updateDisplay();
}

function drawBackground() {
    const gradient = ctx.createLinearGradient(
        0, 0, 0, 500
    );

    gradient.addColorStop(0, "#10243a");
    gradient.addColorStop(1, "#1b3546");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 900, 500);

    // Crystal cave decorations
    for (let i = 0; i < 12; i++) {
        let x = (i * 89) % 900;

        ctx.fillStyle = "#376b80";
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 25, 55);
        ctx.lineTo(x - 15, 55);
        ctx.fill();
    }

    ctx.fillStyle = "#304d5b";
    ctx.fillRect(0, 460, 900, 40);
}

function drawBladder() {
    ctx.save();

    ctx.fillStyle = "#247e91";
    ctx.strokeStyle = "#8af5ed";
    ctx.lineWidth = 4;

    let size = compressed ? 35 : 55;

    ctx.beginPath();
    ctx.ellipse(450, 395, size, 35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "white";
    ctx.font = "bold 15px Arial";
    ctx.textAlign = "center";
    ctx.fillText("AIR BLADDER", 450, 400);

    ctx.restore();
}

function drawPipes() {
    ctx.strokeStyle = "#7197a7";
    ctx.lineWidth = 18;
    ctx.lineCap = "round";

    ctx.beginPath();

    ctx.moveTo(450, 360);
    ctx.lineTo(450, 260);
    ctx.lineTo(260, 260);
    ctx.lineTo(260, 180);

    ctx.moveTo(450, 260);
    ctx.lineTo(640, 260);
    ctx.lineTo(640, 180);

    ctx.stroke();

    // Splitter
    ctx.fillStyle = "#ffd078";

    ctx.beginPath();
    ctx.arc(450, 260, 14, 0, Math.PI * 2);
    ctx.fill();
}

function drawBellows() {
    const positions = [260, 640];

    positions.forEach((x, i) => {
        ctx.fillStyle = "#24485d";

        ctx.fillRect(x - 45, 180, 90, 55);

        ctx.strokeStyle = "#a5e6e8";
        ctx.lineWidth = 3;
        ctx.strokeRect(x - 45, 180, 90, 55);

        ctx.fillStyle = "#b2ffff";
        ctx.font = "bold 14px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            i === 0 ? "LEFT" : "RIGHT",
            x,
            213
        );
    });
}

function drawChutes() {
    const positions = [260, 640];

    positions.forEach((x, i) => {
        let flow = i === 0 ? split : 100 - split;

        ctx.fillStyle = "#172d40";
        ctx.fillRect(x - 60, 105, 120, 65);

        ctx.strokeStyle = "#8ac6d0";
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 60, 105, 120, 65);

        ctx.fillStyle = "#ffba65";
        ctx.fillRect(x - 45, 145, flow * 0.9, 12);

        ctx.fillStyle = "white";
        ctx.font = "12px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            i === 0 ? "LEFT CHUTE" : "RIGHT CHUTE",
            x,
            130
        );

        ctx.fillText(
            Math.round(flow) + "% FLOW",
            x,
            162
        );
    });
}

function drawHearths() {
    [260, 640].forEach(x => {
        ctx.fillStyle = "#263c4c";
        ctx.fillRect(x - 55, 370, 110, 75);

        ctx.fillStyle = heat > 70 ? "#ffcc65" : "#e77a43";

        ctx.shadowBlur = 25;
        ctx.shadowColor = ctx.fillStyle;

        ctx.beginPath();
        ctx.arc(x, 410, 22 + heat / 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;

        ctx.fillStyle = "white";
        ctx.font = "13px Arial";
        ctx.textAlign = "center";
        ctx.fillText("HEARTH", x, 440);
    });
}

function drawShards() {
    const count = levelData[level - 1].shards;

    for (let i = 0; i < count; i++) {
        const s = shards[i];

        ctx.fillStyle = "#54d9e8";
        ctx.strokeStyle = "#b4ffff";
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(s.x, s.y - 20);
        ctx.lineTo(s.x + 15, s.y);
        ctx.lineTo(s.x, s.y + 25);
        ctx.lineTo(s.x - 15, s.y);
        ctx.closePath();

        ctx.fill();
        ctx.stroke();
    }
}

function drawGame() {
    drawBackground();
    drawIntroSparkles();
    drawPipes();
    drawChutes();
    drawBellows();
    drawHearths();
    drawBladder();
    drawShards();

    ctx.fillStyle = "white";
    ctx.font = "18px Arial";
    ctx.textAlign = "left";

    ctx.fillText(
        "CHAMBER " + level,
        25,
        35
    );

    ctx.fillText(
        "SPLITTER: " + split + " / " + (100 - split),
        25,
        65
    );

    ctx.fillStyle = split === 50 ? "#b7ff8a" : "#d8e7f2";
    ctx.font = "bold 14px Arial";
    ctx.fillText(split === 50 ? "PERFECT BALANCE: +25% FORGE PROGRESS" : "TIP: SET SPLITTER TO 50 / 50 FOR A BONUS", 25, 92);
}

function drawIntroSparkles() {
    const elapsed = (performance.now() - introStartedAt) / 1000;
    if (elapsed > 4.5) return;
    ctx.save();
    introSparkles.forEach((spark, index) => {
        const fade = Math.max(0, 1 - elapsed / 4.5);
        const twinkle = (Math.sin(elapsed * 5 + spark.phase) + 1) / 2;
        ctx.globalAlpha = fade * (0.18 + twinkle * 0.72);
        ctx.fillStyle = index % 3 === 0 ? '#ffffff' : (index % 2 === 0 ? '#b8f7ff' : '#e6c7ff');
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 7 + twinkle * 12;
        ctx.beginPath(); ctx.arc(spark.x, spark.y, spark.size * (0.6 + twinkle), 0, Math.PI * 2); ctx.fill();
        if (twinkle > 0.78) { ctx.fillRect(spark.x - 5, spark.y - 0.6, 10, 1.2); ctx.fillRect(spark.x - 0.6, spark.y - 5, 1.2, 10); }
    });
    ctx.restore();
}

function gameLoop(timestamp) {
    const dt = Math.min(
        (timestamp - lastTime) / 1000 || 0,
        0.05
    );

    lastTime = timestamp;

    if (gameRunning && !paused) {
        const data = levelData[level - 1];

        if (compressed) {
            heat = Math.min(
                100,
                heat + data.power * dt * 0.7
            );

            air = Math.max(0, air - dt * 8);
        } else {
            air = Math.min(100, air + dt * 5);

            heat = Math.max(
                0,
                heat - data.decay * dt
            );
        }

        const balanced = split >= 25 && split <= 75;
        const perfectBalance = split === 50;

        if (heat >= 70 && air > 10 && balanced) {
            progress += dt * (perfectBalance ? 1.25 : 1);
            if (perfectBalance) perfectBalanceTime += dt;
        } else {
            progress = Math.max(0, progress - dt * 0.5);
        }

        if (progress >= data.target) {
            completeLevel();
        }

        if (heat <= 0 || air <= 0) {
            gameRunning = false;

            document.getElementById("message").textContent =
                "Forge cooled! Press RESTART LEVEL.";
        }

        updateDisplay();
    }

    drawGame();

    requestAnimationFrame(gameLoop);
}

function completeLevel() {
    if (!gameRunning) return;

    gameRunning = false;
    compressed = false;

    document.getElementById("message").textContent =
        "LEVEL " + level + " COMPLETED!";

    bestLevel = Math.max(bestLevel, level);
    try { localStorage.setItem("quartz-bellows-best-level", String(bestLevel)); } catch (error) { /* Keep the current run playable. */ }

    if (level < maxLevels) {
        level++;

        levelTransitionTimer = setTimeout(() => {
            levelTransitionTimer = null;
            restartLevel();

            document.getElementById("message").textContent =
                "LEVEL " + level + " - Keep both chutes flowing!";

            updateDisplay();
        }, 1500);
    } else {
        document.getElementById("message").textContent =
            "CONGRATULATIONS! ALL 8 LEVELS COMPLETED!";
    }
}

updateDisplay();
requestAnimationFrame(gameLoop);