const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const keys = new Set();

const mouse = {
  screenX: WIDTH / 2,
  screenY: HEIGHT / 2,
  worldX: WIDTH / 2,
  worldY: HEIGHT / 2,
  inside: false
};

const basePlayer = {
  x: 0,
  y: 0,
  size: 24,
  speed: 260,
  hp: 100,
  maxHp: 100,
  invulnTimer: 0,
  level: 1,
  xp: 0,
  xpToNext: 8,
  bulletCount: 1,
  fireInterval: 0.5,
  bulletDamage: 1,
  bulletSpeed: 560,
  bulletSize: 6,
  projectilePierce: 0,
  weaponMode: "neon",
  orbitals: 0,
  orbitalDamage: 1,
  orbitalTimer: 0,
  sideShots: false,
  splitShot: false,
  magnetRadius: 92,
  echoShot: false,
  knockback: 0,
  regen: 0,
  critChance: 0,
  xpMultiplier: 1,
  impactPulse: false
};

const player = { ...basePlayer };
const camera = { x: player.x, y: player.y };
const bullets = [];
const enemyBullets = [];
const enemies = [];
const xpGems = [];
const damageTexts = [];
const playerTrail = [];
const particles = [];
const decorations = [];
const structures = [];
const generatedChunks = new Set();

const MAX_PARTICLES = 240;
const CHUNK_SIZE = 520;
const XP_COLLECT_RADIUS = 18;
const ENEMY_DESPAWN_DISTANCE = 1150;
const BOSS_INTERVAL = 75;
const INTERACT_RADIUS = 58;
const GAME_OVER_BUTTON = {
  x: WIDTH / 2 - 94,
  y: HEIGHT / 2 + 98,
  width: 188,
  height: 46
};
const UPGRADE_CARD_WIDTH = 220;
const UPGRADE_CARD_HEIGHT = 190;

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
let nextBossTime = BOSS_INTERVAL;
let upgradeSelectionActive = false;
let pendingUpgradeChoices = [];
let gameState = "menu";
let selectedDifficultyKey = "normal";
let interactMessage = "";
let interactMessageTimer = 0;

const difficulties = {
  chill: {
    name: "Neon Chill",
    subtitle: "Practica y explora",
    enemyHp: 0.75,
    enemySpeed: 0.82,
    enemyDamage: 0.75,
    spawn: 0.72,
    bossInterval: 105,
    playerHp: 125,
    xpGain: 1.2,
    score: 0.8
  },
  normal: {
    name: "Circuito Vivo",
    subtitle: "Experiencia base",
    enemyHp: 1,
    enemySpeed: 1,
    enemyDamage: 1,
    spawn: 1,
    bossInterval: 75,
    playerHp: 100,
    xpGain: 1,
    score: 1
  },
  hard: {
    name: "Sobrecarga",
    subtitle: "Oleadas agresivas",
    enemyHp: 1.55,
    enemySpeed: 1.22,
    enemyDamage: 1.35,
    spawn: 1.45,
    bossInterval: 58,
    playerHp: 85,
    xpGain: 0.9,
    score: 1.35
  },
  nightmare: {
    name: "Apagon Total",
    subtitle: "La ciudad te odia",
    enemyHp: 2.35,
    enemySpeed: 1.48,
    enemyDamage: 1.8,
    spawn: 2.1,
    bossInterval: 42,
    playerHp: 70,
    xpGain: 0.78,
    score: 1.8
  }
};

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
  },
  drone: {
    hp: 1.2,
    size: 20,
    speed: 126,
    damage: 9,
    xp: 2,
    score: 16,
    color: "#21f6ff",
    stroke: "#cfffff",
    shape: "circle"
  },
  brute: {
    hp: 6,
    size: 48,
    speed: 38,
    damage: 24,
    xp: 6,
    score: 55,
    color: "#d3ff2f",
    stroke: "#f7ffc2",
    shape: "hex"
  },
  shooter: {
    hp: 2.4,
    size: 28,
    speed: 70,
    damage: 12,
    xp: 4,
    score: 36,
    color: "#ff4fd8",
    stroke: "#ffd6f6",
    shape: "cross"
  },
  splitter: {
    hp: 2,
    size: 30,
    speed: 96,
    damage: 12,
    xp: 3,
    score: 32,
    color: "#6cffc7",
    stroke: "#d8fff2",
    shape: "diamond"
  },
  boss: {
    hp: 42,
    size: 74,
    speed: 58,
    damage: 25,
    xp: 18,
    score: 280,
    color: "#ffe45e",
    stroke: "#fff9b5",
    shape: "boss"
  },
  bossTitan: {
    hp: 72,
    size: 92,
    speed: 42,
    damage: 32,
    xp: 28,
    score: 420,
    color: "#ff8a1d",
    stroke: "#ffe0b0",
    shape: "boss"
  },
  bossStorm: {
    hp: 54,
    size: 70,
    speed: 78,
    damage: 24,
    xp: 24,
    score: 380,
    color: "#b14cff",
    stroke: "#f0d6ff",
    shape: "boss"
  },
  bossHive: {
    hp: 48,
    size: 78,
    speed: 50,
    damage: 22,
    xp: 26,
    score: 400,
    color: "#4dff88",
    stroke: "#e5ffef",
    shape: "boss"
  }
};

