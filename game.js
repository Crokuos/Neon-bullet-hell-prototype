const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const keys = new Set();

const mouse = {
  x: WIDTH / 2,
  y: HEIGHT / 2,
  inside: false
};

const basePlayer = {
  x: WIDTH / 2,
  y: HEIGHT / 2,
  size: 24,
  speed: 260,
  hp: 100,
  maxHp: 100,
  invulnTimer: 0,
  level: 1,
  xp: 0,
  xpToNext: 8,
  bulletCount: 1,
  fireInterval: 0.5
};

const player = { ...basePlayer };
const bullets = [];
const enemies = [];
const xpGems = [];
const damageTexts = [];
const playerTrail = [];
const particles = [];

const MAX_PARTICLES = 240;
const XP_MAGNET_RADIUS = 92;
const XP_COLLECT_RADIUS = 18;
const GAME_OVER_BUTTON = {
  x: WIDTH / 2 - 94,
  y: HEIGHT / 2 + 98,
  width: 188,
  height: 46
};

let lastTime = performance.now();
let shootTimer = 0;
let spawnTimer = 0;
let score = 0;
let kills = 0;
let elapsed = 0;
let waveLevel = 0;
let gameOver = false;
let levelPauseTimer = 0;
let levelMessage = "";
let screenShake = 0;

const enemyTypes = {
  basic: {
    hp: 1,
    size: 24,
    speed: 82,
    damage: 10,
    xp: 1,
    score: 10,
    color: "#ff2d55",
    stroke: "#ffd1da",
    shape: "diamond"
  },
  tank: {
    hp: 3,
    size: 38,
    speed: 44,
    damage: 18,
    xp: 4,
    score: 35,
    color: "#ff8a1d",
    stroke: "#ffe0b0",
    shape: "square"
  },
  fast: {
    hp: 0.5,
    size: 22,
    speed: 178,
    damage: 8,
    xp: 2,
    score: 18,
    color: "#b14cff",
    stroke: "#f0d6ff",
    shape: "triangle"
  }
};

for (let i = 0; i < MAX_PARTICLES; i++) {
  particles.push({ active: false });
}

