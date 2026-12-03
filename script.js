const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const timeEl = document.getElementById("time");
const bestEl = document.getElementById("best");
const overlay = document.getElementById("overlay");
const overlayEyebrow = document.getElementById("overlayEyebrow");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const startButton = document.getElementById("startButton");
const soundButton = document.getElementById("soundButton");
const soundIcon = document.getElementById("soundIcon");

let playing = false;
let muted = false;
let score = 0;
let best = Number(localStorage.getItem("starlight-best") || 0);
let timeLeft = 30;
let lastTime = 0;
let spawnTimer = 0;
let shake = 0;
let objects = [];
let particles = [];
let audioContext;

const player = { x: 450, y: 500, width: 58, height: 14, targetX: 450 };

bestEl.textContent = best;

const stars = Array.from({ length: 80 }, () => ({
  x: Math.random() * 900,
  y: Math.random() * 560,
  r: Math.random() * 1.3 + .2,
  alpha: Math.random() * .6 + .15
}));

function tone(frequency, duration, volume = .035) {
  if (muted) return;
  audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

function spawnObject() {
  const meteorChance = Math.min(.38, .18 + (30 - timeLeft) * .006);
  const meteor = Math.random() < meteorChance;
  objects.push({
    x: 25 + Math.random() * 850,
    y: -30,
    r: meteor ? 13 + Math.random() * 7 : 9 + Math.random() * 5,
    speed: (meteor ? 170 : 145) + Math.random() * 85 + (30 - timeLeft) * 2,
    meteor,
    rotation: Math.random() * Math.PI
  });
}

function burst(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 120;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: .5 + Math.random() * .35,
      maxLife: .85,
      color,
      r: 1 + Math.random() * 2
    });
  }
}

function update(dt) {
  player.x += (player.targetX - player.x) * Math.min(1, dt * 12);

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnObject();
    spawnTimer = Math.max(.22, .62 - (30 - timeLeft) * .008) * (.75 + Math.random() * .5);
  }

  for (let i = objects.length - 1; i >= 0; i--) {
    const object = objects[i];
    object.y += object.speed * dt;
    object.rotation += dt * (object.meteor ? 2 : 1);

    const dx = object.x - player.x;
    const dy = object.y - player.y;
    if (Math.abs(dx) < player.width / 2 + object.r * .7 &&
        Math.abs(dy) < player.height / 2 + object.r * .7) {
      if (object.meteor) {
        score = Math.max(0, score - 5);
        shake = 8;
        burst(object.x, object.y, "#ff6f91", 16);
        tone(90, .18, .05);
      } else {
        score += 10;
        burst(object.x, object.y, "#ffd66b", 10);
        tone(420 + Math.min(score, 300), .12);
      }
      scoreEl.textContent = score;
      objects.splice(i, 1);
    } else if (object.y > 590) {
      objects.splice(i, 1);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 70 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  shake *= .86;
}

function drawStar(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / 5;
    const radius = i % 2 === 0 ? r : r * .43;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function draw() {
  ctx.save();
  if (shake > .3) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);

  ctx.fillStyle = "#0b0d1d";
  ctx.fillRect(-10, -10, canvas.width + 20, canvas.height + 20);

  for (const star of stars) {
    ctx.fillStyle = `rgba(205, 215, 255, ${star.alpha})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const glow = ctx.createLinearGradient(0, 420, 0, 560);
  glow.addColorStop(0, "rgba(67, 54, 128, 0)");
  glow.addColorStop(1, "rgba(67, 54, 128, .12)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 420, 900, 140);

  for (const object of objects) {
    ctx.save();
    ctx.translate(object.x, object.y);
    ctx.rotate(object.rotation);
    if (object.meteor) {
      const meteorGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, object.r * 1.8);
      meteorGlow.addColorStop(0, "#8e3f67");
      meteorGlow.addColorStop(.55, "#5a294e");
      meteorGlow.addColorStop(1, "rgba(90, 41, 78, 0)");
      ctx.fillStyle = meteorGlow;
      ctx.beginPath();
      ctx.arc(0, 0, object.r * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#a85a78";
      ctx.beginPath();
      ctx.arc(0, 0, object.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e5a1ad";
      ctx.beginPath();
      ctx.arc(-object.r * .25, -object.r * .25, object.r * .25, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.shadowColor = "rgba(255, 214, 107, .9)";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#ffd66b";
      drawStar(0, 0, object.r);
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.shadowColor = "rgba(150, 139, 255, .65)";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#9b91ff";
  ctx.beginPath();
  ctx.moveTo(-29, 7);
  ctx.lineTo(-21, -7);
  ctx.lineTo(21, -7);
  ctx.lineTo(29, 7);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#dcd8ff";
  ctx.fillRect(-18, -4, 36, 4);
  ctx.restore();

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function gameLoop(timestamp) {
  const dt = Math.min(.033, (timestamp - lastTime) / 1000 || 0);
  lastTime = timestamp;
  if (playing) {
    update(dt);
    timeLeft -= dt;
    timeEl.textContent = Math.max(0, Math.ceil(timeLeft));
    if (timeLeft <= 0) endGame();
  }
  draw();
  requestAnimationFrame(gameLoop);
}

function startGame() {
  playing = true;
  score = 0;
  timeLeft = 30;
  spawnTimer = 0;
  objects = [];
  particles = [];
  player.targetX = 450;
  player.x = 450;
  scoreEl.textContent = "0";
  timeEl.textContent = "30";
  overlay.classList.add("hidden");
  tone(520, .12);
  lastTime = performance.now();
}

function endGame() {
  playing = false;
  timeLeft = 0;
  timeEl.textContent = "0";
  if (score > best) {
    best = score;
    localStorage.setItem("starlight-best", best);
  }
  bestEl.textContent = best;
  overlayEyebrow.textContent = "RUN COMPLETE";
  overlayTitle.textContent = `${score} points`;
  overlayText.textContent = score >= best && score > 0 ? "New personal best. Beautiful flying!" : "You survived the night. Try another run?";
  startButton.textContent = "Play again";
  overlay.classList.remove("hidden");
}

function setPointer(clientX) {
  const rect = canvas.getBoundingClientRect();
  player.targetX = Math.max(35, Math.min(865, (clientX - rect.left) / rect.width * 900));
}

canvas.addEventListener("pointermove", event => setPointer(event.clientX));
canvas.addEventListener("pointerdown", event => {
  setPointer(event.clientX);
  canvas.setPointerCapture(event.pointerId);
});

startButton.addEventListener("click", startGame);
soundButton.addEventListener("click", () => {
  muted = !muted;
  soundButton.classList.toggle("muted", muted);
  soundIcon.textContent = muted ? "×" : "♪";
});

requestAnimationFrame(gameLoop);