const upgradePool = [
  {
    title: "Motor Overclock",
    subtitle: "+12% velocidad",
    detail: "El movimiento base aumenta de forma permanente.",
    apply: () => {
      player.speed *= 1.12;
    }
  },
  {
    title: "Triple Vector",
    subtitle: "+1 proyectil",
    detail: "Agrega otro disparo al abanico principal.",
    apply: () => {
      player.bulletCount = Math.min(player.bulletCount + 1, 9);
    }
  },
  {
    title: "Gatillo Frio",
    subtitle: "-55ms recarga",
    detail: "El arma principal dispara con mas frecuencia.",
    apply: () => {
      player.fireInterval = Math.max(0.13, player.fireInterval - 0.055);
    }
  },
  {
    title: "Municion Pesada",
    subtitle: "+35% dano",
    detail: "Todos los proyectiles principales golpean mas fuerte.",
    apply: () => {
      player.bulletDamage *= 1.35;
    }
  },
  {
    title: "Canon Plasma",
    subtitle: "arma pesada",
    detail: "Proyectiles grandes, lentos y con alto dano.",
    apply: () => {
      player.weaponMode = "plasma";
      player.bulletDamage *= 1.45;
      player.bulletSize = Math.max(player.bulletSize, 10);
      player.bulletSpeed = Math.min(player.bulletSpeed, 500);
    }
  },
  {
    title: "Lanza Rail",
    subtitle: "arma perforante",
    detail: "Balas delgadas, rapidas y con perforacion extra.",
    apply: () => {
      player.weaponMode = "rail";
      player.projectilePierce += 2;
      player.bulletSpeed = Math.max(player.bulletSpeed, 760);
      player.bulletSize = 4;
    }
  },
  {
    title: "Nucleo Orbital",
    subtitle: "+1 arma orbital",
    detail: "Un satelite gira a tu alrededor y quema enemigos.",
    apply: () => {
      player.orbitals = Math.min(player.orbitals + 1, 5);
    }
  },
  {
    title: "Dagas Laterales",
    subtitle: "disparo lateral",
    detail: "Cada rafaga agrega dos proyectiles perpendiculares.",
    apply: () => {
      player.sideShots = true;
    }
  },
  {
    title: "Fragmentacion",
    subtitle: "balas que se parten",
    detail: "Al impactar, las balas sueltan dos astillas neon.",
    apply: () => {
      player.splitShot = true;
    }
  },
  {
    title: "Iman Verde",
    subtitle: "+45 radio XP",
    detail: "Las gemas vuelan hacia ti desde mas lejos.",
    apply: () => {
      player.magnetRadius += 45;
    }
  },
  {
    title: "Armadura Sintetica",
    subtitle: "+20 vida maxima",
    detail: "Aumenta tu vida maxima y cura una parte.",
    apply: () => {
      player.maxHp += 20;
      player.hp = Math.min(player.maxHp, player.hp + 24);
    }
  },
  {
    title: "Eco Balistico",
    subtitle: "doble rafaga",
    detail: "Cada disparo lanza una segunda copia mas debil.",
    apply: () => {
      player.echoShot = true;
    }
  },
  {
    title: "Campo Repulsor",
    subtitle: "empuje defensivo",
    detail: "Los enemigos que te golpean salen rechazados.",
    apply: () => {
      player.knockback = (player.knockback || 0) + 160;
    }
  },
  {
    title: "Bateria Orbital",
    subtitle: "+45% dano orbital",
    detail: "Los satelites queman mucho mas rapido.",
    apply: () => {
      player.orbitalDamage *= 1.45;
      if (player.orbitals === 0) player.orbitals = 1;
    }
  },
  {
    title: "Nanobot Medico",
    subtitle: "regeneracion",
    detail: "Recuperas vida lentamente mientras sobrevives.",
    apply: () => {
      player.regen = (player.regen || 0) + 1.25;
    }
  },
  {
    title: "Ojiva Critica",
    subtitle: "criticos",
    detail: "Algunas balas hacen dano triple y explotan.",
    apply: () => {
      player.critChance = Math.min((player.critChance || 0) + 0.12, 0.5);
    }
  },
  {
    title: "Cosechador XP",
    subtitle: "+25% XP",
    detail: "Cada gema otorga mas experiencia.",
    apply: () => {
      player.xpMultiplier = (player.xpMultiplier || 1) * 1.25;
    }
  },
  {
    title: "Pulso de Impacto",
    subtitle: "explosion cercana",
    detail: "Los impactos sueltan un pequeno pulso de area.",
    apply: () => {
      player.impactPulse = true;
    }
  },
  {
    title: "Motor Fase",
    subtitle: "dash pasivo",
    detail: "Tu aceleracion aumenta y eres mas dificil de encerrar.",
    apply: () => {
      player.speed *= 1.08;
      player.size = Math.max(18, player.size - 2);
    }
  }
];

for (let i = 0; i < MAX_PARTICLES; i++) {
  particles.push({ active: false });
}