window.addEventListener("keydown", (event) => {
  keys.add(event.key.toLowerCase());
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

canvas.addEventListener("mousemove", (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * WIDTH;
  mouse.y = ((event.clientY - rect.top) / rect.height) * HEIGHT;
  mouse.inside = true;
});

canvas.addEventListener("mouseleave", () => {
  mouse.inside = false;
});

canvas.addEventListener("click", (event) => {
  if (!gameOver) return;

  const rect = canvas.getBoundingClientRect();
  const clickX = ((event.clientX - rect.left) / rect.width) * WIDTH;
  const clickY = ((event.clientY - rect.top) / rect.height) * HEIGHT;

  if (
    clickX >= GAME_OVER_BUTTON.x &&
    clickX <= GAME_OVER_BUTTON.x + GAME_OVER_BUTTON.width &&
    clickY >= GAME_OVER_BUTTON.y &&
    clickY <= GAME_OVER_BUTTON.y + GAME_OVER_BUTTON.height
  ) {
    resetGame();
  }
});

function resetGame() {
  Object.assign(player, { ...basePlayer });
  bullets.length = 0;
  enemies.length = 0;
  xpGems.length = 0;
  damageTexts.length = 0;
  playerTrail.length = 0;
  score = 0;
  kills = 0;
  elapsed = 0;
  waveLevel = 0;
  shootTimer = 0;
  spawnTimer = 0;
  gameOver = false;
  levelPauseTimer = 0;
  levelMessage = "";
  screenShake = 0;

  for (const particle of particles) particle.active = false;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function normalize(x, y) {
  const length = Math.hypot(x, y);
  if (length === 0) return { x: 0, y: 0 };
  return { x: x / length, y: y / length };
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function getSpawnInterval() {
  return Math.max(0.18, 0.72 - waveLevel * 0.075);
}

function getEnemySpeedMultiplier() {
  return 1 + waveLevel * 0.14;
}

function chooseEnemyType() {
  if (elapsed >= 120 && Math.random() < 0.28) return "fast";
  if (elapsed >= 60 && Math.random() < 0.22) return "tank";
  return "basic";
}

function spawnEnemy(typeName = chooseEnemyType()) {
  const type = enemyTypes[typeName];
  const side = Math.floor(Math.random() * 4);
  const margin = 34;
  let x = 0;
  let y = 0;

  if (side === 0) {
    x = Math.random() * WIDTH;
    y = -margin;
  } else if (side === 1) {
    x = WIDTH + margin;
    y = Math.random() * HEIGHT;
  } else if (side === 2) {
    x = Math.random() * WIDTH;
    y = HEIGHT + margin;
  } else {
    x = -margin;
    y = Math.random() * HEIGHT;
  }

  enemies.push({
    x,
    y,
    type: typeName,
    hp: type.hp,
    maxHp: type.hp,
    size: type.size,
    speed: type.speed,
    damage: type.damage,
    xpValue: type.xp,
    scoreValue: type.score,
    color: type.color,
    stroke: type.stroke,
    shape: type.shape,
    hitFlash: 0
  });
}

function spawnXpGem(x, y, value) {
  xpGems.push({
    x,
    y,
    vx: (Math.random() - 0.5) * 48,
    vy: (Math.random() - 0.5) * 48,
    radius: 6,
    value,
    pulse: Math.random() * Math.PI * 2
  });
}

function acquireParticle() {
  for (const particle of particles) {
    if (!particle.active) return particle;
  }

  return particles[0];
}

function spawnExplosion(x, y, color, amount = 12) {
  for (let i = 0; i < amount; i++) {
    const particle = acquireParticle();
    const angle = Math.random() * Math.PI * 2;
    const speed = 90 + Math.random() * 190;
    particle.active = true;
    particle.x = x;
    particle.y = y;
    particle.vx = Math.cos(angle) * speed;
    particle.vy = Math.sin(angle) * speed - 60;
    particle.radius = 2 + Math.random() * 3;
    particle.life = 0.45 + Math.random() * 0.35;
    particle.maxLife = particle.life;
    particle.color = color;
  }
}

function addDamageText(x, y, value, color = "#e9f7ff") {
  damageTexts.push({
    x,
    y,
    value,
    color,
    life: 0.65,
    maxLife: 0.65
  });
}

function fireFanBullets(angle, count) {
  const spread = count === 1 ? 0 : Math.min(0.58, 0.16 * (count - 1));
  const startAngle = angle - spread / 2;

  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const bulletAngle = startAngle + spread * t;
    const vx = Math.cos(bulletAngle);
    const vy = Math.sin(bulletAngle);

    bullets.push({
      x: player.x + vx * 18,
      y: player.y + vy * 18,
      prevX: player.x,
      prevY: player.y,
      radius: 6,
      speed: 560,
      vx,
      vy,
      damage: 1,
      life: 1.45
    });
  }
}

function shootTowardCursor() {
  const aimX = mouse.inside ? mouse.x : player.x;
  const aimY = mouse.inside ? mouse.y : player.y - 1;
  const direction = normalize(aimX - player.x, aimY - player.y);
  const angle = Math.atan2(direction.y, direction.x);
  fireFanBullets(angle, player.bulletCount);
}

function gainXp(amount) {
  player.xp += amount;

  while (player.xp >= player.xpToNext) {
    player.xp -= player.xpToNext;
    player.level += 1;
    player.xpToNext = Math.floor(player.xpToNext * 1.35 + 5);
    applyRandomUpgrade();
  }
}

function applyRandomUpgrade() {
  const upgrades = [
    {
      text: "+10% VELOCIDAD",
      apply: () => {
        player.speed *= 1.1;
      }
    },
    {
      text: "+1 PROYECTIL",
      apply: () => {
        player.bulletCount = Math.min(player.bulletCount + 1, 7);
      }
    },
    {
      text: "-50MS RECARGA",
      apply: () => {
        player.fireInterval = Math.max(0.16, player.fireInterval - 0.05);
      }
    }
  ];

  const upgrade = upgrades[Math.floor(Math.random() * upgrades.length)];
  upgrade.apply();
  levelMessage = `NIVEL ${player.level}  ${upgrade.text}`;
  levelPauseTimer = 1.2;
}

function killEnemy(enemyIndex) {
  const enemy = enemies[enemyIndex];
  spawnExplosion(enemy.x, enemy.y, enemy.color, 10 + Math.floor(Math.random() * 6));
  spawnXpGem(enemy.x, enemy.y, enemy.xpValue);
  score += enemy.scoreValue;
  kills += 1;
  screenShake = Math.max(screenShake, enemy.type === "tank" ? 8 : 4);
  enemies.splice(enemyIndex, 1);
}

// Sistema de actualizacion: movimiento, disparos, oleadas, XP, colisiones y efectos.
function update(deltaTime) {
  if (gameOver) {
    updateEffects(deltaTime);
    return;
  }

  if (levelPauseTimer > 0) {
    levelPauseTimer = Math.max(0, levelPauseTimer - deltaTime);
    updateEffects(deltaTime);
    return;
  }

  elapsed += deltaTime;
  waveLevel = Math.floor(elapsed / 30);
  shootTimer += deltaTime;
  spawnTimer += deltaTime;
  player.invulnTimer = Math.max(0, player.invulnTimer - deltaTime);
  screenShake = Math.max(0, screenShake - deltaTime * 22);

  updatePlayer(deltaTime);
  updateShooting();
  updateSpawning();
  updateBullets(deltaTime);
  updateEnemies(deltaTime);
  updateGems(deltaTime);
  resolveCollisions();
  updateEffects(deltaTime);
}

function updatePlayer(deltaTime) {
  let moveX = 0;
  let moveY = 0;

  if (keys.has("w") || keys.has("arrowup")) moveY -= 1;
  if (keys.has("s") || keys.has("arrowdown")) moveY += 1;
  if (keys.has("a") || keys.has("arrowleft")) moveX -= 1;
  if (keys.has("d") || keys.has("arrowright")) moveX += 1;

  const movement = normalize(moveX, moveY);
  player.x += movement.x * player.speed * deltaTime;
  player.y += movement.y * player.speed * deltaTime;

  const half = player.size / 2;
  player.x = clamp(player.x, half, WIDTH - half);
  player.y = clamp(player.y, half, HEIGHT - half);

  playerTrail.push({ x: player.x, y: player.y, size: player.size, life: 0.22, maxLife: 0.22 });
  if (playerTrail.length > 18) playerTrail.shift();
}

function updateShooting() {
  if (shootTimer >= player.fireInterval) {
    shootTimer %= player.fireInterval;
    shootTowardCursor();
  }
}

function updateSpawning() {
  const interval = getSpawnInterval();
  while (spawnTimer >= interval) {
    spawnTimer -= interval;
    spawnEnemy();
  }
}

function updateBullets(deltaTime) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const bullet = bullets[i];
    bullet.prevX = bullet.x;
    bullet.prevY = bullet.y;
    bullet.x += bullet.vx * bullet.speed * deltaTime;
    bullet.y += bullet.vy * bullet.speed * deltaTime;
    bullet.life -= deltaTime;

    const offscreen = bullet.x < -28 || bullet.x > WIDTH + 28 || bullet.y < -28 || bullet.y > HEIGHT + 28;
    if (bullet.life <= 0 || offscreen) bullets.splice(i, 1);
  }
}

function updateEnemies(deltaTime) {
  const speedMultiplier = getEnemySpeedMultiplier();

  for (const enemy of enemies) {
    const direction = normalize(player.x - enemy.x, player.y - enemy.y);
    enemy.x += direction.x * enemy.speed * speedMultiplier * deltaTime;
    enemy.y += direction.y * enemy.speed * speedMultiplier * deltaTime;
    enemy.hitFlash = Math.max(0, enemy.hitFlash - deltaTime);
  }
}

function updateGems(deltaTime) {
  for (let i = xpGems.length - 1; i >= 0; i--) {
    const gem = xpGems[i];
    const d = distance(player, gem);

    if (d < XP_MAGNET_RADIUS) {
      const direction = normalize(player.x - gem.x, player.y - gem.y);
      const pull = 260 + (1 - d / XP_MAGNET_RADIUS) * 620;
      gem.vx += direction.x * pull * deltaTime;
      gem.vy += direction.y * pull * deltaTime;
    } else {
      gem.vx *= 0.95;
      gem.vy *= 0.95;
    }

    gem.x += gem.vx * deltaTime;
    gem.y += gem.vy * deltaTime;
    gem.pulse += deltaTime * 8;

    if (d < XP_COLLECT_RADIUS) {
      gainXp(gem.value);
      xpGems.splice(i, 1);
    }
  }
}

function updateEffects(deltaTime) {
  for (let i = playerTrail.length - 1; i >= 0; i--) {
    playerTrail[i].life -= deltaTime;
    if (playerTrail[i].life <= 0) playerTrail.splice(i, 1);
  }

  for (let i = damageTexts.length - 1; i >= 0; i--) {
    const text = damageTexts[i];
    text.y -= 38 * deltaTime;
    text.life -= deltaTime;
    if (text.life <= 0) damageTexts.splice(i, 1);
  }

  for (const particle of particles) {
    if (!particle.active) continue;
    particle.vy += 420 * deltaTime;
    particle.x += particle.vx * deltaTime;
    particle.y += particle.vy * deltaTime;
    particle.vx *= 0.985;
    particle.life -= deltaTime;
    if (particle.life <= 0) particle.active = false;
  }
}

function resolveCollisions() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const bullet = bullets[i];

    for (let j = enemies.length - 1; j >= 0; j--) {
      const enemy = enemies[j];
      if (distance(bullet, enemy) < bullet.radius + enemy.size * 0.55) {
        enemy.hp -= bullet.damage;
        enemy.hitFlash = 0.08;
        addDamageText(enemy.x, enemy.y - enemy.size * 0.5, bullet.damage, "#21f6ff");
        bullets.splice(i, 1);

        if (enemy.hp <= 0) killEnemy(j);
        break;
      }
    }
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    if (distance(player, enemy) < player.size * 0.55 + enemy.size * 0.55 && player.invulnTimer <= 0) {
      player.hp -= enemy.damage;
      player.invulnTimer = 0.55;
      screenShake = Math.max(screenShake, 10);
      spawnExplosion(player.x, player.y, "#3678ff", 8);
      enemies.splice(i, 1);

      if (player.hp <= 0) {
        player.hp = 0;
        gameOver = true;
      }
    }
  }
}