window.addEventListener("keydown", (event) => {
  keys.add(event.key.toLowerCase());
  if (event.key.toLowerCase() === "e" && gameState === "playing" && !upgradeSelectionActive && !gameOver) {
    interactWithNearestStructure();
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

canvas.addEventListener("mousemove", (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.screenX = ((event.clientX - rect.left) / rect.width) * WIDTH;
  mouse.screenY = ((event.clientY - rect.top) / rect.height) * HEIGHT;
  updateMouseWorld();
  mouse.inside = true;
});

canvas.addEventListener("mouseleave", () => {
  mouse.inside = false;
});

canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const clickX = ((event.clientX - rect.left) / rect.width) * WIDTH;
  const clickY = ((event.clientY - rect.top) / rect.height) * HEIGHT;

  if (gameState === "menu") {
    chooseDifficultyAt(clickX, clickY);
    return;
  }

  if (upgradeSelectionActive) {
    chooseUpgradeAt(clickX, clickY);
    return;
  }

  if (!gameOver) return;

  if (
    clickX >= GAME_OVER_BUTTON.x &&
    clickX <= GAME_OVER_BUTTON.x + GAME_OVER_BUTTON.width &&
    clickY >= GAME_OVER_BUTTON.y &&
    clickY <= GAME_OVER_BUTTON.y + GAME_OVER_BUTTON.height
  ) {
    resetGame();
  }
});

function startGame(difficultyKey) {
  selectedDifficultyKey = difficultyKey;
  resetGame();
}

function resetGame() {
  const difficulty = getDifficulty();
  Object.assign(player, { ...basePlayer });
  player.maxHp = difficulty.playerHp;
  player.hp = difficulty.playerHp;
  camera.x = player.x;
  camera.y = player.y;
  bullets.length = 0;
  enemyBullets.length = 0;
  enemies.length = 0;
  xpGems.length = 0;
  damageTexts.length = 0;
  playerTrail.length = 0;
  decorations.length = 0;
  structures.length = 0;
  generatedChunks.clear();
  score = 0;
  kills = 0;
  elapsed = 0;
  waveLevel = 0;
  shootTimer = 0;
  spawnTimer = 0;
  gameOver = false;
  gameState = "playing";
  levelPauseTimer = 0;
  levelMessage = "";
  screenShake = 0;
  nextBossTime = difficulty.bossInterval;
  upgradeSelectionActive = false;
  pendingUpgradeChoices = [];
  updateMouseWorld();
  generateChunksAroundPlayer();

  for (const particle of particles) particle.active = false;
}

function getDifficulty() {
  return difficulties[selectedDifficultyKey] || difficulties.normal;
}

function chooseDifficultyAt(x, y) {
  const keys = Object.keys(difficulties);
  for (let i = 0; i < keys.length; i++) {
    const rect = getDifficultyRect(i);
    if (x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) {
      startGame(keys[i]);
      return;
    }
  }
}

function getDifficultyRect(index) {
  const width = 176;
  const height = 136;
  const gap = 14;
  const total = width * 4 + gap * 3;
  return {
    x: WIDTH / 2 - total / 2 + index * (width + gap),
    y: HEIGHT / 2 + 48,
    width,
    height
  };
}

function updateMouseWorld() {
  mouse.worldX = camera.x - WIDTH / 2 + mouse.screenX;
  mouse.worldY = camera.y - HEIGHT / 2 + mouse.screenY;
}

function worldToScreen(x, y) {
  return {
    x: x - camera.x + WIDTH / 2,
    y: y - camera.y + HEIGHT / 2
  };
}

function hashNoise(x, y, salt = 0) {
  const value = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453123;
  return value - Math.floor(value);
}

function generateChunksAroundPlayer() {
  const centerX = Math.floor(player.x / CHUNK_SIZE);
  const centerY = Math.floor(player.y / CHUNK_SIZE);

  for (let cy = centerY - 2; cy <= centerY + 2; cy++) {
    for (let cx = centerX - 2; cx <= centerX + 2; cx++) {
      const key = `${cx},${cy}`;
      if (!generatedChunks.has(key)) {
        generatedChunks.add(key);
        generateChunk(cx, cy);
      }
    }
  }
}

function generateChunk(cx, cy) {
  const baseX = cx * CHUNK_SIZE;
  const baseY = cy * CHUNK_SIZE;
  const decorCount = 8 + Math.floor(hashNoise(cx, cy, 1) * 9);

  for (let i = 0; i < decorCount; i++) {
    const x = baseX + hashNoise(cx, cy, i + 10) * CHUNK_SIZE;
    const y = baseY + hashNoise(cx, cy, i + 30) * CHUNK_SIZE;
    const typeRoll = hashNoise(cx, cy, i + 50);
    decorations.push({
      x,
      y,
      size: 8 + hashNoise(cx, cy, i + 70) * 34,
      type: typeRoll < 0.38 ? "spire" : typeRoll < 0.7 ? "cable" : "plate",
      color: typeRoll < 0.38 ? "#21f6ff" : typeRoll < 0.7 ? "#b14cff" : "#4dff88",
      rotation: hashNoise(cx, cy, i + 90) * Math.PI
    });
  }

  if (Math.abs(cx) + Math.abs(cy) > 0 && hashNoise(cx, cy, 99) > 0.72) {
    const structureTypes = ["shrine", "medbay", "forge", "vault", "pylon"];
    const index = Math.floor(hashNoise(cx, cy, 101) * structureTypes.length);
    structures.push({
      x: baseX + CHUNK_SIZE * (0.22 + hashNoise(cx, cy, 102) * 0.56),
      y: baseY + CHUNK_SIZE * (0.22 + hashNoise(cx, cy, 103) * 0.56),
      type: structureTypes[index],
      used: false,
      cooldown: 0,
      pulse: hashNoise(cx, cy, 104) * Math.PI * 2
    });
  }
}

function getNearestStructure() {
  let nearest = null;
  let nearestDistance = Infinity;

  for (const structure of structures) {
    if (structure.used && structure.type !== "pylon") continue;
    const d = distance(player, structure);
    if (d < nearestDistance) {
      nearest = structure;
      nearestDistance = d;
    }
  }

  return nearestDistance <= INTERACT_RADIUS ? nearest : null;
}

function interactWithNearestStructure() {
  const structure = getNearestStructure();
  if (!structure || structure.cooldown > 0) return;

  if (structure.type === "shrine") {
    gainXp(Math.ceil(player.xpToNext * 0.55));
    showInteractMessage("Santuario: XP descargada");
    structure.used = true;
  } else if (structure.type === "medbay") {
    player.hp = Math.min(player.maxHp, player.hp + 45);
    showInteractMessage("Medbay: vida restaurada");
    structure.used = true;
  } else if (structure.type === "forge") {
    player.bulletDamage *= 1.18;
    player.fireInterval = Math.max(0.13, player.fireInterval - 0.025);
    showInteractMessage("Forja: arma calibrada");
    structure.used = true;
  } else if (structure.type === "vault") {
    for (let i = 0; i < 10; i++) {
      spawnXpGem(structure.x + (Math.random() - 0.5) * 90, structure.y + (Math.random() - 0.5) * 90, 2);
    }
    showInteractMessage("Boveda abierta");
    structure.used = true;
  } else if (structure.type === "pylon") {
    spawnExplosion(structure.x, structure.y, "#21f6ff", 18);
    for (let i = enemies.length - 1; i >= 0; i--) {
      if (distance(structure, enemies[i]) < 210) {
        enemies[i].hp -= 4;
        enemies[i].hitFlash = 0.12;
        if (enemies[i].hp <= 0) killEnemy(i);
      }
    }
    showInteractMessage("Pilon: pulso defensivo");
    structure.cooldown = 18;
  }
}

function showInteractMessage(text) {
  interactMessage = text;
  interactMessageTimer = 2.2;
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
  const difficulty = getDifficulty();
  return Math.max(0.1, (0.72 - waveLevel * 0.075) / difficulty.spawn);
}

function getEnemySpeedMultiplier() {
  return getDifficulty().enemySpeed * (1 + waveLevel * 0.14);
}

function chooseEnemyType() {
  const roll = Math.random();
  if (elapsed >= 150 && roll < 0.16) return "brute";
  if (elapsed >= 105 && roll < 0.24) return "shooter";
  if (elapsed >= 90 && roll < 0.32) return "splitter";
  if (elapsed >= 45 && roll < 0.45) return "drone";
  if (elapsed >= 120 && roll < 0.58) return "fast";
  if (elapsed >= 60 && roll < 0.72) return "tank";
  return "basic";
}

function chooseBossType() {
  const bosses = elapsed > 210 ? ["boss", "bossTitan", "bossStorm", "bossHive"] : ["boss", "bossTitan", "bossStorm"];
  return bosses[Math.floor(Math.random() * bosses.length)];
}

function spawnEnemy(typeName = chooseEnemyType()) {
  const type = enemyTypes[typeName];
  const difficulty = getDifficulty();
  const side = Math.floor(Math.random() * 4);
  const isBoss = typeName.startsWith("boss");
  const margin = isBoss ? 180 : 80;
  let x = 0;
  let y = 0;
  const left = camera.x - WIDTH / 2;
  const right = camera.x + WIDTH / 2;
  const top = camera.y - HEIGHT / 2;
  const bottom = camera.y + HEIGHT / 2;

  if (side === 0) {
    x = left + Math.random() * WIDTH;
    y = top - margin;
  } else if (side === 1) {
    x = right + margin;
    y = top + Math.random() * HEIGHT;
  } else if (side === 2) {
    x = left + Math.random() * WIDTH;
    y = bottom + margin;
  } else {
    x = left - margin;
    y = top + Math.random() * HEIGHT;
  }

  enemies.push({
    x,
    y,
    type: typeName,
    hp: type.hp * difficulty.enemyHp,
    maxHp: type.hp * difficulty.enemyHp,
    size: type.size,
    speed: type.speed,
    damage: type.damage * difficulty.enemyDamage,
    xpValue: type.xp,
    scoreValue: Math.round(type.score * difficulty.score),
    color: type.color,
    stroke: type.stroke,
    shape: type.shape,
    hitFlash: 0,
    isBoss,
    bornAt: elapsed,
    attackTimer: 0.5 + Math.random() * 1.4
  });

  if (isBoss) {
    levelMessage = "JEFE DETECTADO";
    levelPauseTimer = 0.85;
    screenShake = Math.max(screenShake, 14);
  }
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

function getWeaponStats() {
  const stats = {
    color: "#21f6ff",
    speed: player.bulletSpeed,
    radius: player.bulletSize,
    damage: player.bulletDamage,
    pierce: player.projectilePierce,
    life: 1.45,
    width: 4
  };

  if (player.weaponMode === "plasma") {
    stats.color = "#4dff88";
    stats.speed = Math.min(stats.speed, 500);
    stats.radius = Math.max(stats.radius, 10);
    stats.damage *= 1.85;
    stats.life = 1.65;
    stats.width = 7;
  } else if (player.weaponMode === "rail") {
    stats.color = "#b14cff";
    stats.speed = Math.max(stats.speed, 760);
    stats.radius = 4;
    stats.damage *= 1.25;
    stats.pierce += 2;
    stats.life = 0.95;
    stats.width = 3;
  }

  return stats;
}

function spawnBullet(angle, overrides = {}) {
  const stats = { ...getWeaponStats(), ...overrides };
  const vx = Math.cos(angle);
  const vy = Math.sin(angle);
  const originX = stats.originX ?? player.x;
  const originY = stats.originY ?? player.y;
  const isCrit = !stats.noCrit && Math.random() < player.critChance;

  bullets.push({
    x: originX + vx * 18,
    y: originY + vy * 18,
    prevX: originX,
    prevY: originY,
    radius: stats.radius,
    speed: stats.speed,
    vx,
    vy,
    damage: isCrit ? stats.damage * 3 : stats.damage,
    pierce: stats.pierce,
    life: stats.life,
    color: stats.color,
    trailWidth: stats.width,
    split: stats.split ?? player.splitShot,
    crit: isCrit
  });
}

function fireFanBullets(angle, count) {
  const spread = count === 1 ? 0 : Math.min(0.58, 0.16 * (count - 1));
  const startAngle = angle - spread / 2;

  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const bulletAngle = startAngle + spread * t;
    spawnBullet(bulletAngle);
  }

  if (player.sideShots) {
    spawnBullet(angle + Math.PI / 2, { damage: player.bulletDamage * 0.75, life: 0.75, split: false });
    spawnBullet(angle - Math.PI / 2, { damage: player.bulletDamage * 0.75, life: 0.75, split: false });
  }

  if (player.echoShot) {
    spawnBullet(angle + 0.08, {
      damage: player.bulletDamage * 0.55,
      radius: Math.max(3, player.bulletSize * 0.75),
      speed: player.bulletSpeed * 0.86,
      life: 1,
      color: "#e9f7ff",
      split: false,
      noCrit: true
    });
  }
}

function shootTowardCursor() {
  const aimX = mouse.inside ? mouse.worldX : player.x;
  const aimY = mouse.inside ? mouse.worldY : player.y - 1;
  const direction = normalize(aimX - player.x, aimY - player.y);
  const angle = Math.atan2(direction.y, direction.x);
  fireFanBullets(angle, player.bulletCount);
}

function gainXp(amount) {
  player.xp += amount * getDifficulty().xpGain * player.xpMultiplier;
  checkLevelUp();
}

function checkLevelUp() {
  if (upgradeSelectionActive || player.xp < player.xpToNext) return;

  player.xp -= player.xpToNext;
  player.level += 1;
  player.xpToNext = Math.floor(player.xpToNext * 1.35 + 5);
  openUpgradeSelection();
}

function openUpgradeSelection() {
  const pool = [...upgradePool];
  pendingUpgradeChoices = [];

  while (pendingUpgradeChoices.length < 3 && pool.length > 0) {
    const index = Math.floor(Math.random() * pool.length);
    pendingUpgradeChoices.push(pool.splice(index, 1)[0]);
  }

  upgradeSelectionActive = true;
  levelMessage = `NIVEL ${player.level}`;
  levelPauseTimer = 0;
}

function chooseUpgradeAt(x, y) {
  for (let i = 0; i < pendingUpgradeChoices.length; i++) {
    const rect = getUpgradeCardRect(i);
    if (x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) {
      applyUpgradeChoice(i);
      return;
    }
  }
}

function getUpgradeCardRect(index) {
  const totalWidth = pendingUpgradeChoices.length * UPGRADE_CARD_WIDTH + (pendingUpgradeChoices.length - 1) * 18;
  const startX = WIDTH / 2 - totalWidth / 2;
  return {
    x: startX + index * (UPGRADE_CARD_WIDTH + 18),
    y: HEIGHT / 2 - UPGRADE_CARD_HEIGHT / 2 + 28,
    width: UPGRADE_CARD_WIDTH,
    height: UPGRADE_CARD_HEIGHT
  };
}

function applyUpgradeChoice(index) {
  const choice = pendingUpgradeChoices[index];
  if (!choice) return;

  choice.apply();
  levelMessage = `${choice.title}`;
  levelPauseTimer = 0.45;
  pendingUpgradeChoices = [];
  upgradeSelectionActive = false;
  checkLevelUp();
}

function killEnemy(enemyIndex) {
  const enemy = enemies[enemyIndex];
  spawnExplosion(enemy.x, enemy.y, enemy.color, enemy.isBoss ? 34 : 10 + Math.floor(Math.random() * 6));
  spawnXpGem(enemy.x, enemy.y, enemy.xpValue);
  if (enemy.type === "splitter") {
    for (let i = 0; i < 2; i++) {
      const child = Math.random() < 0.5 ? "drone" : "basic";
      spawnEnemy(child);
      enemies[enemies.length - 1].x = enemy.x + (Math.random() - 0.5) * 60;
      enemies[enemies.length - 1].y = enemy.y + (Math.random() - 0.5) * 60;
    }
  }
  if (enemy.isBoss) {
    for (let i = 0; i < 8; i++) {
      spawnXpGem(enemy.x + (Math.random() - 0.5) * 120, enemy.y + (Math.random() - 0.5) * 120, 4);
    }
  }
  score += enemy.scoreValue;
  kills += 1;
  screenShake = Math.max(screenShake, enemy.isBoss ? 18 : enemy.type === "tank" ? 8 : 4);
  enemies.splice(enemyIndex, 1);
}

// Sistema de actualizacion: movimiento, disparos, oleadas, XP, colisiones y efectos.
function update(deltaTime) {
  if (gameState === "menu") {
    updateEffects(deltaTime);
    return;
  }

  if (gameOver) {
    updateEffects(deltaTime);
    return;
  }

  updateMouseWorld();

  if (upgradeSelectionActive) {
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
  player.hp = Math.min(player.maxHp, player.hp + player.regen * deltaTime);
  screenShake = Math.max(0, screenShake - deltaTime * 22);

  generateChunksAroundPlayer();
  updatePlayer(deltaTime);
  updateCamera(deltaTime);
  updateMouseWorld();
  updateShooting();
  updateSpawning();
  updateBullets(deltaTime);
  updateEnemyBullets(deltaTime);
  updateEnemies(deltaTime);
  updateGems(deltaTime);
  updateOrbitals(deltaTime);
  updateStructures(deltaTime);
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

  playerTrail.push({ x: player.x, y: player.y, size: player.size, life: 0.22, maxLife: 0.22 });
  if (playerTrail.length > 18) playerTrail.shift();
}

function updateCamera(deltaTime) {
  const follow = 1 - Math.pow(0.001, deltaTime);
  camera.x += (player.x - camera.x) * follow;
  camera.y += (player.y - camera.y) * follow;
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

  if (elapsed >= nextBossTime) {
    spawnEnemy(chooseBossType());
    nextBossTime += getDifficulty().bossInterval;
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

    const tooFar = distance(player, bullet) > 1350;
    if (bullet.life <= 0 || tooFar) bullets.splice(i, 1);
  }
}

function updateEnemyBullets(deltaTime) {
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const bullet = enemyBullets[i];
    bullet.prevX = bullet.x;
    bullet.prevY = bullet.y;
    bullet.x += bullet.vx * bullet.speed * deltaTime;
    bullet.y += bullet.vy * bullet.speed * deltaTime;
    bullet.life -= deltaTime;

    if (bullet.life <= 0 || distance(player, bullet) > 1250) {
      enemyBullets.splice(i, 1);
    }
  }
}

function updateEnemies(deltaTime) {
  const speedMultiplier = getEnemySpeedMultiplier();

  for (const enemy of enemies) {
    const direction = normalize(player.x - enemy.x, player.y - enemy.y);
    const d = distance(player, enemy);
    let moveScale = 1;

    if (enemy.type === "shooter" && d < 360) moveScale = -0.35;
    if (enemy.type === "bossStorm" && d < 280) moveScale = -0.25;
    if (enemy.type === "drone") {
      const strafe = Math.sin(elapsed * 5 + enemy.bornAt * 8) * 0.7;
      enemy.x += (-direction.y * strafe + direction.x) * enemy.speed * speedMultiplier * deltaTime;
      enemy.y += (direction.x * strafe + direction.y) * enemy.speed * speedMultiplier * deltaTime;
    } else {
      enemy.x += direction.x * enemy.speed * speedMultiplier * moveScale * deltaTime;
      enemy.y += direction.y * enemy.speed * speedMultiplier * moveScale * deltaTime;
    }

    enemy.hitFlash = Math.max(0, enemy.hitFlash - deltaTime);
    enemy.attackTimer -= deltaTime;

    if ((enemy.type === "shooter" || enemy.type === "bossStorm") && enemy.attackTimer <= 0 && d < 620) {
      fireEnemyShot(enemy, enemy.type === "bossStorm" ? 5 : 1);
      enemy.attackTimer = enemy.type === "bossStorm" ? 1.15 : 1.8;
    }

    if (enemy.type === "bossHive" && enemy.attackTimer <= 0) {
      for (let i = 0; i < 3; i++) {
        spawnEnemy(Math.random() < 0.5 ? "drone" : "basic");
        enemies[enemies.length - 1].x = enemy.x + (Math.random() - 0.5) * 150;
        enemies[enemies.length - 1].y = enemy.y + (Math.random() - 0.5) * 150;
      }
      enemy.attackTimer = 5.8;
    }
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    if (!enemies[i].isBoss && distance(player, enemies[i]) > ENEMY_DESPAWN_DISTANCE) {
      enemies.splice(i, 1);
    }
  }
}

function fireEnemyShot(enemy, count = 1) {
  const baseAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  const spread = count === 1 ? 0 : Math.PI * 0.55;

  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const angle = baseAngle - spread / 2 + spread * t;
    enemyBullets.push({
      x: enemy.x,
      y: enemy.y,
      prevX: enemy.x,
      prevY: enemy.y,
      vx: Math.cos(angle),
      vy: Math.sin(angle),
      speed: enemy.isBoss ? 235 : 190,
      radius: enemy.isBoss ? 8 : 6,
      damage: enemy.isBoss ? enemy.damage * 0.45 : enemy.damage * 0.65,
      life: 3,
      color: enemy.color
    });
  }
}

function updateGems(deltaTime) {
  for (let i = xpGems.length - 1; i >= 0; i--) {
    const gem = xpGems[i];
    const d = distance(player, gem);

    if (d < player.magnetRadius) {
      const direction = normalize(player.x - gem.x, player.y - gem.y);
      const pull = 260 + (1 - d / player.magnetRadius) * 620;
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

function updateStructures(deltaTime) {
  interactMessageTimer = Math.max(0, interactMessageTimer - deltaTime);

  for (const structure of structures) {
    structure.pulse += deltaTime * 3;
    structure.cooldown = Math.max(0, structure.cooldown - deltaTime);
  }
}

function updateOrbitals(deltaTime) {
  if (player.orbitals <= 0) return;

  player.orbitalTimer += deltaTime * (2.2 + player.orbitals * 0.14);

  for (const enemy of enemies) {
    for (let i = 0; i < player.orbitals; i++) {
      const angle = player.orbitalTimer + (i / player.orbitals) * Math.PI * 2;
      const orb = {
        x: player.x + Math.cos(angle) * 58,
        y: player.y + Math.sin(angle) * 58
      };

      if (distance(orb, enemy) < 15 + enemy.size * 0.55) {
        enemy.hp -= player.orbitalDamage * deltaTime * 2.4;
        enemy.hitFlash = 0.05;
        if (Math.random() < 0.08) addDamageText(enemy.x, enemy.y - enemy.size * 0.5, "zap", "#4dff88");
      }
    }
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    if (enemies[i].hp <= 0) killEnemy(i);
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
    let bulletRemoved = false;

    for (let j = enemies.length - 1; j >= 0; j--) {
      const enemy = enemies[j];
      if (distance(bullet, enemy) < bullet.radius + enemy.size * 0.55) {
        enemy.hp -= bullet.damage;
        enemy.hitFlash = 0.08;
        addDamageText(enemy.x, enemy.y - enemy.size * 0.5, Math.ceil(bullet.damage), bullet.color);

        if (bullet.split) {
          const baseAngle = Math.atan2(bullet.vy, bullet.vx);
          spawnBullet(baseAngle + Math.PI / 2, {
            damage: bullet.damage * 0.35,
            radius: Math.max(3, bullet.radius * 0.55),
            speed: bullet.speed * 0.72,
            life: 0.45,
          color: "#e9f7ff",
          pierce: 0,
          split: false,
          originX: bullet.x,
          originY: bullet.y
        });
        spawnBullet(baseAngle - Math.PI / 2, {
          damage: bullet.damage * 0.35,
            radius: Math.max(3, bullet.radius * 0.55),
            speed: bullet.speed * 0.72,
            life: 0.45,
          color: "#e9f7ff",
          pierce: 0,
          split: false,
          originX: bullet.x,
          originY: bullet.y
        });
        }

        if (player.impactPulse || bullet.crit) {
          spawnExplosion(bullet.x, bullet.y, bullet.crit ? "#ffe45e" : bullet.color, bullet.crit ? 10 : 5);
          for (const nearby of enemies) {
            if (nearby !== enemy && distance(bullet, nearby) < (bullet.crit ? 96 : 64)) {
              nearby.hp -= bullet.damage * (bullet.crit ? 0.55 : 0.22);
              nearby.hitFlash = 0.08;
            }
          }
        }

        if (bullet.pierce > 0) {
          bullet.pierce -= 1;
        } else {
          bullets.splice(i, 1);
          bulletRemoved = true;
        }

        if (enemy.hp <= 0) killEnemy(j);
        break;
      }
    }

    if (bulletRemoved) continue;
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    if (distance(player, enemy) < player.size * 0.55 + enemy.size * 0.55 && player.invulnTimer <= 0) {
      player.hp -= enemy.damage;
      player.invulnTimer = 0.55;
      screenShake = Math.max(screenShake, 10);
      spawnExplosion(player.x, player.y, "#3678ff", 8);
      if (player.knockback > 0) {
        const direction = normalize(enemy.x - player.x, enemy.y - player.y);
        enemy.x += direction.x * player.knockback;
        enemy.y += direction.y * player.knockback;
      }
      enemies.splice(i, 1);

      if (player.hp <= 0) {
        player.hp = 0;
        gameOver = true;
        gameState = "gameOver";
      }
    }
  }

  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const bullet = enemyBullets[i];
    if (distance(player, bullet) < player.size * 0.55 + bullet.radius && player.invulnTimer <= 0) {
      player.hp -= bullet.damage;
      player.invulnTimer = 0.42;
      screenShake = Math.max(screenShake, 8);
      spawnExplosion(player.x, player.y, "#3678ff", 6);
      enemyBullets.splice(i, 1);

      if (player.hp <= 0) {
        player.hp = 0;
        gameOver = true;
        gameState = "gameOver";
      }
    }
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    if (enemies[i].hp <= 0) killEnemy(i);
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
  } else if (enemy.shape === "circle") {
    ctx.beginPath();
    ctx.arc(0, 0, enemy.size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (enemy.shape === "hex") {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const x = Math.cos(angle) * enemy.size * 0.58;
      const y = Math.sin(angle) * enemy.size * 0.58;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (enemy.shape === "cross") {
    const s = enemy.size / 2;
    ctx.fillRect(-s * 0.28, -s, s * 0.56, enemy.size);
    ctx.fillRect(-s, -s * 0.28, enemy.size, s * 0.56);
    ctx.strokeRect(-s * 0.28, -s, s * 0.56, enemy.size);
    ctx.strokeRect(-s, -s * 0.28, enemy.size, s * 0.56);
  } else if (enemy.shape === "boss") {
    ctx.rotate(performance.now() / 900);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const radius = i % 2 === 0 ? enemy.size * 0.68 : enemy.size * 0.44;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-enemy.size / 2, -enemy.size / 2, enemy.size, enemy.size);
    ctx.strokeRect(-enemy.size / 2, -enemy.size / 2, enemy.size, enemy.size);
  }

  ctx.restore();

  if (enemy.maxHp > 1 && enemy.hp > 0) {
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(3, 6, 14, 0.8)";
    ctx.fillRect(enemy.x - enemy.size / 2, enemy.y - enemy.size / 2 - 12, enemy.size, 5);
    ctx.fillStyle = enemy.isBoss ? "#ffe45e" : "#21f6ff";
    ctx.fillRect(enemy.x - enemy.size / 2, enemy.y - enemy.size / 2 - 12, enemy.size * clamp(enemy.hp / enemy.maxHp, 0, 1), 5);
    ctx.restore();
  }
}

function drawBullet(bullet) {
  ctx.save();
  ctx.strokeStyle = bullet.color === "#21f6ff" ? "rgba(33, 246, 255, 0.45)" : bullet.color;
  ctx.globalAlpha = 0.58;
  ctx.lineWidth = bullet.trailWidth;
  ctx.shadowColor = bullet.color;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(bullet.prevX, bullet.prevY);
  ctx.lineTo(bullet.x, bullet.y);
  ctx.stroke();
  ctx.restore();

  drawNeonCircle(bullet.x, bullet.y, bullet.radius, bullet.color, 16, 1);
}

function drawEnemyBullet(bullet) {
  ctx.save();
  ctx.globalAlpha = 0.62;
  ctx.strokeStyle = bullet.color;
  ctx.lineWidth = 3;
  ctx.shadowColor = bullet.color;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(bullet.prevX, bullet.prevY);
  ctx.lineTo(bullet.x, bullet.y);
  ctx.stroke();
  ctx.restore();

  drawNeonCircle(bullet.x, bullet.y, bullet.radius, bullet.color, 14, 0.95);
}

function drawXpGem(gem) {
  const pulse = Math.sin(gem.pulse) * 1.5;
  drawNeonCircle(gem.x, gem.y, gem.radius + pulse, "#4dff88", 18, 0.95);
  drawNeonCircle(gem.x, gem.y, 2.5, "#e5ffef", 8, 1);
}

function drawDecorations() {
  for (const decor of decorations) {
    if (distance(camera, decor) > 720) continue;

    ctx.save();
    ctx.translate(decor.x, decor.y);
    ctx.rotate(decor.rotation);
    ctx.globalAlpha = 0.34;
    ctx.shadowColor = decor.color;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = decor.color;
    ctx.fillStyle = decor.color;
    ctx.lineWidth = 1.5;

    if (decor.type === "spire") {
      ctx.beginPath();
      ctx.moveTo(0, -decor.size);
      ctx.lineTo(decor.size * 0.45, decor.size * 0.6);
      ctx.lineTo(-decor.size * 0.45, decor.size * 0.6);
      ctx.closePath();
      ctx.stroke();
    } else if (decor.type === "cable") {
      ctx.beginPath();
      ctx.moveTo(-decor.size, 0);
      ctx.bezierCurveTo(-decor.size * 0.25, -decor.size, decor.size * 0.25, decor.size, decor.size, 0);
      ctx.stroke();
    } else {
      ctx.strokeRect(-decor.size / 2, -decor.size / 2, decor.size, decor.size * 0.55);
    }

    ctx.restore();
  }
}

function drawStructures() {
  const nearest = getNearestStructure();

  for (const structure of structures) {
    if (distance(camera, structure) > 760) continue;
    const disabled = structure.used && structure.type !== "pylon";
    const pulse = Math.sin(structure.pulse) * 4;
    const color = getStructureColor(structure);

    ctx.save();
    ctx.translate(structure.x, structure.y);
    ctx.globalAlpha = disabled ? 0.34 : 1;
    ctx.shadowColor = color;
    ctx.shadowBlur = disabled ? 4 : 20;
    ctx.strokeStyle = color;
    ctx.fillStyle = "rgba(9, 15, 31, 0.78)";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(0, 0, 30 + pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillRect(-23, -23, 46, 46);
    ctx.strokeRect(-23, -23, 46, 46);

    ctx.fillStyle = color;
    ctx.font = "800 11px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(getStructureLabel(structure), 0, 4);

    if (structure === nearest && !disabled) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(233, 247, 255, 0.92)";
      ctx.font = "800 12px Inter, system-ui, sans-serif";
      ctx.fillText("E", 0, -42);
    }

    ctx.restore();
  }
}

function getStructureColor(structure) {
  if (structure.type === "shrine") return "#4dff88";
  if (structure.type === "medbay") return "#21f6ff";
  if (structure.type === "forge") return "#ff8a1d";
  if (structure.type === "vault") return "#ffe45e";
  return structure.cooldown > 0 ? "#8aa4b8" : "#b14cff";
}

function getStructureLabel(structure) {
  if (structure.type === "shrine") return "XP";
  if (structure.type === "medbay") return "HP";
  if (structure.type === "forge") return "DMG";
  if (structure.type === "vault") return "BOX";
  return "PWR";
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

  const aim = normalize(mouse.worldX - player.x, mouse.worldY - player.y);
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

  drawOrbitals();
}

function drawOrbitals() {
  if (player.orbitals <= 0) return;

  for (let i = 0; i < player.orbitals; i++) {
    const angle = player.orbitalTimer + (i / player.orbitals) * Math.PI * 2;
    drawNeonCircle(
      player.x + Math.cos(angle) * 58,
      player.y + Math.sin(angle) * 58,
      11,
      "#4dff88",
      18,
      0.95
    );
  }
}

function drawWorldGrid() {
  ctx.save();
  ctx.fillStyle = "#070b16";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const grid = 64;
  const offsetX = ((-camera.x + WIDTH / 2) % grid + grid) % grid;
  const offsetY = ((-camera.y + HEIGHT / 2) % grid + grid) % grid;

  ctx.strokeStyle = "rgba(33, 246, 255, 0.065)";
  ctx.lineWidth = 1;
  ctx.beginPath();

  for (let x = offsetX; x <= WIDTH; x += grid) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
  }

  for (let y = offsetY; y <= HEIGHT; y += grid) {
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
  }

  ctx.stroke();

  ctx.fillStyle = "rgba(177, 76, 255, 0.045)";
  for (let i = 0; i < 18; i++) {
    const wx = Math.floor((camera.x + i * 431) / 240) * 240 - camera.x + WIDTH / 2 + ((i * 83) % 240);
    const wy = Math.floor((camera.y + i * 283) / 240) * 240 - camera.y + HEIGHT / 2 + ((i * 127) % 240);
    ctx.fillRect(wx, wy, 4, 4);
  }

  ctx.restore();
}

function drawHud() {
  if (gameState === "menu") return;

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
  ctx.fillText(getDifficulty().name.toUpperCase(), WIDTH - 22, 96);
  ctx.restore();

  drawInteractHud();
}

function drawInteractHud() {
  const nearest = getNearestStructure();

  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "800 13px Inter, system-ui, sans-serif";

  if (nearest && !(nearest.used && nearest.type !== "pylon")) {
    const text = `E  ${getStructureAction(nearest)}`;
    ctx.fillStyle = "rgba(3, 6, 14, 0.78)";
    ctx.fillRect(WIDTH / 2 - 130, HEIGHT - 58, 260, 30);
    ctx.strokeStyle = getStructureColor(nearest);
    ctx.strokeRect(WIDTH / 2 - 130, HEIGHT - 58, 260, 30);
    ctx.fillStyle = "#e9f7ff";
    ctx.fillText(text, WIDTH / 2, HEIGHT - 38);
  }

  if (interactMessageTimer > 0) {
    ctx.fillStyle = "#4dff88";
    ctx.shadowColor = "#4dff88";
    ctx.shadowBlur = 12;
    ctx.fillText(interactMessage, WIDTH / 2, HEIGHT - 86);
  }

  ctx.restore();
}

function getStructureAction(structure) {
  if (structure.type === "shrine") return "absorber santuario";
  if (structure.type === "medbay") return "usar medbay";
  if (structure.type === "forge") return "mejorar arma";
  if (structure.type === "vault") return "abrir boveda";
  return structure.cooldown > 0 ? `recargando ${Math.ceil(structure.cooldown)}s` : "activar pilon";
}

function drawLevelOverlay() {
  if (upgradeSelectionActive) {
    drawUpgradeSelection();
    return;
  }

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

function drawUpgradeSelection() {
  ctx.save();
  ctx.fillStyle = "rgba(3, 6, 14, 0.78)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.textAlign = "center";
  ctx.fillStyle = "#4dff88";
  ctx.shadowColor = "#4dff88";
  ctx.shadowBlur = 18;
  ctx.font = "800 34px Inter, system-ui, sans-serif";
  ctx.fillText(`NIVEL ${player.level}`, WIDTH / 2, HEIGHT / 2 - 136);

  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(233, 247, 255, 0.78)";
  ctx.font = "600 14px Inter, system-ui, sans-serif";
  ctx.fillText("Elige una mejora para continuar", WIDTH / 2, HEIGHT / 2 - 106);

  for (let i = 0; i < pendingUpgradeChoices.length; i++) {
    const choice = pendingUpgradeChoices[i];
    const rect = getUpgradeCardRect(i);

    ctx.shadowColor = i === 0 ? "#21f6ff" : "#b14cff";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "rgba(9, 15, 31, 0.94)";
    ctx.strokeStyle = i === 0 ? "#21f6ff" : i === 1 ? "#4dff88" : "#b14cff";
    ctx.lineWidth = 2;
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#e9f7ff";
    ctx.font = "800 18px Inter, system-ui, sans-serif";
    ctx.fillText(choice.title, rect.x + rect.width / 2, rect.y + 38);

    ctx.fillStyle = "#4dff88";
    ctx.font = "800 13px Inter, system-ui, sans-serif";
    ctx.fillText(choice.subtitle, rect.x + rect.width / 2, rect.y + 66);

    ctx.fillStyle = "rgba(233, 247, 255, 0.72)";
    ctx.font = "600 12px Inter, system-ui, sans-serif";
    wrapText(choice.detail, rect.x + 22, rect.y + 98, rect.width - 44, 18);

    ctx.fillStyle = "rgba(33, 246, 255, 0.14)";
    ctx.fillRect(rect.x + 42, rect.y + rect.height - 44, rect.width - 84, 26);
    ctx.strokeStyle = "rgba(33, 246, 255, 0.6)";
    ctx.strokeRect(rect.x + 42, rect.y + rect.height - 44, rect.width - 84, 26);
    ctx.fillStyle = "#e9f7ff";
    ctx.font = "800 12px Inter, system-ui, sans-serif";
    ctx.fillText("ELEGIR", rect.x + rect.width / 2, rect.y + rect.height - 26);
  }

  ctx.restore();
}

function wrapText(text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x + maxWidth / 2, y);
      line = word;
      y += lineHeight;
    } else {
      line = testLine;
    }
  }

  ctx.fillText(line, x + maxWidth / 2, y);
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

function drawStartMenu() {
  if (gameState !== "menu") return;

  ctx.save();
  ctx.fillStyle = "rgba(3, 6, 14, 0.72)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.textAlign = "center";
  ctx.fillStyle = "#e9f7ff";
  ctx.shadowColor = "#21f6ff";
  ctx.shadowBlur = 22;
  ctx.font = "800 48px Inter, system-ui, sans-serif";
  ctx.fillText("NEON BULLET HELL", WIDTH / 2, 118);

  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(233, 247, 255, 0.78)";
  ctx.font = "600 15px Inter, system-ui, sans-serif";
  ctx.fillText("Elige dificultad. WASD para moverte, cursor para apuntar, E para activar estructuras.", WIDTH / 2, 154);

  const keys = Object.keys(difficulties);
  for (let i = 0; i < keys.length; i++) {
    const difficulty = difficulties[keys[i]];
    const rect = getDifficultyRect(i);
    const accent = i === 0 ? "#4dff88" : i === 1 ? "#21f6ff" : i === 2 ? "#ff8a1d" : "#ff2d55";

    ctx.shadowColor = accent;
    ctx.shadowBlur = 16;
    ctx.fillStyle = "rgba(9, 15, 31, 0.92)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#e9f7ff";
    ctx.font = "800 17px Inter, system-ui, sans-serif";
    ctx.fillText(difficulty.name, rect.x + rect.width / 2, rect.y + 34);

    ctx.fillStyle = accent;
    ctx.font = "800 12px Inter, system-ui, sans-serif";
    ctx.fillText(difficulty.subtitle, rect.x + rect.width / 2, rect.y + 58);

    ctx.fillStyle = "rgba(233, 247, 255, 0.68)";
    ctx.font = "600 11px Inter, system-ui, sans-serif";
    ctx.fillText(`HP ${difficulty.playerHp}`, rect.x + rect.width / 2, rect.y + 86);
    ctx.fillText(`SPAWN x${difficulty.spawn}`, rect.x + rect.width / 2, rect.y + 106);
    ctx.fillText(`ENEMIGOS x${difficulty.enemyHp}`, rect.x + rect.width / 2, rect.y + 126);
  }

  ctx.restore();
}

// Sistema de renderizado: limpia el canvas y dibuja entidades, UI y overlays.
function render() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  drawWorldGrid();

  ctx.save();
  if (screenShake > 0) {
    ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
  }

  ctx.translate(WIDTH / 2 - camera.x, HEIGHT / 2 - camera.y);

  drawDecorations();
  drawStructures();
  for (const gem of xpGems) drawXpGem(gem);
  for (const bullet of bullets) drawBullet(bullet);
  for (const bullet of enemyBullets) drawEnemyBullet(bullet);
  for (const enemy of enemies) drawEnemy(enemy);
  drawParticles();
  drawPlayer();
  drawDamageTexts();
  ctx.restore();

  drawHud();
  drawLevelOverlay();
  drawGameOver();
  drawStartMenu();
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