function drawNeonRect(x, y, width, height, color, blur = 16, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
  ctx.restore();
}

function drawNeonCircle(x, y, radius, color, blur = 16, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemy(enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.shadowColor = enemy.hitFlash > 0 ? "#ffffff" : enemy.color;
  ctx.shadowBlur = enemy.hitFlash > 0 ? 30 : 18;
  ctx.fillStyle = enemy.hitFlash > 0 ? "#ffffff" : enemy.color;
  ctx.strokeStyle = enemy.stroke;
  ctx.lineWidth = 1.5;

  if (enemy.shape === "triangle") {
    const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x) + Math.PI / 2;
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -enemy.size / 1.25);
    ctx.lineTo(enemy.size / 1.35, enemy.size / 1.55);
    ctx.lineTo(-enemy.size / 1.35, enemy.size / 1.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (enemy.shape === "square") {
    ctx.fillRect(-enemy.size / 2, -enemy.size / 2, enemy.size, enemy.size);
    ctx.strokeRect(-enemy.size / 2, -enemy.size / 2, enemy.size, enemy.size);
  } else {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-enemy.size / 2, -enemy.size / 2, enemy.size, enemy.size);
    ctx.strokeRect(-enemy.size / 2, -enemy.size / 2, enemy.size, enemy.size);
  }

  if (enemy.maxHp > 1 && enemy.hp > 0) {
    ctx.rotate(enemy.shape === "diamond" ? -Math.PI / 4 : 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(3, 6, 14, 0.8)";
    ctx.fillRect(-enemy.size / 2, -enemy.size / 2 - 10, enemy.size, 4);
    ctx.fillStyle = "#21f6ff";
    ctx.fillRect(-enemy.size / 2, -enemy.size / 2 - 10, enemy.size * (enemy.hp / enemy.maxHp), 4);
  }

  ctx.restore();
}

function drawBullet(bullet) {
  ctx.save();
  ctx.strokeStyle = "rgba(33, 246, 255, 0.45)";
  ctx.lineWidth = 4;
  ctx.shadowColor = "#21f6ff";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(bullet.prevX, bullet.prevY);
  ctx.lineTo(bullet.x, bullet.y);
  ctx.stroke();
  ctx.restore();

  drawNeonCircle(bullet.x, bullet.y, bullet.radius, "#21f6ff", 16, 1);
}

function drawXpGem(gem) {
  const pulse = Math.sin(gem.pulse) * 1.5;
  drawNeonCircle(gem.x, gem.y, gem.radius + pulse, "#4dff88", 18, 0.95);
  drawNeonCircle(gem.x, gem.y, 2.5, "#e5ffef", 8, 1);
}

function drawParticles() {
  for (const particle of particles) {
    if (!particle.active) continue;
    const alpha = clamp(particle.life / particle.maxLife, 0, 1);
    drawNeonCircle(particle.x, particle.y, particle.radius, particle.color, 10, alpha);
  }
}

function drawDamageTexts() {
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "800 15px Inter, system-ui, sans-serif";

  for (const text of damageTexts) {
    const alpha = clamp(text.life / text.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.shadowColor = text.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = text.color;
    ctx.fillText(text.value, text.x, text.y);
  }

  ctx.restore();
}

function drawPlayer() {
  for (const trail of playerTrail) {
    const alpha = (trail.life / trail.maxLife) * 0.32;
    drawNeonRect(
      trail.x - trail.size / 2,
      trail.y - trail.size / 2,
      trail.size,
      trail.size,
      "#3678ff",
      16,
      alpha
    );
  }

  const flicker = player.invulnTimer > 0 && Math.floor(performance.now() / 70) % 2 === 0;
  if (!flicker) {
    drawNeonRect(
      player.x - player.size / 2,
      player.y - player.size / 2,
      player.size,
      player.size,
      "#3678ff",
      22
    );
  }

  const aim = normalize(mouse.x - player.x, mouse.y - player.y);
  ctx.save();
  ctx.strokeStyle = "rgba(33, 246, 255, 0.55)";
  ctx.lineWidth = 2;
  ctx.shadowColor = "#21f6ff";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x + aim.x * 28, player.y + aim.y * 28);
  ctx.stroke();
  ctx.restore();
}

function drawHud() {
  const hpRatio = player.hp / player.maxHp;
  const xpRatio = player.xp / player.xpToNext;

  ctx.save();
  ctx.fillStyle = "rgba(3, 6, 14, 0.72)";
  ctx.fillRect(0, 0, WIDTH, 46);

  ctx.strokeStyle = "rgba(77, 255, 136, 0.65)";
  ctx.strokeRect(160, 12, 480, 10);
  drawNeonRect(161, 13, Math.max(0, 478 * xpRatio), 8, "#4dff88", 10, 0.95);

  ctx.textAlign = "center";
  ctx.fillStyle = "#e9f7ff";
  ctx.font = "800 20px Inter, system-ui, sans-serif";
  ctx.fillText(formatTime(elapsed), WIDTH / 2, 36);

  ctx.textAlign = "left";
  ctx.font = "700 15px Inter, system-ui, sans-serif";
  ctx.fillText(`NIVEL ${player.level}`, 22, 28);
  ctx.fillText(`HP ${Math.ceil(player.hp)}`, 22, 72);

  ctx.strokeStyle = "rgba(33, 246, 255, 0.55)";
  ctx.strokeRect(22, 82, 160, 10);
  drawNeonRect(23, 83, Math.max(0, 158 * hpRatio), 8, hpRatio > 0.35 ? "#21f6ff" : "#ff2d55", 10);

  ctx.textAlign = "right";
  ctx.fillStyle = "#e9f7ff";
  ctx.fillText(`KILLS ${kills}`, WIDTH - 22, 28);
  ctx.fillText(`SCORE ${score}`, WIDTH - 22, 54);
  ctx.fillStyle = "rgba(233, 247, 255, 0.62)";
  ctx.font = "600 12px Inter, system-ui, sans-serif";
  ctx.fillText(`OLEADA ${waveLevel + 1}`, WIDTH - 22, 76);
  ctx.restore();
}

function drawLevelOverlay() {
  if (levelPauseTimer <= 0) return;

  const alpha = clamp(levelPauseTimer / 1.2, 0, 1);
  ctx.save();
  ctx.fillStyle = `rgba(3, 6, 14, ${0.35 * alpha})`;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textAlign = "center";
  ctx.fillStyle = "#4dff88";
  ctx.shadowColor = "#4dff88";
  ctx.shadowBlur = 22;
  ctx.font = "800 34px Inter, system-ui, sans-serif";
  ctx.fillText(levelMessage, WIDTH / 2, HEIGHT / 2);
  ctx.restore();
}

function drawGameOver() {
  if (!gameOver) return;

  ctx.save();
  ctx.fillStyle = "rgba(3, 6, 14, 0.86)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.textAlign = "center";
  ctx.fillStyle = "#e9f7ff";
  ctx.shadowColor = "#ff2d55";
  ctx.shadowBlur = 22;
  ctx.font = "800 56px Inter, system-ui, sans-serif";
  ctx.fillText("GAME OVER", WIDTH / 2, HEIGHT / 2 - 96);

  ctx.shadowBlur = 0;
  ctx.font = "600 18px Inter, system-ui, sans-serif";
  ctx.fillStyle = "rgba(233, 247, 255, 0.88)";
  ctx.fillText(`Tiempo sobrevivido: ${formatTime(elapsed)}`, WIDTH / 2, HEIGHT / 2 - 44);
  ctx.fillText(`Nivel alcanzado: ${player.level}`, WIDTH / 2, HEIGHT / 2 - 14);
  ctx.fillText(`Enemigos derrotados: ${kills}`, WIDTH / 2, HEIGHT / 2 + 16);

  ctx.shadowColor = "#21f6ff";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "rgba(33, 246, 255, 0.14)";
  ctx.strokeStyle = "#21f6ff";
  ctx.lineWidth = 2;
  ctx.fillRect(GAME_OVER_BUTTON.x, GAME_OVER_BUTTON.y, GAME_OVER_BUTTON.width, GAME_OVER_BUTTON.height);
  ctx.strokeRect(GAME_OVER_BUTTON.x, GAME_OVER_BUTTON.y, GAME_OVER_BUTTON.width, GAME_OVER_BUTTON.height);

  ctx.shadowBlur = 12;
  ctx.fillStyle = "#e9f7ff";
  ctx.font = "800 18px Inter, system-ui, sans-serif";
  ctx.fillText("REINICIAR", WIDTH / 2, GAME_OVER_BUTTON.y + 30);
  ctx.restore();
}

// Sistema de renderizado: limpia el canvas y dibuja entidades, UI y overlays.
function render() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.save();

  if (screenShake > 0) {
    ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
  }

  ctx.fillStyle = "rgba(5, 7, 15, 0.38)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (const gem of xpGems) drawXpGem(gem);
  for (const bullet of bullets) drawBullet(bullet);
  for (const enemy of enemies) drawEnemy(enemy);
  drawParticles();
  drawPlayer();
  drawDamageTexts();
  ctx.restore();

  drawHud();
  drawLevelOverlay();
  drawGameOver();
}

// Game Loop principal: calcula delta time y mantiene la animacion con requestAnimationFrame.
function gameLoop(currentTime) {
  const deltaTime = Math.min((currentTime - lastTime) / 1000, 0.033);
  lastTime = currentTime;

  update(deltaTime);
  render();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
