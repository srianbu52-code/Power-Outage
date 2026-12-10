(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const gameShell = canvas.closest(".game-shell");
  const hudScreen = document.getElementById("hud-screen");
  const hudTop = hudScreen.querySelector(".hud-top");
  const hudBottom = hudScreen.querySelector(".hud-bottom");
  const lightCanvas = document.createElement("canvas");
  lightCanvas.width = canvas.width;
  lightCanvas.height = canvas.height;
  const lightCtx = lightCanvas.getContext("2d");
  const $ = (id) => document.getElementById(id);
  const screens = Array.from(document.querySelectorAll(".screen"));
  const WORLD = { width: 1600, height: 1000 };
  const PLAYER_RADIUS = 13;
  const GENERATOR_INTERACT_RADIUS = 75;
  const PLAYER_SPEED = 205;
  const PLAYER_ACCELERATION = 1500;
  const PLAYER_DECELERATION = 1800;
  const UNDERGROUND_MAP_CELL = 80;
  const UNDERGROUND_MAP_COLUMNS = 20;
  const UNDERGROUND_MAP_ROWS = 13;
  const LEVELS = [
    { name: "First Spark", zone: "RESEARCH WING", objective: "Repair the main generator and reach the exit", generators: 1, darknessRate: 0.12, enemies: 0, palette: ["#17263a", "#24364b", "#ffc85e"], tutorial: true, description: "A quiet first shift. Learn the basics and bring one generator online." },
    { name: "The Dark Corridor", zone: "NORTH PASSAGE", objective: "Restore 2 corridor generators", generators: 2, darknessRate: 0.16, enemies: 1, palette: ["#182535", "#263447", "#78c5ff"], description: "Long sightlines and your first shadow in the halls." },
    { name: "Electric Trouble", zone: "ELECTRICAL MAINTENANCE FACILITY", objective: "Find the first damaged cable", generators: 1, darknessRate: 0.18, enemies: 0, palette: ["#111e29", "#263642", "#42d9ff"], description: "A distribution fault has cut power to the main control room." },
    { name: "Shadows Awake", zone: "SECURITY RESEARCH WING", objective: "Explore the security wing and restore 3 generators", generators: 3, darknessRate: 0.22, enemies: 3, palette: ["#10182b", "#202944", "#75aaff"], description: "The security systems have detected movement in the dark." },
    { name: "The Flooded Station", zone: "FLOODED POWER STATION", objective: "Find the first water pump", generators: 3, darknessRate: 0.25, enemies: 2, palette: ["#0b2637", "#174456", "#45d9dc"], description: "Drain two flooded basins, isolate submerged panels, and restore the emergency grid." },
    { name: "Emergency Mode", zone: "EMERGENCY POWER FACILITY", objective: "Prime the emergency control sequence", generators: 1, darknessRate: 0.28, enemies: 3, palette: ["#241b28", "#3b2930", "#ff755e"], description: "Restore the emergency systems before the backup network collapses." },
    { name: "Lost Underground", zone: "UNDERGROUND RESEARCH FACILITY", objective: "Find the first navigation terminal", generators: 1, darknessRate: 0.3, enemies: 3, palette: ["#101b31", "#202944", "#59d9d4"], description: "Explore the collapsed tunnels, uncover the main generator route, and reconnect the underground grid." },
    { name: "Lightning Storm", zone: "EXTERNAL GRID", objective: "Enter the storm-damaged facility", generators: 3, darknessRate: 0.34, enemies: 4, palette: ["#101b31", "#273956", "#75e3ff"], description: "A violent electrical storm has severed the external grid." },
    { name: "Last Power Source", zone: "CENTRAL POWER DIVISION", objective: "Restore four power sections", generators: 4, darknessRate: 0.42, enemies: 5, palette: ["#10182b", "#242341", "#56e6ff"], description: "The central power network is failing. Restore four sections and stabilize the last energy source." },
    { name: "Final Restoration", zone: "POWER CORE", objective: "Activate the reactor control terminals", generators: 5, darknessRate: 0.45, enemies: 1, palette: ["#11152e", "#29264b", "#6ce9ff"], description: "One final shift. Bring the entire station back to life." }
  ];
  const tutorialObjectives = [
    "STEP 1/7 · Move using WASD or the arrow keys",
    "STEP 2/7 · Press F to switch your flashlight off, then on",
    "STEP 3/7 · Collect one glowing battery pack",
    "STEP 4/7 · Approach the main generator",
    "STEP 5/7 · Press E beside the generator",
    "STEP 6/7 · Match the two-terminal repair pulse",
    "STEP 7/7 · Reach the unlocked emergency exit"
  ];
  const electricObjectives = [
    "Find the first damaged cable",
    "Collect a spare fuse",
    "Repair the second electrical panel",
    "Restore the main generator",
    "Activate the final control switch",
    "Reach the exit",
    "Electrical network restored · mission complete"
  ];
  const saved = readProgress();
  const settings = readSettings();
  const game = {
    state: "menu", levelIndex: 0, player: null, generators: [], items: [], doors: [], enemies: [], particles: [],
    world: WORLD, obstacles: [], walls: [], furniture: [], stationLights: [], corridorLights: [], emergencyZones: [], hazard: null, electricalStations: [], electricalSwitches: [], electricalHazards: [], electricalStep: 0, spareFuse: false, distributionOnline: false, securityLights: [], hidingSpots: [], distantShadows: [], escapeActive: false, escapeDeadline: 0, escapePressure: false, disturbance: null, damageRecovery: 0, enemyWarningCooldown: 0, enemyWarning: Infinity, lastFootstep: 0, navigation: null,         waterZones: [], waterPumps: [], waterCurrents: [], waterHazards: [], waterGates: [], waterStep: 0, emergencyPanels: [], emergencySwitches: [], emergencyDoors: [], emergencyMachines: [], emergencyConveyors: [], emergencyPower: 100, emergencyStep: 0, emergencyPanelStep: 0, emergencyEntered: false, emergencyStabilized: false, emergencyBlackout: false, undergroundTerminals: [], undergroundTerminalCount: 0, undergroundRouteRevealed: false, undergroundExplored: null, undergroundMapBlocked: null, undergroundNodes: [], undergroundPuzzleSequence: [2, 0, 3, 1], undergroundPuzzleStep: 0, undergroundRoutingComplete: false, undergroundMovables: [], undergroundKeycardsFound: 0, undergroundStep: 0, undergroundEntered: false, undergroundGeneratorRestored: false, undergroundPowerSwitch: null, undergroundPowerOnline: false, stormBreakers: [], stormControlPanel: null, stormSequence: [2, 0, 1], stormSequenceStep: 0, stormSequenceArmed: false, stormSequenceComplete: false, stormStabilized: false,     stormStep: 0, stormEntered: false, stormBatteryPacks: 0, stormHazards: [], stormHazardIndex: 0, stormHazardPhase: "idle", stormHazardTimer: 12, stormRain: [], stormIntensity: .42, stormTarget: .6, stormTargetAt: 0, stormFlash: 0, stormStrike: null, stormBolt: [], stormNextStrike: 0, stormOutageUntil: 0, stormOutageActive: false, stormOutageCount: 0, stormShelters: [], stormEnemyShelters: [],
    coreStability: 100, coreSwitches: [], coreControl: null, coreNodes: [], coreNodeSequence: [2, 0, 3, 1], coreNodeStep: 0, coreRoutingArmed: false, coreRoutingComplete: false, coreStabilized: false, coreFailure: null, coreFailureTimer: 34, coreFailuresHandled: 0, coreStep: 0, decor: [], exit: null,
    keys: Object.create(null), camera: { x: 0, y: 0 }, time: 0,
    flashlight: null, repair: null, darkness: 12, battery: 100, lowBatteryWarned: false, stationPower: 0, stationPowerTarget: 0,
    health: 100, lowHealthWarned: false, kits: 0, inventory: { batteries: 0, energyCells: 0, keycards: 0, supplies: 0 }, score: 0, restored: 0, bonusSummary: null, lastDamage: 0, lastMovementSound: 0, darknessWarningCooldown: 0,
    toastTimeout: null, scoreTimeout: null, tutorialStep: 0, tutorialMoved: 0, tutorialFlashlightToggledOff: false, lastFrame: 0, shake: 0, levelStartScore: 0
  };
  let audioContext = null;
  let musicBus = null;
  let effectsBus = null;
  let musicTimer = null;
  let musicStep = 0;
  let musicScene = null;
  let desiredMusicScene = null;
  let audioUnlocked = false;
  let settingsReturnScreen = "menu-screen";
  let blockedMoveFeedback = 0;
  let blockedMoveAngle = 0;

  function readProgress() {
    try {
      const value = JSON.parse(localStorage.getItem("powerOutageProgress") || "{}");
      const unlocked = Math.max(0, Math.min(9, Number(value.unlocked) || 0));
      const readArray = (key, maximum) => Array.from({ length: LEVELS.length }, (_, index) => {
        const entry = Number(Array.isArray(value[key]) ? value[key][index] : 0);
        return Number.isFinite(entry) ? clamp(Math.floor(entry), 0, maximum) : 0;
      });
      return {
        unlocked,
        completed: Math.max(unlocked, Math.min(10, Number(value.completed) || unlocked)),
        best: Math.max(0, Number(value.best) || 0),
        levelScores: readArray("levelScores", Number.MAX_SAFE_INTEGER),
        levelStars: readArray("levelStars", 3),
        levelBonusItems: readArray("levelBonusItems", 99)
      };
    } catch (error) {
      console.warn("Progress could not be loaded.", error);
      return {
        unlocked: 0, completed: 0, best: 0,
        levelScores: Array(LEVELS.length).fill(0),
        levelStars: Array(LEVELS.length).fill(0),
        levelBonusItems: Array(LEVELS.length).fill(0)
      };
    }
  }
  function invalidateNavigation() {
    game.navigation = null;
    game.enemies.forEach((enemy) => { enemy.path = null; enemy.nextPathAt = 0; });
  }
  function readSettings() {
    try {
      const value = JSON.parse(localStorage.getItem("powerOutageSettings") || "{}");
      return {
        shake: typeof value.shake === "boolean" ? value.shake : true,
        musicOn: typeof value.musicOn === "boolean" ? value.musicOn : true,
        soundEffectsOn: typeof value.soundEffectsOn === "boolean"
          ? value.soundEffectsOn
          : typeof value.audio === "boolean" ? value.audio : true,
        musicVolume: clamp(Number.isFinite(Number(value.musicVolume)) ? Number(value.musicVolume) : .24, 0, 1),
        soundEffectsVolume: clamp(Number.isFinite(Number(value.soundEffectsVolume)) ? Number(value.soundEffectsVolume) : .55, 0, 1)
      };
    } catch (error) {
      console.warn("Settings could not be loaded.", error);
      return { shake: true, musicOn: true, soundEffectsOn: true, musicVolume: .24, soundEffectsVolume: .55 };
    }
  }
  function saveProgress() {
    try { localStorage.setItem("powerOutageProgress", JSON.stringify(saved)); }
    catch (error) { showToast("Progress could not be saved on this device."); console.warn(error); }
  }
  function saveSettings() {
    try { localStorage.setItem("powerOutageSettings", JSON.stringify(settings)); }
    catch (error) { showToast("Settings could not be saved."); console.warn(error); }
  }

  function showScreen(id) {
    screens.forEach((screen) => screen.classList.toggle("active", screen.id === id));
    updateGameplayViewport();
    desiredMusicScene = id === "settings-screen"
      ? settingsReturnScreen === "pause-screen" ? "gameplay" : "menu"
      : ["menu-screen", "how-screen", "levels-screen"].includes(id)
      ? "menu"
      : ["hud-screen", "inventory-screen", "repair-screen", "pause-screen"].includes(id) ? "gameplay" : null;
    syncMusic();
  }
  function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(game.toastTimeout);
    game.toastTimeout = setTimeout(() => toast.classList.remove("show"), 2300);
  }
  function formatTime(seconds) {
    const value = Math.floor(seconds);
    return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
  }
  function formattedScore(value) { return String(Math.max(0, Math.floor(value))).padStart(6, "0"); }
  function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(bounds.width));
    const height = Math.max(1, Math.round(bounds.height));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      lightCanvas.width = width;
      lightCanvas.height = height;
    }
  }
  function updateGameplayViewport() {
    const gameplayActive = hudScreen.classList.contains("active");
    gameShell.classList.toggle("gameplay-active", gameplayActive);
    gameShell.style.setProperty("--hud-top-reserve", `${gameplayActive ? Math.ceil(hudTop.getBoundingClientRect().height + 8) : 0}px`);
    gameShell.style.setProperty("--hud-bottom-reserve", `${gameplayActive ? Math.ceil(hudBottom.getBoundingClientRect().height + 8) : 0}px`);
    resizeCanvas();
  }
  function buildLevelButtons() {
    const grid = $("level-grid");
    grid.replaceChildren();
    const totalStars = saved.levelStars.reduce((sum, stars) => sum + stars, 0);
    LEVELS.forEach((level, index) => {
      const button = document.createElement("button");
      const unlocked = index <= saved.unlocked;
      const completed = index < saved.completed;
      const stars = saved.levelStars[index];
      button.className = `level-card${unlocked ? " unlocked" : " locked"}${completed ? " complete" : ""}`;
      button.disabled = !unlocked;
      button.type = "button";
      button.dataset.level = String(index);
      const status = completed ? "✓ COMPLETE" : unlocked ? "↗ OPEN" : "🔒 LOCKED";
      button.setAttribute("aria-label", `Level ${index + 1}: ${level.name}. ${completed ? "Completed" : unlocked ? "Unlocked" : "Locked"}. ${level.description}`);
      const number = document.createElement("span");
      number.className = "level-num";
      number.textContent = `SECTOR ${String(index + 1).padStart(2, "0")}`;
      const state = document.createElement("span");
      state.className = "level-status";
      state.textContent = status;
      const name = document.createElement("span");
      name.className = "level-name";
      name.textContent = level.name;
      const description = document.createElement("span");
      description.className = "level-description";
      description.textContent = level.description;
      const rating = document.createElement("span");
      rating.className = "level-stars";
      rating.setAttribute("aria-label", `${stars} of 3 stars earned`);
      rating.textContent = `${"★".repeat(stars)}${"☆".repeat(3 - stars)}`;
      button.append(number, state, name, description, rating);
      grid.appendChild(button);
    });
    $("progress-completed").textContent = `${saved.completed}/10`;
    $("progress-stars").textContent = `${totalStars}/30`;
  }

  function ensureAudioGraph() {
    if (audioContext) return true;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return false;
    try {
      audioContext = new AudioContextConstructor();
      musicBus = audioContext.createGain();
      effectsBus = audioContext.createGain();
      musicBus.connect(audioContext.destination);
      effectsBus.connect(audioContext.destination);
      applyAudioVolumes();
      return true;
    } catch (error) {
      console.warn("Web Audio could not be initialized.", error);
      audioContext = null;
      musicBus = null;
      effectsBus = null;
      return false;
    }
  }
  function applyAudioVolumes() {
    if (!audioContext || !musicBus || !effectsBus) return;
    const now = audioContext.currentTime;
    musicBus.gain.setTargetAtTime(settings.musicOn ? settings.musicVolume : 0, now, .035);
    effectsBus.gain.setTargetAtTime(settings.soundEffectsOn ? settings.soundEffectsVolume : 0, now, .025);
  }
  function unlockAudio() {
    if (!ensureAudioGraph()) return;
    audioUnlocked = true;
    if (audioContext.state === "suspended") {
      audioContext.resume().then(syncMusic).catch((error) => console.warn("Audio could not be resumed.", error));
    } else syncMusic();
  }
  function playTone(frequency, duration, type, bus, volume = .1, attack = .012) {
    if (!audioContext || !bus || audioContext.state !== "running") return;
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    envelope.gain.setValueAtTime(.0001, now);
    envelope.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), now + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(bus);
    oscillator.start(now);
    oscillator.stop(now + duration + .02);
  }
  function stopMusic() {
    if (musicTimer !== null) clearTimeout(musicTimer);
    musicTimer = null;
    musicScene = null;
  }
  function syncMusic() {
    applyAudioVolumes();
    const nextScene = audioUnlocked && settings.musicOn && settings.musicVolume > 0 ? desiredMusicScene : null;
    if (nextScene === musicScene) return;
    stopMusic();
    if (!nextScene || !audioContext || audioContext.state !== "running") return;
    musicScene = nextScene;
    musicStep = 0;
    const menuNotes = [220, 261.63, 329.63, 392, 329.63, 293.66, 261.63, 349.23];
    const gameNotes = [146.83, 174.61, 220, 196, 146.83, 164.81, 220, 174.61];
    const scheduleBeat = () => {
      if (musicScene !== nextScene || !settings.musicOn || !audioContext || audioContext.state !== "running") return;
      const notes = nextScene === "menu" ? menuNotes : gameNotes;
      const note = notes[musicStep % notes.length];
      playTone(note, .42, "triangle", musicBus, .13);
      playTone(note * 1.5, .82, "sine", musicBus, .035, .08);
      if (musicStep % 4 === 0) playTone(note / 2, 1.35, "sine", musicBus, .075, .08);
      musicStep++;
      musicTimer = setTimeout(scheduleBeat, nextScene === "menu" ? 520 : 430);
    };
    scheduleBeat();
  }
  function activateAudioHook(frequency = 440, duration = .12, type = "sine") {
    if (!settings.soundEffectsOn || !audioUnlocked || !ensureAudioGraph()) return;
    playTone(frequency, duration, type, effectsBus, .13);
  }
  function playOutcomeSound(won) {
    if (!settings.soundEffectsOn || !audioUnlocked || !ensureAudioGraph()) return;
    const notes = won ? [523.25, 659.25, 783.99] : [220, 164.81, 110];
    notes.forEach((note, index) => {
      setTimeout(() => playTone(note, won ? .32 : .42, won ? "triangle" : "sawtooth", effectsBus, .22, .025), index * 115);
    });
  }

  function startLevel(index) {
    if (index < 0 || index >= LEVELS.length || index > saved.unlocked) return;
    game.levelIndex = index;
    const level = LEVELS[index];
    game.state = "playing";
    game.time = 0; game.darkness = 12; game.battery = 100; game.lowBatteryWarned = false; game.health = 100; game.lowHealthWarned = false;
    game.lastMovementSound = 0; game.darknessWarningCooldown = 0;
    game.kits = 0; game.inventory = { batteries: 0, energyCells: 0, keycards: 0, supplies: 0 };
    game.score = 0; game.restored = 0; game.bonusSummary = null; game.lastDamage = 0;
    game.damageRecovery = 0; game.disturbance = null; game.enemyWarningCooldown = 0; game.enemyWarning = Infinity; game.lastFootstep = 0;
    game.escapeActive = false; game.escapeDeadline = 0; game.escapePressure = false;
    game.navigation = null;
    game.waterZones = [];
    game.waterPumps = [];
    game.waterCurrents = [];
    game.waterHazards = [];
    game.waterGates = [];
    game.waterStep = 0;
    game.emergencyPanels = [];
    game.emergencySwitches = [];
    game.emergencyDoors = [];
    game.emergencyMachines = [];
    game.emergencyConveyors = [];
    game.emergencyPower = 100;
    game.emergencyStep = 0;
    game.emergencyPanelStep = 0;
    game.emergencyEntered = false;
    game.emergencyStabilized = false;
    game.emergencyBlackout = false;
    game.undergroundTerminals = index === 6 ? [
      { x: 360, y: 160, label: "NAV TERMINAL 01", active: false, pulse: 0 },
      { x: 800, y: 455, label: "NAV TERMINAL 02", active: false, pulse: 1.4 }
    ] : [];
    game.undergroundTerminalCount = 0;
    game.undergroundRouteRevealed = false;
    game.undergroundExplored = index === 6 ? new Uint8Array(UNDERGROUND_MAP_COLUMNS * UNDERGROUND_MAP_ROWS) : null;
    game.undergroundMapBlocked = null;
    game.undergroundNodes = index === 6 ? [
      { id: 0, x: 650, y: 770, label: "NODE 1", color: "#53b9ff", active: false, pulse: 0 },
      { id: 1, x: 740, y: 770, label: "NODE 2", color: "#65e4bd", active: false, pulse: 1.2 },
      { id: 2, x: 830, y: 770, label: "NODE 3", color: "#b794ff", active: false, pulse: 2.4 },
      { id: 3, x: 920, y: 770, label: "NODE 4", color: "#ffc95e", active: false, pulse: 3.6 }
    ] : [];
    game.undergroundPuzzleSequence = [2, 0, 3, 1];
    game.undergroundPuzzleStep = 0;
    game.undergroundRoutingComplete = false;
    game.undergroundMovables = index === 6 ? [
      { x: 324, y: 784, w: 52, h: 72, label: "PUSHABLE LAB RACK", moved: false, pulse: 0 }
    ] : [];
    game.undergroundKeycardsFound = 0;
    game.undergroundStep = 0;
    game.undergroundEntered = false;
    game.undergroundGeneratorRestored = false;
    game.undergroundPowerOnline = false;
    game.undergroundPowerSwitch = index === 6 ? { x: 965, y: 875, active: false, pulse: 0 } : null;
    game.stormBreakers = index === 7 ? [
      { id: 0, x: 455, y: 235, label: "CYAN BREAKER", color: "#59dfff", section: "INTAKE" },
      { id: 1, x: 735, y: 520, label: "AMBER BREAKER", color: "#ffc95e", section: "TURBINE YARD" },
      { id: 2, x: 1260, y: 735, label: "VIOLET BREAKER", color: "#bd8cff", section: "EAST SUBSTATION" }
    ] : [];
    game.stormControlPanel = index === 7 ? { x: 1300, y: 175, label: "STORM CONTROL", active: false, pulse: 0 } : null;
    game.stormSequence = [2, 0, 1];
    game.stormSequenceStep = 0;
    game.stormSequenceArmed = false;
    game.stormSequenceComplete = false;
    game.stormStabilized = false;
    game.stormStep = 0;
    game.stormEntered = false;
    game.stormBatteryPacks = 0;
    game.stormHazards = index === 7 ? [
      { x: 605, y: 408, w: 118, h: 82, breakerId: 1, warning: false, active: false, nextDamage: 0 },
      { x: 1015, y: 445, w: 142, h: 96, breakerId: 1, warning: false, active: false, nextDamage: 0 },
      { x: 1040, y: 755, w: 150, h: 92, breakerId: 2, warning: false, active: false, nextDamage: 0 }
    ] : [];
    game.stormHazardIndex = 0;
    game.stormHazardPhase = "idle";
    game.stormHazardTimer = 10;
    game.stormRain = index === 7 ? Array.from({ length: 150 }, () => ({
      x: Math.random() * WORLD.width, y: Math.random() * WORLD.height,
      length: 8 + Math.random() * 13, speed: 380 + Math.random() * 260
    })) : [];
    game.stormIntensity = .42;
    game.stormTarget = .62;
    game.stormTargetAt = 13;
    game.stormFlash = 0;
    game.stormStrike = null;
    game.stormBolt = [];
    game.stormNextStrike = index === 7 ? 7 + Math.random() * 4 : 0;
    game.stormOutageUntil = 0;
    game.stormOutageActive = false;
    game.stormOutageCount = 0;
    game.stormShelters = index === 7 ? [
      { x: 118, y: 145, radius: 102, label: "WEST EMERGENCY SHELTER" },
      { x: 350, y: 235, radius: 96, label: "INTAKE SHELTER" },
      { x: 850, y: 520, radius: 104, label: "TURBINE SHELTER" },
      { x: 650, y: 825, radius: 100, label: "LOWER SHELTER" },
      { x: 1350, y: 180, radius: 104, label: "CONTROL ROOM SHELTER" },
      { x: 1380, y: 735, radius: 98, label: "SUBSTATION SHELTER" },
      { x: 1480, y: 890, radius: 82, label: "EXIT SHELTER" }
    ] : [];
    game.stormEnemyShelters = index === 7 ? [
      { x: 500, y: 610 }, { x: 1010, y: 875 }, { x: 1490, y: 405 }
    ] : [];
    game.coreStability = index === 8 ? 34 : 100;
    game.coreSwitches = index === 8 ? [
      { id: 0, x: 412, y: 278, label: "SECTION 01 RELAY", online: false, activeUntil: 0, cooldownUntil: 0, radius: 150 },
      { id: 1, x: 900, y: 278, label: "SECTION 02 RELAY", online: false, activeUntil: 0, cooldownUntil: 0, radius: 150 },
      { id: 2, x: 1372, y: 278, label: "SECTION 03 RELAY", online: false, activeUntil: 0, cooldownUntil: 0, radius: 150 },
      { id: 3, x: 900, y: 850, label: "SECTION 04 RELAY", online: false, activeUntil: 0, cooldownUntil: 0, radius: 150 }
    ] : [];
    game.coreControl = index === 8 ? { x: 800, y: 510, label: "CENTRAL CONTROL", active: false, pulse: 0 } : null;
    game.coreNodes = index === 8 ? [
      { id: 0, x: 670, y: 615, label: "NODE 01", active: false, pulse: 0 },
      { id: 1, x: 755, y: 615, label: "NODE 02", active: false, pulse: 1.2 },
      { id: 2, x: 845, y: 615, label: "NODE 03", active: false, pulse: 2.4 },
      { id: 3, x: 930, y: 615, label: "NODE 04", active: false, pulse: 3.6 }
    ] : [];
    game.coreNodeSequence = [2, 0, 3, 1];
    game.coreNodeStep = 0;
    game.coreRoutingArmed = false;
    game.coreRoutingComplete = false;
    game.coreStabilized = false;
    game.coreFailure = null;
    game.coreFailureTimer = 34;
    game.coreFailuresHandled = 0;
    game.coreStep = 0;
    game.coreRevealShown = false;
    game.finalTerminals = index === 9 ? [
      { id: 0, x: 300, y: 170, label: "REACTOR TERMINAL 01", active: false, pulse: 0 },
      { id: 1, x: 800, y: 170, label: "REACTOR TERMINAL 02", active: false, pulse: 1.2 },
      { id: 2, x: 1300, y: 170, label: "REACTOR TERMINAL 03", active: false, pulse: 2.4 }
    ] : [];
    game.finalTerminalCount = 0;
    game.finalStabilizers = index === 9 ? [
      { id: 0, x: 660, y: 820, label: "NORTH-WEST STABILIZER", active: false, pulse: 0, radius: 175 },
      { id: 1, x: 940, y: 820, label: "NORTH-EAST STABILIZER", active: false, pulse: 1.2, radius: 175 },
      { id: 2, x: 660, y: 920, label: "SOUTH-WEST STABILIZER", active: false, pulse: 2.4, radius: 175 },
      { id: 3, x: 940, y: 920, label: "SOUTH-EAST STABILIZER", active: false, pulse: 3.6, radius: 175 }
    ] : [];
    game.finalNodes = index === 9 ? [
      { id: 0, x: 700, y: 865, label: "NODE 01", color: "#64d9ff", pulse: 0 },
      { id: 1, x: 765, y: 865, label: "NODE 02", color: "#84f4d4", pulse: 1.2 },
      { id: 2, x: 835, y: 865, label: "NODE 03", color: "#ba9cff", pulse: 2.4 },
      { id: 3, x: 900, y: 865, label: "NODE 04", color: "#ffd277", pulse: 3.6 }
    ] : [];
    game.finalNodeSequences = [[1, 3, 0], [2, 0, 3, 1]];
    game.finalNodeSequenceIndex = 0;
    game.finalNodeStep = 0;
    game.finalConnections = [];
    game.finalRoutingArmed = false;
    game.finalRoutingComplete = false;
    game.finalControl = index === 9 ? { x: 800, y: 750, label: "REACTOR CONTROL", pulse: 0 } : null;
    game.finalEntity = index === 9 ? {
      x: 800, y: 870, patrol: [{ x: 760, y: 835 }, { x: 840, y: 835 }, { x: 840, y: 905 }, { x: 760, y: 905 }],
      patrolIndex: 0, speed: 58, phase: 0, state: "dormant", attackPhase: "idle",
      attackTimer: 0, attackCooldown: 2.8, searchUntil: 0, retreatUntil: 0,
      stuck: 0, active: false, contained: false, lastSeen: null
    } : null;
    game.finalPowerReady = false;
    game.finalBossWarningShown = false;
    game.finalRestorationProgress = 0;
    game.finalRestoring = false;
    game.finalStability = 18;
    game.finalStep = 0;
    game.world = index === 0 ? { width: 960, height: 680 } : WORLD;
    game.walls = index === 0 ? makeFirstSparkWalls() : index === 1 ? makeDarkCorridorWalls() : index === 2 ? makeElectricTroubleWalls() : index === 3 ? makeShadowsAwakeWalls() : index === 4 ? makeFloodedStationWalls() : index === 5 ? makeEmergencyModeWalls() : index === 6 ? makeLostUndergroundWalls() : index === 7 ? makeLightningStormWalls() : index === 8 ? makeLastPowerSourceWalls() : index === 9 ? makeFinalRestorationWalls() : [];
    game.furniture = index === 0 ? makeFirstSparkFurniture() : index === 1 ? makeDarkCorridorFurniture() : index === 5 ? makeEmergencyModeFurniture() : index === 8 ? makeLastPowerSourceFurniture() : index === 9 ? makeFinalRestorationFurniture() : [];
    game.stationLights = index === 0
      ? [{ x: 72, y: 48 }, { x: 500, y: 320 }, { x: 850, y: 50 }, { x: 875, y: 450 }]
      : index === 4
        ? [{ x: 160, y: 150 }, { x: 1450, y: 165 }, { x: 800, y: 425, stage: 0 }, { x: 800, y: 755, stage: 1 }]
        : [];
    game.corridorLights = index === 1 ? [
      { x: 180, y: 115, phase: 1.4, period: 7.2, outage: 1.8 },
      { x: 590, y: 410, phase: 3.7, period: 6.4, outage: 1.6 },
      { x: 1040, y: 405, phase: 0.6, period: 7.8, outage: 2 },
      { x: 1450, y: 685, phase: 4.9, period: 6.8, outage: 1.7 },
      { x: 810, y: 875, phase: 2.2, period: 7.5, outage: 1.7 }
    ] : index === 3 ? [
      { x: 170, y: 80, phase: 1.4, period: 7.2, outage: 2.4 },
      { x: 650, y: 145, phase: 3.7, period: 6.4, outage: 2 },
      { x: 1030, y: 300, phase: 0.6, period: 7.8, outage: 2.3 },
      { x: 650, y: 760, phase: 4.9, period: 6.8, outage: 2.1 },
      { x: 1430, y: 650, phase: 2.2, period: 7.5, outage: 2 }
    ] : index === 7 ? [
      { x: 185, y: 165, phase: .8, period: 5.6, outage: 1.8 },
      { x: 650, y: 445, phase: 2.4, period: 6.2, outage: 2 },
      { x: 995, y: 650, phase: 4.1, period: 5.4, outage: 1.7 },
      { x: 1450, y: 430, phase: 1.6, period: 6.6, outage: 2.1 }
    ] : [];
    game.emergencyZones = index === 1
      ? [{ x: 800, y: 410, radius: 150 }, { x: 1260, y: 700, radius: 145 }]
      : index === 3
        ? [{ x: 150, y: 150, radius: 100 }, { x: 820, y: 560, radius: 105 }, { x: 1450, y: 810, radius: 105 }]
        : index === 4
          ? [{ x: 120, y: 145, radius: 98 }, { x: 1450, y: 155, radius: 95 }]
          : index === 5
            ? [{ x: 120, y: 130, radius: 92 }]
            : index === 6
              ? [{ x: 115, y: 145, radius: 105 }, { x: 800, y: 455, radius: 85 }]
              : index === 7
                ? game.stormShelters.map(({ x, y, radius }) => ({ x, y, radius }))
                : index === 8
                  ? [{ x: 110, y: 145, radius: 98 }, { x: 800, y: 510, radius: 92 }]
                    : index === 9
                      ? [{ x: 140, y: 500, radius: 98 }]
        : [];
    game.securityLights = index === 3 ? [
      { x: 355, y: 112, label: "INTAKE EMERGENCY LIGHT", radius: 235, activeUntil: 0, cooldownUntil: 0 },
      { x: 820, y: 445, label: "RESEARCH EMERGENCY LIGHT", radius: 235, activeUntil: 0, cooldownUntil: 0 },
      { x: 1435, y: 735, label: "SECURITY EMERGENCY LIGHT", radius: 235, activeUntil: 0, cooldownUntil: 0 }
    ] : index === 8 ? game.coreSwitches : index === 9 ? game.finalStabilizers : [];
    game.hidingSpots = index === 3 ? [
      { x: 460, y: 230, label: "STORAGE LOCKER", occupied: false },
      { x: 980, y: 625, label: "SECURITY CLOSET", occupied: false },
      { x: 1435, y: 835, label: "EQUIPMENT CABINET", occupied: false }
    ] : [];
    game.distantShadows = index === 3
      ? [{ x: 720, y: 220, phase: .3 }, { x: 1170, y: 810, phase: 2.1 }]
      : [];
    game.hazard = index === 1
      ? { x: 700, y: 266, w: 200, h: 84, active: false, warningCycle: -1 }
      : null;
    game.electricalStations = index === 2 ? [
      { x: 326, y: 224, id: 0, repaired: false, pulse: 0, label: "CABLE PANEL 01", sequence: [0, 2] },
      { x: 694, y: 500, id: 1, repaired: false, pulse: 1.4, label: "CABLE PANEL 02", sequence: [3, 1, 0] }
    ] : [];
    game.electricalSwitches = index === 2 ? [
      { x: 960, y: 570, label: "CONDUIT A ISOLATOR", hazardIndex: 0, on: false },
      { x: 1300, y: 770, label: "TRANSFORMER B ISOLATOR", hazardIndex: 1, on: false },
      { x: 1510, y: 756, label: "MAIN DISTRIBUTION", final: true, on: false }
    ] : [];
    game.electricalHazards = index === 2 ? [
      { x: 775, y: 518, w: 145, h: 48, phase: 0, warning: false, active: false, warningCycle: -1, nextDamage: 0 },
      { x: 1075, y: 665, w: 150, h: 48, phase: 4, warning: false, active: false, warningCycle: -1, nextDamage: 0 }
    ] : [];
    if (index === 4) {
      game.waterZones = [
        { x: 36, y: 350, w: 1528, h: 320, level: 1, target: 1, label: "CENTRAL TURBINE BASIN", stage: 0 },
        { x: 36, y: 700, w: 1528, h: 274, level: 1, target: 1, label: "LOWER GENERATOR VAULT", stage: 1 },
        { x: 440, y: 48, w: 365, h: 266, level: .32, target: .32, label: "SHALLOW INTAKE POOL", stage: -1 }
      ];
      game.waterPumps = [
        { x: 295, y: 200, label: "INTAKE PUMP 01", stage: 0, active: false, pulse: 0 },
        { x: 800, y: 605, label: "TURBINE PUMP 02", stage: 1, active: false, pulse: 1.7 }
      ];
      game.waterCurrents = [
        { x: 900, y: 390, w: 130, h: 235, vx: 24, vy: 5, phase: .4, label: "CURRENT · HOLD YOUR LINE" }
      ];
      game.waterHazards = [
        { x: 1120, y: 730, w: 240, h: 180, label: "LIVE CABLES · DRAIN BEFORE ENTERING", stage: 1 }
      ];
      game.waterGates = [
        { x: 730, y: 320, w: 140, h: 22, stage: 0 },
        { x: 730, y: 670, w: 140, h: 22, stage: 1 }
      ];
    }
    if (index === 5) {
      game.emergencyPanels = [
        { id: 0, x: 350, y: 170, label: "CONTROL PANEL A", active: false, pulse: 0, clue: "ROUTE: A → B → C" },
        { id: 1, x: 830, y: 455, label: "CONTROL PANEL B", active: false, pulse: 1.1 },
        { id: 2, x: 1300, y: 495, label: "CONTROL PANEL C", active: false, pulse: 2.2 }
      ];
      game.emergencySwitches = [
        { id: 0, x: 475, y: 240, label: "MACHINERY POWER", doorId: 0, requiredPanels: 1, activeUntil: 0, cooldownUntil: 0, used: false, radius: 165 },
        { id: 1, x: 960, y: 575, label: "MAINTENANCE CORRIDOR", doorId: 1, requiredPanels: 2, activeUntil: 0, cooldownUntil: 0, used: false, radius: 165 },
        { id: 2, x: 965, y: 820, label: "EMERGENCY STABILIZER", doorId: null, requiredPanels: 3, activeUntil: 0, cooldownUntil: 0, used: false, radius: 185 }
      ];
      game.securityLights = game.emergencySwitches;
      game.emergencyDoors = [
        { x: 590, y: 290, w: 120, h: 22, label: "MACHINERY AIRLOCK", unlocked: false },
        { x: 1068, y: 430, w: 22, h: 100, label: "MAINTENANCE BULKHEAD", unlocked: false },
        { x: 590, y: 640, w: 100, h: 22, label: "GENERATOR CHAMBER", unlocked: false }
      ];
      game.emergencyMachines = [
        { x: 880, y: 525, w: 86, h: 70, period: 12, phase: 1.5, warning: false, active: false, warningCycle: -1 }
      ];
      game.emergencyConveyors = [
        { x: 680, y: 565, w: 310, h: 48, phase: 0.6, speed: 38 }
      ];
    }
    game.electricalStep = 0;
    game.spareFuse = false;
    game.distributionOnline = false;
    game.stationPower = 0;
    game.stationPowerTarget = 0;
    game.repair = null;
    game.keys = Object.create(null);
    game.tutorialStep = level.tutorial ? 0 : 4;
    game.tutorialFlashlightToggledOff = false;
    game.tutorialMoved = 0; game.levelStartScore = 0;
    blockedMoveFeedback = 0;
    game.player = { x: index === 9 ? 140 : index === 4 || index === 5 || index === 6 || index === 7 || index === 8 ? 110 : 105, y: index === 9 ? 500 : index === 4 || index === 5 || index === 6 || index === 7 || index === 8 ? 145 : 120, vx: 0, vy: 0, facing: 0, lightOn: true, walk: 0, hidden: false };
    game.flashlight = { x: game.player.x, y: game.player.y, facing: game.player.facing };
    game.generators = [];
    game.items = [];
    game.enemies = [];
    game.particles = [];
    game.obstacles = index === 2 ? makeElectricTroubleObstacles() : index === 3 ? makeShadowsAwakeObstacles() : index === 4 ? makeFloodedStationObstacles() : index === 5 ? makeEmergencyModeObstacles() : index === 6 ? makeLostUndergroundObstacles() : index === 7 ? makeLightningStormObstacles() : index === 9 ? makeFinalRestorationObstacles() : index <= 1 ? [] : makeObstacles(index);
    game.decor = makeDecor(index);
    game.doors = index === 3
      ? [{ x: 1300, y: 610, w: 30, h: 100, locked: true }]
      : index === 6
        ? [
          { id: "core", x: 730, y: 640, w: 140, h: 34, locked: true, label: "CORE BULKHEAD" },
          { id: "exit", x: 1080, y: 780, w: 24, h: 100, locked: true, label: "EAST TUNNEL BULKHEAD" }
        ]
        : index === 8
          ? [
            { id: "section-1", x: 520, y: 136, w: 24, h: 118, locked: true, label: "SECTION 01 ACCESS", coreSections: 1 },
            { id: "section-2", x: 1080, y: 136, w: 24, h: 118, locked: true, label: "SECTION 02 ACCESS", coreSections: 2 },
            { id: "section-3", x: 720, y: 688, w: 160, h: 24, locked: true, label: "REACTOR SERVICE GATE", coreSections: 3 },
            { id: "section-4", x: 1080, y: 500, w: 24, h: 100, locked: true, label: "EAST SERVICE GATE", coreSections: 3 },
            { id: "reactor", x: 1300, y: 558, w: 24, h: 102, locked: true, label: "CORE REACTOR BULKHEAD", requiresCoreStabilized: true }
          ]
          : index === 9 ? [
            { id: "reactor-link-1", x: 520, y: 430, w: 24, h: 140, locked: true, label: "WEST REACTOR BULKHEAD", requiresTerminals: 1 },
            { id: "reactor-link-2", x: 1080, y: 430, w: 24, h: 140, locked: true, label: "EAST REACTOR BULKHEAD", requiresTerminals: 2 },
            { id: "reactor-core", x: 720, y: 688, w: 160, h: 24, locked: true, label: "CORE ACCESS GATE", requiresTerminals: 3 }
          ] : [];
    game.exit = index === 0
      ? { door: { x: 690, y: 110, w: 20, h: 70 }, x: 850, y: 130, unlocked: false }
      : index === 1
        ? { door: { x: 780, y: 812, w: 60, h: 18 }, x: 810, y: 910, unlocked: false }
        : index === 2
          ? { door: { x: 1472, y: 855, w: 78, h: 20 }, x: 1510, y: 922, unlocked: false }
            : index === 3
              ? { door: { x: 1458, y: 870, w: 112, h: 20 }, x: 1510, y: 924, unlocked: false }
            : index === 4
              ? { door: { x: 1450, y: 858, w: 126, h: 20 }, x: 1510, y: 920, unlocked: false }
            : index === 5
              ? { door: { x: 1450, y: 858, w: 126, h: 20 }, x: 1510, y: 920, unlocked: false }
            : index === 6
              ? { door: { x: 1420, y: 886, w: 130, h: 20 }, x: 1480, y: 925, unlocked: false }
          : index === 7
            ? { door: { x: 1430, y: 904, w: 140, h: 22 }, x: 1500, y: 930, unlocked: false }
          : index === 8
            ? { door: { x: 1425, y: 904, w: 150, h: 24 }, x: 1500, y: 930, unlocked: false }
          : null;
    if (index === 8) {
      game.obstacles = makeLastPowerSourceObstacles();
    } else if (index >= 9) {
      game.obstacles.push(
        { x: 1300, y: 420, w: 300, h: 28 }, { x: 1300, y: 900, w: 300, h: 28 },
        { x: 1570, y: 420, w: 30, h: 508 }, { x: 1300, y: 420, w: 30, h: 185 },
        { x: 1300, y: 710, w: 30, h: 190 }
      );
    }
    const generatorSpots = index === 0 ? [{ x: 480, y: 430 }] : index === 1 ? [
      { x: 800, y: 410 }, { x: 1260, y: 700 }
    ] : index === 2 ? [{ x: 1205, y: 515 }] : index === 3 ? [
      { x: 365, y: 230 }, { x: 815, y: 560 }, { x: 1360, y: 520 }
    ] : index === 4 ? [
      { x: 800, y: 490 }, { x: 500, y: 820 }, { x: 1120, y: 820 }
    ] : index === 5 ? [{ x: 820, y: 820 }    ] : index === 6 ? [{ x: 800, y: 875 }    ] : index === 7 ? [
      { x: 350, y: 235 }, { x: 850, y: 520 }, { x: 1380, y: 735 }
    ] : index === 8 ? [
      { x: 320, y: 220 }, { x: 800, y: 220 }, { x: 1280, y: 220 }, { x: 800, y: 820 }
    ] : index === 9 ? [
      { x: 390, y: 285 }, { x: 800, y: 285 }, { x: 1300, y: 285 },
      { x: 250, y: 810 }, { x: 1350, y: 810 }
    ] : [
      { x: 420, y: 300 }, { x: 1140, y: 255 }, { x: 465, y: 760 },
      { x: 1215, y: 740 }, { x: 820, y: 500 }
    ];
    generatorSpots.slice(0, level.generators).forEach((spot, generatorIndex) => {
      game.generators.push({ ...spot, repaired: false, pulse: Math.random() * Math.PI * 2, id: generatorIndex, style: (index + generatorIndex) % 3 });
    });
    game.navigation = level.enemies ? buildNavigationMap() : null;
    if (index === 6) game.undergroundMapBlocked = buildUndergroundBlockedMap();
    const kitSpots = index === 0 ? [{ x: 250, y: 220 }] : index === 1
      ? [{ x: 300, y: 120 }, { x: 920, y: 365 }, { x: 1260, y: 630 }]
      : index === 3
        ? [{ x: 250, y: 260 }, { x: 720, y: 460 }, { x: 1280, y: 470 }, { x: 1380, y: 780 }]
      : index === 5
        ? [{ x: 250, y: 250 }, { x: 760, y: 480 }, { x: 1390, y: 560 }, { x: 650, y: 850 }]
      : index === 4
        ? [{ x: 520, y: 200 }, { x: 650, y: 560 }, { x: 350, y: 815 }, { x: 1320, y: 805 }]
      : index === 6
        ? [{ x: 250, y: 455 }, { x: 980, y: 565 }]
      : index === 7
        ? [{ x: 200, y: 155 }, { x: 780, y: 590 }, { x: 1300, y: 760 }, { x: 1430, y: 900 }]
      : index === 8
        ? [{ x: 200, y: 155 }, { x: 700, y: 290 }, { x: 1170, y: 290 }, { x: 650, y: 610 }, { x: 940, y: 860 }]
      : index === 9
        ? [{ x: 220, y: 290 }, { x: 640, y: 285 }, { x: 960, y: 285 }, { x: 300, y: 650 }, { x: 800, y: 680 }, { x: 1320, y: 650 }]
      : [{ x: 200, y: 155 }, { x: 690, y: 180 }, { x: 1340, y: 340 }, { x: 265, y: 630 }, { x: 940, y: 820 }, { x: 1390, y: 860 }];
    const batterySpots = index === 0
      ? [{ x: 155, y: 165 }, { x: 620, y: 550 }, { x: 810, y: 220 }]
      : index === 1
        ? [{ x: 430, y: 145 }, { x: 1080, y: 365 }, { x: 1450, y: 700 }, { x: 520, y: 900 }]
        : index === 3
          ? [{ x: 430, y: 275 }, { x: 900, y: 610 }, { x: 1480, y: 520 }, { x: 760, y: 850 }]
          : index === 5
            ? [{ x: 420, y: 230 }, { x: 780, y: 390 }, { x: 1400, y: 600 }, { x: 590, y: 870 }, { x: 1490, y: 800 }]
          : index === 4
            ? [{ x: 390, y: 200 }, { x: 460, y: 560 }, { x: 1240, y: 805 }, { x: 1450, y: 790 }]
        : index === 2
          ? [{ x: 330, y: 580 }, { x: 1110, y: 590 }, { x: 1450, y: 575 }]
        : index === 6
          ? [{ x: 265, y: 475 }, { x: 1210, y: 550 }, { x: 760, y: 700 }, { x: 1450, y: 835 }]
        : index === 7
          ? [{ x: 490, y: 295 }, { x: 925, y: 610 }, { x: 1195, y: 425 }, { x: 1450, y: 830 }]
        : index === 8
          ? [{ x: 430, y: 270 }, { x: 940, y: 310 }, { x: 1440, y: 300 }, { x: 520, y: 820 }, { x: 1450, y: 820 }]
        : index === 9
          ? [{ x: 180, y: 245 }, { x: 650, y: 275 }, { x: 950, y: 275 }, { x: 1190, y: 245 }, { x: 400, y: 640 }, { x: 1200, y: 640 }, { x: 780, y: 940 }]
        : [{ x: 285, y: 360 }, { x: 875, y: 290 }, { x: 1080, y: 595 }, { x: 585, y: 850 }, { x: 1450, y: 575 }, { x: 520, y: 910 }, { x: 1510, y: 250 }];
    const addItem = (type, spot, bob, hidden = false) => game.items.push({ ...spot, type, bob, hidden });
    if (index !== 2) kitSpots.slice(0, Math.min(kitSpots.length, level.tutorial ? 1 : level.generators + 1)).forEach((spot, i) => addItem("kit", spot, i));
    const batteryCount = level.tutorial ? 3 : Math.min(index === 6 ? 4 : 5, Math.max(3, level.generators));
    for (let i = 0; i < batteryCount; i++) {
      const spotIndex = index === 1 || index === 6 ? i : (i + index) % batterySpots.length;
      addItem("battery", batterySpots[spotIndex], i);
    }
    if (index === 7) {
      [{ x: 560, y: 330 }, { x: 1020, y: 600 }, { x: 1320, y: 850 }]
        .forEach((spot, i) => addItem("stormBattery", spot, i));
    }
    const energySpots = [{ x: 1500, y: 120 }, { x: 80, y: 890 }, { x: 1080, y: 870 }, { x: 570, y: 520 }];
    if (index === 1 || (index >= 3 && index !== 6 && index !== 8 && index !== 9)) addItem("energy", energySpots[index % energySpots.length], 0);
    if (index === 2) {
      addItem("fuse", { x: 535, y: 225 }, 0);
      addItem("energy", { x: 185, y: 240 }, 0);
      addItem("energy", { x: 1450, y: 300 }, 1);
    } else if (index >= 3 && index !== 4 && index !== 5 && index !== 6 && index !== 7 && index !== 8 && index !== 9) {
      addItem("keycard", { x: 1090, y: 680 }, 0);
      addItem("energy", { x: 1430, y: 570 }, 0);
    }
    if (index >= 3 && index !== 6 && index !== 9 && index % 2 === 1) addItem("energy", energySpots[(index + 2) % energySpots.length], 1, true);
    if (index >= 4 && index !== 9) addItem("supplies", index === 4 ? { x: 720, y: 190 } : index === 5 ? { x: 1450, y: 800 } : index === 7 ? { x: 650, y: 785 } : index === 8 ? { x: 950, y: 565 } : { x: 450 + (index * 97) % 700, y: 150 + (index * 113) % 700 }, 0);
    if (index === 7) addItem("supplies", { x: 910, y: 660 }, 1);
    if (index === 8) {
      addItem("energy", { x: 420, y: 585 }, 0);
      addItem("energy", { x: 955, y: 550 }, 1);
      addItem("energy", { x: 1470, y: 820 }, 2, true);
      addItem("supplies", { x: 1440, y: 820 }, 1);
    }
    if (index === 9) {
      addItem("energy", { x: 165, y: 835 }, 0);
      addItem("energy", { x: 1430, y: 835 }, 1);
      addItem("energy", { x: 800, y: 930 }, 2, true);
      addItem("supplies", { x: 245, y: 650 }, 0);
      addItem("supplies", { x: 1340, y: 650 }, 1);
    }
    if (index === 3) addItem("supplies", { x: 1450, y: 570 }, 0);
    if (index >= 3 && index !== 6 && index !== 9) {
      addItem("energy", { x: 1390, y: 820 }, 1);
      if (index >= 4) addItem("supplies", { x: 1460, y: 820 }, 1);
    }
    if (index === 6) {
      addItem("keycard", { x: 1350, y: 165 }, 0);
      addItem("keycard", { x: 1450, y: 505 }, 1);
      addItem("energy", { x: 440, y: 820 }, 0, true);
      addItem("energy", { x: 1500, y: 590 }, 1, true);
      addItem("energy", { x: 1460, y: 835 }, 2, true);
      addItem("supplies", { x: 240, y: 550 }, 0);
      addItem("supplies", { x: 1420, y: 760 }, 1);
    }
    if (index === 3) {
      const routes = [
        { spawn: { x: 950, y: 215 }, patrol: [{ x: 930, y: 100 }, { x: 760, y: 180 }, { x: 970, y: 280 }] },
        { spawn: { x: 700, y: 850 }, patrol: [{ x: 590, y: 780 }, { x: 720, y: 920 }, { x: 850, y: 870 }] },
        { spawn: { x: 1450, y: 535 }, patrol: [{ x: 1410, y: 470 }, { x: 1500, y: 610 }, { x: 1380, y: 620 }] }
      ];
      routes.forEach((route, i) => game.enemies.push({
        ...route.spawn, patrol: route.patrol, patrolIndex: 0, speed: 52 + i * 2,
        vx: 0, vy: 0, phase: Math.random() * Math.PI * 2, attack: 0,
        state: "patrol", searchUntil: 0, retreatUntil: 0, stuck: 0
      }));
    } else if (index === 5) {
      const routes = [
        { spawn: { x: 875, y: 385 }, patrol: [{ x: 810, y: 380 }, { x: 960, y: 395 }, { x: 900, y: 470 }] },
        { spawn: { x: 1315, y: 390 }, patrol: [{ x: 1260, y: 390 }, { x: 1450, y: 410 }, { x: 1330, y: 555 }] },
        { spawn: { x: 870, y: 865 }, patrol: [{ x: 760, y: 865 }, { x: 980, y: 875 }, { x: 850, y: 925 }] }
      ];
      routes.forEach((route, i) => game.enemies.push({
        ...route.spawn, patrol: route.patrol, patrolIndex: 0, speed: 52 + i * 5,
        vx: 0, vy: 0, phase: Math.random() * Math.PI * 2, attack: 0,
        state: "patrol", searchUntil: 0, retreatUntil: 0, stuck: 0
      }));
    } else if (index === 6) {
      const routes = [
        { spawn: { x: 850, y: 390 }, patrol: [{ x: 710, y: 380 }, { x: 930, y: 410 }, { x: 820, y: 555 }] },
        { spawn: { x: 1320, y: 405 }, patrol: [{ x: 1170, y: 380 }, { x: 1470, y: 405 }, { x: 1400, y: 565 }] },
        { spawn: { x: 430, y: 520 }, patrol: [{ x: 160, y: 410 }, { x: 420, y: 555 }, { x: 250, y: 600 }] }
      ];
      routes.forEach((route, i) => game.enemies.push({
        ...route.spawn, patrol: route.patrol, patrolIndex: 0, speed: 48 + i * 4,
        vx: 0, vy: 0, phase: Math.random() * Math.PI * 2, attack: 0,
        state: "patrol", searchUntil: 0, retreatUntil: 0, stuck: 0
      }));
    } else if (index === 7) {
      const routes = [
        { spawn: { x: 690, y: 465 }, patrol: [{ x: 580, y: 520 }, { x: 710, y: 565 }, { x: 790, y: 450 }] },
        { spawn: { x: 980, y: 755 }, patrol: [{ x: 900, y: 730 }, { x: 1020, y: 850 }, { x: 850, y: 900 }] },
        { spawn: { x: 1450, y: 500 }, patrol: [{ x: 1410, y: 435 }, { x: 1510, y: 555 }, { x: 1375, y: 600 }] },
        { spawn: { x: 890, y: 255 }, patrol: [{ x: 940, y: 170 }, { x: 820, y: 290 }, { x: 1015, y: 310 }] }
      ];
      routes.forEach((route, i) => game.enemies.push({
        ...route.spawn, patrol: route.patrol, patrolIndex: 0, speed: 34 + i * 2,
        vx: 0, vy: 0, phase: Math.random() * Math.PI * 2, attack: 0,
        state: "patrol", searchUntil: 0, retreatUntil: 0, stuck: 0
      }));
    } else if (index === 8) {
      const routes = [
        { spawn: { x: 650, y: 510 }, patrol: [{ x: 610, y: 450 }, { x: 735, y: 520 }, { x: 650, y: 665 }], speed: 42 },
        { spawn: { x: 955, y: 275 }, patrol: [{ x: 925, y: 275 }, { x: 990, y: 320 }, { x: 960, y: 215 }], speed: 40 },
        { spawn: { x: 1440, y: 265 }, patrol: [{ x: 1400, y: 280 }, { x: 1490, y: 315 }, { x: 1450, y: 190 }], speed: 43 },
        { spawn: { x: 370, y: 520 }, patrol: [{ x: 320, y: 475 }, { x: 430, y: 570 }, { x: 360, y: 630 }], speed: 41 },
        { spawn: { x: 900, y: 850 }, patrol: [{ x: 830, y: 780 }, { x: 960, y: 850 }, { x: 920, y: 930 }], speed: 44 }
      ];
      routes.forEach((route) => game.enemies.push({
        ...route.spawn, patrol: route.patrol, patrolIndex: 0, speed: route.speed,
        vx: 0, vy: 0, phase: Math.random() * Math.PI * 2, attack: 0,
        state: "patrol", searchUntil: 0, retreatUntil: 0, stuck: 0, sizeScale: 1
      }));
      game.enemies.push({
        x: 985, y: 620, patrol: [{ x: 1015, y: 590 }, { x: 975, y: 660 }, { x: 930, y: 610 }],
        patrolIndex: 0, speed: 63, vx: 0, vy: 0, phase: Math.random() * Math.PI * 2,
        attack: 0, state: "patrol", searchUntil: 0, retreatUntil: 0, stuck: 0,
        sizeScale: .62, kind: "wisp"
      });
    } else if (index === 9) {
      game.finalEntity.state = "dormant";
    } else if (index === 4) {
      const routes = [
        { spawn: { x: 420, y: 255 }, patrol: [{ x: 340, y: 250 }, { x: 465, y: 260 }, { x: 470, y: 100 }] },
        { spawn: { x: 1250, y: 220 }, patrol: [{ x: 1170, y: 180 }, { x: 1420, y: 220 }, { x: 1300, y: 285 }] }
      ];
      routes.forEach((route, i) => game.enemies.push({
        ...route.spawn, patrol: route.patrol, patrolIndex: 0, speed: 48 + i * 4,
        vx: 0, vy: 0, phase: Math.random() * Math.PI * 2, attack: 0,
        state: "patrol", searchUntil: 0, retreatUntil: 0, stuck: 0
      }));
    } else {
      for (let i = 0; i < level.enemies; i++) {
        const positions = [{ x: 1450, y: 120 }, { x: 870, y: 180 }, { x: 780, y: 790 }, { x: 1460, y: 850 }, { x: 500, y: 485 }, { x: 1080, y: 500 }];
        const position = index === 1 ? { x: 1450, y: 420 } : positions[i];
        const speed = index === 1 ? 25 + Math.random() * 4 : 39 + index * 1.15 + Math.random() * 8;
        game.enemies.push({
          ...position, speed, vx: 0, vy: 0, phase: Math.random() * Math.PI * 2, attack: 0,
          patrol: [
            { x: position.x, y: position.y },
            { x: clamp(position.x + 100, 50, game.world.width - 50), y: position.y },
            { x: position.x, y: clamp(position.y + 90, 50, game.world.height - 50) }
          ],
          patrolIndex: 0, state: "patrol", searchUntil: 0, retreatUntil: 0, stuck: 0
        });
      }
    }
    if (index === 6) markUndergroundExploration();
    showScreen("hud-screen");
    updateHud();
    if (level.tutorial) {
      updateObjective(tutorialObjectives[0]);
      showToast("STATION LOG · Research wing offline. Restore the main generator and reach the exit.");
    } else if (index === 3) {
      updateObjective("Explore the security wing · watch the shadow warning");
      showToast("SECURITY BRIEFING · Red alerts mean the shadow is hunting. Find emergency lights or hide in a locker with E.");
    } else if (index === 5) {
      updateObjective("Enter the emergency facility · follow the warning signs to Panel A");
      showToast("EMERGENCY BRIEFING · Activate panels in the marked A → B → C order. Wrong panels reset the sequence, not the mission. Timed lights repel shadows.");
    } else if (index === 4) {
      updateObjective("Find the first water pump");
      showToast("FLOOD CONTROL BRIEFING · E activates pumps. Drain each deep basin before crossing or repairing its waterlogged generators; the shallows slow you and currents can push you.");
    } else if (index === 6) {
      updateObjective("Find the first navigation terminal");
      showToast("UNDERGROUND BRIEFING · Explore to map nearby rooms. Activate both nav terminals to reveal the generator route. Collect two keycards for the bulkheads; route clue: NODE 3 → 1 → 4 → 2.");
    } else if (index === 7) {
      updateObjective("Enter the storm-damaged facility");
      showToast("STORM BRIEFING · Shelter markers are safe. Flashing ground zones warn before arcing; activate each nearby breaker before repairing its generator.");
    } else if (index === 8) {
      updateCoreObjective();
      showToast("CORE BRIEFING · Repair stations 01 → 04 in order. Powered sections open security gates. Collect 2 energy cells; the control-room clue is NODE 03 → 01 → 04 → 02.");
    } else if (index === 9) {
      updateFinalObjective();
      showToast("FINAL BRIEFING · Link terminals 01 → 03, collect two cells, restore five stations, then follow both routing clues. The entity telegraphs strikes and retreats from reactor light.");
    } else {
      updateObjective(index === 2 ? electricObjectives[0] : level.objective);
      showToast(`${level.zone} · ${level.description}`);
    }
  }

  function makeObstacles(levelIndex) {
    const base = [
      { x: 720, y: 340, w: 105, h: 48 }, { x: 1000, y: 565, w: 52, h: 100 },
      { x: 285, y: 475, w: 78, h: 50 }, { x: 1270, y: 485, w: 115, h: 42 },
      { x: 700, y: 720, w: 80, h: 53 }
    ];
    return base.slice(0, 3 + Math.floor(levelIndex / 2));
  }
  function makeFirstSparkWalls() {
    return [
      { x: 0, y: 0, w: 960, h: 20 }, { x: 0, y: 0, w: 20, h: 680 },
      { x: 940, y: 0, w: 20, h: 680 }, { x: 0, y: 660, w: 960, h: 20 },
      { x: 20, y: 280, w: 400, h: 20 }, { x: 540, y: 280, w: 150, h: 20 },
      { x: 710, y: 280, w: 230, h: 20 }, { x: 690, y: 20, w: 20, h: 90 },
      { x: 690, y: 180, w: 20, h: 100 }
    ];
  }
  function makeFirstSparkFurniture() {
    return [
      { x: 54, y: 176, w: 72, h: 24, type: "desk" },
      { x: 205, y: 61, w: 38, h: 72, type: "cabinet" },
      { x: 350, y: 348, w: 90, h: 28, type: "desk" },
      { x: 620, y: 350, w: 84, h: 30, type: "console" },
      { x: 330, y: 530, w: 94, h: 27, type: "desk" },
      { x: 680, y: 522, w: 72, h: 28, type: "console" },
      { x: 788, y: 216, w: 78, h: 24, type: "desk" }
    ];
  }
  function makeDarkCorridorWalls() {
    return [
      { x: 0, y: 0, w: 1600, h: 20 }, { x: 0, y: 0, w: 20, h: 1000 },
      { x: 1580, y: 0, w: 20, h: 1000 }, { x: 0, y: 980, w: 1600, h: 20 },
      { x: 20, y: 250, w: 640, h: 24 }, { x: 940, y: 250, w: 640, h: 24 },
      { x: 20, y: 550, w: 1160, h: 24 }, { x: 1340, y: 550, w: 240, h: 24 },
      { x: 20, y: 820, w: 700, h: 24 }, { x: 900, y: 820, w: 680, h: 24 },
      { x: 350, y: 274, w: 22, h: 150 }, { x: 1450, y: 274, w: 22, h: 150 },
      { x: 350, y: 574, w: 22, h: 170 }, { x: 1450, y: 574, w: 22, h: 170 }
    ];
  }
  function makeElectricTroubleWalls() {
    return [
      { x: 0, y: 0, w: 1600, h: 24 }, { x: 0, y: 0, w: 24, h: 1000 },
      { x: 1576, y: 0, w: 24, h: 1000 }, { x: 0, y: 976, w: 1600, h: 24 },
      { x: 430, y: 24, w: 24, h: 101 }, { x: 430, y: 275, w: 24, h: 65 },
      { x: 24, y: 340, w: 256, h: 24 }, { x: 400, y: 340, w: 160, h: 24 },
      { x: 770, y: 340, w: 350, h: 24 }, { x: 1360, y: 340, w: 216, h: 24 },
      { x: 960, y: 364, w: 24, h: 116 }, { x: 960, y: 610, w: 24, h: 40 },
      { x: 24, y: 650, w: 626, h: 24 }, { x: 850, y: 650, w: 380, h: 24 },
      { x: 1430, y: 650, w: 146, h: 24 }
    ];
  }
  function makeElectricTroubleObstacles() {
    return [
      { x: 100, y: 465, w: 132, h: 82 }, { x: 285, y: 488, w: 48, h: 94 },
      { x: 520, y: 410, w: 68, h: 40 }, { x: 738, y: 690, w: 88, h: 52 },
      { x: 1055, y: 405, w: 92, h: 64 }, { x: 1380, y: 420, w: 92, h: 74 },
      { x: 1080, y: 810, w: 96, h: 54 }, { x: 330, y: 780, w: 82, h: 48 }
    ];
  }
  function makeShadowsAwakeWalls() {
    return [
      { x: 0, y: 0, w: 1600, h: 24 }, { x: 0, y: 0, w: 24, h: 1000 },
      { x: 1576, y: 0, w: 24, h: 1000 }, { x: 0, y: 976, w: 1600, h: 24 },
      { x: 24, y: 340, w: 216, h: 24 }, { x: 360, y: 340, w: 320, h: 24 },
      { x: 800, y: 340, w: 430, h: 24 }, { x: 1350, y: 340, w: 226, h: 24 },
      { x: 520, y: 24, w: 24, h: 116 }, { x: 520, y: 252, w: 24, h: 88 },
      { x: 520, y: 364, w: 24, h: 146 }, { x: 520, y: 620, w: 24, h: 70 },
      { x: 520, y: 810, w: 24, h: 166 },
      { x: 1080, y: 24, w: 24, h: 116 }, { x: 1080, y: 252, w: 24, h: 88 },
      { x: 1080, y: 364, w: 24, h: 126 }, { x: 1080, y: 590, w: 24, h: 170 },
      { x: 1080, y: 850, w: 24, h: 126 },
      { x: 24, y: 690, w: 576, h: 24 }, { x: 760, y: 690, w: 420, h: 24 },
      { x: 1380, y: 690, w: 196, h: 24 }
    ];
  }
  function makeShadowsAwakeObstacles() {
    return [
      { x: 95, y: 460, w: 132, h: 62 }, { x: 400, y: 455, w: 74, h: 86 },
      { x: 610, y: 405, w: 100, h: 44 }, { x: 930, y: 445, w: 72, h: 78 },
      { x: 1190, y: 405, w: 86, h: 58 }, { x: 1450, y: 440, w: 76, h: 72 },
      { x: 665, y: 820, w: 92, h: 56 }, { x: 1195, y: 800, w: 94, h: 52 }
    ];
  }
  function makeFloodedStationWalls() {
    return [
      { x: 0, y: 0, w: 1600, h: 24 }, { x: 0, y: 0, w: 24, h: 1000 },
      { x: 1576, y: 0, w: 24, h: 1000 }, { x: 0, y: 976, w: 1600, h: 24 },
      { x: 24, y: 330, w: 706, h: 24 }, { x: 870, y: 330, w: 706, h: 24 },
      { x: 24, y: 680, w: 706, h: 24 }, { x: 870, y: 680, w: 706, h: 24 },
      { x: 520, y: 24, w: 24, h: 105 }, { x: 520, y: 220, w: 24, h: 110 },
      { x: 1080, y: 24, w: 24, h: 145 }, { x: 1080, y: 250, w: 24, h: 80 },
      { x: 520, y: 354, w: 24, h: 84 }, { x: 520, y: 555, w: 24, h: 115 },
      { x: 1080, y: 354, w: 24, h: 105 }, { x: 1080, y: 560, w: 24, h: 110 },
      { x: 520, y: 704, w: 24, h: 112 }, { x: 520, y: 900, w: 24, h: 76 },
      { x: 1080, y: 704, w: 24, h: 112 }, { x: 1080, y: 900, w: 24, h: 76 }
    ];
  }
  function makeFloodedStationObstacles() {
    return [
      { x: 115, y: 250, w: 112, h: 38 }, { x: 455, y: 75, w: 40, h: 80 },
      { x: 635, y: 410, w: 64, h: 92 }, { x: 900, y: 520, w: 78, h: 56 },
      { x: 1320, y: 425, w: 102, h: 52 }, { x: 280, y: 750, w: 74, h: 92 },
      { x: 850, y: 735, w: 66, h: 70 }, { x: 1370, y: 750, w: 65, h: 76 }
    ];
  }
  function makeEmergencyModeWalls() {
    return [
      { x: 0, y: 0, w: 1600, h: 24 }, { x: 0, y: 0, w: 24, h: 1000 },
      { x: 1576, y: 0, w: 24, h: 1000 }, { x: 0, y: 976, w: 1600, h: 24 },
      { x: 24, y: 300, w: 566, h: 24 }, { x: 710, y: 300, w: 866, h: 24 },
      { x: 24, y: 650, w: 566, h: 24 }, { x: 690, y: 650, w: 886, h: 24 },
      { x: 520, y: 24, w: 24, h: 105 }, { x: 520, y: 215, w: 24, h: 85 },
      { x: 520, y: 324, w: 24, h: 120 }, { x: 520, y: 526, w: 24, h: 124 },
      { x: 1068, y: 324, w: 24, h: 106 }, { x: 1068, y: 530, w: 24, h: 120 },
      { x: 520, y: 674, w: 24, h: 100 }, { x: 520, y: 900, w: 24, h: 76 },
      { x: 1080, y: 674, w: 24, h: 118 }, { x: 1080, y: 900, w: 24, h: 76 }
    ];
  }
  function makeEmergencyModeObstacles() {
    return [
      { x: 165, y: 420, w: 96, h: 62 }, { x: 350, y: 500, w: 72, h: 84 },
      { x: 755, y: 370, w: 62, h: 52 }, { x: 1225, y: 385, w: 78, h: 54 },
      { x: 720, y: 760, w: 76, h: 55 }, { x: 1280, y: 760, w: 86, h: 58 }
    ];
  }
  function makeLostUndergroundWalls() {
    return [
      { x: 0, y: 0, w: 1600, h: 24 }, { x: 0, y: 0, w: 24, h: 1000 },
      { x: 1576, y: 0, w: 24, h: 1000 }, { x: 0, y: 976, w: 1600, h: 24 },
      { x: 24, y: 300, w: 226, h: 24 }, { x: 340, y: 300, w: 410, h: 24 },
      { x: 850, y: 300, w: 410, h: 24 }, { x: 1360, y: 300, w: 216, h: 24 },
      { x: 24, y: 650, w: 196, h: 24 }, { x: 320, y: 650, w: 410, h: 24 },
      { x: 870, y: 650, w: 410, h: 24 }, { x: 1380, y: 650, w: 196, h: 24 },
      { x: 520, y: 24, w: 24, h: 91 }, { x: 520, y: 220, w: 24, h: 80 },
      { x: 520, y: 324, w: 24, h: 71 }, { x: 520, y: 520, w: 24, h: 130 },
      { x: 520, y: 674, w: 24, h: 302 },
      { x: 1080, y: 24, w: 24, h: 81 }, { x: 1080, y: 220, w: 24, h: 80 },
      { x: 1080, y: 324, w: 24, h: 71 }, { x: 1080, y: 520, w: 24, h: 130 },
      { x: 1080, y: 674, w: 24, h: 106 }, { x: 1080, y: 880, w: 24, h: 96 },
      { x: 250, y: 24, w: 18, h: 84 }, { x: 250, y: 205, w: 18, h: 95 },
      { x: 185, y: 344, w: 18, h: 90 }, { x: 185, y: 510, w: 18, h: 118 },
      { x: 350, y: 674, w: 24, h: 110 }, { x: 350, y: 856, w: 24, h: 120 },
      { x: 680, y: 324, w: 20, h: 82 }, { x: 680, y: 492, w: 20, h: 132 },
      { x: 930, y: 324, w: 20, h: 72 }, { x: 930, y: 500, w: 20, h: 124 }
    ];
  }
  function makeLostUndergroundObstacles() {
    return [
      { x: 310, y: 62, w: 72, h: 36 }, { x: 640, y: 205, w: 95, h: 40 },
      { x: 1175, y: 195, w: 72, h: 48 }, { x: 160, y: 470, w: 72, h: 44 },
      { x: 955, y: 550, w: 68, h: 48 }, { x: 1180, y: 430, w: 74, h: 42 },
      { x: 1490, y: 385, w: 48, h: 58 }, { x: 1215, y: 720, w: 90, h: 44 }
    ];
  }
  function makeLightningStormWalls() {
    return [
      { x: 0, y: 0, w: 1600, h: 24 }, { x: 0, y: 0, w: 24, h: 1000 },
      { x: 1576, y: 0, w: 24, h: 1000 }, { x: 0, y: 976, w: 1600, h: 24 },
      { x: 520, y: 24, w: 24, h: 112 }, { x: 520, y: 252, w: 24, h: 108 },
      { x: 1080, y: 24, w: 24, h: 112 }, { x: 1080, y: 252, w: 24, h: 108 },
      { x: 24, y: 360, w: 226, h: 24 }, { x: 370, y: 360, w: 390, h: 24 },
      { x: 880, y: 360, w: 350, h: 24 }, { x: 1350, y: 360, w: 226, h: 24 },
      { x: 260, y: 24, w: 20, h: 94 }, { x: 260, y: 198, w: 20, h: 162 }
    ];
  }
  function makeLightningStormObstacles() {
    return [
      { x: 370, y: 485, w: 100, h: 64 }, { x: 585, y: 600, w: 72, h: 92 },
      { x: 945, y: 410, w: 100, h: 58 }, { x: 1125, y: 620, w: 88, h: 78 },
      { x: 1365, y: 455, w: 74, h: 90 }, { x: 480, y: 790, w: 96, h: 58 },
      { x: 835, y: 800, w: 110, h: 54 }, { x: 1450, y: 615, w: 72, h: 64 }
    ];
  }
  function makeLastPowerSourceWalls() {
    return [
      { x: 0, y: 0, w: 1600, h: 24 }, { x: 0, y: 0, w: 24, h: 1000 },
      { x: 1576, y: 0, w: 24, h: 1000 }, { x: 0, y: 976, w: 1600, h: 24 },
      { x: 24, y: 360, w: 210, h: 24 }, { x: 420, y: 360, w: 300, h: 24 },
      { x: 900, y: 360, w: 320, h: 24 }, { x: 1380, y: 360, w: 196, h: 24 },
      { x: 520, y: 24, w: 24, h: 112 }, { x: 520, y: 254, w: 24, h: 106 },
      { x: 1080, y: 24, w: 24, h: 112 }, { x: 1080, y: 254, w: 24, h: 106 },
      { x: 24, y: 700, w: 496, h: 24 }, { x: 520, y: 384, w: 24, h: 592 },
      { x: 520, y: 700, w: 200, h: 24 }, { x: 880, y: 700, w: 200, h: 24 },
      { x: 1080, y: 384, w: 24, h: 116 }, { x: 1080, y: 600, w: 24, h: 376 },
      { x: 1104, y: 700, w: 106, h: 24 }, { x: 1390, y: 700, w: 186, h: 24 },
      { x: 1300, y: 384, w: 24, h: 174 }, { x: 1300, y: 660, w: 24, h: 240 }
    ];
  }
  function makeLastPowerSourceObstacles() {
    return [
      { x: 130, y: 245, w: 82, h: 42 }, { x: 610, y: 405, w: 84, h: 52 },
      { x: 930, y: 420, w: 78, h: 54 }, { x: 1160, y: 405, w: 84, h: 58 },
      { x: 1085, y: 615, w: 92, h: 56 }, { x: 600, y: 780, w: 86, h: 54 },
      { x: 920, y: 770, w: 94, h: 60 }, { x: 1430, y: 785, w: 82, h: 56 }
    ];
  }
  function makeLastPowerSourceFurniture() {
    return [
      { x: 168, y: 195, w: 64, h: 28, type: "console" },
      { x: 645, y: 470, w: 58, h: 36, type: "rack" },
      { x: 935, y: 475, w: 70, h: 32, type: "console" },
      { x: 590, y: 850, w: 76, h: 30, type: "rack" },
      { x: 1380, y: 430, w: 72, h: 32, type: "console" }
    ];
  }
  function makeFinalRestorationWalls() {
    return [
      { x: 0, y: 0, w: 1600, h: 24 }, { x: 0, y: 0, w: 24, h: 1000 },
      { x: 1576, y: 0, w: 24, h: 1000 }, { x: 0, y: 976, w: 1600, h: 24 },
      { x: 520, y: 24, w: 24, h: 336 }, { x: 1080, y: 24, w: 24, h: 336 },
      { x: 24, y: 360, w: 226, h: 24 }, { x: 370, y: 360, w: 150, h: 24 },
      { x: 544, y: 360, w: 216, h: 24 }, { x: 880, y: 360, w: 200, h: 24 },
      { x: 1104, y: 360, w: 126, h: 24 }, { x: 1350, y: 360, w: 226, h: 24 },
      { x: 520, y: 384, w: 24, h: 46 }, { x: 520, y: 570, w: 24, h: 118 },
      { x: 1080, y: 384, w: 24, h: 46 }, { x: 1080, y: 570, w: 24, h: 118 },
      { x: 24, y: 688, w: 226, h: 24 }, { x: 370, y: 688, w: 350, h: 24 },
      { x: 880, y: 688, w: 224, h: 24 }, { x: 1230, y: 688, w: 346, h: 24 },
      { x: 520, y: 712, w: 24, h: 264 }, { x: 1080, y: 712, w: 24, h: 264 }
    ];
  }
  function makeFinalRestorationObstacles() {
    return [
      { x: 92, y: 258, w: 72, h: 46 }, { x: 392, y: 650, w: 74, h: 48 },
      { x: 615, y: 420, w: 66, h: 52 }, { x: 922, y: 420, w: 66, h: 52 },
      { x: 1130, y: 650, w: 78, h: 48 }, { x: 1422, y: 258, w: 72, h: 46 }
    ];
  }
  function makeFinalRestorationFurniture() {
    return [
      { x: 220, y: 245, w: 62, h: 30, type: "console" },
      { x: 700, y: 250, w: 64, h: 30, type: "console" },
      { x: 1195, y: 245, w: 64, h: 30, type: "console" },
      { x: 120, y: 640, w: 74, h: 34, type: "rack" },
      { x: 1400, y: 640, w: 74, h: 34, type: "rack" }
    ];
  }
  function makeEmergencyModeFurniture() {
    return [
      { x: 155, y: 195, w: 72, h: 34, type: "console" },
      { x: 580, y: 410, w: 92, h: 48, type: "rack" },
      { x: 900, y: 365, w: 70, h: 34, type: "console" },
      { x: 1180, y: 555, w: 88, h: 36, type: "rack" },
      { x: 1100, y: 800, w: 94, h: 38, type: "console" }
    ];
  }
  function makeDarkCorridorFurniture() {
    return [
      { x: 110, y: 340, w: 86, h: 32, type: "console" },
      { x: 300, y: 440, w: 58, h: 70, type: "rack" },
      { x: 1100, y: 300, w: 84, h: 34, type: "console" },
      { x: 1450, y: 390, w: 62, h: 76, type: "rack" },
      { x: 250, y: 650, w: 90, h: 34, type: "crate" },
      { x: 590, y: 700, w: 70, h: 62, type: "rack" },
      { x: 1370, y: 600, w: 82, h: 32, type: "console" },
      { x: 132, y: 850, w: 92, h: 30, type: "crate" }
    ];
  }
  function makeDecor(index) {
    const result = [];
    const count = index === 0 ? 28 : 80;
    for (let i = 0; i < count; i++) {
      const x = (i * 197 + index * 113) % game.world.width;
      const y = (i * 131 + index * 79) % game.world.height;
      result.push({ x, y, type: i % 4, phase: i * 0.73 });
    }
    return result;
  }
  function updateObjective(text) { $("objective-text").textContent = text; }
  function updateCoreObjective() {
    game.coreStep = game.restored < 4 ? game.restored
      : game.inventory.energyCells < 2 ? 4
        : !game.coreRoutingComplete ? 5
          : !game.coreStabilized ? 6 : 7;
    if (game.coreFailure && game.coreFailure.phase === "offline") {
      const failedSwitch = game.coreSwitches[game.coreFailure.switchId];
      updateObjective(`System failure · reactivate ${failedSwitch.label}`);
    } else if (game.restored < 4) {
      updateObjective(`Restore power station ${String(game.restored + 1).padStart(2, "0")} · ${game.restored}/4 sections online`);
    } else if (game.inventory.energyCells < 2) {
      updateObjective(`Collect essential energy cells · ${game.inventory.energyCells}/2 secured`);
    } else if (!game.coreRoutingArmed) {
      updateObjective("Access the central control terminal");
    } else if (!game.coreRoutingComplete) {
      updateObjective("Route power · NODE 03 → 01 → 04 → 02");
    } else if (!game.coreStabilized) {
      updateObjective("Stabilize the remaining energy source");
    } else {
      updateObjective("Reach the final mission entrance");
    }
  }
  function setTutorialStep(step, notify = true) {
    if (step !== game.tutorialStep + 1) return;
    game.tutorialStep = step;
    const text = tutorialObjectives[step];
    if (text) { updateObjective(text); if (notify) showToast(text); }
  }

  function activateFloodPump(pump) {
    if (pump.active) {
      showToast(`${pump.label} is already running · basin level ${Math.round(game.waterZones.find((zone) => zone.stage === pump.stage).level * 100)}%`);
      return;
    }
    if (pump.stage === 1 && !game.generators[0].repaired) {
      showToast("PUMP 02 INTERLOCKED · Repair Generator 01 to restart the turbine circuit");
      return;
    }
    pump.active = true;
    const zone = game.waterZones.find((item) => item.stage === pump.stage);
    if (!zone) return;
    zone.target = .32;
    zone.drainAnnounced = false;
    game.waterStep = pump.stage === 0 ? 1 : 4;
    game.score += 100;
    game.disturbance = { x: pump.x, y: pump.y, radius: 300, until: game.time + 2.5 };
    burst(pump.x, pump.y, "#68e5e8", 22);
    activateAudioHook(pump.stage === 0 ? 460 : 620, .24, "triangle");
    updateObjective(pump.stage === 0
      ? "Pump 01 running · first basin draining · find repair supplies"
      : "Pump 02 running · lower basin draining · stay clear of live-cable warnings");
    showToast(`${pump.label} ONLINE · water level falling · marked paths will open when safe`);
    invalidateNavigation();
    updateHud();
  }
  function interactWithFloodedStation() {
    const pump = game.waterPumps
      .filter((item) => distance(game.player, item) < GENERATOR_INTERACT_RADIUS)
      .sort((a, b) => distance(game.player, a) - distance(game.player, b))[0];
    if (!pump) return false;
    activateFloodPump(pump);
    return true;
  }
  function updateFloodedWater(dt) {
    if (game.levelIndex !== 4) return;
    for (const zone of game.waterZones) {
      const previous = zone.level;
      zone.level = approach(zone.level, zone.target, dt * .34);
      if (zone.stage >= 0 && previous > .58 && zone.level <= .58 && !zone.drainAnnounced) {
        zone.drainAnnounced = true;
        game.waterStep = zone.stage === 0 ? 2 : 5;
        invalidateNavigation();
        if (zone.stage === 0) {
          updateObjective("Basin 01 drained · collect repair supplies and repair Generator 01");
          showToast("WATER LEVEL SAFE · Basin 01 and Generator 01 are accessible");
          burst(800, 490, "#6fe5e7", 18);
        } else {
          updateObjective("Basin 02 safe · repair Generators 02 and 03");
          showToast("LOWER BASIN DRAINED · Both remaining generators are accessible");
          burst(800, 820, "#6fe5e7", 24);
        }
      }
    }
  }
  function updateEmergencyMode(dt) {
    if (game.levelIndex !== 5) return;
    if (!game.emergencyStabilized) {
      const previousPower = game.emergencyPower;
      game.emergencyPower = Math.max(0, game.emergencyPower - dt * .48);
      if (previousPower > 25 && game.emergencyPower <= 25) {
        showToast("EMERGENCY POWER CRITICAL · activate the marked switches to recharge the backup bus");
      }
      if (game.emergencyPower === 0 && !game.emergencyBlackout) {
        game.emergencyBlackout = true;
        invalidateNavigation();
        showToast("CRITICAL POWER · machinery cycles are accelerating; emergency switches still work");
      } else if (game.emergencyPower > 12 && game.emergencyBlackout) {
        game.emergencyBlackout = false;
        invalidateNavigation();
        showToast("BACKUP CURRENT RECOVERED · machinery cycle slowed");
      }
    } else {
      game.emergencyPower = 100;
    }
    if (!game.emergencyEntered && distance(game.player, { x: 110, y: 145 }) > 58) {
      game.emergencyEntered = true;
      game.emergencyStep = 1;
      updateObjective("Activate Control Panel A · its display gives the full sequence clue");
      showToast("FACILITY ENTERED · Follow the illuminated route to Control Panel A");
    }
    for (const machine of game.emergencyMachines) {
      const period = game.emergencyBlackout ? 9 : 12;
      const phase = (game.time + machine.phase) % period;
      const cycle = Math.floor((game.time + machine.phase) / period);
      const warning = phase >= period - 5 && phase < period - 2;
      const active = phase >= period - 2;
      if (warning && machine.warningCycle !== cycle) {
        machine.warningCycle = cycle;
        showToast(`MACHINERY SHIFT · Press cycles in ${Math.ceil(period - 2 - phase)} seconds · move clear`);
      }
      if (active !== machine.active) {
        machine.active = active;
        invalidateNavigation();
        if (active && collides(game.player.x, game.player.y, PLAYER_RADIUS)) recoverPlayerPosition(game.player);
      }
      machine.warning = warning;
      machine.countdown = warning ? Math.ceil(period - 2 - phase) : 0;
    }
  }
  function updateLostUnderground(dt) {
    if (game.levelIndex !== 6) return;
    if (!game.undergroundEntered && distance(game.player, { x: 110, y: 145 }) > 58) {
      game.undergroundEntered = true;
      game.undergroundStep = Math.max(game.undergroundStep, 1);
      updateObjective("Find and activate the first navigation terminal");
      showToast("FACILITY ENTERED · Explore nearby rooms to reveal them on your minimap");
    }
    game.undergroundTerminals.forEach((terminal) => { terminal.pulse += dt * 2.4; });
    game.undergroundNodes.forEach((node) => { node.pulse += dt * 2.2; });
    game.undergroundMovables.forEach((item) => { item.pulse += dt * 2; });
    if (game.undergroundPowerSwitch) game.undergroundPowerSwitch.pulse += dt * 2.5;
    markUndergroundExploration();
  }
  function updateLightningStorm(dt) {
    if (game.levelIndex !== 7) return;
    if (!game.stormEntered && distance(game.player, { x: 110, y: 145 }) > 82) {
      game.stormEntered = true;
      game.stormStep = 1;
      updateObjective("Find the first damaged generator");
      showToast("FACILITY ENTERED · Follow the cyan cables to Generator 01");
    }

    game.stormIntensity = approach(
      game.stormIntensity,
      game.stormStabilized ? .16 : game.stormTarget,
      dt * (game.stormStabilized ? .055 : .045)
    );
    if (!game.stormStabilized && game.time >= game.stormTargetAt) {
      game.stormTarget = .36 + Math.random() * .58;
      game.stormTargetAt = game.time + 13 + Math.random() * 10;
    }
    game.stormFlash = Math.max(0, game.stormFlash - dt * 2.4);
    game.stormRain.forEach((drop) => {
      drop.x -= dt * (42 + game.stormIntensity * 36);
      drop.y += dt * drop.speed;
      if (drop.y > game.world.height + 16) {
        drop.y = -drop.length;
        drop.x = Math.random() * game.world.width;
      }
      if (drop.x < -16) drop.x = game.world.width + 12;
    });

    if (!game.stormStabilized && game.time >= game.stormNextStrike) {
      const strikes = [
        { x: 650, y: 420 }, { x: 1080, y: 430 }, { x: 1035, y: 700 },
        { x: 1430, y: 580 }, { x: 720, y: 760 }, { x: 390, y: 450 }
      ];
      const strike = strikes[Math.floor(Math.random() * strikes.length)];
      game.stormStrike = strike;
      game.stormFlash = .9;
      game.stormBolt = [];
      let boltX = strike.x + (Math.random() - .5) * 90;
      for (let segment = 0; segment <= 9; segment++) {
        const boltY = 24 + (strike.y - 24) * (segment / 9);
        if (segment === 9) boltX = strike.x;
        game.stormBolt.push({ x: boltX, y: boltY });
        boltX += (Math.random() - .5) * 68;
      }
      game.disturbance = { x: strike.x, y: strike.y, radius: 360, until: game.time + 2.2 };
      game.enemies.forEach((enemy) => {
        if (distance(enemy, strike) < 300) enemy.stormRetreatUntil = game.time + 2.4;
      });
      activateAudioHook(62 + Math.random() * 24, .38, "sawtooth");
      if (Math.random() < .18 + game.stormIntensity * .3) {
        game.stormOutageUntil = game.time + 3.8;
        game.stormOutageCount++;
        showToast("LIGHTNING OUTAGE · Backup lights will return in a few seconds");
      } else {
        showToast("LIGHTNING FLASH · The shadow recoils from the sudden light");
      }
      game.stormNextStrike = game.time + 7 + Math.random() * 7 + (1 - game.stormIntensity) * 4;
    }

    if (game.stormOutageActive && game.time >= game.stormOutageUntil) {
      game.stormOutageActive = false;
      showToast("BACKUP CIRCUIT RESTORED · Emergency lights are back online");
    } else if (game.stormOutageUntil > game.time) {
      game.stormOutageActive = true;
    }

    if (game.stormStabilized) {
      game.stormHazards.forEach((hazard) => { hazard.warning = false; hazard.active = false; });
      game.stormHazardPhase = "idle";
      return;
    }
    game.stormHazardTimer -= dt;
    const hazard = game.stormHazards[game.stormHazardIndex];
    if (!hazard) return;
    if (game.stormHazardPhase === "idle" && game.stormHazardTimer <= 0) {
      game.stormHazardPhase = "warning";
      game.stormHazardTimer = 4.5;
      hazard.warning = true;
      showToast("ARC ZONE WARNING · Flashing cables will become dangerous in 4 seconds");
    } else if (game.stormHazardPhase === "warning" && game.stormHazardTimer <= 0) {
      game.stormHazardPhase = "active";
      game.stormHazardTimer = 2.6;
      hazard.warning = false;
      hazard.active = true;
      showToast(game.stormBreakers[hazard.breakerId].active
        ? "ARC ZONE LIVE · Its protective breaker is holding"
        : "ARC ZONE LIVE · Move clear or retreat to a marked shelter");
    } else if (game.stormHazardPhase === "active" && game.stormHazardTimer <= 0) {
      hazard.active = false;
      game.stormHazardIndex = (game.stormHazardIndex + 1) % game.stormHazards.length;
      game.stormHazardPhase = "idle";
      game.stormHazardTimer = 5 + Math.random() * 3;
    }
  }
  function updateStormHazardDamage() {
    if (game.levelIndex !== 7 || game.stormStabilized || !game.player) return;
    const player = game.player;
    for (const hazard of game.stormHazards) {
      const breaker = game.stormBreakers[hazard.breakerId];
      if (!hazard.active || breaker && breaker.active) continue;
      const inside = player.x >= hazard.x - PLAYER_RADIUS && player.x <= hazard.x + hazard.w + PLAYER_RADIUS &&
        player.y >= hazard.y - PLAYER_RADIUS && player.y <= hazard.y + hazard.h + PLAYER_RADIUS;
      if (!inside || game.time < hazard.nextDamage) continue;
      hazard.nextDamage = game.time + 1.2;
      game.health = Math.max(0, game.health - 12);
      game.damageRecovery = Math.max(game.damageRecovery, .45);
      if (settings.shake) game.shake = 4;
      burst(player.x, player.y, "#75e9ff", 9);
      activateAudioHook(145, .14, "square");
      showToast("LIVE ARC · Get clear of the marked cable zone");
      if (game.health <= 0) finishLevel(false);
    }
  }
  function buildUndergroundBlockedMap() {
    const blocked = new Uint8Array(UNDERGROUND_MAP_COLUMNS * UNDERGROUND_MAP_ROWS);
    for (let row = 0; row < UNDERGROUND_MAP_ROWS; row++) {
      for (let column = 0; column < UNDERGROUND_MAP_COLUMNS; column++) {
        const x = column * UNDERGROUND_MAP_CELL + UNDERGROUND_MAP_CELL / 2;
        const y = row * UNDERGROUND_MAP_CELL + UNDERGROUND_MAP_CELL / 2;
        const index = row * UNDERGROUND_MAP_COLUMNS + column;
        if (game.walls.some((wall) => x >= wall.x && x <= wall.x + wall.w && y >= wall.y && y <= wall.y + wall.h)) blocked[index] = 1;
      }
    }
    return blocked;
  }
  function markUndergroundExploration() {
    if (game.levelIndex !== 6 || !game.undergroundExplored || !game.player) return;
    const column = Math.floor(game.player.x / UNDERGROUND_MAP_CELL);
    const row = Math.floor(game.player.y / UNDERGROUND_MAP_CELL);
    const radius = game.player.lightOn && game.battery > 0 ? 2 : 1;
    for (let y = row - radius; y <= row + radius; y++) {
      for (let x = column - radius; x <= column + radius; x++) {
        if (x < 0 || y < 0 || x >= UNDERGROUND_MAP_COLUMNS || y >= UNDERGROUND_MAP_ROWS) continue;
        if ((x - column) ** 2 + (y - row) ** 2 > radius ** 2 + .5) continue;
        game.undergroundExplored[y * UNDERGROUND_MAP_COLUMNS + x] = 1;
      }
    }
  }
  function drawUndergroundMinimap() {
    const shell = $("underground-map-shell");
    const map = $("underground-minimap");
    shell.hidden = game.levelIndex !== 6;
    if (shell.hidden || !game.undergroundExplored) return;
    const mapContext = map.getContext("2d");
    const width = map.width, height = map.height;
    mapContext.clearRect(0, 0, width, height);
    mapContext.fillStyle = "#060b15";
    mapContext.fillRect(0, 0, width, height);
    const cellWidth = width / UNDERGROUND_MAP_COLUMNS;
    const cellHeight = height / UNDERGROUND_MAP_ROWS;
    for (let row = 0; row < UNDERGROUND_MAP_ROWS; row++) {
      for (let column = 0; column < UNDERGROUND_MAP_COLUMNS; column++) {
        const index = row * UNDERGROUND_MAP_COLUMNS + column;
        if (!game.undergroundExplored[index]) continue;
        mapContext.fillStyle = game.undergroundMapBlocked && game.undergroundMapBlocked[index]
          ? "#40445a"
          : "#18283c";
        mapContext.fillRect(column * cellWidth + .5, row * cellHeight + .5, cellWidth - 1, cellHeight - 1);
      }
    }
    mapContext.fillStyle = "rgba(102,131,171,.68)";
    for (const wall of game.walls) {
      const left = Math.max(0, Math.floor(wall.x / UNDERGROUND_MAP_CELL));
      const right = Math.min(UNDERGROUND_MAP_COLUMNS - 1, Math.floor((wall.x + wall.w) / UNDERGROUND_MAP_CELL));
      const top = Math.max(0, Math.floor(wall.y / UNDERGROUND_MAP_CELL));
      const bottom = Math.min(UNDERGROUND_MAP_ROWS - 1, Math.floor((wall.y + wall.h) / UNDERGROUND_MAP_CELL));
      let revealed = false;
      for (let row = top; row <= bottom && !revealed; row++) {
        for (let column = left; column <= right; column++) {
          if (game.undergroundExplored[row * UNDERGROUND_MAP_COLUMNS + column]) { revealed = true; break; }
        }
      }
      if (revealed) mapContext.fillRect(wall.x / game.world.width * width, wall.y / game.world.height * height,
        Math.max(1, wall.w / game.world.width * width), Math.max(1, wall.h / game.world.height * height));
    }
    if (game.undergroundRouteRevealed) {
      mapContext.save();
      mapContext.strokeStyle = "rgba(100,224,227,.9)";
      mapContext.lineWidth = 2;
      mapContext.setLineDash([3, 2]);
      mapContext.beginPath();
      mapContext.moveTo(800 / game.world.width * width, 455 / game.world.height * height);
      mapContext.lineTo(800 / game.world.width * width, 625 / game.world.height * height);
      mapContext.lineTo(800 / game.world.width * width, 700 / game.world.height * height);
      mapContext.lineTo(800 / game.world.width * width, 875 / game.world.height * height);
      mapContext.stroke();
      mapContext.restore();
    }
    const drawMarker = (point, color, radius) => {
      const column = Math.floor(point.x / UNDERGROUND_MAP_CELL);
      const row = Math.floor(point.y / UNDERGROUND_MAP_CELL);
      if (!game.undergroundExplored[row * UNDERGROUND_MAP_COLUMNS + column]) return;
      mapContext.fillStyle = color;
      mapContext.beginPath();
      mapContext.arc(point.x / game.world.width * width, point.y / game.world.height * height, radius, 0, Math.PI * 2);
      mapContext.fill();
    };
    game.undergroundTerminals.forEach((terminal) => drawMarker(terminal, terminal.active ? "#70e6d0" : "#b794ff", 2.2));
    if (game.undergroundRouteRevealed) drawMarker(game.generators[0], game.undergroundGeneratorRestored ? "#ffd46e" : "#ff9d76", 2.7);
    game.items.filter((item) => item.type === "keycard" || item.type === "energy")
      .forEach((item) => drawMarker(item, item.type === "keycard" ? "#ffe17b" : "#d0adff", 1.8));
    game.doors.filter((door) => door.locked)
      .forEach((door) => drawMarker({ x: door.x + door.w / 2, y: door.y + door.h / 2 }, "#ffad72", 2));
    game.undergroundMovables.filter((item) => !item.moved)
      .forEach((item) => drawMarker({ x: item.x + item.w / 2, y: item.y + item.h / 2 }, "#c7b2ff", 2));
    const playerX = game.player.x / game.world.width * width;
    const playerY = game.player.y / game.world.height * height;
    mapContext.fillStyle = "#f4fbff";
    mapContext.shadowColor = "#6bdcff";
    mapContext.shadowBlur = 7;
    mapContext.beginPath();
    mapContext.arc(playerX, playerY, 2.6, 0, Math.PI * 2);
    mapContext.fill();
    mapContext.shadowBlur = 0;
    $("underground-map-status").textContent = `${game.undergroundTerminalCount}/2 LINKS${game.undergroundRouteRevealed ? " · ROUTE FOUND" : ""}`;
    map.setAttribute("aria-label", `Underground map. ${game.undergroundTerminalCount} of 2 navigation terminals active${game.undergroundRouteRevealed ? ", main generator route revealed" : ""}. Nearby explored rooms are shown.`);
  }
  function interactWithEmergencyMode() {
    const panel = game.emergencyPanels.find((item) =>
      distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    if (panel) {
      if (panel.active) {
        showToast(`${panel.label} already latched · follow the route display`);
        return true;
      }
      if (panel.id !== game.emergencyPanelStep) {
        game.emergencyPanels.forEach((item) => { item.active = false; });
        game.emergencyPanelStep = 0;
        game.emergencyStep = game.emergencyEntered ? 1 : 0;
        game.emergencyPower = Math.max(0, game.emergencyPower - 8);
        showToast("SEQUENCE REJECTED · Read Panel A's A → B → C clue and retry from the start");
        updateObjective(game.emergencyEntered
          ? "Sequence reset · reactivate Control Panel A, then follow A → B → C"
          : "Enter the emergency facility");
        burst(panel.x, panel.y, "#ff6d61", 12);
        updateHud();
        return true;
      }
      panel.active = true;
      game.emergencyPanelStep++;
      game.emergencyPower = Math.min(100, game.emergencyPower + 18);
      game.score += 250;
      burst(panel.x, panel.y, "#58dfff", 20);
      activateAudioHook(560 + panel.id * 120, .18, "triangle");
      if (panel.id === 0) {
        game.emergencyStep = 2;
        updateObjective("Panel A online · activate the nearby machinery power switch");
      } else if (panel.id === 1) {
        game.emergencyStep = 4;
        updateObjective(game.emergencyDoors[1].unlocked
          ? "Panel B online · continue to Control Panel C"
          : "Panel B online · activate the timed maintenance switch");
      } else {
        game.emergencyStep = 6;
        game.emergencyDoors[2].unlocked = true;
        invalidateNavigation();
        updateObjective("All control panels online · enter the generator chamber and repair the backup generator");
      }
      showToast(`${panel.label} ONLINE · ${panel.id < 2 ? `NEXT: PANEL ${String.fromCharCode(66 + panel.id)}` : "GENERATOR CHAMBER UNLOCKED"}`);
      updateHud();
      return true;
    }

    const emergencySwitch = game.emergencySwitches.find((item) =>
      distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    if (emergencySwitch) {
      if (emergencySwitch.id === 0 && game.emergencyPanelStep < 1) {
        showToast("MACHINERY SWITCH INTERLOCKED · activate Control Panel A first");
        return true;
      }
      if (emergencySwitch.id === 1 && game.emergencyPanelStep < 2) {
        showToast("MAINTENANCE SWITCH INTERLOCKED · activate Panel B after Panel A");
        return true;
      }
      if (emergencySwitch.id === 2) {
        if (!game.generators[0].repaired) {
          showToast("STABILIZER INTERLOCKED · repair the main backup generator first");
          return true;
        }
        if (game.emergencyStabilized) {
          showToast("EMERGENCY SYSTEM STABLE · proceed to the exit");
          return true;
        }
      }
      if (emergencySwitch.activeUntil > game.time) {
        showToast(`${emergencySwitch.label} is active · safe light ${Math.ceil(emergencySwitch.activeUntil - game.time)}s`);
        return true;
      }
      if (emergencySwitch.cooldownUntil > game.time) {
        showToast(`${emergencySwitch.label} recharging · ${Math.ceil(emergencySwitch.cooldownUntil - game.time)}s`);
        return true;
      }
      emergencySwitch.activeUntil = game.time + 16;
      emergencySwitch.cooldownUntil = game.time + 25;
      emergencySwitch.used = true;
      game.emergencyPower = Math.min(100, game.emergencyPower + 12);
      game.disturbance = { x: emergencySwitch.x, y: emergencySwitch.y, radius: 360, until: game.time + 2.5 };
      if (emergencySwitch.doorId !== null) {
        const door = game.emergencyDoors[emergencySwitch.doorId];
        door.unlocked = true;
        invalidateNavigation();
        burst(door.x + door.w / 2, door.y + door.h / 2, "#6fe6cd", 16);
      }
      if (emergencySwitch.id === 0) {
        game.emergencyStep = Math.max(game.emergencyStep, 3);
        updateObjective("Machinery room powered · activate Control Panel B in the central chamber");
      } else if (emergencySwitch.id === 1) {
        game.emergencyStep = Math.max(game.emergencyStep, 5);
        updateObjective("Maintenance corridor unlocked · activate Control Panel C");
      } else {
        game.emergencyStabilized = true;
        game.emergencyBlackout = false;
        game.emergencyPower = 100;
        game.emergencyStep = 8;
        game.exit.unlocked = true;
        invalidateNavigation();
        burst(game.exit.x, game.exit.y, "#6cf2d5", 36);
        burst(emergencySwitch.x, emergencySwitch.y, "#ffbf5d", 30);
        updateObjective("EMERGENCY SYSTEM STABLE · reach the final exit");
      }
      game.score += emergencySwitch.id === 2 ? 400 : 100;
      burst(emergencySwitch.x, emergencySwitch.y, "#ff805e", 18);
      activateAudioHook(emergencySwitch.id === 2 ? 860 : 680, .24, "triangle");
      showToast(emergencySwitch.id === 2
        ? "EMERGENCY SYSTEM STABILIZED · exit unlocked · move!"
        : `${emergencySwitch.label} ONLINE · door latched open · safe light active for 16s`);
      updateHud();
      return true;
    }

    const generator = game.generators.find((item) =>
      !item.repaired && distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    if (generator) {
      if (game.emergencyPanelStep < 3) {
        showToast("GENERATOR INTERLOCKED · complete the A → B → C control-panel sequence");
        return true;
      }
      if (game.kits <= 0) {
        showToast("NO REPAIR KIT · search the marked supply crates before approaching the generator");
        return true;
      }
      beginGeneratorRepair(generator);
      return true;
    }
    return false;
  }

  function movePlayer(dx, dy, dt) {
    const p = game.player;
    blockedMoveFeedback = Math.max(0, blockedMoveFeedback - dt);
    const length = Math.hypot(dx, dy);
    if (length > 0) {
      dx /= length; dy /= length;
      p.facing = Math.atan2(dy, dx);
    }
    recoverPlayerPosition(p);
    const hazard = game.hazard;
    const inSurgeZone = hazard && hazard.active &&
      p.x >= hazard.x && p.x <= hazard.x + hazard.w &&
      p.y >= hazard.y && p.y <= hazard.y + hazard.h;
    const waterZone = game.levelIndex === 4 && game.waterZones.find((zone) =>
      p.x >= zone.x && p.x <= zone.x + zone.w && p.y >= zone.y && p.y <= zone.y + zone.h);
    const speedScale = (inSurgeZone ? .55 : 1) * (waterZone ? (waterZone.level > .65 ? .48 : .76) : 1);
    const current = game.levelIndex === 4 && game.waterCurrents.find((stream) =>
      p.x >= stream.x && p.x <= stream.x + stream.w && p.y >= stream.y && p.y <= stream.y + stream.h);
    const currentStrength = current ? .55 + Math.sin(game.time * 2.2 + current.phase) * .16 : 0;
    const conveyor = game.levelIndex === 5 && game.emergencyConveyors.find((belt) =>
      p.x >= belt.x && p.x <= belt.x + belt.w && p.y >= belt.y && p.y <= belt.y + belt.h);
    const conveyorSpeed = conveyor ? conveyor.speed * Math.sin(game.time * .8 + conveyor.phase) : 0;
    const targetVx = dx * PLAYER_SPEED * speedScale + (current ? current.vx * currentStrength : 0) + conveyorSpeed;
    const targetVy = dy * PLAYER_SPEED * speedScale + (current ? current.vy * currentStrength : 0);
    const acceleration = length > 0 ? PLAYER_ACCELERATION : PLAYER_DECELERATION;
    p.vx = approach(p.vx, targetVx, acceleration * dt);
    p.vy = approach(p.vy, targetVy, acceleration * dt);
    const velocity = Math.hypot(p.vx, p.vy);
    if (velocity > PLAYER_SPEED) {
      p.vx *= PLAYER_SPEED / velocity;
      p.vy *= PLAYER_SPEED / velocity;
    }

    const startX = p.x, startY = p.y;
    const nextX = clamp(p.x + p.vx * dt, PLAYER_RADIUS, game.world.width - PLAYER_RADIUS);
    if (!collides(nextX, p.y, PLAYER_RADIUS)) p.x = nextX;
    else {
      p.vx = 0;
      blockedMoveFeedback = .24;
      blockedMoveAngle = p.facing;
    }
    const nextY = clamp(p.y + p.vy * dt, PLAYER_RADIUS, game.world.height - PLAYER_RADIUS);
    if (!collides(p.x, nextY, PLAYER_RADIUS)) p.y = nextY;
    else {
      p.vy = 0;
      blockedMoveFeedback = .24;
      blockedMoveAngle = p.facing;
    }
    if ((p.x === PLAYER_RADIUS && p.vx < 0) || (p.x === game.world.width - PLAYER_RADIUS && p.vx > 0) ||
        (p.y === PLAYER_RADIUS && p.vy < 0) || (p.y === game.world.height - PLAYER_RADIUS && p.vy > 0)) {
      blockedMoveFeedback = .24;
      blockedMoveAngle = p.facing;
    }
    if (p.x === PLAYER_RADIUS || p.x === game.world.width - PLAYER_RADIUS) p.vx = 0;
    if (p.y === PLAYER_RADIUS || p.y === game.world.height - PLAYER_RADIUS) p.vy = 0;

    const moved = Math.hypot(p.x - startX, p.y - startY);
    const speed = dt > 0 ? moved / dt : 0;
    if (speed > 2) {
      p.walk += moved * 0.075;
      game.tutorialMoved += moved;
      if (game.time >= game.lastMovementSound + .34) {
        game.lastMovementSound = game.time;
        activateAudioHook(92 + (game.levelIndex % 3) * 18, .055, "triangle");
      }
      if (game.levelIndex === 3 && !p.hidden && game.time >= game.lastFootstep + 1.8) {
        game.lastFootstep = game.time;
        game.disturbance = { x: p.x, y: p.y, radius: 210, until: game.time + 1.25 };
      }
    }
    if (Math.abs(p.vx) < 0.5) p.vx = 0;
    if (Math.abs(p.vy) < 0.5) p.vy = 0;
  }
  function collides(x, y, radius) {
    const hitsRect = (rect) => {
      const closestX = clamp(x, rect.x, rect.x + rect.w);
      const closestY = clamp(y, rect.y, rect.y + rect.h);
      return Math.hypot(x - closestX, y - closestY) < radius + 2;
    };
    const inDeepWater = game.levelIndex === 4 && game.waterZones.some((zone) =>
      zone.stage >= 0 && zone.level > .58 && hitsRect(zone));
    const hitsFloodGate = game.levelIndex === 4 && game.waterGates.some((gate) => {
      const zone = game.waterZones.find((item) => item.stage === gate.stage);
      return zone && zone.level > .58 && hitsRect(gate);
    });
    return inDeepWater || hitsFloodGate ||
      (game.levelIndex === 5 && (game.emergencyDoors.some((door) => !door.unlocked && hitsRect(door)) ||
        game.emergencyMachines.some((machine) => machine.active && hitsRect(machine)))) ||
      (game.levelIndex === 6 && game.undergroundMovables.some((item) => !item.moved && hitsRect(item))) ||
      game.obstacles.some(hitsRect) ||
      game.walls.some(hitsRect) ||
      game.furniture.some(hitsRect) ||
      (game.exit && !game.exit.unlocked && hitsRect(game.exit.door)) ||
      game.doors.some((door) => door.locked && hitsRect(door)) ||
      game.generators.some((generator) => hitsRect({ x: generator.x - 23, y: generator.y - 29, w: 46, h: 58 }));
  }
  function recoverPlayerPosition(player) {
    if (!collides(player.x, player.y, PLAYER_RADIUS)) return;
    for (let distance = 4; distance <= 160; distance += 4) {
      for (let step = 0; step < 16; step++) {
        const angle = step * Math.PI / 8;
        const x = clamp(player.x + Math.cos(angle) * distance, PLAYER_RADIUS, game.world.width - PLAYER_RADIUS);
        const y = clamp(player.y + Math.sin(angle) * distance, PLAYER_RADIUS, game.world.height - PLAYER_RADIUS);
        if (!collides(x, y, PLAYER_RADIUS)) {
          player.x = x; player.y = y; player.vx = 0; player.vy = 0;
          return;
        }
      }
    }
    player.x = 105; player.y = 120; player.vx = 0; player.vy = 0;
  }
  function approach(current, target, delta) {
    if (current < target) return Math.min(current + delta, target);
    if (current > target) return Math.max(current - delta, target);
    return target;
  }
  function updateFlashlight(dt) {
    if (!game.player || !game.flashlight) return;
    const follow = 1 - Math.exp(-dt * 16);
    game.flashlight.x += (game.player.x - game.flashlight.x) * follow;
    game.flashlight.y += (game.player.y - game.flashlight.y) * follow;
    const turn = Math.atan2(
      Math.sin(game.player.facing - game.flashlight.facing),
      Math.cos(game.player.facing - game.flashlight.facing)
    );
    game.flashlight.facing += turn * follow;
  }
  function stopPlayerMotion() {
    game.keys = Object.create(null);
    if (game.player) { game.player.vx = 0; game.player.vy = 0; }
  }
  function updateLastPowerSource(dt) {
    if (game.levelIndex !== 8) return;
    game.coreControl.pulse += dt * 1.8;
    game.coreNodes.forEach((node) => { node.pulse += dt * 2.2; });
    for (const door of game.doors) {
      const powered = door.requiresCoreStabilized
        ? game.coreStabilized
        : door.coreSections && game.restored >= door.coreSections;
      if (door.locked && powered) {
        door.locked = false;
        invalidateNavigation();
        burst(door.x + door.w / 2, door.y + door.h / 2, "#5ce5ff", 18);
        activateAudioHook(580 + game.restored * 55, .14, "triangle");
        showToast(`${door.label} OPEN · Power network section restored`);
      }
    }

    if (game.coreStabilized) {
      game.coreStability = approach(game.coreStability, 100, dt * 22);
      return;
    }
    if (game.coreFailure && game.coreFailure.phase === "warning") {
      game.coreFailure.timer -= dt;
      if (game.coreFailure.timer <= 0) {
        const failedSwitch = game.coreSwitches[game.coreFailure.switchId];
        failedSwitch.online = false;
        failedSwitch.activeUntil = 0;
        const failedGenerator = game.generators[failedSwitch.id];
        game.emergencyZones = game.emergencyZones.filter((zone) => distance(zone, failedGenerator) >= 70);
        game.coreFailure.phase = "offline";
        game.coreStability = Math.max(12, game.coreStability - 18);
        updateCoreObjective();
        burst(failedSwitch.x, failedSwitch.y, "#ff637d", 24);
        showToast(`SECTION ${String(failedSwitch.id + 1).padStart(2, "0")} BROWNOUT · Reactivate its marked relay`);
      }
    } else if (game.coreFailure && game.coreFailure.phase === "offline") {
      game.coreStability = Math.max(12, game.coreStability - dt * 1.6);
    } else {
      const targetStability = Math.min(92, 34 + game.restored * 14);
      game.coreStability = approach(game.coreStability, targetStability, dt * .3);
      if (game.restored >= 2 && game.coreFailuresHandled < 2) {
        game.coreFailureTimer -= dt;
        if (game.coreFailureTimer <= 0) {
          const onlineSwitches = game.coreSwitches.filter((item) => item.online);
          if (onlineSwitches.length) {
            const failedSwitch = onlineSwitches[game.coreFailuresHandled % onlineSwitches.length];
            game.coreFailure = { phase: "warning", switchId: failedSwitch.id, timer: 8 };
            showToast(`CORE SURGE WARNING · ${failedSwitch.label} unstable · reach its blinking relay`);
            burst(failedSwitch.x, failedSwitch.y, "#ffc65e", 16);
          } else {
            game.coreFailureTimer = 8;
          }
        }
      }
    }
  }
  function updateFinalObjective() {
    if (game.levelIndex !== 9) return;
    if (game.finalTerminalCount < 3) {
      game.finalStep = game.finalTerminalCount;
      updateObjective(`Activate Reactor Terminal ${String(game.finalTerminalCount + 1).padStart(2, "0")} · ${game.finalTerminalCount}/3 linked`);
    } else if (game.restored < game.generators.length) {
      game.finalStep = 3;
      updateObjective(`Repair power connection ${String(game.restored + 1).padStart(2, "0")} · ${game.restored}/5 restored`);
    } else if (game.inventory.energyCells < 2) {
      game.finalStep = 3;
      updateObjective(`Collect essential energy cells · ${game.inventory.energyCells}/2 secured`);
    } else if (!game.finalRoutingArmed) {
      game.finalStep = 4;
      updateObjective("Access Reactor Control to begin the two-stage power route");
    } else if (!game.finalRoutingComplete) {
      const stage = game.finalNodeSequenceIndex;
      const sequence = game.finalNodeSequences[stage];
      game.finalStep = 4 + stage + (game.finalNodeStep > 0 ? 1 : 0);
      updateObjective(`Routing stage ${stage + 1}/2 · ${sequence.map((id) => String(id + 1).padStart(2, "0")).join(" → ")}`);
    } else {
      const active = game.finalStabilizers.filter((stabilizer) => stabilizer.active).length;
      game.finalStep = 6 + active;
      updateObjective(active < 4
        ? `Activate reactor stabilizer ${String(active + 1).padStart(2, "0")} · ${active}/4 secured`
        : "All stabilizers online · return to Reactor Control for final activation");
    }
  }
  function syncFinalDoors() {
    for (const door of game.doors) {
      if (!door.requiresTerminals || game.finalTerminalCount < door.requiresTerminals || !door.locked) continue;
      door.locked = false;
      invalidateNavigation();
      burst(door.x + door.w / 2, door.y + door.h / 2, "#79ecff", 22);
      activateAudioHook(620 + door.requiresTerminals * 60, .18, "triangle");
      showToast(`${door.label} OPEN · terminal link ${door.requiresTerminals} authenticated`);
    }
  }
  function updateFinalRestoration(dt) {
    if (game.levelIndex !== 9) return;
    game.finalTerminals.forEach((terminal) => { terminal.pulse += dt * 2.4; });
    game.finalStabilizers.forEach((stabilizer) => { stabilizer.pulse += dt * 2.1; });
    game.finalNodes.forEach((node) => { node.pulse += dt * 2.8; });
    game.finalControl.pulse += dt * 1.7;
    syncFinalDoors();

    if (game.finalTerminalCount > 0 && !game.finalBossWarningShown) {
      game.finalBossWarningShown = true;
      game.finalEntity.active = true;
      game.finalEntity.state = "patrol";
      game.finalEntity.phase = .3;
      game.disturbance = { x: game.finalTerminals[0].x, y: game.finalTerminals[0].y, radius: 520, until: game.time + 4 };
      burst(game.finalEntity.x, game.finalEntity.y, "#a785ff", 26);
      showToast("ENTITY DETECTED · Its warning ring flashes before each strike · reactor lights repel it");
      activateAudioHook(130, .32, "sine");
    }

    game.finalPowerReady = game.finalTerminalCount === 3 &&
      game.restored === game.generators.length && game.inventory.energyCells >= 2;
    const activeStabilizers = game.finalStabilizers.filter((stabilizer) => stabilizer.active).length;
    game.finalStability = clamp(
      18 + game.finalTerminalCount * 4 + game.restored * 7 +
      Math.min(2, game.inventory.energyCells) * 4 +
      (game.finalRoutingComplete ? 18 : 0) + activeStabilizers * 7 +
      game.finalRestorationProgress * 25,
      0, 100
    );
    if (game.finalRestoring) {
      game.finalRestorationProgress = Math.min(1, game.finalRestorationProgress + dt / 7.5);
      game.stationPower = game.finalRestorationProgress;
      game.finalStability = approach(game.finalStability, 100, dt * 16);
      if (Math.random() < dt * 18) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 70 + Math.random() * 175;
        burst(800 + Math.cos(angle) * radius, 870 + Math.sin(angle) * radius, Math.random() < .5 ? "#68e9ff" : "#ffd375", 2);
      }
      if (game.finalRestorationProgress >= 1) {
        game.finalStability = 100;
        game.finalStep = 11;
        finishLevel(true);
        return;
      }
    } else updateFinalEntity(dt);
  }
  function updateFinalEntity(dt) {
    const entity = game.finalEntity;
    if (!entity || !entity.active || entity.contained || game.finalRestoring) return;
    entity.phase += dt * (1.3 + game.darkness / 90);
    entity.attackCooldown = Math.max(0, entity.attackCooldown - dt);
    const distanceToPlayer = distance(entity, game.player);
    const safe = isSafeLight(game.player);
    const intensity = clamp(game.darkness / 100 + (100 - game.finalStability) / 180, 0, 1.35);
    const detectionRange = 155 + intensity * 110 + (game.player.lightOn && game.battery > 0 ? 22 : 0);
    const visible = distanceToPlayer < detectionRange && hasClearEnemySight(entity, game.player);
    const shelter = game.emergencyZones.find((zone) =>
      distance(game.player, zone) < zone.radius * .72 &&
      distance(entity, zone) < zone.radius * 1.45);

    if (shelter || safe && distanceToPlayer < 330) {
      const source = shelter || game.emergencyZones.reduce((nearest, zone) =>
        distance(game.player, zone) < distance(game.player, nearest) ? zone : nearest, game.emergencyZones[0]);
      const angle = Math.atan2(entity.y - source.y, entity.x - source.x) || entity.phase;
      entity.target = {
        x: clamp(source.x + Math.cos(angle) * (source.radius + 100), 42, game.world.width - 42),
        y: clamp(source.y + Math.sin(angle) * (source.radius + 100), 42, game.world.height - 42)
      };
      entity.state = "retreat";
      entity.retreatUntil = Math.max(entity.retreatUntil, game.time + 1.8);
    } else if (visible && !safe) {
      entity.state = "chase";
      entity.lastSeen = { x: game.player.x, y: game.player.y };
      entity.searchUntil = game.time + 2.6;
    } else if (entity.state === "chase") {
      entity.state = "search";
      entity.searchUntil = game.time + 2.2;
    } else if (entity.state === "search" && game.time >= entity.searchUntil) {
      entity.state = "patrol";
      entity.path = null;
    } else if (entity.state === "retreat" && game.time >= entity.retreatUntil) {
      entity.state = "search";
      entity.searchUntil = game.time + 1.3;
      entity.path = null;
    }

    if (entity.attackPhase === "warning") {
      entity.attackTimer -= dt;
      if (entity.attackTimer <= 0) {
        const attackDistance = distance(entity, game.player);
        if (attackDistance < 78 && !isSafeLight(game.player) && game.damageRecovery <= 0) {
          game.health = Math.max(0, game.health - 12);
          game.damageRecovery = 1.9;
          const angle = Math.atan2(game.player.y - entity.y, game.player.x - entity.x);
          game.player.vx = Math.cos(angle) * 165;
          game.player.vy = Math.sin(angle) * 165;
          burst(game.player.x, game.player.y, "#ca83ff", 14);
          if (settings.shake) game.shake = 5;
          activateAudioHook(155, .2, "square");
          showToast("VOID PULSE · Recovery active · reach a reactor light");
          if (game.health <= 0) {
            finishLevel(false);
            return;
          }
        } else {
          burst(entity.x, entity.y, "#c8a4ff", 18);
        }
        entity.attackPhase = "recovery";
        entity.attackTimer = .72;
        entity.attackCooldown = 5.2;
      }
    } else if (entity.attackPhase === "recovery") {
      entity.attackTimer -= dt;
      if (entity.attackTimer <= 0) entity.attackPhase = "idle";
    } else if (entity.attackCooldown <= 0 && !safe && visible && distanceToPlayer < 220) {
      entity.attackPhase = "warning";
      entity.attackTimer = 1.6;
      game.enemyWarningCooldown = game.time + .6;
      showToast("VOID PULSE CHARGING · Warning ring expanding · sprint into a lit zone");
      activateAudioHook(115, .24, "sine");
    }

    if (entity.attackPhase !== "warning") {
      let target;
      if (entity.state === "chase") target = game.player;
      else if (entity.state === "search") target = entity.lastSeen || entity.patrol[entity.patrolIndex];
      else if (entity.state === "retreat") target = entity.target || entity.patrol[entity.patrolIndex];
      else {
        target = entity.patrol[entity.patrolIndex];
        if (distance(entity, target) < 20) {
          entity.patrolIndex = (entity.patrolIndex + 1) % entity.patrol.length;
          entity.path = null;
          target = entity.patrol[entity.patrolIndex];
        }
      }
      moveEnemy(entity, target, entity.speed * (.78 + intensity * .3) *
        (entity.state === "retreat" ? 1.22 : entity.state === "patrol" ? .75 : 1), dt);
    }
    game.enemyWarning = Math.min(game.enemyWarning, distance(entity, game.player));
  }
  function interactWithFinalRestoration() {
    if (game.finalRestoring) {
      showToast("REACTOR IGNITION IN PROGRESS · Stabilization sequence cannot be interrupted");
      return true;
    }
    const door = game.doors.find((item) => item.locked && item.requiresTerminals &&
      distance(game.player, { x: item.x + item.w / 2, y: item.y + item.h / 2 }) < 82);
    if (door) {
      showToast(`${door.label} LOCKED · link Reactor Terminal ${String(door.requiresTerminals).padStart(2, "0")} first`);
      return true;
    }
    const terminal = game.finalTerminals.find((item) => distance(game.player, item) < 70);
    if (terminal) {
      if (terminal.active) {
        showToast(`${terminal.label} LINK STABLE`);
        return true;
      }
      if (terminal.id !== game.finalTerminalCount) {
        showToast(`SEQUENCE INTERLOCK · activate Reactor Terminal ${String(game.finalTerminalCount + 1).padStart(2, "0")} first`);
        return true;
      }
      terminal.active = true;
      game.finalTerminalCount++;
      game.score += 220;
      if (!game.emergencyZones.some((zone) => distance(zone, terminal) < 55)) {
        game.emergencyZones.push({ x: terminal.x, y: terminal.y, radius: 92 });
      }
      burst(terminal.x, terminal.y, "#69e8ff", 28);
      activateAudioHook(680 + terminal.id * 70, .2, "triangle");
      syncFinalDoors();
      updateFinalObjective();
      showToast(`${terminal.label} CONNECTED · ${game.finalTerminalCount}/3 links · local reactor light established`);
      updateHud();
      return true;
    }
    const node = game.finalNodes.find((item) => distance(game.player, item) < 50);
    if (node) {
      if (!game.finalRoutingArmed || game.finalRoutingComplete) {
        showToast(game.finalPowerReady
          ? "ROUTING NODES STANDBY · Activate Reactor Control to begin the posted sequence"
          : "ROUTING INTERLOCKED · Link all three terminals, repair five stations, and collect two cells");
        return true;
      }
      const stage = game.finalNodeSequenceIndex;
      const sequence = game.finalNodeSequences[stage];
      const expected = sequence[game.finalNodeStep];
      if (node.id !== expected) {
        game.finalConnections = game.finalConnections.filter((connection) => connection.stage !== stage);
        game.finalNodeStep = 0;
        activateAudioHook(165, .16, "square");
        burst(node.x, node.y, "#ff6d8d", 12);
        updateFinalObjective();
        showToast(`ROUTING FAULT · STAGE ${stage + 1} RESET · ${sequence.map((id) => String(id + 1).padStart(2, "0")).join(" → ")}`);
      } else {
        const previous = game.finalNodeStep > 0 ? sequence[game.finalNodeStep - 1] : null;
        if (previous !== null) game.finalConnections.push({ from: previous, to: node.id, stage });
        game.finalNodeStep++;
        game.score += 95;
        burst(node.x, node.y, node.color, 16);
        activateAudioHook(520 + game.finalNodeStep * 70, .12, "triangle");
        if (game.finalNodeStep >= sequence.length) {
          game.finalNodeStep = 0;
          if (stage === 0) {
            game.finalNodeSequenceIndex = 1;
            showToast("ROUTE STAGE 01 LOCKED · Stage 02 clue: 03 → 01 → 04 → 02");
          } else {
            game.finalRoutingComplete = true;
            game.stationPowerTarget = 1;
            showToast("BOTH ROUTING STAGES STABLE · Four reactor stabilizers are now accessible");
          }
        } else {
          showToast(`NODE ${String(node.id + 1).padStart(2, "0")} LINKED · ${game.finalNodeStep}/${sequence.length} in stage ${stage + 1}`);
        }
        updateFinalObjective();
      }
      updateHud();
      return true;
    }
    const stabilizer = game.finalStabilizers.find((item) => distance(game.player, item) < 58);
    if (stabilizer) {
      if (!game.finalRoutingComplete) {
        showToast("STABILIZER INTERLOCKED · Complete both reactor-routing stages first");
        return true;
      }
      if (stabilizer.active) {
        showToast(`${stabilizer.label} ONLINE · safe light active`);
        return true;
      }
      stabilizer.active = true;
      stabilizer.activeUntil = Infinity;
      if (!game.emergencyZones.some((zone) => distance(zone, stabilizer) < 55)) {
        game.emergencyZones.push({ x: stabilizer.x, y: stabilizer.y, radius: 128 });
      }
      game.score += 180;
      game.finalStability = Math.min(100, game.finalStability + 12);
      burst(stabilizer.x, stabilizer.y, "#70eaff", 26);
      activateAudioHook(740 + stabilizer.id * 55, .22, "triangle");
      updateFinalObjective();
      showToast(`${stabilizer.label} ONLINE · permanent safe light established`);
      updateHud();
      return true;
    }
    if (game.finalControl && distance(game.player, game.finalControl) < 78) {
      if (!game.finalPowerReady) {
        showToast(`CONTROL INTERLOCKED · ${game.finalTerminalCount}/3 terminals · ${game.restored}/5 stations · ${Math.min(2, game.inventory.energyCells)}/2 cells`);
      } else if (!game.finalRoutingArmed) {
        game.finalRoutingArmed = true;
        game.finalNodeSequenceIndex = 0;
        game.finalNodeStep = 0;
        updateFinalObjective();
        burst(game.finalControl.x, game.finalControl.y, "#8f85ff", 28);
        activateAudioHook(760, .24, "triangle");
        showToast("ROUTE CLUE · STAGE 01: 02 → 04 → 01 · STAGE 02: 03 → 01 → 04 → 02");
      } else if (!game.finalRoutingComplete) {
        const stage = game.finalNodeSequenceIndex;
        showToast(`REACTOR ROUTING · STAGE ${stage + 1}: ${game.finalNodeSequences[stage].map((id) => String(id + 1).padStart(2, "0")).join(" → ")}`);
      } else if (game.finalStabilizers.some((item) => !item.active)) {
        showToast(`STABILIZATION ${game.finalStabilizers.filter((item) => item.active).length}/4 · Activate each lit perimeter stabilizer`);
      } else if (!game.finalRestoring) {
        game.finalRestoring = true;
        game.finalStep = 11;
        game.finalEntity.contained = true;
        game.finalEntity.active = false;
        game.finalEntity.state = "contained";
        game.stationPowerTarget = 1;
        game.emergencyZones.push({ x: 800, y: 870, radius: 340 });
        game.score += 500;
        game.shake = settings.shake ? 7 : 0;
        burst(game.finalControl.x, game.finalControl.y, "#ffe08a", 48);
        burst(800, 870, "#6ce9ff", 72);
        activateAudioHook(940, .48, "triangle");
        showToast("FINAL IGNITION · Stabilizing reactor core · illumination spreading through the station");
        updateObjective("FINAL RESTORATION · The reactor is stabilizing");
      }
      updateHud();
      return true;
    }
    return false;
  }
  function updateGame(dt) {
    if (game.state !== "playing") return;
    const level = LEVELS[game.levelIndex];
    game.time += dt;
    updateFloodedWater(dt);
    updateEmergencyMode(dt);
    updateLostUnderground(dt);
    updateLightningStorm(dt);
    updateLastPowerSource(dt);
    if (game.hazard) {
      const phase = game.time % 16;
      const cycle = Math.floor(game.time / 16);
      if (phase >= 7 && phase < 10 && game.hazard.warningCycle !== cycle) {
        game.hazard.warningCycle = cycle;
        showToast("CONDUIT SURGE WARNING · Cross the marked strip carefully");
      }
      const surgeActive = phase >= 10 && phase < 13;
      if (surgeActive && !game.hazard.active) showToast("LIVE CONDUIT · Movement slows inside the marked hazard zone");
      if (!surgeActive && game.hazard.active) showToast("Conduit surge passed · corridor clear");
      game.hazard.active = surgeActive;
    }
    let dx = 0, dy = 0;
    if (game.keys.KeyW || game.keys.ArrowUp) dy -= 1;
    if (game.keys.KeyS || game.keys.ArrowDown) dy += 1;
    if (game.keys.KeyA || game.keys.ArrowLeft) dx -= 1;
    if (game.keys.KeyD || game.keys.ArrowRight) dx += 1;
    if (game.player.hidden) {
      game.player.vx = 0;
      game.player.vy = 0;
    } else movePlayer(dx, dy, dt);
    game.damageRecovery = Math.max(0, game.damageRecovery - dt);
    updateFlashlight(dt);
    updateElectricalHazards();
    updateStormHazardDamage();
    if (game.state !== "playing") return;
    if (level.tutorial && game.tutorialStep === 0 && game.tutorialMoved > 85) setTutorialStep(1);

    game.darkness = game.levelIndex === 9 && game.finalRestoring
      ? approach(game.darkness, 12, dt * 22)
      : (game.levelIndex === 5 && game.emergencyStabilized) || (game.levelIndex === 6 && game.undergroundPowerOnline) || (game.levelIndex === 7 && game.stormStabilized) || (game.levelIndex === 8 && game.coreStabilized)
      ? approach(game.darkness, 18, dt * 22)
      : level.tutorial
      ? clamp(12 + game.time * 0.025, 12, 30)
      : clamp(12 + game.time * level.darknessRate * 2.45 + (game.levelIndex === 7 && game.stormOutageActive ? 12 : 0) + (game.levelIndex === 8 && game.coreFailure && game.coreFailure.phase === "offline" ? 9 : 0), 12, 100);
    if (game.darkness >= 72 && game.time >= game.darknessWarningCooldown) {
      game.darknessWarningCooldown = game.time + 12;
      activateAudioHook(240, .24, "sawtooth");
    }
    if ((level.tutorial || game.levelIndex === 1) && game.stationPower < game.stationPowerTarget) {
      game.stationPower = Math.min(game.stationPowerTarget, game.stationPower + dt * .22);
    }
    if (game.player.lightOn && game.battery > 0) {
      const drain = level.tutorial ? .14 : 0.32 + game.levelIndex * 0.045;
      game.battery = Math.max(0, game.battery - dt * drain);
    }
    if (game.battery <= 20 && game.battery > 0 && !game.lowBatteryWarned) {
      game.lowBatteryWarned = true;
      showToast("LOW BATTERY · Find a battery or restore a generator");
    } else if (game.battery > 25) {
      game.lowBatteryWarned = false;
    }
    if (game.battery === 0 && game.player.lightOn) { game.player.lightOn = false; showToast("Flashlight battery empty. Find a battery."); }

    for (let i = game.items.length - 1; i >= 0; i--) {
      const item = game.items[i];
      item.bob += dt * 2.5;
      const tutorialBattery = level.tutorial && item.type === "battery";
      const tutorialBatteryLocked = tutorialBattery && game.tutorialStep < 2;
      const pickupRadius = tutorialBattery ? 40 : 30;
      if (!tutorialBatteryLocked && distance(game.player, item) < pickupRadius) collectItem(item);
    }
    if (game.escapeActive && !game.escapePressure && game.time >= game.escapeDeadline) {
      game.escapePressure = true;
      showToast("LOCKDOWN IN PROGRESS · Emergency lights are fading. Reach the exit!");
    }
    for (const light of game.securityLights) {
      if (light.activeUntil > 0 && game.time >= light.activeUntil) {
        light.activeUntil = 0;
        showToast(`${light.label} · temporary illumination ended`);
      }
    }
    updateEnemies(dt);
    updateFinalRestoration(dt);
    if (game.state !== "playing") return;
    updateParticles(dt);
    game.generators.forEach((generator) => { generator.pulse += dt * 2.4; });
    game.camera.x = canvas.width >= game.world.width ? (game.world.width - canvas.width) / 2 : clamp(game.player.x - canvas.width / 2, 0, game.world.width - canvas.width);
    game.camera.y = canvas.height >= game.world.height ? (game.world.height - canvas.height) / 2 : clamp(game.player.y - canvas.height / 2, 0, game.world.height - canvas.height);
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 18);

    if (game.tutorialStep === 3 && level.tutorial) {
      const target = game.generators.find((g) => !g.repaired);
      if (target && distance(game.player, target) < 100) setTutorialStep(4);
    }
    if (game.exit && game.exit.unlocked && distance(game.player, game.exit) < 55) {
      if (level.tutorial) {
        setTutorialStep(7, false);
        updateObjective("Research station restored · mission complete");
      } else if (game.levelIndex === 2) {
        game.electricalStep = 6;
        updateObjective(electricObjectives[6]);
      } else if (game.levelIndex === 3) {
        updateObjective(game.escapeActive
          ? "Emergency grid restored · reach the highlighted exit"
          : `${game.restored}/${game.generators.length} generators restored · ${game.generators.length - game.restored} remaining`);
      } else if (game.levelIndex === 4) {
        game.waterStep = 7;
        updateObjective("Flooded station restored · mission complete");
      } else if (game.levelIndex === 5) {
        game.emergencyStep = 8;
        updateObjective("Emergency system stable · mission complete");
      } else if (game.levelIndex === 6) {
        game.undergroundStep = 9;
        updateObjective("Underground power restored · exit reached");
      } else if (game.levelIndex === 7) {
        game.stormStep = 8;
        updateObjective("Storm stabilized · emergency exit reached");
      } else if (game.levelIndex === 8) {
        game.coreStep = 8;
        updateObjective("Final mission entrance reached · mission complete");
      } else {
        updateObjective(`${game.generators.length}/${game.generators.length} generators restored · exit reached`);
      }
      burst(game.exit.x, game.exit.y, "#ffe17b", 48);
      updateHud();
      finishLevel(true);
      return;
    }
    updateHud();
  }
  function isSafeLight(point) {
    return game.emergencyZones.some((zone) => distance(point, zone) < zone.radius * .72) ||
      ((game.levelIndex === 3 || game.levelIndex === 5 || game.levelIndex === 8 || game.levelIndex === 9) && game.securityLights.some((light) =>
        light.activeUntil > game.time && distance(point, light) < light.radius * .72));
  }
  function hasClearEnemySight(enemy, target) {
    const length = distance(enemy, target);
    const steps = Math.ceil(length / 18);
    for (let i = 1; i < steps; i++) {
      const ratio = i / steps;
      if (collides(
        enemy.x + (target.x - enemy.x) * ratio,
        enemy.y + (target.y - enemy.y) * ratio,
        3
      )) return false;
    }
    return true;
  }
  function hasClearEnemyPath(x1, y1, x2, y2) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.ceil(length / 10);
    for (let i = 1; i < steps; i++) {
      const ratio = i / steps;
      if (collides(x1 + (x2 - x1) * ratio, y1 + (y2 - y1) * ratio, 11)) return false;
    }
    return true;
  }
  function buildNavigationMap() {
    const cellSize = 32;
    const cols = Math.ceil(game.world.width / cellSize);
    const rows = Math.ceil(game.world.height / cellSize);
    const walkable = new Uint8Array(cols * rows);
    const centers = new Array(cols * rows);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const index = y * cols + x;
        const center = { x: x * cellSize + cellSize / 2, y: y * cellSize + cellSize / 2 };
        centers[index] = center;
        if (!collides(center.x, center.y, 11)) walkable[index] = 1;
      }
    }
    const offsets = [
      [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1],
      [-2, 0], [2, 0], [0, -2], [0, 2], [-2, -1], [2, -1], [-2, 1], [2, 1],
      [-1, -2], [1, -2], [-1, 2], [1, 2]
    ];
    const edges = Array.from({ length: cols * rows }, () => []);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const index = y * cols + x;
        if (!walkable[index]) continue;
        for (const [dx, dy] of offsets) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          const next = ny * cols + nx;
          if (walkable[next] && hasClearEnemyPath(centers[index].x, centers[index].y, centers[next].x, centers[next].y)) {
            edges[index].push(next);
          }
        }
      }
    }
    return { cellSize, cols, rows, walkable, centers, edges };
  }
  function nearestWalkableCell(point, navigation, maxRadius) {
    const { cols, rows, cellSize, walkable } = navigation;
    const baseX = clamp(Math.floor(point.x / cellSize), 0, cols - 1);
    const baseY = clamp(Math.floor(point.y / cellSize), 0, rows - 1);
    for (let radius = 0; radius <= maxRadius; radius++) {
      for (let y = baseY - radius; y <= baseY + radius; y++) {
        for (let x = baseX - radius; x <= baseX + radius; x++) {
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          if (radius && Math.abs(x - baseX) !== radius && Math.abs(y - baseY) !== radius) continue;
          if (walkable[y * cols + x]) return { x, y };
        }
      }
    }
    return null;
  }
  function findEnemyPath(start, goal) {
    if (!game.navigation) game.navigation = buildNavigationMap();
    const navigation = game.navigation;
    const { cols, rows, edges, centers } = navigation;
    const startCell = nearestWalkableCell(start, navigation, 2);
    const goalCell = nearestWalkableCell(goal, navigation, 4);
    if (!startCell || !goalCell) return [];
    const startIndex = startCell.y * cols + startCell.x;
    const goalIndex = goalCell.y * cols + goalCell.x;
    if (startIndex === goalIndex) return [];
    const previous = new Int32Array(cols * rows);
    previous.fill(-2);
    previous[startIndex] = -1;
    const queue = new Int32Array(cols * rows);
    let head = 0, tail = 0;
    queue[tail++] = startIndex;
    while (head < tail && previous[goalIndex] === -2) {
      const current = queue[head++];
      for (const next of edges[current]) {
        if (previous[next] !== -2) continue;
        previous[next] = current;
        queue[tail++] = next;
      }
    }
    if (previous[goalIndex] === -2) return [];
    const path = [];
    for (let node = goalIndex; node !== startIndex; node = previous[node]) {
      path.push(centers[node]);
    }
    path.reverse();
    return path;
  }
  function moveEnemy(enemy, target, speed, dt) {
    if (!enemy.path || game.time >= enemy.nextPathAt ||
        !enemy.pathGoal || distance(enemy.pathGoal, target) > 46) {
      enemy.path = findEnemyPath(enemy, target);
      enemy.pathGoal = { x: target.x, y: target.y };
      enemy.nextPathAt = game.time + .72;
    }
    while (enemy.path && enemy.path.length && distance(enemy, enemy.path[0]) < 9) enemy.path.shift();
    const waypoint = enemy.path && enemy.path.length ? enemy.path[0] : target;
    const dx = waypoint.x - enemy.x, dy = waypoint.y - enemy.y;
    const length = Math.hypot(dx, dy);
    if (length < 1) return;
    const step = Math.min(length, speed * dt);
    const nextX = enemy.x + dx / length * step;
    const nextY = enemy.y + dy / length * step;
    let moved = false;
    if (!collides(nextX, enemy.y, 11)) { enemy.x = nextX; moved = true; }
    if (!collides(enemy.x, nextY, 11)) { enemy.y = nextY; moved = true; }
    enemy.stuck = moved ? 0 : (enemy.stuck || 0) + dt;
    if (enemy.stuck > .8) {
      enemy.path = null;
      enemy.nextPathAt = 0;
      enemy.stuck = 0;
    }
  }
  function updateEnemies(dt) {
    const intensity = Math.max(
      game.darkness / 100,
      game.levelIndex === 7 ? game.stormIntensity * .9 : 0,
      game.levelIndex === 8 ? (100 - game.coreStability) / 170 : 0
    );
    const playerSafe = isSafeLight(game.player);
    const hidden = game.player.hidden;
    let closest = Infinity;
    for (const enemy of game.enemies) {
      enemy.phase += dt * (1.2 + intensity);
      enemy.attack = Math.max(0, enemy.attack - dt);
      const d = distance(enemy, game.player);
      closest = Math.min(closest, d);
      const activeSecurityLight = game.securityLights.find((light) =>
        light.activeUntil > game.time && distance(enemy, light) < light.radius);
      const safeZone = game.emergencyZones.find((zone) =>
        distance(enemy, zone) < zone.radius * .72 ||
        (distance(game.player, zone) < zone.radius * .72 && distance(enemy, zone) < zone.radius * 1.35));
      const stormLight = game.levelIndex === 7 && enemy.stormRetreatUntil > game.time && game.stormStrike;
      if (game.levelIndex === 7 && enemy.state === "storm-shelter" && game.stormIntensity < .68) {
        enemy.state = "patrol";
        enemy.stormShelterTarget = null;
        enemy.path = null;
      }

      if (activeSecurityLight || safeZone || stormLight) {
        const source = activeSecurityLight || safeZone || game.stormStrike;
        const angle = Math.atan2(enemy.y - source.y, enemy.x - source.x) || enemy.phase;
        const retreatDistance = activeSecurityLight ? source.radius + 55 : safeZone ? source.radius + 65 : 185;
        const newTargetX = clamp(source.x + Math.cos(angle) * retreatDistance, 42, game.world.width - 42);
        const newTargetY = clamp(source.y + Math.sin(angle) * retreatDistance, 42, game.world.height - 42);
        if (enemy.state !== "retreat" || !enemy.target ||
            Math.hypot(enemy.target.x - newTargetX, enemy.target.y - newTargetY) > 24) enemy.path = null;
        enemy.state = "retreat";
        enemy.retreatUntil = Math.max(enemy.retreatUntil || 0, game.time + 2.2);
        enemy.target = { x: newTargetX, y: newTargetY };
      } else if (enemy.state === "retreat" && game.time < enemy.retreatUntil) {
        enemy.target = enemy.target || enemy.patrol[enemy.patrolIndex];
      } else if (hidden) {
        if (enemy.state === "chase") {
          enemy.state = "search";
          enemy.searchUntil = game.time + 3.2;
        }
      } else {
        const detectionRange = game.levelIndex === 7
          ? 150 + intensity * 110 + (game.player.lightOn && game.battery > 0 ? 40 : 0)
          : game.levelIndex === 8
            ? 155 + intensity * 150 + (game.player.lightOn && game.battery > 0 ? 34 : 0)
            : 185 + intensity * 160 + (game.player.lightOn && game.battery > 0 ? 65 : 0);
        const visible = d < detectionRange &&
          hasClearEnemySight(enemy, game.player);
        if (!playerSafe && visible) {
          enemy.state = "chase";
          enemy.lastSeen = { x: game.player.x, y: game.player.y };
          enemy.searchUntil = game.time + 3.5;
        } else if (game.levelIndex === 7 && game.stormIntensity > .82 &&
            (enemy.state === "patrol" || enemy.state === "storm-shelter")) {
          enemy.state = "storm-shelter";
          let closestShelter = game.stormEnemyShelters[0];
          for (const shelter of game.stormEnemyShelters) {
            if (distance(enemy, shelter) < distance(enemy, closestShelter)) closestShelter = shelter;
          }
          enemy.stormShelterTarget = closestShelter;
        } else if (enemy.state === "storm-shelter" && game.stormIntensity <= .68) {
          enemy.state = "patrol";
          enemy.stormShelterTarget = null;
          enemy.path = null;
        } else if (!playerSafe && game.disturbance && game.disturbance.until > game.time &&
          distance(enemy, game.disturbance) < game.disturbance.radius &&
          enemy.state !== "chase") {
          enemy.state = "investigate";
          enemy.lastSeen = { x: game.disturbance.x, y: game.disturbance.y };
        } else if (enemy.state === "chase" && (!visible || playerSafe)) {
          enemy.state = "search";
          enemy.searchUntil = game.time + 3.5;
        } else if (enemy.state === "investigate" && (!enemy.lastSeen || distance(enemy, enemy.lastSeen) < 22 ||
          !game.disturbance || game.disturbance.until <= game.time)) {
          enemy.state = "search";
          enemy.searchUntil = game.time + 2.2;
        } else if (enemy.state === "search" && game.time >= enemy.searchUntil) {
          enemy.state = "patrol";
          enemy.path = null;
        }
      }

      if (enemy.state === "retreat" && game.time >= enemy.retreatUntil &&
          !game.securityLights.some((light) => light.activeUntil > game.time && distance(enemy, light) < light.radius)) {
        enemy.state = "search";
        enemy.searchUntil = game.time + 1.8;
        enemy.path = null;
      }
      let target;
      if (enemy.state === "chase") target = game.player;
      else if (enemy.state === "investigate" || enemy.state === "search") target = enemy.lastSeen || enemy.patrol[enemy.patrolIndex];
      else if (enemy.state === "retreat") target = enemy.target || enemy.patrol[enemy.patrolIndex];
      else if (enemy.state === "storm-shelter") target = enemy.stormShelterTarget || enemy.patrol[enemy.patrolIndex];
      else {
        target = enemy.patrol[enemy.patrolIndex];
        if (distance(enemy, target) < 18) {
          enemy.patrolIndex = (enemy.patrolIndex + 1) % enemy.patrol.length;
          enemy.path = null;
          target = enemy.patrol[enemy.patrolIndex];
        }
      }
      const speed = enemy.speed * (.72 + intensity * .58) *
        (enemy.state === "retreat" ? 1.24 : enemy.state === "patrol" ? .75 : 1) *
        (game.escapePressure ? 1.15 : 1);
      moveEnemy(enemy, target, speed, dt);

      if (!hidden && !playerSafe && d < 26 && enemy.attack === 0 && game.damageRecovery <= 0) {
        enemy.attack = game.levelIndex === 1 ? 1.6 : game.levelIndex === 8 ? (enemy.kind === "wisp" ? 1.8 : 1.5) : 1.15;
        game.damageRecovery = game.levelIndex === 7 ? 1.6 : game.levelIndex === 8 ? 1.5 : 1.25;
        const damage = game.levelIndex === 1 ? 5
          : game.levelIndex === 3 ? 12
            : game.levelIndex === 7 ? 5
              : game.levelIndex === 8 ? (enemy.kind === "wisp" ? 4 : 8)
                : 8 + game.levelIndex * .8;
        game.health = Math.max(0, game.health - damage);
        const knockback = Math.atan2(game.player.y - enemy.y, game.player.x - enemy.x);
        game.player.vx = Math.cos(knockback) * 175;
        game.player.vy = Math.sin(knockback) * 175;
        if (settings.shake) game.shake = 4;
        burst(game.player.x, game.player.y, "#ff7188", 8);
        activateAudioHook(180, .16, "square");
        showToast(game.levelIndex === 3 ? "SHADOW STRIKE · Recovery active · reach a light or hide!" : "A shadow found you · keep moving!");
        if (game.health <= 25 && !game.lowHealthWarned) {
          game.lowHealthWarned = true;
          showToast("LOW HEALTH · Find emergency supplies and keep moving");
        } else if (game.health > 35) game.lowHealthWarned = false;
        if (game.health <= 0) finishLevel(false);
      }
    }
    game.enemyWarning = closest < 300 ? closest : Infinity;
    if (game.enemyWarning < 250 && game.time >= game.enemyWarningCooldown) {
      game.enemyWarningCooldown = game.time + 5;
      activateAudioHook(105, .13, "sine");
    }
  }
  function updateParticles(dt) {
    game.particles = game.particles.filter((p) => p.life > 0);
    game.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
  }
  function burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2, speed = 20 + Math.random() * 90;
      game.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .35 + Math.random() * .45, max: .8, color, size: 1.5 + Math.random() * 2 });
    }
  }
  function interact() {
    if (game.state !== "playing") return;
    if (game.levelIndex === 3 && game.player.hidden) {
      interactWithSecurityWing();
      return;
    }
    const level = LEVELS[game.levelIndex];
    const item = game.items.find((candidate) => distance(game.player, candidate) < 48 &&
      !(level.tutorial && candidate.type === "battery" && game.tutorialStep < 2));
    if (item) { collectItem(item); return; }
    if (game.levelIndex === 6 && interactWithLostUnderground()) return;
    if (game.levelIndex === 5 && interactWithEmergencyMode()) return;
    if (game.levelIndex === 7 && interactWithLightningStorm()) return;
    if (game.levelIndex === 8 && interactWithLastPowerSource()) return;
    if (game.levelIndex === 9 && interactWithFinalRestoration()) return;
    const door = game.doors.find((candidate) => candidate.locked && distance(game.player, { x: candidate.x + candidate.w / 2, y: candidate.y + candidate.h / 2 }) < 82);
    if (door) {
      if (game.levelIndex === 6 && door.id === "core" && game.inventory.keycards < 2) {
        showToast("CORE ROUTE REQUIRES BOTH KEYCARDS · One for each bulkhead");
        return;
      }
      if (game.inventory.keycards <= 0) {
        showToast(game.levelIndex === 6 ? `${door.label} locked · find a yellow keycard` : "Restricted vault · find its yellow keycard");
        return;
      }
      game.inventory.keycards--;
      door.locked = false;
      invalidateNavigation();
      game.score += 150;
      burst(door.x + door.w / 2, door.y + door.h / 2, "#ffd46e", 18);
      activateAudioHook(650, .2);
      if (game.levelIndex === 6 && door.id === "core") {
        game.undergroundStep = Math.max(game.undergroundStep, 5);
        updateObjective("Open the core bulkhead · solve the node-routing puzzle");
        showToast("CORE KEYCARD ACCEPTED · Generator vault open; follow the lit route");
      } else if (game.levelIndex === 6 && door.id === "exit") {
        showToast("EAST TUNNEL KEYCARD ACCEPTED · Exit sector unlocked");
      } else showToast("Vault keycard accepted · restricted cache unlocked");
      renderInventory();
      updateHud();
      return;
    }
    if (game.levelIndex === 2) {
      interactWithElectricalNetwork();
      return;
    }
    if (game.levelIndex === 3) {
      if (interactWithSecurityWing()) return;
    }
    if (game.levelIndex === 4 && interactWithFloodedStation()) return;
    const generator = game.generators.find((g) => !g.repaired && distance(game.player, g) < GENERATOR_INTERACT_RADIUS);
    if (!generator) { showToast("No nearby item or generator to interact with."); return; }
    if (game.levelIndex === 9) {
      if (game.finalTerminalCount < 3) {
        showToast(`GENERATOR INTERLOCKED · Connect all three reactor terminals (${game.finalTerminalCount}/3)`);
        return;
      }
      if (game.inventory.energyCells < 2) {
        showToast(`POWER CELL REQUIRED · Secure two energy cells (${game.inventory.energyCells}/2) before repairs`);
        return;
      }
    }
    if (game.levelIndex === 4) {
      const basin = game.waterZones.find((zone) => zone.stage === (generator.id === 0 ? 0 : 1));
      if (!basin || basin.level > .58) {
        showToast(generator.id === 0
          ? "GENERATOR 01 SUBMERGED · Start Pump 01 and wait for Basin 01 to drain"
          : "GENERATOR PANEL LIVE · Repair Generator 01, then drain Basin 02 before entering");
        return;
      }
      if (generator.id > 0 && !game.generators[0].repaired) {
        showToast("GENERATOR ACCESS INTERLOCKED · Repair Generator 01 first");
        return;
      }
    }
    if (game.levelIndex === 7) {
      if (generator.id !== game.restored) {
        showToast(`GRID INTERLOCK · Restore Generator ${String(game.restored + 1).padStart(2, "0")} first`);
        return;
      }
      if (!game.stormBreakers[generator.id].active) {
        showToast(`${game.stormBreakers[generator.id].label} REQUIRED · Activate it before repairing this section`);
        return;
      }
    }
    if (level.tutorial && game.tutorialStep !== 4 && game.tutorialStep !== 5) {
      showToast(game.tutorialStep < 4 ? "Follow the tutorial steps before interacting." : "Generator already restored · reach the emergency exit.");
      return;
    }
    if (game.kits <= 0) { showToast("No repair kits. Find a glowing blue supply crate."); return; }
    beginGeneratorRepair(generator);
  }
  function interactWithLightningStorm() {
    const nearbyGenerator = game.generators.find((item) =>
      !item.repaired && distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    const breaker = game.stormBreakers.find((item) => distance(game.player, item) < 78 &&
      !(item.active && nearbyGenerator && !game.stormSequenceArmed));
    if (breaker) {
      if (game.stormSequenceArmed && !game.stormSequenceComplete) {
        const expected = game.stormSequence[game.stormSequenceStep];
        if (breaker.id !== expected) {
          game.stormSequenceStep = 0;
          game.stormBreakers.forEach((item) => { item.sequencePulse = false; });
          activateAudioHook(165, .16, "square");
          showToast("SEQUENCE RESET · Retry VIOLET → CYAN → AMBER");
        } else {
          breaker.sequencePulse = true;
          game.stormSequenceStep++;
          game.score += 75;
          burst(breaker.x, breaker.y, breaker.color, 14);
          activateAudioHook(540 + game.stormSequenceStep * 70, .12, "triangle");
          if (game.stormSequenceStep === game.stormSequence.length) {
            game.stormSequenceComplete = true;
            game.stormStep = 7;
            updateObjective("Return to the storm-control panel and stabilize the backup network");
            showToast("PROTECTIVE SEQUENCE VERIFIED · Return to the control panel");
          } else {
            showToast(`BREAKER LINK ${game.stormSequenceStep}/3 · Continue the displayed color order`);
          }
        }
        updateHud();
        return true;
      }
      if (breaker.active) {
        showToast(`${breaker.label} is holding the ${breaker.section} section`);
        return true;
      }
      breaker.active = true;
      breaker.sequencePulse = false;
      game.score += 60;
      burst(breaker.x, breaker.y, breaker.color, 18);
      activateAudioHook(560 + breaker.id * 90, .18, "triangle");
      if (breaker.id === game.restored) {
        game.stormStep = Math.max(game.stormStep, 2 + breaker.id);
        updateObjective(`Repair Generator ${String(breaker.id + 1).padStart(2, "0")} · its section is protected`);
        showToast(`${breaker.label} ONLINE · Generator ${String(breaker.id + 1).padStart(2, "0")} is protected`);
      } else {
        showToast(`${breaker.label} ONLINE · ${breaker.section} section protected`);
      }
      updateHud();
      return true;
    }

    const panel = game.stormControlPanel;
    if (panel && distance(game.player, panel) < 82) {
      if (game.restored < game.generators.length) {
        showToast("STORM CONTROL INTERLOCKED · Restore all three generators first");
      } else if (game.stormBatteryPacks < 2) {
        showToast(`BACKUP RESERVE LOW · Collect 2 storm-resistant cells (${game.stormBatteryPacks}/2)`);
      } else if (!game.stormSequenceArmed) {
        game.stormSequenceArmed = true;
        panel.active = true;
        game.stormStep = 6;
        updateObjective("Activate breakers in order: VIOLET → CYAN → AMBER");
        showToast("PANEL CLUE · VIOLET → CYAN → AMBER · Repeat the colors at their breakers");
        burst(panel.x, panel.y, "#75e3ff", 22);
        activateAudioHook(720, .2, "triangle");
      } else if (!game.stormSequenceComplete) {
        showToast("CONTROL PANEL WAITING · Finish VIOLET → CYAN → AMBER at the breakers");
      } else if (!game.stormStabilized) {
        game.stormStabilized = true;
        game.stormStep = 8;
        game.stationPowerTarget = 1;
        if (game.exit) { game.exit.unlocked = true; invalidateNavigation(); }
        game.score += 450;
        game.emergencyZones.forEach((zone) => { zone.radius = Math.max(zone.radius, 125); });
        burst(panel.x, panel.y, "#a2f5ff", 36);
        burst(game.exit.x, game.exit.y, "#ffe17b", 30);
        activateAudioHook(840, .34, "triangle");
        updateObjective("Reach the emergency exit");
        showToast("BACKUP NETWORK STABLE · Storm hazards disabled · emergency exit unlocked");
      } else {
        showToast("BACKUP NETWORK STABLE · Reach the marked exit");
      }
      updateHud();
      return true;
    }
    return false;
  }
  function interactWithLastPowerSource() {
    const relay = game.coreSwitches.find((item) => distance(game.player, item) < 76);
    if (relay) {
      const failure = game.coreFailure;
      if (failure && failure.switchId === relay.id &&
          (failure.phase === "warning" || failure.phase === "offline")) {
        relay.online = true;
        relay.activeUntil = game.time + 14;
        relay.cooldownUntil = game.time + 28;
        const restoredGenerator = game.generators[relay.id];
        if (!game.emergencyZones.some((zone) => distance(zone, restoredGenerator) < 70)) {
          game.emergencyZones.push({ x: restoredGenerator.x, y: restoredGenerator.y, radius: 88 });
        }
        game.coreFailure = null;
        game.coreFailuresHandled++;
        game.coreFailureTimer = 42;
        game.coreStability = Math.min(100, game.coreStability + 20);
        game.score += 110;
        game.disturbance = { x: relay.x, y: relay.y, radius: 320, until: game.time + 2.5 };
        burst(relay.x, relay.y, "#68e9ff", 24);
        activateAudioHook(720, .2, "triangle");
        updateCoreObjective();
        showToast(`${relay.label} RECONNECTED · Stability restored · emergency light active`);
        updateHud();
        return true;
      }
      if (relay.activeUntil > game.time) {
        relay.activeUntil = 0;
        showToast(`${relay.label} emergency light switched off · relay remains ${relay.online ? "online" : "offline"}`);
      } else if (relay.cooldownUntil > game.time) {
        showToast(`${relay.label} light recharging · ${Math.ceil(relay.cooldownUntil - game.time)}s`);
      } else {
        relay.activeUntil = game.time + 14;
        relay.cooldownUntil = game.time + 28;
        game.disturbance = { x: relay.x, y: relay.y, radius: 320, until: game.time + 2.5 };
        game.score += 40;
        burst(relay.x, relay.y, "#70e5ff", 16);
        activateAudioHook(660, .18, "triangle");
        showToast(`${relay.label} emergency light active · safe illumination for 14s`);
      }
      updateHud();
      return true;
    }

    const door = game.doors.find((item) => item.locked && item.coreSections &&
      distance(game.player, { x: item.x + item.w / 2, y: item.y + item.h / 2 }) < 82);
    if (door) {
      showToast(`${door.label} locked · restore ${door.coreSections} power section${door.coreSections === 1 ? "" : "s"}`);
      return true;
    }

    const node = game.coreNodes.find((item) => distance(game.player, item) < 68);
    if (node) {
      if (game.restored < game.generators.length || game.inventory.energyCells < 2) {
        showToast("ROUTING NODES OFFLINE · Restore all stations and secure 2 energy cells first");
        return true;
      }
      if (!game.coreRoutingArmed) {
        showToast("ROUTING LOCKED · Access the central control terminal for the network diagram");
        return true;
      }
      if (game.coreRoutingComplete) {
        showToast("POWER ROUTE CONNECTED · Activate central control");
        return true;
      }
      const expected = game.coreNodeSequence[game.coreNodeStep];
      if (node.id !== expected) {
        game.coreNodeStep = 0;
        game.coreNodes.forEach((item) => { item.active = false; });
        game.coreStability = Math.max(12, game.coreStability - 5);
        activateAudioHook(160, .14, "square");
        showToast("ROUTING RESET · Follow the posted diagram: NODE 03 → 01 → 04 → 02");
      } else {
        node.active = true;
        game.coreNodeStep++;
        game.score += 90;
        burst(node.x, node.y, "#68e6ff", 14);
        activateAudioHook(500 + game.coreNodeStep * 85, .13, "triangle");
        if (game.coreNodeStep === game.coreNodeSequence.length) {
          game.coreRoutingComplete = true;
          updateCoreObjective();
          showToast("POWER ROUTE VERIFIED · Return to central control to stabilize the source");
        } else {
          showToast(`NETWORK NODE ${game.coreNodeStep}/4 · Continue with the posted sequence`);
        }
      }
      updateHud();
      return true;
    }

    const control = game.coreControl;
    if (control && distance(game.player, control) < 82) {
      if (game.restored < game.generators.length) {
        showToast(`CENTRAL CONTROL LOCKED · Restore all four power stations (${game.restored}/4)`);
      } else if (game.inventory.energyCells < 2) {
        showToast(`CORE CAPACITORS LOW · Collect 2 essential energy cells (${game.inventory.energyCells}/2)`);
      } else if (!game.coreRoutingArmed) {
        game.coreRoutingArmed = true;
        control.active = true;
        updateCoreObjective();
        burst(control.x, control.y, "#5ce8ff", 24);
        activateAudioHook(740, .22, "triangle");
        showToast("NETWORK DIAGRAM ONLINE · Route NODE 03 → 01 → 04 → 02, then return here");
      } else if (!game.coreRoutingComplete) {
        showToast("CENTRAL CONTROL WAITING · Finish NODE 03 → 01 → 04 → 02");
      } else if (game.coreFailure && game.coreFailure.phase === "offline") {
        showToast("STABILIZATION INTERLOCKED · Reactivate the blinking section relay first");
      } else if (!game.coreStabilized) {
        game.coreStabilized = true;
        game.coreStability = 100;
        game.coreStep = 7;
        game.coreFailure = null;
        game.stationPowerTarget = 1;
        game.exit.unlocked = true;
        game.doors.forEach((item) => {
          if (item.requiresCoreStabilized) item.locked = false;
        });
        game.emergencyZones.push(
          ...game.coreSwitches.map((item) => ({ x: item.x, y: item.y, radius: 96 }))
        );
        game.coreSwitches.forEach((item) => {
          item.online = true;
          item.activeUntil = Math.max(item.activeUntil, game.time + 14);
        });
        game.shake = settings.shake ? 8 : 0;
        game.score += 500;
        burst(control.x, control.y, "#5ce8ff", 48);
        burst(game.exit.x, game.exit.y, "#ffe17b", 40);
        game.generators.forEach((item) => burst(item.x, item.y, "#9d8bff", 16));
        invalidateNavigation();
        updateCoreObjective();
        activateAudioHook(920, .38, "triangle");
        showToast("CORE REVEAL · The reactor is still alive · reactor bulkhead and final entrance unlocked");
      } else {
        showToast("CENTRAL CORE STABLE · Reach the final mission entrance");
      }
      updateHud();
      return true;
    }

    const generator = game.generators.find((item) => !item.repaired &&
      distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    if (generator) {
      if (generator.id !== game.restored) {
        showToast(`NETWORK INTERLOCK · Restore Power Station ${String(game.restored + 1).padStart(2, "0")} first`);
      } else if (game.kits <= 0) {
        showToast("NO REPAIR KIT · Search the highlighted service crates");
      } else {
        beginGeneratorRepair(generator);
      }
      return true;
    }
    return false;
  }
  function interactWithLostUnderground() {
    const terminal = game.undergroundTerminals.find((item) => distance(game.player, item) < 70);
    if (terminal) {
      if (terminal.active) {
        showToast(`${terminal.label} already linked · ${game.undergroundTerminalCount}/2 terminals online`);
        return true;
      }
      terminal.active = true;
      game.undergroundTerminalCount = game.undergroundTerminals.filter((item) => item.active).length;
      game.score += 125;
      burst(terminal.x, terminal.y, "#64e0e3", 16);
      activateAudioHook(620 + game.undergroundTerminalCount * 90, .16, "triangle");
      if (game.undergroundTerminalCount === 1) {
        game.undergroundStep = Math.max(game.undergroundStep, 2);
        updateObjective("Find and activate the second navigation terminal");
        showToast("NAV LINK 1/2 ONLINE · The lower route still needs a second terminal");
      } else {
        game.undergroundRouteRevealed = true;
        game.undergroundStep = Math.max(game.undergroundStep, 3);
        if (game.undergroundKeycardsFound >= 2) {
          game.undergroundStep = Math.max(game.undergroundStep, 4);
          updateObjective("Use a keycard on the core bulkhead");
        } else updateObjective(game.undergroundKeycardsFound === 1
          ? "Find the second keycard · one is still needed for the exit bulkhead"
          : "Collect two keycards · follow the route to the core bulkhead");
        showToast("NAV NETWORK ONLINE · Main-generator route revealed on your minimap");
      }
      updateHud();
      return true;
    }
    const movable = game.undergroundMovables.find((item) => !item.moved &&
      distance(game.player, { x: item.x + item.w / 2, y: item.y + item.h / 2 }) < 72);
    if (movable) {
      movable.moved = true;
      game.score += 100;
      invalidateNavigation();
      burst(movable.x + movable.w / 2, movable.y + movable.h / 2, "#72d9e8", 14);
      showToast("RACK PUSHED ASIDE · Hidden research cache revealed");
      updateHud();
      return true;
    }
    const node = game.undergroundNodes.find((item) => distance(game.player, item) < 68);
    if (node) {
      if (!game.undergroundRouteRevealed) {
        showToast("ROUTING CONSOLE OFFLINE · Activate both navigation terminals first");
        return true;
      }
      if (!game.doors.find((door) => door.id === "core" && !door.locked)) {
        showToast("CORE BULKHEAD LOCKED · Use a keycard to reach the routing chamber");
        return true;
      }
      if (game.undergroundRoutingComplete) {
        showToast("POWER ROUTE CONNECTED · Repair the main generator");
        return true;
      }
      const expected = game.undergroundPuzzleSequence[game.undergroundPuzzleStep];
      if (node.id !== expected) {
        game.undergroundPuzzleStep = 0;
        game.undergroundNodes.forEach((item) => { item.active = false; });
        activateAudioHook(170, .16, "square");
        showToast("OPEN CIRCUIT · Retry the charted route: 3 → 1 → 4 → 2");
      } else {
        node.active = true;
        game.undergroundPuzzleStep++;
        game.score += 80;
        burst(node.x, node.y, node.color, 12);
        activateAudioHook(520 + game.undergroundPuzzleStep * 70, .12);
        if (game.undergroundPuzzleStep === game.undergroundPuzzleSequence.length) {
          game.undergroundRoutingComplete = true;
          game.undergroundStep = Math.max(game.undergroundStep, 6);
          updateObjective("Repair the main generator");
          showToast("POWER ROUTE CONNECTED · Main generator interlock released");
        } else {
          showToast(`NODE LINK ${game.undergroundPuzzleStep}/4 · Continue with the charted sequence`);
        }
      }
      updateHud();
      return true;
    }
    const powerSwitch = game.undergroundPowerSwitch;
    if (powerSwitch && distance(game.player, powerSwitch) < 75) {
      if (!game.undergroundGeneratorRestored) {
        showToast("GRID SWITCH INTERLOCKED · Repair the main generator first");
      } else if (powerSwitch.active) {
        showToast("UNDERGROUND DISTRIBUTION ONLINE · Reach the east tunnel exit");
      } else {
        powerSwitch.active = true;
        game.undergroundPowerOnline = true;
        game.undergroundStep = Math.max(game.undergroundStep, 8);
        game.stationPowerTarget = 1;
        if (game.exit) { game.exit.unlocked = true; invalidateNavigation(); }
        game.score += 350;
        burst(powerSwitch.x, powerSwitch.y, "#5ae5d1", 30);
        activateAudioHook(760, .3, "triangle");
        updateObjective("Reach the east tunnel exit");
        showToast("UNDERGROUND GRID RESTORED · Emergency lights online · exit unlocked");
        updateHud();
      }
      return true;
    }
    const generator = game.generators.find((item) => !item.repaired && distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    if (generator) {
      if (!game.undergroundRouteRevealed) showToast("GENERATOR INTERLOCKED · Link both navigation terminals");
      else if (!game.doors.find((door) => door.id === "core" && !door.locked)) showToast("CORE BULKHEAD LOCKED · Find a keycard");
      else if (!game.undergroundRoutingComplete) showToast("GENERATOR INTERLOCKED · Complete the charted node route");
      else if (game.kits <= 0) showToast("No repair kits. Find a glowing blue supply crate.");
      else beginGeneratorRepair(generator);
      return true;
    }
    return false;
  }
  function interactWithSecurityWing() {
    if (game.player.hidden) {
      game.player.hidden = false;
      game.hidingSpots.forEach((spot) => { spot.occupied = false; });
      game.player.vx = 0;
      game.player.vy = 0;
      showToast("You left the hiding place · stay alert");
      updateHud();
      return true;
    }
    const nearbyLight = game.securityLights
      .filter((light) => distance(game.player, light) < 70)
      .sort((a, b) => distance(game.player, a) - distance(game.player, b))[0];
    if (nearbyLight) {
      if (nearbyLight.activeUntil > game.time) {
        nearbyLight.activeUntil = 0;
        showToast(`${nearbyLight.label} switched off`);
      } else if (nearbyLight.cooldownUntil > game.time) {
        showToast(`${nearbyLight.label} recharging · wait ${Math.ceil(nearbyLight.cooldownUntil - game.time)}s`);
      } else {
        nearbyLight.activeUntil = game.time + 12;
        nearbyLight.cooldownUntil = game.time + 28;
        game.disturbance = { x: nearbyLight.x, y: nearbyLight.y, radius: 340, until: game.time + 2.5 };
        game.score += 50;
        burst(nearbyLight.x, nearbyLight.y, "#87d9ff", 14);
        activateAudioHook(720, .2, "triangle");
        showToast(`${nearbyLight.label} online · 12 seconds of bright safe light`);
      }
      updateHud();
      return true;
    }
    const nearbyHidingSpot = game.hidingSpots.find((spot) => distance(game.player, spot) < 52);
    if (nearbyHidingSpot) {
      game.player.hidden = true;
      game.player.x = nearbyHidingSpot.x;
      game.player.y = nearbyHidingSpot.y;
      game.player.vx = 0;
      game.player.vy = 0;
      game.player.lightOn = false;
      nearbyHidingSpot.occupied = true;
      game.hidingSpots.forEach((spot) => { if (spot !== nearbyHidingSpot) spot.occupied = false; });
      showToast(`Hidden in ${nearbyHidingSpot.label} · enemies will search nearby`);
      updateHud();
      return true;
    }
    return false;
  }
  function interactWithElectricalNetwork() {
    const nearbySwitch = game.electricalSwitches.find((item) =>
      distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    if (nearbySwitch) {
      if (nearbySwitch.final) {
        if (game.electricalStep < 4) {
          showToast("MAIN DISTRIBUTION LOCKED · Restore the generator first");
          return;
        }
        nearbySwitch.on = !nearbySwitch.on;
        game.distributionOnline = nearbySwitch.on;
        game.electricalStep = nearbySwitch.on ? 5 : 4;
        if (game.exit) game.exit.unlocked = nearbySwitch.on;
        if (nearbySwitch.on) {
          game.score += 300;
          burst(nearbySwitch.x, nearbySwitch.y, "#55e6ff", 24);
          activateAudioHook(760, .24, "triangle");
          showToast("DISTRIBUTION NETWORK ONLINE · Exit unlocked");
        } else {
          burst(nearbySwitch.x, nearbySwitch.y, "#ffbd68", 12);
          activateAudioHook(260, .18, "square");
          showToast("MAIN DISTRIBUTION OFFLINE · Activate the switch to reopen the exit");
        }
        updateObjective(electricObjectives[game.electricalStep]);
      } else {
        if (game.electricalStep < 3) {
          showToast("ISOLATOR LOCKED · Repair both cable panels first");
          return;
        }
        nearbySwitch.on = !nearbySwitch.on;
        const hazard = game.electricalHazards[nearbySwitch.hazardIndex];
        if (hazard) {
          hazard.active = false;
          hazard.warning = false;
          hazard.nextDamage = 0;
          if (!nearbySwitch.on) {
            hazard.phase = (20 - (game.time % 20)) % 20;
            hazard.warningCycle = -1;
          }
        }
        burst(nearbySwitch.x, nearbySwitch.y, nearbySwitch.on ? "#64e0c3" : "#ffbc68", 8);
        activateAudioHook(nearbySwitch.on ? 610 : 310, .12);
        showToast(`${nearbySwitch.label} ${nearbySwitch.on ? "ISOLATED · surge disabled" : "ONLINE · surge cycle resumed"}`);
      }
      updateHud();
      return;
    }

    const station = game.electricalStations.find((item) =>
      !item.repaired && distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    if (station) {
      if (game.electricalStep !== (station.id === 0 ? 0 : 2)) {
        showToast(station.id === 1
          ? "PANEL 02 LOCKED · Collect the spare fuse after repairing Panel 01"
          : "Panel 01 already repaired · follow the objective");
        return;
      }
      beginGeneratorRepair(station, { kind: "panel", station, sequence: station.sequence });
      return;
    }

    const generator = game.generators.find((item) => !item.repaired &&
      distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    if (generator) {
      if (game.electricalStep < 3 || !game.spareFuse) {
        showToast("MAIN GENERATOR LOCKED · Repair Panel 02 and install the spare fuse");
        return;
      }
      beginGeneratorRepair(generator, { sequence: [1, 3, 0, 2] });
      return;
    }
    showToast("No nearby electrical panel or switch to interact with.");
  }
  function updateElectricalHazards() {
    if (game.levelIndex !== 2 || game.state !== "playing") return;
    for (let index = 0; index < game.electricalHazards.length; index++) {
      const hazard = game.electricalHazards[index];
      const isolated = game.electricalSwitches.some((item) =>
        !item.final && item.hazardIndex === index && item.on);
      const phase = (game.time + hazard.phase) % 20;
      const cycle = Math.floor((game.time + hazard.phase) / 20);
      hazard.warning = !isolated && phase >= 6 && phase < 10;
      hazard.active = !isolated && phase >= 10 && phase < 13;
      if (hazard.warning && hazard.warningCycle !== cycle) {
        hazard.warningCycle = cycle;
        showToast(`ELECTRICAL SURGE WARNING · ${index === 0 ? "CONDUIT A" : "TRANSFORMER B"} will arc in 4 seconds`);
      }
      if (!hazard.active || !game.player) continue;
      const p = game.player;
      const inside = p.x >= hazard.x - PLAYER_RADIUS && p.x <= hazard.x + hazard.w + PLAYER_RADIUS &&
        p.y >= hazard.y - PLAYER_RADIUS && p.y <= hazard.y + hazard.h + PLAYER_RADIUS;
      if (inside && game.time >= hazard.nextDamage) {
        hazard.nextDamage = game.time + 1.15;
        game.health = Math.max(0, game.health - 14);
        game.shake = settings.shake ? 5 : 0;
        burst(p.x, p.y, "#ff6575", 10);
        activateAudioHook(120, .16, "square");
        showToast("LIVE ARC · Move clear of the marked cable");
        if (game.health <= 0) finishLevel(false);
      }
    }
  }
  function collectItem(item) {
    if (LEVELS[game.levelIndex].tutorial && item.type === "battery" && game.tutorialStep < 2) return;
    const index = game.items.indexOf(item);
    if (index < 0) return;
    game.items.splice(index, 1);
    const rewards = {
      kit: { name: "Repair kit", color: "#70caff", points: 100 },
      battery: { name: "Battery pack", color: "#ffd56d", points: 60 },
      energy: { name: "Energy cell", color: "#b794ff", points: 250 },
      keycard: { name: "Vault keycard", color: "#ffe17b", points: 100 },
      fuse: { name: "Spare fuse", color: "#55dfff", points: 150 },
      supplies: { name: "Emergency supplies", color: "#64e0c3", points: 100 },
      stormBattery: { name: "Storm-resistant cell", color: "#74eaff", points: 125 }
    };
    const reward = rewards[item.type];
    if (item.type === "kit") {
      game.kits++;
      if (LEVELS[game.levelIndex].tutorial && game.tutorialStep === 1) setTutorialStep(2);
    } else if (item.type === "battery") {
      game.inventory.batteries++;
      if (LEVELS[game.levelIndex].tutorial && game.tutorialStep === 2) setTutorialStep(3);
    }
    else if (item.type === "energy") {
      game.inventory.energyCells++;
      if (game.levelIndex === 8) updateCoreObjective();
      if (game.levelIndex === 9) {
        game.finalPowerReady = game.finalTerminalCount === 3 &&
          game.restored === game.generators.length && game.inventory.energyCells >= 2;
        updateFinalObjective();
      }
    }
    else if (item.type === "keycard") {
      game.inventory.keycards++;
      if (game.levelIndex === 6) {
        game.undergroundKeycardsFound++;
        if (game.undergroundTerminalCount >= 2) {
          if (game.undergroundKeycardsFound >= 2) {
            game.undergroundStep = Math.max(game.undergroundStep, 4);
            updateObjective("Use a keycard on the core bulkhead");
          } else updateObjective("Find the second keycard · one is still needed for the exit bulkhead");
        }
      }
    }
    else if (item.type === "stormBattery") {
      game.stormBatteryPacks++;
      if (game.levelIndex === 7 && game.stormBatteryPacks >= 2 &&
          game.restored >= game.generators.length && !game.stormSequenceArmed) {
        game.stormStep = 5;
        updateObjective("Use the storm-control panel · 2 backup cells ready");
      }
    }
    else if (item.type === "fuse") {
      game.spareFuse = true;
      game.electricalStep = 2;
      updateObjective(electricObjectives[2]);
    }
    else if (item.type === "supplies") game.inventory.supplies++;
    game.score += reward.points;
    burst(item.x, item.y, reward.color, item.hidden ? 18 : 12);
    activateAudioHook(item.type === "energy" ? 740 : 520, .12);
    showToast(item.type === "fuse"
      ? "SPARE FUSE SECURED · Electrical Panel 02 unlocked"
      : item.type === "keycard" && game.levelIndex === 6
        ? `UNDERGROUND KEYCARD ${game.undergroundKeycardsFound}/2 · ${game.inventory.keycards} ready`
        : item.type === "stormBattery"
          ? `STORM-RESISTANT CELL ${game.stormBatteryPacks}/3 · backup reserve charged`
          : `${reward.name} collected`);
    renderInventory();
    updateHud();
  }
  function useBatteryPack() {
    if (!game.inventory.batteries) { showToast("No battery packs in your inventory."); return; }
    if (game.battery >= 100) { showToast("Flashlight battery is already full."); return; }
    game.inventory.batteries--;
    const wasEmpty = game.battery <= 0;
    game.battery = Math.min(100, game.battery + 48);
    if (wasEmpty) game.player.lightOn = true;
    if (game.battery > 25) game.lowBatteryWarned = false;
    showToast("Battery pack used · flashlight recharged");
    renderInventory();
    updateHud();
  }
  function useEmergencySupplies() {
    if (!game.inventory.supplies) { showToast("No emergency supplies in your inventory."); return; }
    if (game.health >= 100 && game.battery >= 100) { showToast("Health and flashlight are already full."); return; }
    game.inventory.supplies--;
    game.health = Math.min(100, game.health + 35);
    if (game.health > 35) game.lowHealthWarned = false;
    const wasEmpty = game.battery <= 0;
    game.battery = Math.min(100, game.battery + 12);
    if (wasEmpty && game.battery > 0) game.player.lightOn = true;
    if (game.battery > 25) game.lowBatteryWarned = false;
    showToast("Emergency supplies used · health and light restored");
    renderInventory();
    updateHud();
  }
  function makeRepairSequence(generator) {
    if (game.levelIndex === 0) return [0, 1];
    if (game.levelIndex === 1) return generator.id === 0 ? [0, 1] : [2, 0, 3];
    if (game.levelIndex === 4) return [[0, 2, 1], [3, 0, 2, 1], [1, 3, 0, 2]][generator.id];
    const length = Math.min(5, 2 + Math.floor((game.levelIndex + 1) / 2) + (generator.id % 2));
    const sequence = [];
    let seed = (game.levelIndex + 11) * 97 + (generator.id + 3) * 53;
    while (sequence.length < length) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      let terminal = (seed >>> 8) % 4;
      if (sequence.length && sequence[sequence.length - 1] === terminal) terminal = (terminal + 1) % 4;
      sequence.push(terminal);
    }
    return sequence;
  }
  function beginGeneratorRepair(generator, options = {}) {
    if (LEVELS[game.levelIndex].tutorial && game.tutorialStep === 4) setTutorialStep(5, false);
    game.repair = {
      generator,
      station: options.station || null,
      kind: options.kind || "generator",
      sequence: options.sequence || makeRepairSequence(generator),
      step: 0,
      phase: "preview",
      previewIndex: -1,
      elapsed: 0,
      feedback: "Watch the terminals pulse, then repeat the sequence."
    };
    game.state = "repairing";
    showScreen("repair-screen");
    renderRepair();
  }
  function renderRepair() {
    const repair = game.repair;
    if (!repair) return;
    const length = repair.sequence.length;
    const level = LEVELS[game.levelIndex];
    $("repair-zone").textContent = repair.station
      ? `${level.zone} · ${repair.station.label}`
      : `${level.zone} · GENERATOR ${String(repair.generator.id + 1).padStart(2, "0")}`;
    $("repair-title").innerHTML = repair.kind === "panel"
      ? "CABLE <span>CONNECTION</span>"
      : game.levelIndex === 0 ? "GUIDED <span>REPAIR</span>" : "CIRCUIT <span>REPAIR</span>";
    $("repair-copy").textContent = repair.kind === "panel"
      ? `Follow the cable colors in order, then connect ${length} terminals. The pulse repeats if you make a mistake.`
      : game.levelIndex === 4
        ? `The basin is drained and this waterlogged panel is isolated. Match ${length} terminals to restore the generator safely.`
      : game.levelIndex === 0
      ? "STEP 6/7 · Watch the two terminals light up, then repeat them with keys 1 and 2 or click."
      : `Watch the pulse, then connect ${length} terminals in the same order. Wrong connections replay the sequence.`;
    const sequence = $("repair-sequence");
    sequence.replaceChildren();
    repair.sequence.forEach((terminal, index) => {
      const step = document.createElement("span");
      step.textContent = String(index + 1);
      if (index < repair.step) step.classList.add("is-complete");
      if (repair.phase === "preview" && index === repair.previewIndex) step.classList.add("is-current");
      if (repair.phase === "input" && index === repair.step) step.classList.add("is-current");
      sequence.appendChild(step);
    });
    const progress = repair.phase === "restoring" ? 100 : Math.round(repair.step / length * 100);
    $("repair-progress-fill").style.width = `${progress}%`;
    $("repair-progress").setAttribute("aria-valuenow", String(progress));
    $("repair-percent").textContent = `${progress}%`;
    $("repair-step-label").textContent = repair.phase === "preview"
      ? "WATCH THE PULSE"
      : repair.phase === "input"
        ? `CONNECT STEP ${repair.step + 1} OF ${length}`
        : repair.phase === "error" ? "CIRCUIT INTERRUPTED" : "RESTORING POWER";
    const feedback = $("repair-feedback");
    feedback.textContent = repair.feedback;
    feedback.className = `repair-feedback${repair.phase === "error" ? " warning" : repair.phase === "restoring" ? " success" : ""}`;
    document.querySelectorAll(".terminal-button").forEach((button) => {
      const terminal = Number(button.dataset.terminal);
      button.disabled = repair.phase !== "input";
      button.classList.toggle("is-pulsing", repair.phase === "preview" && repair.sequence[repair.previewIndex] === terminal);
    });
  }
  function updateRepair(dt) {
    const repair = game.repair;
    if (!repair) return;
    updateParticles(dt);
    repair.generator.pulse += dt * 3.2;
    repair.elapsed += dt;
    if (repair.phase === "preview") {
      const previewIndex = Math.floor(repair.elapsed / .58);
      if (previewIndex >= repair.sequence.length) {
        repair.phase = "input";
        repair.previewIndex = -1;
        repair.elapsed = 0;
        repair.feedback = "Your turn · match the terminals in order.";
        renderRepair();
        const firstTerminal = document.querySelector('.terminal-button[data-terminal="0"]');
        if (firstTerminal) firstTerminal.focus();
      } else if (previewIndex !== repair.previewIndex) {
        repair.previewIndex = previewIndex;
        renderRepair();
      }
    } else if (repair.phase === "error" && repair.elapsed >= .78) {
      repair.phase = "preview";
      repair.previewIndex = -1;
      repair.elapsed = 0;
      repair.feedback = "Watch the pulse again, then try the sequence.";
      renderRepair();
    } else if (repair.phase === "restoring" && repair.elapsed >= .78) {
      completeGeneratorRepair();
    }
  }
  function chooseTerminal(terminal) {
    const repair = game.repair;
    if (game.state !== "repairing" || !repair || repair.phase !== "input") return;
    const button = document.querySelector(`.terminal-button[data-terminal="${terminal}"]`);
    if (terminal !== repair.sequence[repair.step]) {
      repair.phase = "error";
      repair.step = 0;
      repair.elapsed = 0;
      repair.feedback = "Wrong connection! The circuit reset. Watch the pulse and try again.";
      if (button) {
        button.classList.add("is-wrong");
        setTimeout(() => button.classList.remove("is-wrong"), 480);
      }
      activateAudioHook(170, .18, "square");
      renderRepair();
      return;
    }
    repair.step++;
    repair.elapsed = 0;
    repair.feedback = repair.step === repair.sequence.length
      ? "Circuit stable · synchronizing generator..."
      : `Connection stable · ${repair.step} of ${repair.sequence.length} linked.`;
    if (button) {
      button.classList.add("is-correct");
      setTimeout(() => button.classList.remove("is-correct"), 340);
    }
    burst(repair.generator.x, repair.generator.y, "#71ddff", 6);
    activateAudioHook(520 + terminal * 100, .1);
    if (repair.step === repair.sequence.length) repair.phase = "restoring";
    renderRepair();
  }
  function cancelGeneratorRepair() {
    if (game.state !== "repairing") return;
    game.repair = null;
    game.state = "playing";
    showScreen("hud-screen");
    showToast("Repair canceled · your repair kit was kept");
    updateHud();
  }
  function completeGeneratorRepair() {
    const repair = game.repair;
    if (!repair || game.state !== "repairing") return;
    if (repair.kind === "panel") {
      const station = repair.station;
      if (!station) return;
      station.repaired = true;
      game.electricalStep = station.id === 0 ? 1 : 3;
      game.score += 400;
      burst(station.x, station.y, "#55dfff", 28);
      activateAudioHook(680, .2, "triangle");
      game.repair = null;
      game.state = "playing";
      showScreen("hud-screen");
      updateObjective(electricObjectives[game.electricalStep]);
      showToast(station.id === 0
        ? "PANEL 01 REPAIRED · Cable glow restored · Find the spare fuse"
        : "PANEL 02 REPAIRED · Main generator circuit is ready");
      updateHud();
      return;
    }
    const generator = repair.generator;
    if (game.levelIndex !== 2) game.kits--;
    else game.spareFuse = false;
    generator.repaired = true;
    game.restored++;
    const wasEmpty = game.battery <= 0;
    game.battery = Math.min(100, game.battery + 40);
    if (wasEmpty && game.battery > 0) game.player.lightOn = true;
    if (game.battery > 25) game.lowBatteryWarned = false;
    game.score += 500 + Math.max(0, Math.floor(1000 - game.time * 2));
    burst(generator.x, generator.y, "#ffce67", 24);
    activateAudioHook();
    game.repair = null;
    game.state = "playing";
    showScreen("hud-screen");
    if (game.levelIndex === 0) {
      game.stationPowerTarget = 1;
      if (game.exit) { game.exit.unlocked = true; invalidateNavigation(); }
      setTutorialStep(6);
      showToast("MAIN GENERATOR ONLINE · Room lights restoring · Emergency exit unlocked");
      updateHud();
      return;
    }
    if (game.levelIndex === 1) {
      game.stationPowerTarget = game.restored / game.generators.length;
      if (game.restored >= game.generators.length) {
        if (game.exit) { game.exit.unlocked = true; invalidateNavigation(); }
        game.score += 300;
        updateObjective("2/2 backup generators online · reach the emergency exit");
        showToast("BACKUP GRID RESTORED · +300 BONUS · Emergency exit unlocked");
      } else {
        updateObjective(`Restore both corridor generators · ${game.generators.length - game.restored} remaining`);
        showToast(`BACKUP GENERATOR ${game.restored}/2 ONLINE · One unit remains`);
      }
      updateHud();
      return;
    }
    if (game.levelIndex === 2) {
      game.stationPowerTarget = 1;
      game.electricalStep = 4;
      updateObjective(electricObjectives[4]);
      showToast("MAIN GENERATOR ONLINE · Activate the final control switch");
      updateHud();
      return;
    }
    if (game.levelIndex === 6) {
      game.undergroundGeneratorRestored = true;
      game.undergroundStep = Math.max(game.undergroundStep, 7);
      game.stationPowerTarget = .55;
      burst(generator.x, generator.y, "#5ae5d1", 34);
      updateObjective("Activate the underground grid switch");
      showToast("MAIN GENERATOR ONLINE · Distribution relay still needs manual activation");
      updateHud();
      return;
    }
    if (game.levelIndex === 3) {
      game.stationPowerTarget = game.restored / game.generators.length;
      game.disturbance = { x: generator.x, y: generator.y, radius: 300, until: game.time + 3 };
      if (game.restored >= game.generators.length) {
        game.escapeActive = true;
        game.escapeDeadline = game.time + 45;
        game.exit.unlocked = true;
        invalidateNavigation();
        game.securityLights.forEach((light) => {
          light.activeUntil = Math.max(light.activeUntil, game.time + 9);
          light.cooldownUntil = Math.max(light.cooldownUntil, game.time + 28);
        });
        game.score += 300;
        burst(game.exit.x, game.exit.y, "#75d9ff", 28);
        updateObjective("EMERGENCY GRID RESTORED · reach the highlighted exit");
        showToast("ALL GENERATORS ONLINE · Emergency lights engaged · Escape to the exit!");
        activateAudioHook(820, .32, "triangle");
      } else {
        const remaining = game.generators.length - game.restored;
        updateObjective(`${game.restored}/${game.generators.length} generators restored · ${remaining} remaining`);
        showToast(`GENERATOR ${game.restored}/${game.generators.length} ONLINE · ${remaining} area${remaining === 1 ? "" : "s"} still dark`);
      }
      updateHud();
      return;
    }
    if (game.levelIndex === 5) {
      game.emergencyPower = Math.max(game.emergencyPower, 56);
      game.emergencyStep = 7;
      game.stationPowerTarget = 1;
      burst(generator.x, generator.y, "#ff9d58", 42);
      activateAudioHook(820, .3, "triangle");
      updateObjective("Main backup generator repaired · activate the emergency stabilizer");
      showToast("BACKUP GENERATOR ONLINE · emergency stabilizer is ready");
      updateHud();
      return;
    }
    if (game.levelIndex === 4) {
      game.stationPowerTarget = game.restored / game.generators.length;
      if (generator.id === 0) game.waterStep = 3;
      if (game.restored >= game.generators.length) {
        game.stationPowerTarget = 1;
        game.waterStep = 6;
        game.exit.unlocked = true;
        game.score += 400;
        burst(game.exit.x, game.exit.y, "#72e8e8", 54);
        burst(generator.x, generator.y, "#c8ffff", 32);
        activateAudioHook(880, .34, "triangle");
        updateObjective("MAIN POWER RESTORED · reach the emergency exit");
        showToast("ALL THREE GENERATORS ONLINE · flooded station lights restored · exit unlocked!");
      } else if (generator.id === 0) {
        updateObjective("Generator 01 restored · activate Pump 02 in the turbine chamber");
        showToast("GENERATOR 01 ONLINE · Pump 02 interlock released");
      } else {
        updateObjective(game.restored === 2
          ? "Generator 02 restored · repair the final generator"
          : `Generators ${game.restored}/3 online · one submerged generator remains`);
        showToast(`GENERATOR ${generator.id + 1} ONLINE · ${game.restored}/3 restored`);
      }
      updateHud();
      return;
    }
    if (game.levelIndex === 7) {
      game.stationPowerTarget = game.restored / game.generators.length;
      burst(generator.x, generator.y, "#75e3ff", 34);
      if (game.restored < game.generators.length) {
        const nextId = game.restored;
        game.stormStep = 2 + game.restored;
        updateObjective(game.stormBreakers[nextId].active
          ? `Repair Generator ${String(nextId + 1).padStart(2, "0")}`
          : `Activate ${game.stormBreakers[nextId].label} · then repair Generator ${String(nextId + 1).padStart(2, "0")}`);
        showToast(`GENERATOR ${generator.id + 1}/3 RESTORED · ${game.generators.length - game.restored} section(s) remain`);
      } else {
        game.stormStep = 5;
        updateObjective(game.stormBatteryPacks >= 2
          ? "Use the storm-control panel · 2 backup cells ready"
          : `Collect 2 storm-resistant cells · ${game.stormBatteryPacks}/2 secured`);
        showToast("ALL THREE GENERATORS ONLINE · Charge the control panel with two storm-resistant cells");
      }
      updateHud();
      return;
    }
    if (game.levelIndex === 8) {
      const relay = game.coreSwitches[generator.id];
      relay.online = true;
      relay.activeUntil = Math.max(relay.activeUntil, game.time + 8);
      game.coreStability = Math.min(100, game.coreStability + 14);
      game.stationPowerTarget = game.restored / game.generators.length;
      if (!game.emergencyZones.some((zone) => distance(zone, generator) < 70)) {
        game.emergencyZones.push({ x: generator.x, y: generator.y, radius: 88 });
      }
      burst(generator.x, generator.y, "#6be9ff", 36);
      burst(relay.x, relay.y, "#bc9aff", 18);
      activateAudioHook(760 + generator.id * 60, .24, "triangle");
      if (game.restored === game.generators.length && !game.coreRevealShown) {
        game.coreRevealShown = true;
        game.shake = settings.shake ? 5 : 0;
        game.coreControl.active = true;
        burst(game.coreControl.x, game.coreControl.y, "#9d8bff", 42);
        showToast("REACTOR REVEAL · The central core survived · collect two energy cells and read its route diagram");
      } else {
        showToast(`POWER SECTION ${String(game.restored).padStart(2, "0")}/04 ONLINE · Security gates respond to the restored grid`);
      }
      updateCoreObjective();
      updateHud();
      return;
    }
    if (game.levelIndex === 9) {
      game.stationPowerTarget = game.restored / game.generators.length;
      if (!game.emergencyZones.some((zone) => distance(zone, generator) < 70)) {
        game.emergencyZones.push({ x: generator.x, y: generator.y, radius: 96 });
      }
      game.finalPowerReady = game.finalTerminalCount === 3 &&
        game.restored === game.generators.length && game.inventory.energyCells >= 2;
      game.finalStability = Math.min(100, game.finalStability + 7);
      burst(generator.x, generator.y, "#72eaff", 34);
      activateAudioHook(760 + generator.id * 45, .22, "triangle");
      updateFinalObjective();
      showToast(`POWER CONNECTION ${String(game.restored).padStart(2, "0")}/05 RESTORED · ${game.generators.length - game.restored} remain`);
      updateHud();
      return;
    }
    if (game.restored >= game.generators.length) finishLevel(true);
    else {
      const level = LEVELS[game.levelIndex];
      const remaining = game.generators.length - game.restored;
      showToast(`OBJECTIVE COMPLETE · ${game.restored}/${game.generators.length} generators restored · ${remaining} remaining`);
      updateObjective(`${level.objective} · ${remaining} remaining`);
    }
    updateHud();
  }
  function finishLevel(won) {
    if (game.state !== "playing") return;
    const targetTime = 180 + game.levelIndex * 30;
    if (won) {
      const mission = 500 + game.generators.length * 200 + (game.levelIndex === 1 ? 300 : 0);
      const efficiency = Math.max(0, Math.floor((targetTime - game.time) * 2));
      const exploration = game.inventory.energyCells * 125;
      const survival = Math.round(game.health * 5);
      game.bonusSummary = { mission, efficiency, exploration, survival, stars: 1 };
      if (game.health >= 40 || game.time <= targetTime) game.bonusSummary.stars++;
      if ((game.health >= 75 && game.time <= targetTime) || (game.inventory.energyCells >= 2 && game.health >= 50)) game.bonusSummary.stars++;
      game.score += mission + efficiency + exploration + survival;
      updateObjective(game.levelIndex === 2
        ? electricObjectives[6]
        : game.levelIndex === 3
          ? "Emergency grid restored · mission complete"
          : game.levelIndex === 4
            ? "Flooded station restored · mission complete"
            : game.levelIndex === 5
              ? "Emergency system stabilized · mission complete"
              : game.levelIndex === 6
                ? "Underground power restored · mission complete"
                : game.levelIndex === 7
                  ? "Lightning storm stabilized · mission complete"
                : game.levelIndex === 8
                  ? "Central reactor stabilized · final mission entrance reached"
                  : game.levelIndex === 9
                    ? "POWER RESTORED · the station is alive again"
          : `${game.generators.length}/${game.generators.length} generators restored · mission complete`);
      if (game.exit) burst(game.exit.x, game.exit.y, "#ffe17b", 48);
    } else {
      game.bonusSummary = { mission: 0, efficiency: 0, exploration: 0, survival: 0, stars: 0 };
    }
    game.state = won ? "won" : "lost";
    playOutcomeSound(won);
    showScreen("result-screen");
    $("result-card").classList.toggle("is-win", won);
    $("result-card").classList.toggle("is-loss", !won);
    $("result-symbol").textContent = won ? "ϟ" : "!";
    $("result-eyebrow").textContent = won ? "MISSION COMPLETE" : "SHIFT TERMINATED";
    $("result-title").innerHTML = won
      ? game.levelIndex === 0 ? "RESEARCH <span>RESTORED</span>"
        : game.levelIndex === 8 ? "CORE <span>RESTORED</span>"
          : game.levelIndex === 9 ? "POWER <span>RESTORED!</span>" : "SECTOR <span>SECURED</span>"
      : "GAME <span>OVER</span>";
    $("result-card").classList.toggle("final-victory", won && game.levelIndex === 9);
    $("result-eyebrow").textContent = won && game.levelIndex === 9
      ? "THE STATION IS ALIVE"
      : won ? "MISSION COMPLETE" : "SHIFT TERMINATED";
    $("result-message").textContent = won
      ? game.levelIndex === 0
        ? `You brought the research station back online and reached the exit in ${formatTime(game.time)}.`
        : game.levelIndex === 2
          ? `You repaired both cable panels, restored the main generator, and powered the control room in ${formatTime(game.time)}.`
          : game.levelIndex === 3
            ? `You restored all three security-wing generators, activated emergency lighting, and escaped in ${formatTime(game.time)}.`
          : game.levelIndex === 4
            ? `You drained both flooded basins, restored three waterlogged generators, and escaped in ${formatTime(game.time)}.`
          : game.levelIndex === 5
            ? `You followed the A → B → C control route, repaired the backup generator, and stabilized emergency power in ${formatTime(game.time)}.`
          : game.levelIndex === 6
            ? `You uncovered the generator route, reconnected the underground grid, and escaped through the east tunnel in ${formatTime(game.time)}.`
          : game.levelIndex === 7
            ? `You protected and restored all three grid sections, solved the storm-control sequence, and escaped in ${formatTime(game.time)}.`
          : game.levelIndex === 8
            ? `You restored all four power sections, routed the network, stabilized the reactor, and reached the final entrance in ${formatTime(game.time)}.`
          : game.levelIndex === 9
            ? `You linked all three terminals, restored five power connections, stabilized the core, and brought the station back to life in ${formatTime(game.time)}.`
        : `${LEVELS[game.levelIndex].name} restored · ${game.generators.length}/${game.generators.length} objectives complete in ${formatTime(game.time)}.`
      : "The shadows caught up. Regroup, collect supplies, and try the sector again.";
    $("result-score").textContent = formattedScore(game.score);
    $("result-mission-bonus").textContent = `+${formattedScore(game.bonusSummary.mission)}`;
    $("result-efficiency-bonus").textContent = `+${formattedScore(game.bonusSummary.efficiency)}`;
    $("result-exploration-bonus").textContent = `+${formattedScore(game.bonusSummary.exploration)}`;
    $("result-survival-bonus").textContent = `+${formattedScore(game.bonusSummary.survival)}`;
    $("result-stars").textContent = `${"★".repeat(game.bonusSummary.stars)}${"☆".repeat(3 - game.bonusSummary.stars)}`;
    $("result-stars").setAttribute("aria-label", `${game.bonusSummary.stars} out of 3 stars`);
    const next = $("result-primary");
    if (won) {
      saved.unlocked = Math.max(saved.unlocked, Math.min(9, game.levelIndex + 1));
      saved.completed = Math.max(saved.completed, game.levelIndex + 1);
      saved.best = Math.max(saved.best, game.score);
      saved.levelScores[game.levelIndex] = Math.max(saved.levelScores[game.levelIndex], game.score);
      saved.levelStars[game.levelIndex] = Math.max(saved.levelStars[game.levelIndex], game.bonusSummary.stars);
      saved.levelBonusItems[game.levelIndex] = Math.max(saved.levelBonusItems[game.levelIndex], game.inventory.energyCells);
      saveProgress();
      next.textContent = game.levelIndex === 9 ? "PLAY AGAIN →" : "NEXT SECTOR →";
      next.dataset.action = game.levelIndex === 9 ? "restart" : "next";
    } else {
      next.textContent = "TRY AGAIN →";
      next.dataset.action = "restart";
    }
    $("result-restart").hidden = !won || game.levelIndex === 9;
    $("result-level-select").hidden = !(won && game.levelIndex === 9);
    renderFinalVictorySummary();
    buildLevelButtons();
  }
  function renderFinalVictorySummary() {
    const visible = game.state === "won" && game.levelIndex === 9;
    $("final-victory-summary").hidden = !visible;
    if (!visible) return;
    const completed = Math.min(LEVELS.length, saved.completed);
    const totalScore = saved.levelScores.slice(0, completed).reduce((sum, score) => sum + score, 0);
    const totalStars = saved.levelStars.slice(0, completed).reduce((sum, stars) => sum + stars, 0);
    const totalGenerators = LEVELS.slice(0, completed).reduce((sum, level) => sum + level.generators, 0);
    const bonusItems = saved.levelBonusItems.slice(0, completed).reduce((sum, count) => sum + count, 0);
    $("victory-level-total").textContent = `${completed}/10`;
    $("victory-score-total").textContent = formattedScore(totalScore);
    $("victory-star-total").textContent = `${totalStars}/30`;
    $("victory-generator-total").textContent = String(totalGenerators);
    $("victory-bonus-total").textContent = String(bonusItems);
    const badges = $("victory-levels");
    badges.replaceChildren();
    LEVELS.forEach((level, index) => {
      const badge = document.createElement("span");
      badge.className = `victory-level${index < completed ? " complete" : ""}`;
      badge.setAttribute("aria-label", `Level ${index + 1}: ${level.name}${index < completed ? ", complete" : ""}`);
      badge.title = `${String(index + 1).padStart(2, "0")} · ${level.name}`;
      badge.textContent = String(index + 1).padStart(2, "0");
      badges.appendChild(badge);
    });
  }
  function updateHud() {
    const level = LEVELS[game.levelIndex];
    $("hud-level-number").textContent = String(game.levelIndex + 1).padStart(2, "0");
    $("hud-level-name").textContent = level.name.toUpperCase();
    $("timer").textContent = formatTime(game.time);
    $("timer").setAttribute("aria-label", `Survival time ${formatTime(game.time)}`);
    $("health-value").textContent = `${Math.ceil(game.health)}%`;
    $("battery-value").textContent = `${Math.ceil(game.battery)}%`;
    const healthLow = game.health <= 25;
    $("health-meter").classList.toggle("low-health", healthLow);
    $("health-label").textContent = healthLow ? "LOW HEALTH" : "HEALTH";
    $("health-value").setAttribute("aria-label", `Health ${Math.ceil(game.health)} percent`);
    const batteryLow = game.battery <= 20;
    $("battery-meter").classList.toggle("low-battery", batteryLow);
    const batteryLabel = game.battery <= 0 ? "EMPTY" : batteryLow ? "LOW BATTERY" : "FLASHLIGHT";
    if ($("battery-label").textContent !== batteryLabel) $("battery-label").textContent = batteryLabel;
    const batteryDescription = `Flashlight battery ${Math.ceil(game.battery)} percent`;
    if ($("battery-value").getAttribute("aria-label") !== batteryDescription) $("battery-value").setAttribute("aria-label", batteryDescription);
    $("darkness-value").textContent = `${Math.floor(game.darkness)}%`;
    const emergencyLevel = game.levelIndex === 5;
    const stormLevel = game.levelIndex === 7;
    const coreLevel = game.levelIndex === 8;
    const finalLevel = game.levelIndex === 9;
    $("emergency-meter").hidden = !emergencyLevel && !stormLevel && !coreLevel && !finalLevel;
    $("emergency-meter").classList.toggle("critical", emergencyLevel && game.emergencyPower <= 25 || coreLevel && game.coreStability <= 25 || finalLevel && game.finalStability <= 25);
    $("emergency-meter").classList.toggle("storm-mode", stormLevel);
    $("emergency-meter").classList.toggle("core-mode", coreLevel);
    $("emergency-meter").classList.toggle("final-mode", finalLevel);
    document.querySelector(".meter-group").classList.toggle("emergency-mode", emergencyLevel);
    document.querySelector(".meter-group").classList.toggle("storm-mode", stormLevel);
    document.querySelector(".meter-group").classList.toggle("core-mode", coreLevel);
    document.querySelector(".meter-group").classList.toggle("final-mode", finalLevel);
    const powerValue = stormLevel ? Math.round(game.stormIntensity * 100)
      : coreLevel ? Math.ceil(game.coreStability)
        : finalLevel ? Math.ceil(game.finalStability) : Math.ceil(game.emergencyPower);
    const powerLabel = stormLevel
      ? `STORM · CELLS ${game.stormBatteryPacks}/2`
      : coreLevel ? `CORE STABILITY · ${game.restored}/4`
        : finalLevel ? `REACTOR STABILITY · ${game.finalStabilizers.filter((item) => item.active).length}/4`
          : "EMERGENCY POWER";
    if ($("emergency-label").textContent !== powerLabel) $("emergency-label").textContent = powerLabel;
    $("emergency-value").textContent = `${powerValue}%`;
    $("emergency-bar").style.width = `${powerValue}%`;
    $("emergency-value").setAttribute("aria-label", stormLevel
      ? `Storm intensity ${powerValue} percent; ${game.stormBatteryPacks} backup cells collected`
      : coreLevel ? `Core stability ${powerValue} percent; ${game.restored} of 4 power sections restored`
        : finalLevel ? `Reactor stability ${powerValue} percent; ${game.finalStabilizers.filter((item) => item.active).length} of 4 stabilizers online`
          : `Emergency power ${powerValue} percent`);
    const enemyDistance = Number.isFinite(game.enemyWarning) ? game.enemyWarning : 999;
    const finalThreat = finalLevel && game.finalEntity && game.finalEntity.active && !game.finalEntity.contained;
    const threat = game.enemies.length || finalThreat
      ? clamp(Math.round(game.darkness * .52 + game.levelIndex * 4 + Math.max(0, 260 - enemyDistance) * .12), 0, 100)
      : Math.floor(game.darkness * .15);
    $("threat-value").textContent = threat < 28 ? "LOW" : threat < 62 ? "ELEVATED" : "HIGH";
    $("enemy-warning").classList.toggle("visible", (game.levelIndex === 3 || game.levelIndex === 4 || game.levelIndex === 5 || game.levelIndex === 6 || game.levelIndex === 7 || game.levelIndex === 8 || finalThreat) && game.state === "playing" && enemyDistance < 270);
    $("enemy-warning").classList.toggle("critical", enemyDistance < 120 && !game.player.hidden && !isSafeLight(game.player));
    $("enemy-warning").classList.toggle("hidden-safe", Boolean(game.player.hidden));
    $("enemy-warning").textContent = game.player.hidden
      ? "HIDDEN · STAY QUIET"
      : isSafeLight(game.player) ? "ILLUMINATED SAFE ZONE"
        : finalThreat && enemyDistance < 120 ? "VOID ENTITY CLOSE · MOVE TO LIGHT"
          : finalThreat ? "ENTITY TRACKING · WATCH THE WARNING RING"
            : enemyDistance < 120 ? "SHADOW CLOSE · MOVE OR HIDE"
              : "SHADOW ACTIVITY NEARBY";
    $("enemy-warning").setAttribute("aria-label", $("enemy-warning").textContent);
    $("health-meter").classList.toggle("recovering", game.damageRecovery > 0);
    $("kit-count").textContent = String(game.kits);
    $("hud-battery-count").textContent = String(game.inventory.batteries);
    $("hud-energy-count").textContent = String(game.inventory.energyCells);
    $("hud-keycard-count").textContent = String(game.inventory.keycards);
    $("hud-supplies-count").textContent = String(game.inventory.supplies);
    $("inventory-battery-count").textContent = String(game.inventory.batteries);
    $("inventory-kit-count").textContent = String(game.kits);
    $("inventory-energy-count").textContent = String(game.inventory.energyCells);
    $("inventory-keycard-count").textContent = String(game.inventory.keycards);
    $("inventory-supplies-count").textContent = String(game.inventory.supplies);
    $("inventory-health-value").textContent = `${Math.ceil(game.health)}%`;
    $("inventory-light-value").textContent = `${Math.ceil(game.battery)}%`;
    $("generator-count").textContent = `${game.restored} / ${game.generators.length} · ${game.generators.length - game.restored} LEFT`;
    const scoreText = formattedScore(game.score);
    const scoreElement = $("score");
    if (scoreElement.textContent !== scoreText) {
      scoreElement.textContent = scoreText;
      scoreElement.classList.remove("score-pop");
      void scoreElement.offsetWidth;
      scoreElement.classList.add("score-pop");
      clearTimeout(game.scoreTimeout);
      game.scoreTimeout = setTimeout(() => scoreElement.classList.remove("score-pop"), 420);
    }
    $("health-bar").style.width = `${game.health}%`;
    $("battery-bar").style.width = `${game.battery}%`;
    $("darkness-bar").style.width = `${game.darkness}%`;
    $("threat-bar").style.width = `${threat}%`;
    const objectiveProgress = level.tutorial
      ? Math.round(clamp(game.tutorialStep, 0, 7) / 7 * 100)
      : game.levelIndex === 2
        ? Math.round(clamp(game.electricalStep, 0, 6) / 6 * 100)
      : game.levelIndex === 4
        ? Math.round(clamp(game.waterStep, 0, 7) / 7 * 100)
      : game.levelIndex === 5
        ? Math.round(clamp(game.emergencyStep, 0, 8) / 8 * 100)
      : game.levelIndex === 6
        ? Math.round(clamp(game.undergroundStep, 0, 9) / 9 * 100)
      : game.levelIndex === 7
        ? Math.round(clamp(game.stormStep, 0, 8) / 8 * 100)
      : game.levelIndex === 8
        ? Math.round(clamp(game.coreStep, 0, 8) / 8 * 100)
      : game.levelIndex === 9
        ? Math.round(clamp(game.finalStep, 0, 11) / 11 * 100)
      : game.generators.length ? Math.round(game.restored / game.generators.length * 100) : 0;
    $("mission-progress-fill").style.width = `${objectiveProgress}%`;
    $("mission-progress").setAttribute("aria-valuenow", String(objectiveProgress));
    $("mission-progress").setAttribute("aria-label", level.tutorial ? "Tutorial steps completed" : game.levelIndex === 2 ? "Electrical network objectives completed" : game.levelIndex === 4 ? "Flooded station objectives completed" : game.levelIndex === 5 ? "Emergency mode objectives completed" : game.levelIndex === 6 ? "Underground facility objectives completed" : game.levelIndex === 7 ? "Lightning storm objectives completed" : game.levelIndex === 8 ? "Central power restoration objectives completed" : game.levelIndex === 9 ? "Final reactor restoration objectives completed" : "Generator objectives completed");
    $("mission-status").textContent = level.tutorial
      ? `${clamp(game.tutorialStep, 0, 7)}/7 STEPS · ${7 - clamp(game.tutorialStep, 0, 7)} LEFT`
      : game.levelIndex === 2
        ? `${clamp(game.electricalStep, 0, 6)}/6 TASKS · ${6 - clamp(game.electricalStep, 0, 6)} LEFT`
      : game.levelIndex === 4
        ? `${clamp(game.waterStep, 0, 7)}/7 TASKS · ${7 - clamp(game.waterStep, 0, 7)} LEFT`
      : game.levelIndex === 5
        ? `${clamp(game.emergencyStep, 0, 8)}/8 TASKS · ${8 - clamp(game.emergencyStep, 0, 8)} LEFT`
      : game.levelIndex === 6
        ? `${clamp(game.undergroundStep, 0, 9)}/9 TASKS · ${9 - clamp(game.undergroundStep, 0, 9)} LEFT`
      : game.levelIndex === 7
        ? `${clamp(game.stormStep, 0, 8)}/8 TASKS · ${8 - clamp(game.stormStep, 0, 8)} LEFT`
      : game.levelIndex === 8
        ? `${clamp(game.coreStep, 0, 8)}/8 TASKS · ${8 - clamp(game.coreStep, 0, 8)} LEFT`
      : game.levelIndex === 9
        ? `${clamp(game.finalStep, 0, 11)}/11 TASKS · ${11 - clamp(game.finalStep, 0, 11)} LEFT`
      : `${game.restored}/${game.generators.length} COMPLETE · ${game.generators.length - game.restored} LEFT`;
    const nearbyItem = game.state === "playing" && game.items.find((item) => distance(game.player, item) < 48 &&
      !(level.tutorial && item.type === "battery" && game.tutorialStep < 2));
    const nearbyDoor = game.state === "playing" && game.doors.find((door) => door.locked && distance(game.player, { x: door.x + door.w / 2, y: door.y + door.h / 2 }) < 82);
    const nearbyGenerator = game.state === "playing" && game.generators.some((g) => !g.repaired && distance(game.player, g) < GENERATOR_INTERACT_RADIUS);
    const nearbyElectricalStation = game.state === "playing" && game.electricalStations.some((item) =>
      !item.repaired && distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    const nearbyElectricalSwitch = game.state === "playing" && game.electricalSwitches.find((item) =>
      distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    const nearbyFloodPump = game.state === "playing" && game.levelIndex === 4 &&
      game.waterPumps.find((pump) => distance(game.player, pump) < GENERATOR_INTERACT_RADIUS);
    const nearbyEmergencyPanel = game.state === "playing" && game.levelIndex === 5 &&
      game.emergencyPanels.find((panel) => distance(game.player, panel) < GENERATOR_INTERACT_RADIUS);
    const nearbyEmergencySwitch = game.state === "playing" && game.levelIndex === 5 &&
      game.emergencySwitches.find((item) => distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    const nearbyEmergencyDoor = game.state === "playing" && game.levelIndex === 5 &&
      game.emergencyDoors.find((door) => distance(game.player, { x: door.x + door.w / 2, y: door.y + door.h / 2 }) < 82);
    const nearbyUndergroundTerminal = game.state === "playing" && game.levelIndex === 6 &&
      game.undergroundTerminals.find((terminal) => distance(game.player, terminal) < 70);
    const nearbyUndergroundNode = game.state === "playing" && game.levelIndex === 6 &&
      game.undergroundNodes.find((node) => distance(game.player, node) < 68);
    const nearbyUndergroundMovable = game.state === "playing" && game.levelIndex === 6 &&
      game.undergroundMovables.find((item) => !item.moved && distance(game.player, { x: item.x + item.w / 2, y: item.y + item.h / 2 }) < 72);
    const nearbyUndergroundSwitch = game.state === "playing" && game.levelIndex === 6 && game.undergroundPowerSwitch &&
      distance(game.player, game.undergroundPowerSwitch) < 75;
    const nearbyStormGenerator = game.state === "playing" && game.levelIndex === 7 &&
      game.generators.find((generator) => !generator.repaired && distance(game.player, generator) < GENERATOR_INTERACT_RADIUS);
    const nearbyStormBreaker = game.state === "playing" && game.levelIndex === 7 &&
      game.stormBreakers.find((breaker) => distance(game.player, breaker) < 78 &&
        !(breaker.active && nearbyStormGenerator && !game.stormSequenceArmed));
    const nearbyStormPanel = game.state === "playing" && game.levelIndex === 7 &&
      game.stormControlPanel && distance(game.player, game.stormControlPanel) < 82;
    const nearbyCoreSwitch = game.state === "playing" && game.levelIndex === 8 &&
      game.coreSwitches.find((item) => distance(game.player, item) < 76);
    const nearbyCoreNode = game.state === "playing" && game.levelIndex === 8 &&
      game.coreNodes.find((item) => distance(game.player, item) < 68);
    const nearbyCoreControl = game.state === "playing" && game.levelIndex === 8 &&
      game.coreControl && distance(game.player, game.coreControl) < 82;
    const nearbyFinalTerminal = game.state === "playing" && game.levelIndex === 9 &&
      game.finalTerminals.find((terminal) => distance(game.player, terminal) < 70);
    const nearbyFinalNode = game.state === "playing" && game.levelIndex === 9 &&
      game.finalNodes.find((node) => distance(game.player, node) < 50);
    const nearbyFinalStabilizer = game.state === "playing" && game.levelIndex === 9 &&
      game.finalStabilizers.find((stabilizer) => distance(game.player, stabilizer) < 58);
    const nearbyFinalControl = game.state === "playing" && game.levelIndex === 9 &&
      game.finalControl && distance(game.player, game.finalControl) < 78;
    const nearbyExit = game.state === "playing" && game.exit && game.exit.unlocked && distance(game.player, game.exit) < 55;
    const nearbySecurityLight = game.state === "playing" && game.levelIndex === 3 &&
      game.securityLights.find((light) => distance(game.player, light) < 70);
    const nearbyHidingSpot = game.state === "playing" && game.levelIndex === 3 && !game.player.hidden &&
      game.hidingSpots.find((spot) => distance(game.player, spot) < 52);
    const prompt = $("interaction-prompt");
    prompt.classList.toggle("visible", Boolean(game.player.hidden || nearbyItem || nearbyDoor || nearbyGenerator || nearbyElectricalStation || nearbyElectricalSwitch || nearbyFloodPump || nearbyEmergencyPanel || nearbyEmergencySwitch || nearbyEmergencyDoor || nearbyUndergroundTerminal || nearbyUndergroundNode || nearbyUndergroundMovable || nearbyUndergroundSwitch || nearbyStormBreaker || nearbyStormPanel || nearbyCoreSwitch || nearbyCoreNode || nearbyCoreControl || nearbyFinalTerminal || nearbyFinalNode || nearbyFinalStabilizer || nearbyFinalControl || nearbyExit || nearbySecurityLight || nearbyHidingSpot));
    if (nearbyItem) $("interaction-label").textContent = `COLLECT ${nearbyItem.type === "kit" ? "REPAIR KIT" : nearbyItem.type === "energy" ? "ENERGY CELL" : nearbyItem.type === "keycard" ? "KEYCARD" : nearbyItem.type === "fuse" ? "SPARE FUSE" : nearbyItem.type === "stormBattery" ? "STORM-RESISTANT CELL" : nearbyItem.type === "supplies" ? "EMERGENCY SUPPLIES" : "BATTERY PACK"}`;
    else if (nearbyDoor && nearbyDoor.requiresTerminals) $("interaction-label").textContent = `${nearbyDoor.label} · TERMINAL ${String(nearbyDoor.requiresTerminals).padStart(2, "0")} REQUIRED`;
    else if (nearbyDoor && nearbyDoor.coreSections) $("interaction-label").textContent = `${nearbyDoor.label} · ${nearbyDoor.coreSections} SECTIONS REQUIRED`;
    else if (nearbyDoor && nearbyDoor.requiresCoreStabilized) $("interaction-label").textContent = `${nearbyDoor.label} · SOURCE UNSTABLE`;
    else if (nearbyDoor) $("interaction-label").textContent = `USE KEYCARD · ${nearbyDoor.label || "VAULT DOOR"}`;
    else if (nearbyUndergroundTerminal) $("interaction-label").textContent = nearbyUndergroundTerminal.active
      ? `${nearbyUndergroundTerminal.label} · LINKED`
      : `ACTIVATE ${nearbyUndergroundTerminal.label}`;
    else if (nearbyUndergroundNode) $("interaction-label").textContent = `CONNECT ${nearbyUndergroundNode.label}`;
    else if (nearbyUndergroundMovable) $("interaction-label").textContent = "PUSH RACK · REVEAL CACHE";
    else if (nearbyUndergroundSwitch) $("interaction-label").textContent = game.undergroundPowerSwitch.active
      ? "UNDERGROUND POWER · ONLINE"
      : "ACTIVATE UNDERGROUND GRID SWITCH";
    else if (nearbyStormBreaker) $("interaction-label").textContent = game.stormSequenceArmed && !game.stormSequenceComplete
      ? `CONNECT ${nearbyStormBreaker.label} · ${game.stormSequenceStep}/3`
      : nearbyStormBreaker.active ? `${nearbyStormBreaker.label} · PROTECTED` : `ACTIVATE ${nearbyStormBreaker.label}`;
    else if (nearbyStormPanel) $("interaction-label").textContent = game.stormStabilized
      ? "BACKUP NETWORK · STABLE"
      : game.stormSequenceComplete ? "STABILIZE BACKUP NETWORK"
        : game.stormSequenceArmed ? "STORM CONTROL · WAITING FOR BREAKERS"
          : "ACCESS STORM-CONTROL PANEL";
    else if (nearbyCoreSwitch) $("interaction-label").textContent =
      game.coreFailure && game.coreFailure.switchId === nearbyCoreSwitch.id
        ? game.coreFailure.phase === "warning" ? `SECURE ${nearbyCoreSwitch.label} · ${Math.ceil(game.coreFailure.timer)}s`
          : `REACTIVATE ${nearbyCoreSwitch.label}`
        : nearbyCoreSwitch.activeUntil > game.time ? `${nearbyCoreSwitch.label} · LIGHT ${Math.ceil(nearbyCoreSwitch.activeUntil - game.time)}s`
          : nearbyCoreSwitch.cooldownUntil > game.time ? `${nearbyCoreSwitch.label} · RECHARGING`
            : `ACTIVATE ${nearbyCoreSwitch.label} LIGHT`;
    else if (nearbyCoreNode) $("interaction-label").textContent = `CONNECT ${nearbyCoreNode.label}`;
    else if (nearbyCoreControl) $("interaction-label").textContent = game.coreStabilized
      ? "CENTRAL CORE · STABLE"
      : game.coreRoutingComplete ? "STABILIZE REMAINING ENERGY SOURCE"
        : game.coreRoutingArmed ? "NETWORK ROUTE · IN PROGRESS"
          : "ACCESS CENTRAL CONTROL";
    else if (nearbyFinalTerminal) $("interaction-label").textContent = nearbyFinalTerminal.active
      ? `${nearbyFinalTerminal.label} · LINKED`
      : `ACTIVATE ${nearbyFinalTerminal.label}`;
    else if (nearbyFinalNode) $("interaction-label").textContent = `CONNECT ${nearbyFinalNode.label}`;
    else if (nearbyFinalStabilizer) $("interaction-label").textContent = nearbyFinalStabilizer.active
      ? `${nearbyFinalStabilizer.label} · ONLINE`
      : `ACTIVATE ${nearbyFinalStabilizer.label}`;
    else if (nearbyFinalControl) $("interaction-label").textContent = game.finalRestoring
      ? "FINAL IGNITION · IN PROGRESS"
      : game.finalStabilizers.every((stabilizer) => stabilizer.active) && game.finalRoutingComplete
        ? "ACTIVATE FINAL REACTOR RESTORATION"
        : game.finalRoutingComplete ? "REACTOR CONTROL · STABILIZERS REQUIRED"
          : game.finalRoutingArmed ? "REACTOR CONTROL · ROUTING IN PROGRESS"
            : "ACCESS REACTOR CONTROL";
    else if (nearbyElectricalSwitch) $("interaction-label").textContent = nearbyElectricalSwitch.final
      ? `${nearbyElectricalSwitch.on ? "DEACTIVATE" : "ACTIVATE"} MAIN CONTROL SWITCH`
      : `TOGGLE ${nearbyElectricalSwitch.label}`;
    else if (nearbyElectricalStation) $("interaction-label").textContent = `REPAIR ${game.electricalStations.find((item) => !item.repaired && distance(game.player, item) < GENERATOR_INTERACT_RADIUS).label}`;
    else if (nearbyFloodPump) $("interaction-label").textContent = nearbyFloodPump.active
      ? `${nearbyFloodPump.label} · RUNNING`
      : `ACTIVATE ${nearbyFloodPump.label}`;
    else if (nearbyEmergencyPanel) $("interaction-label").textContent = nearbyEmergencyPanel.active
      ? `${nearbyEmergencyPanel.label} · ONLINE`
      : `ACTIVATE ${nearbyEmergencyPanel.label}`;
    else if (nearbyEmergencySwitch) $("interaction-label").textContent = nearbyEmergencySwitch.activeUntil > game.time
      ? `${nearbyEmergencySwitch.label} · ${Math.ceil(nearbyEmergencySwitch.activeUntil - game.time)}s`
      : nearbyEmergencySwitch.cooldownUntil > game.time
        ? `${nearbyEmergencySwitch.label} · RECHARGING`
        : `ACTIVATE ${nearbyEmergencySwitch.label}`;
    else if (nearbyEmergencyDoor) $("interaction-label").textContent = `${nearbyEmergencyDoor.label} · ${nearbyEmergencyDoor.unlocked ? "OPEN" : "POWER LOCKED"}`;
    else if (nearbyGenerator) $("interaction-label").textContent = "REPAIR GENERATOR";
    else if (nearbyExit) $("interaction-label").textContent = game.levelIndex === 8
      ? "FINAL MISSION ENTRANCE · ENTER"
      : "EMERGENCY EXIT · STEP INSIDE";
    else if (nearbySecurityLight) $("interaction-label").textContent = nearbySecurityLight.activeUntil > game.time ? `DEACTIVATE ${nearbySecurityLight.label}` : `ACTIVATE ${nearbySecurityLight.label}`;
    else if (game.player.hidden) $("interaction-label").textContent = "LEAVE HIDING PLACE";
    else if (nearbyHidingSpot) $("interaction-label").textContent = `HIDE IN ${nearbyHidingSpot.label}`;
    else $("interaction-label").textContent = "INTERACT";
    drawUndergroundMinimap();
  }
  function renderInventory() {
    updateHud();
    $("use-battery").disabled = game.inventory.batteries === 0 || game.battery >= 100;
    $("use-supplies").disabled = game.inventory.supplies === 0 || (game.health >= 100 && game.battery >= 100);
    $("inventory-door-status").textContent = game.levelIndex === 8
      ? game.coreStabilized ? "Central core stable · reactor bulkhead unlocked"
        : `${game.restored}/4 sections online · security gates respond to restored power`
      : game.levelIndex === 9
        ? `${game.finalTerminalCount}/3 terminal links · reactor bulkheads open in sequence`
      : game.doors.some((door) => door.locked)
        ? `${game.inventory.keycards} keycard${game.inventory.keycards === 1 ? "" : "s"} · find the secured vault door and press E`
        : game.doors.length ? "Vault unlocked" : "No restricted doors in this sector";
  }

  function draw() {
    const width = canvas.width, height = canvas.height;
    ctx.clearRect(0, 0, width, height);
    if (game.state === "playing" || game.state === "inventory" || game.state === "repairing" || game.state === "paused" || game.state === "won" || game.state === "lost") {
      drawWorld();
    } else drawAmbient();
  }
  function drawAmbient() {
    const w = canvas.width, h = canvas.height, t = performance.now() / 1000;
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, "#111b31"); gradient.addColorStop(1, "#080d19");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(111,153,219,.07)"; ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 44) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    const x = w * (.72 + Math.sin(t * .17) * .04), y = h * (.34 + Math.sin(t * .27) * .03);
    const glow = ctx.createRadialGradient(x, y, 4, x, y, h * .38);
    glow.addColorStop(0, "rgba(255,195,99,.3)"); glow.addColorStop(.24, "rgba(112,114,221,.13)"); glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      const bx = w * (.54 + i * .052), bh = h * (.15 + ((i * 17) % 28) / 100);
      ctx.fillStyle = i % 3 ? "rgba(20,33,55,.9)" : "rgba(30,46,73,.8)";
      ctx.fillRect(bx, h - bh, 22 + (i % 3) * 9, bh);
      if (Math.sin(t * 2 + i) > .3) { ctx.fillStyle = "rgba(89,190,255,.55)"; ctx.fillRect(bx + 7, h - bh + 15, 4, 5); }
    }
    ctx.fillStyle = "rgba(7,12,23,.68)"; ctx.fillRect(0, h * .78, w, h * .22);
  }

  function drawWorld() {
    const cam = game.camera;
    const shakeX = game.shake ? (Math.random() - .5) * game.shake : 0;
    const shakeY = game.shake ? (Math.random() - .5) * game.shake : 0;
    ctx.save(); ctx.translate(-cam.x + shakeX, -cam.y + shakeY);
    drawFloor();
    drawFloodedWater();
    drawDecor();
    drawObstacles();
    drawFirstSparkStation();
    drawDarkCorridorStation();
    drawElectricTroubleStation();
    drawShadowsAwakeStation();
    drawFloodedStation();
    drawEmergencyMode();
    drawLostUnderground();
    drawLightningStorm();
    drawLastPowerSource();
    drawFinalRestoration();
    drawWorldWallEdges();
    drawRouteGuidance();
    drawDoors();
    drawExit();
    drawItems();
    drawGenerators();
    drawEnemies();
    drawFinalEntity();
    drawPlayer();
    drawParticles();
    ctx.restore();
    drawDarknessOverlay();
    drawStormFlashOverlay();
    drawLightGlowEffects();
    drawLightMotes();
    drawVisiblePlayer();
    drawEnemyAwareness();
    drawBlockedMoveFeedback();
    drawNavigationIndicator();
    drawStormRain();
    drawVignette();
  }
  function drawFloor() {
    const palette = LEVELS[game.levelIndex].palette;
    ctx.fillStyle = palette[0]; ctx.fillRect(0, 0, game.world.width, game.world.height);
    ctx.strokeStyle = "rgba(150,187,224,.11)"; ctx.lineWidth = 1;
    for (let x = 0; x <= game.world.width; x += 80) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, game.world.height); ctx.stroke();
    }
    for (let y = 0; y <= game.world.height; y += 80) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(game.world.width, y); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(121,160,209,.17)"; ctx.lineWidth = 8; ctx.strokeRect(4, 4, game.world.width - 8, game.world.height - 8);
    ctx.strokeStyle = "rgba(121,160,209,.07)"; ctx.lineWidth = 1;
    for (let x = 0; x < game.world.width; x += 320) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 30); ctx.stroke();
    }
  }
  if (game.levelIndex === 6) {
    for (const terminal of game.undergroundTerminals) {
      eraseDarkness(terminal.x - c.x, terminal.y - c.y, terminal.active ? 105 : 66, terminal.active ? .9 : .65);
    }
    for (const node of game.undergroundNodes) {
      if (node.active) eraseDarkness(node.x - c.x, node.y - c.y, 52, .78);
    }
    if (game.undergroundPowerSwitch) {
      const radius = game.undergroundPowerOnline ? 135 : 52;
      eraseDarkness(game.undergroundPowerSwitch.x - c.x, game.undergroundPowerSwitch.y - c.y, radius, .88);
    }
    if (game.undergroundPowerOnline) {
      for (const point of [{ x: 1450, y: 170 }, { x: 800, y: 455 }, { x: 1450, y: 520 }, { x: 1480, y: 900 }]) {
        eraseDarkness(point.x - c.x, point.y - c.y, 115, .82);
      }
    }
  }
  function drawWorldWallEdges() {
    ctx.save();
    for (const wall of game.walls) {
      if (wall.w < 4 || wall.h < 4) continue;
      ctx.shadowColor = "#79cfff";
      ctx.shadowBlur = 10;
      ctx.strokeStyle = "rgba(130,205,244,.78)";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(wall.x + 1.5, wall.y + 1.5, wall.w - 3, wall.h - 3);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(4,10,20,.82)";
      ctx.lineWidth = 2;
      ctx.strokeRect(wall.x + 5, wall.y + 5, wall.w - 10, wall.h - 10);
      ctx.fillStyle = "rgba(183,225,249,.78)";
      const points = [
        [wall.x + 3, wall.y + 3],
        [wall.x + wall.w - 3, wall.y + 3],
        [wall.x + 3, wall.y + wall.h - 3],
        [wall.x + wall.w - 3, wall.y + wall.h - 3]
      ];
      for (const [x, y] of points) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  function getNavigationTarget() {
    if (!game.player) return null;
    const mission = $("objective-text").textContent.toLowerCase();
    if (game.exit && (game.exit.unlocked || mission.includes("exit"))) {
      return { x: game.exit.x, y: game.exit.y, kind: "exit", label: "EXIT", color: "#78f0cf" };
    }
    if (mission.includes("terminal")) {
      const terminal = game.levelIndex === 6
        ? game.undergroundTerminals.find((item) => !item.active)
        : game.levelIndex === 9 ? game.finalTerminals[game.finalTerminalCount] : null;
      if (terminal) return { x: terminal.x, y: terminal.y, kind: "terminal", label: "TERMINAL", color: "#c5a5ff" };
    }
    if (mission.includes("breaker")) {
      const breaker = game.stormBreakers.find((item) => !item.active);
      if (breaker) return { x: breaker.x, y: breaker.y, kind: "breaker", label: "BREAKER", color: "#79e9ed" };
    }
    if (mission.includes("central control") && game.coreControl && !game.coreControl.active) {
      return { x: game.coreControl.x, y: game.coreControl.y, kind: "control", label: "CONTROL", color: "#c5a5ff" };
    }
    if (mission.includes("node") && game.levelIndex === 8) {
      const node = game.coreNodes[game.coreNodeSequence[game.coreNodeStep]];
      if (node) return { x: node.x, y: node.y, kind: "node", label: "NODE", color: "#78dfff" };
    }
    if (mission.includes("generator")) {
      const generator = game.generators.find((item) => !item.repaired);
      if (generator) return { x: generator.x, y: generator.y, kind: "generator", label: "GENERATOR", color: "#ffd779" };
    }
    return null;
  }
  function drawRouteGuidance() {
    const target = getNavigationTarget();
    if (!target) return;
    const dx = target.x - game.player.x, dy = target.y - game.player.y;
    const length = Math.hypot(dx, dy);
    if (length < 100) return;
    const approachDistance = target.kind === "generator" ? 70 : target.kind === "exit" ? 0 : 45;
    const endX = target.x - dx / length * approachDistance;
    const endY = target.y - dy / length * approachDistance;
    if (!hasClearEnemyPath(game.player.x, game.player.y, endX, endY)) return;
    ctx.save();
    ctx.globalAlpha = .38;
    ctx.strokeStyle = target.color;
    ctx.shadowColor = target.color;
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.setLineDash([5, 15]);
    ctx.lineDashOffset = -game.time * 18;
    ctx.beginPath();
    ctx.moveTo(game.player.x, game.player.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.restore();
  }
  function drawFloodedWater() {
    if (game.levelIndex !== 4) return;
    for (let index = 0; index < game.waterZones.length; index++) {
      const zone = game.waterZones[index];
      const depth = zone.level;
      if (depth <= .02) continue;
      const alpha = zone.stage < 0 ? .2 : .13 + depth * .21;
      const gradient = ctx.createLinearGradient(zone.x, zone.y, zone.x + zone.w, zone.y + zone.h);
      gradient.addColorStop(0, `rgba(27,139,164,${alpha})`);
      gradient.addColorStop(.5, `rgba(15,100,141,${alpha + .05})`);
      gradient.addColorStop(1, `rgba(31,183,174,${alpha})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
      ctx.save();
      ctx.beginPath(); ctx.rect(zone.x, zone.y, zone.w, zone.h); ctx.clip();
      ctx.strokeStyle = `rgba(116,229,226,${.08 + depth * .12})`;
      ctx.lineWidth = 1.4;
      for (let line = 0; line < 6; line++) {
        const y = zone.y + 26 + line * 47 + Math.sin(game.time * 1.2 + line + index) * 5;
        ctx.beginPath();
        for (let x = zone.x - 20; x <= zone.x + zone.w + 20; x += 32) {
          const waveY = y + Math.sin(x * .018 + game.time * 1.5 + line) * (2 + depth * 2);
          if (x === zone.x - 20) ctx.moveTo(x, waveY); else ctx.lineTo(x, waveY);
        }
        ctx.stroke();
      }
      const floatingCount = Math.max(2, Math.floor(zone.w / 210));
      for (let item = 0; item < floatingCount; item++) {
        const x = zone.x + (item * 197 + index * 83 + game.time * (7 + item % 3)) % zone.w;
        const y = zone.y + 30 + (item * 79 + Math.sin(game.time + item) * 8) % Math.max(40, zone.h - 50);
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(game.time + item) * .07);
        ctx.globalAlpha = .26 + depth * .24; ctx.fillStyle = item % 2 ? "#8ec8c1" : "#b9d8d1";
        roundedRect(-8, -3, 16, 6, 2); ctx.fill();
        ctx.strokeStyle = "rgba(201,249,239,.48)"; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      const edgeAlpha = .2 + depth * .27;
      ctx.strokeStyle = `rgba(123,230,220,${edgeAlpha})`; ctx.lineWidth = 2;
      ctx.setLineDash([12, 12]); ctx.lineDashOffset = -game.time * 8;
      ctx.strokeRect(zone.x + 2, zone.y + 2, zone.w - 4, zone.h - 4);
      ctx.setLineDash([]);
    }
    for (const stream of game.waterCurrents) {
      const active = game.waterZones.some((zone) => zone.stage === 0 && zone.level <= .58);
      if (!active) continue;
      const pulse = .38 + Math.sin(game.time * 4) * .12;
      ctx.fillStyle = `rgba(77,222,230,${pulse * .12})`; ctx.fillRect(stream.x, stream.y, stream.w, stream.h);
      ctx.strokeStyle = `rgba(107,244,238,${pulse})`; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const y = stream.y + 34 + i * 48;
        const shift = (game.time * 34 + i * 42) % stream.w;
        ctx.beginPath(); ctx.moveTo(stream.x + shift, y); ctx.lineTo(stream.x + shift + 30, y);
        ctx.lineTo(stream.x + shift + 23, y - 5); ctx.moveTo(stream.x + shift + 30, y); ctx.lineTo(stream.x + shift + 23, y + 5);
        ctx.stroke();
      }
      drawStationLabel(stream.x + stream.w / 2, stream.y + stream.h + 16, stream.label, "#7be9e6");
    }
  }
  function drawFloodedStation() {
    if (game.levelIndex !== 4) return;
    for (const wall of game.walls) {
      ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(wall.x + 5, wall.y + 6, wall.w, wall.h);
      ctx.fillStyle = "#183342"; ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "rgba(95,183,191,.4)"; ctx.lineWidth = 1.5;
      ctx.strokeRect(wall.x + .5, wall.y + .5, wall.w - 1, wall.h - 1);
      if (wall.w > wall.h && wall.w > 250) {
        ctx.fillStyle = "rgba(76,174,180,.38)";
        for (let x = wall.x + 12; x < wall.x + wall.w - 10; x += 40) ctx.fillRect(x, wall.y + 5, 16, 2);
      }
    }
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(81,169,186,.48)"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(295, 182); ctx.lineTo(295, 58); ctx.lineTo(625, 58);
    ctx.lineTo(625, 370); ctx.lineTo(800, 370); ctx.lineTo(800, 580);
    ctx.moveTo(800, 640); ctx.lineTo(800, 730); ctx.lineTo(500, 730); ctx.lineTo(500, 790);
    ctx.moveTo(800, 730); ctx.lineTo(1120, 730); ctx.lineTo(1120, 790); ctx.stroke();
    ctx.strokeStyle = "rgba(97,225,222,.7)"; ctx.lineWidth = 2;
    ctx.setLineDash([5, 12]); ctx.lineDashOffset = -game.time * 18;
    ctx.beginPath(); ctx.moveTo(295, 182); ctx.lineTo(295, 58); ctx.lineTo(625, 58);
    ctx.lineTo(625, 370); ctx.lineTo(800, 370); ctx.lineTo(800, 580); ctx.stroke();
    ctx.restore();

    for (const gate of game.waterGates) {
      const zone = game.waterZones.find((item) => item.stage === gate.stage);
      const open = zone && zone.level <= .58;
      ctx.fillStyle = open ? "rgba(72,227,213,.12)" : "rgba(255,92,93,.14)";
      ctx.fillRect(gate.x - 5, gate.y - 7, gate.w + 10, gate.h + 14);
      ctx.strokeStyle = open ? "#64e4d8" : "#ff777a"; ctx.lineWidth = 2;
      ctx.strokeRect(gate.x, gate.y, gate.w, gate.h);
      if (open) {
        for (const side of [gate.x + 8, gate.x + gate.w - 22]) {
          ctx.fillStyle = "#36515d"; ctx.fillRect(side, gate.y - 10, 14, gate.h + 20);
          ctx.fillStyle = "#67e4d7"; ctx.fillRect(side + 3, gate.y - 7, 3, gate.h + 14);
        }
      } else {
        for (let x = gate.x + 10; x < gate.x + gate.w; x += 20) {
          ctx.fillStyle = "#374853"; ctx.fillRect(x, gate.y, 7, gate.h);
          ctx.fillStyle = "#ffb46f"; ctx.fillRect(x + 2, gate.y + 3, 3, 3);
        }
        drawStationLabel(gate.x + gate.w / 2, gate.y + 32, "DEEP WATER · PUMP TO LOWER", "#ffbd75");
      }
    }

    for (const pump of game.waterPumps) {
      const color = pump.active ? "#70e9df" : "#ffc878";
      const bob = Math.sin(game.time * 2 + pump.pulse) * 1.5;
      ctx.save(); ctx.translate(pump.x, pump.y + bob);
      ctx.fillStyle = "rgba(0,0,0,.42)"; roundedRect(-32, -25, 64, 50, 5); ctx.fill();
      ctx.fillStyle = "#153744"; roundedRect(-35, -29, 64, 50, 5); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.shadowColor = color; ctx.shadowBlur = pump.active ? 13 : 5;
      roundedRect(-35, -29, 64, 50, 5); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = "#244f58"; ctx.fillRect(-25, -20, 43, 26);
      ctx.strokeStyle = "#8cc3bb"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(-4, -7, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.save(); ctx.translate(-4, -7); ctx.rotate(game.time * (pump.active ? 5 : .6));
      ctx.beginPath(); ctx.moveTo(-2, -8); ctx.lineTo(2, 8); ctx.moveTo(-8, -2); ctx.lineTo(8, 2); ctx.stroke(); ctx.restore();
      ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(20, -19, 3.5 + Math.sin(game.time * 5) * .7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawStationLabel(pump.x, pump.y + 34, `${pump.label} · ${pump.active ? "RUNNING" : "E TO START"}`, color);
    }

    for (const hazard of game.waterHazards) {
      const basin = game.waterZones.find((zone) => zone.stage === hazard.stage);
      const safe = basin && basin.level <= .58;
      const pulse = .55 + Math.abs(Math.sin(game.time * (safe ? 2 : 8))) * .4;
      ctx.fillStyle = safe ? "rgba(75,222,218,.08)" : `rgba(255,71,91,${.08 + pulse * .07})`;
      ctx.fillRect(hazard.x, hazard.y, hazard.w, hazard.h);
      ctx.strokeStyle = safe ? "#64ded6" : "#ff6478"; ctx.globalAlpha = pulse;
      ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.strokeRect(hazard.x + 2, hazard.y + 2, hazard.w - 4, hazard.h - 4);
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      drawStationLabel(hazard.x + hazard.w / 2, hazard.y - 16, safe ? "PANEL ISOLATED · SAFE TO REPAIR" : hazard.label, safe ? "#75e9dd" : "#ff8490");
    }

    drawStationLabel(118, 82, "START · UPPER INTAKE", "#91e7ec");
    drawStationLabel(620, 80, "INTAKE WORKSHOP · SHALLOW WATER", "#76cbd3");
    drawStationLabel(1450, 82, "OPTIONAL DRY STORAGE · ENERGY CELL", "#bc9cff");
    drawStationLabel(800, 370, `BASIN 01 · ${Math.round(game.waterZones[0].level * 100)}% WATER`, game.waterZones[0].level <= .58 ? "#75e9dd" : "#8edce9");
    drawStationLabel(800, 430, game.waterZones[0].level <= .58 ? "TURBINE CHAMBER · DRAINED" : "TURBINE CHAMBER · SUBMERGED", "#78dfe0");
    drawStationLabel(800, 715, `BASIN 02 · ${Math.round(game.waterZones[1].level * 100)}% WATER`, game.waterZones[1].level <= .58 ? "#75e9dd" : "#8edce9");
    drawStationLabel(800, 750, game.waterZones[1].level <= .58 ? "GENERATOR VAULT · SAFE" : "GENERATOR VAULT · UNDERWATER", "#78dfe0");
    for (const light of game.stationLights) {
      const active = light.stage === undefined || game.waterPumps[light.stage] && game.waterPumps[light.stage].active;
      ctx.fillStyle = active ? "#6ee9e2" : "#57737a"; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = active ? 12 : 3;
      ctx.fillRect(light.x - 12, light.y - 4, 24, 8); ctx.shadowBlur = 0;
      ctx.fillStyle = active ? "rgba(77,220,215,.15)" : "rgba(120,147,151,.07)";
      ctx.beginPath(); ctx.arc(light.x, light.y + 10, 30, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function drawEmergencyMode() {
    if (game.levelIndex !== 5) return;
    ctx.save();
    for (const wall of game.walls) {
      ctx.fillStyle = "rgba(0,0,0,.46)"; ctx.fillRect(wall.x + 5, wall.y + 7, wall.w, wall.h);
      ctx.fillStyle = "#34272d"; ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "rgba(255,132,97,.32)"; ctx.lineWidth = 1.5;
      ctx.strokeRect(wall.x + .5, wall.y + .5, wall.w - 1, wall.h - 1);
      if (wall.w > wall.h && wall.w > 140) {
        ctx.fillStyle = "rgba(255,151,84,.34)";
        for (let x = wall.x + 12; x < wall.x + wall.w - 10; x += 38) {
          ctx.fillRect(x, wall.y + 5, 15, 3);
          ctx.fillStyle = "rgba(23,30,40,.72)"; ctx.fillRect(x + 18, wall.y + 5, 11, 3);
          ctx.fillStyle = "rgba(255,151,84,.34)";
        }
      }
    }

    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(47,158,229,.48)"; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(115, 145); ctx.lineTo(350, 145); ctx.lineTo(350, 170);
    ctx.moveTo(350, 170); ctx.lineTo(475, 170); ctx.lineTo(475, 240); ctx.lineTo(650, 240);
    ctx.lineTo(650, 360); ctx.lineTo(830, 360); ctx.lineTo(830, 455);
    ctx.moveTo(830, 455); ctx.lineTo(960, 455); ctx.lineTo(960, 575); ctx.lineTo(1080, 575);
    ctx.lineTo(1080, 480); ctx.lineTo(1300, 480); ctx.lineTo(1300, 495);
    ctx.moveTo(830, 455); ctx.lineTo(830, 620); ctx.lineTo(640, 620); ctx.lineTo(640, 820);
    ctx.stroke();
    ctx.strokeStyle = `rgba(97,219,255,${.35 + game.emergencyPower / 220})`;
    ctx.lineWidth = 2; ctx.setLineDash([6, 12]); ctx.lineDashOffset = -game.time * 24;
    ctx.beginPath(); ctx.moveTo(115, 145); ctx.lineTo(350, 145); ctx.lineTo(350, 170);
    ctx.lineTo(475, 170); ctx.lineTo(475, 240); ctx.lineTo(650, 240); ctx.lineTo(650, 360);
    ctx.lineTo(830, 360); ctx.lineTo(830, 455); ctx.lineTo(960, 455); ctx.lineTo(960, 575);
    ctx.lineTo(1080, 575); ctx.lineTo(1080, 480); ctx.lineTo(1300, 480);
    ctx.stroke(); ctx.setLineDash([]); ctx.restore();

    for (const conveyor of game.emergencyConveyors) {
      const direction = Math.sin(game.time * .8 + conveyor.phase) >= 0 ? 1 : -1;
      ctx.fillStyle = "rgba(0,0,0,.4)"; roundedRect(conveyor.x + 4, conveyor.y + 5, conveyor.w, conveyor.h, 4); ctx.fill();
      ctx.fillStyle = "#182532"; roundedRect(conveyor.x, conveyor.y, conveyor.w, conveyor.h, 4); ctx.fill();
      ctx.strokeStyle = "#5593aa"; ctx.lineWidth = 2; roundedRect(conveyor.x, conveyor.y, conveyor.w, conveyor.h, 4); ctx.stroke();
      ctx.save(); ctx.beginPath(); roundedRect(conveyor.x + 5, conveyor.y + 5, conveyor.w - 10, conveyor.h - 10, 3); ctx.clip();
      ctx.strokeStyle = "#5ba6b7"; ctx.lineWidth = 2;
      for (let x = conveyor.x - 25 + (game.time * 42 * direction) % 28; x < conveyor.x + conveyor.w; x += 28) {
        ctx.beginPath(); ctx.moveTo(x, conveyor.y + 7); ctx.lineTo(x + 18, conveyor.y + conveyor.h - 7); ctx.stroke();
      }
      ctx.fillStyle = "#54c9ff";
      for (let x = conveyor.x + 18; x < conveyor.x + conveyor.w - 12; x += 48) {
        const arrowX = conveyor.x + ((x - conveyor.x + game.time * 35 * direction) % (conveyor.w - 30));
        ctx.beginPath(); ctx.moveTo(arrowX, conveyor.y + conveyor.h / 2);
        ctx.lineTo(arrowX - direction * 8, conveyor.y + 12); ctx.lineTo(arrowX - direction * 8, conveyor.y + conveyor.h - 12);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      drawStationLabel(conveyor.x + conveyor.w / 2, conveyor.y + conveyor.h + 14, "LIVE CONVEYOR · MOMENTUM SHIFTS", "#8ddcff");
    }

    for (const machine of game.emergencyMachines) {
      const pulse = .65 + Math.abs(Math.sin(game.time * (machine.warning ? 11 : 2) + machine.phase)) * .35;
      ctx.fillStyle = "rgba(0,0,0,.45)"; roundedRect(machine.x + 5, machine.y + 7, machine.w, machine.h, 5); ctx.fill();
      ctx.fillStyle = machine.active ? "#51282d" : "#26323a";
      roundedRect(machine.x, machine.y, machine.w, machine.h, 5); ctx.fill();
      ctx.strokeStyle = machine.active ? "#ff564f" : machine.warning ? "#ffc05d" : "#79909c";
      ctx.lineWidth = machine.active ? 3 : 1.5;
      ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = machine.active ? 18 : machine.warning ? 12 : 4;
      roundedRect(machine.x, machine.y, machine.w, machine.h, 5); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = "#161f27"; roundedRect(machine.x + 12, machine.y + 10, machine.w - 24, 23, 3); ctx.fill();
      ctx.save(); ctx.translate(machine.x + machine.w / 2, machine.y + 21); ctx.rotate(game.time * 3);
      ctx.strokeStyle = "#ffad5c"; ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.stroke(); ctx.rotate(Math.PI / 2); }
      ctx.restore();
      const pistonY = machine.active ? machine.y + 43 : machine.y + 36 + Math.sin(game.time * 2.4) * 3;
      ctx.fillStyle = machine.active ? "#ff5751" : "#8fa1a6";
      ctx.fillRect(machine.x + machine.w / 2 - 13, pistonY, 26, machine.active ? 23 : 12);
      ctx.fillStyle = machine.active ? `rgba(255,59,61,${.12 + pulse * .1})` : "rgba(255,176,77,.05)";
      ctx.fillRect(machine.x - 22, machine.y - 20, machine.w + 44, machine.h + 42);
      drawStationLabel(machine.x + machine.w / 2, machine.y - 28,
        machine.active ? "PRESS ACTIVE · CLEAR" : machine.warning ? `PRESS CYCLE · ${machine.countdown}s` : "PRESS CYCLE · WATCH AMBER LIGHT",
        machine.active ? "#ff6d68" : machine.warning ? "#ffd070" : "#9bc5d2");
    }

    for (const door of game.emergencyDoors) {
      if (door.unlocked) {
        ctx.fillStyle = "rgba(63,225,199,.1)"; ctx.fillRect(door.x, door.y, door.w, door.h);
        ctx.strokeStyle = "rgba(80,228,204,.68)"; ctx.lineWidth = 2; ctx.strokeRect(door.x, door.y, door.w, door.h);
        if (door.w > door.h) {
          ctx.fillStyle = "#35464b"; ctx.fillRect(door.x + 4, door.y - 7, 18, door.h + 14);
          ctx.fillRect(door.x + door.w - 22, door.y - 7, 18, door.h + 14);
          ctx.fillStyle = "#69e7cc"; ctx.fillRect(door.x + 9, door.y - 5, 4, door.h + 10);
          ctx.fillRect(door.x + door.w - 13, door.y - 5, 4, door.h + 10);
        } else {
          ctx.fillStyle = "#35464b"; ctx.fillRect(door.x - 7, door.y + 4, door.w + 14, 18);
          ctx.fillRect(door.x - 7, door.y + door.h - 22, door.w + 14, 18);
          ctx.fillStyle = "#69e7cc"; ctx.fillRect(door.x - 5, door.y + 9, door.w + 10, 4);
          ctx.fillRect(door.x - 5, door.y + door.h - 13, door.w + 10, 4);
        }
      } else {
        ctx.fillStyle = "rgba(255,75,66,.14)"; ctx.fillRect(door.x, door.y, door.w, door.h);
        ctx.strokeStyle = "#ff7064"; ctx.lineWidth = 2; ctx.strokeRect(door.x, door.y, door.w, door.h);
        if (door.w > door.h) {
          for (let x = door.x + 8; x < door.x + door.w; x += 18) ctx.fillRect(x, door.y + 3, 5, door.h - 6);
        } else {
          for (let y = door.y + 8; y < door.y + door.h; y += 18) ctx.fillRect(door.x + 3, y, door.w - 6, 5);
        }
        drawStationLabel(door.x + door.w / 2, door.y + door.h / 2, "POWER LOCK", "#ff8b74");
      }
      drawStationLabel(door.x + door.w / 2, door.y + door.h + 17, `${door.label} · ${door.unlocked ? "OPEN" : "LOCKED"}`, door.unlocked ? "#6fe6cd" : "#ff9c73");
    }

    for (const panel of game.emergencyPanels) {
      const color = panel.active ? "#65e6cf" : panel.id === game.emergencyPanelStep ? "#ffd36b" : "#61caff";
      const glow = .75 + Math.sin(game.time * 3.5 + panel.pulse) * .22;
      ctx.fillStyle = `rgba(69,174,225,${panel.active ? .18 : .08 + glow * .05})`;
      ctx.beginPath(); ctx.arc(panel.x, panel.y, panel.active ? 58 : 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#101b27"; roundedRect(panel.x - 28, panel.y - 34, 56, 68, 5); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.shadowColor = color; ctx.shadowBlur = panel.active ? 16 : 7;
      roundedRect(panel.x - 28, panel.y - 34, 56, 68, 5); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = "#1a2c39"; roundedRect(panel.x - 20, panel.y - 24, 40, 23, 3); ctx.fill();
      ctx.fillStyle = panel.active ? "#8effd8" : "#f28a64"; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8;
      ctx.fillRect(panel.x - 14, panel.y - 17, 28, 4); ctx.shadowBlur = 0;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = panel.active || panel.id === game.emergencyPanelStep ? ["#62d9ff", "#ffbc61", "#f06e6a"][i] : "#566875";
        ctx.beginPath(); ctx.arc(panel.x - 12 + i * 12, panel.y + 12, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = panel.active ? "#65e6cf" : "#758894";
      ctx.fillRect(panel.x - 16, panel.y + 23, 32, 2);
      drawStationLabel(panel.x, panel.y + 50, `${panel.label} · ${panel.active ? "ONLINE" : panel.id === game.emergencyPanelStep ? "READY" : "STANDBY"}`, color);
      if (panel.clue) drawStationLabel(panel.x, panel.y - 57, panel.clue, "#a9eaff");
    }

    for (const emergencySwitch of game.emergencySwitches) {
      const active = emergencySwitch.activeUntil > game.time;
      const color = active ? "#72eacb" : emergencySwitch.cooldownUntil > game.time ? "#71838d" : "#ff9b61";
      ctx.fillStyle = "#171f29"; roundedRect(emergencySwitch.x - 25, emergencySwitch.y - 20, 50, 40, 5); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.shadowColor = color; ctx.shadowBlur = active ? 17 : 6;
      roundedRect(emergencySwitch.x - 25, emergencySwitch.y - 20, 50, 40, 5); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = "#29343a"; roundedRect(emergencySwitch.x - 16, emergencySwitch.y - 11, 32, 22, 3); ctx.fill();
      ctx.save(); ctx.translate(emergencySwitch.x, emergencySwitch.y); ctx.rotate(active ? -.55 : .55);
      ctx.strokeStyle = active ? "#8dffe1" : "#ffb56a"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, -7); ctx.stroke(); ctx.restore();
      ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(emergencySwitch.x + 17, emergencySwitch.y - 12, 3 + Math.sin(game.time * 8) * .7, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      if (active) {
        ctx.strokeStyle = `rgba(109,240,210,${.25 + Math.sin(game.time * 8) * .08})`;
        ctx.lineWidth = 2; ctx.setLineDash([7, 8]);
        ctx.beginPath(); ctx.arc(emergencySwitch.x, emergencySwitch.y, emergencySwitch.radius * .72, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      const label = active ? `${emergencySwitch.label} · ${Math.ceil(emergencySwitch.activeUntil - game.time)}s LIGHT` : emergencySwitch.label;
      drawStationLabel(emergencySwitch.x, emergencySwitch.y + 33, label, color);
    }

    const sirens = [
      { x: 145, y: 80, phase: 0 }, { x: 800, y: 350, phase: 1.7 },
      { x: 1450, y: 360, phase: 3.1 }, { x: 820, y: 925, phase: 4.4 }
    ];
    for (const siren of sirens) {
      const color = Math.sin(game.time * 4 + siren.phase) > 0 ? "#ff564e" : "#ffab48";
      ctx.save(); ctx.translate(siren.x, siren.y);
      ctx.fillStyle = "#1b252c"; roundedRect(-12, -6, 24, 12, 3); ctx.fill();
      ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 15;
      ctx.beginPath(); ctx.arc(0, -1, 4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      ctx.rotate(game.time * 2.8 + siren.phase);
      ctx.strokeStyle = `rgba(255,91,69,${.18 + Math.abs(Math.sin(game.time * 4 + siren.phase)) * .15})`;
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(145, 0); ctx.lineTo(0, 4); ctx.closePath(); ctx.fillStyle = ctx.strokeStyle; ctx.fill();
      ctx.restore();
    }

    drawStationLabel(120, 84, "ENTRY · EMERGENCY WING", "#9bddff");
    drawStationLabel(350, 100, "CONTROL CHAMBER · ROUTE A → B → C", "#80d9ff");
    drawStationLabel(800, 334, "MACHINERY ROOM · CONVEYOR / PRESS", "#ffb266");
    drawStationLabel(1320, 334, "MAINTENANCE CORRIDOR", "#ff9f75");
    drawStationLabel(820, 696, game.generators[0] && game.generators[0].repaired ? "BACKUP GENERATOR · ONLINE" : "BACKUP GENERATOR · OFFLINE", "#ffc36f");
    drawStationLabel(1510, 845, game.exit && game.exit.unlocked ? "FINAL EXIT · OPEN" : "FINAL EXIT · POWER LOCKED", game.exit && game.exit.unlocked ? "#71f0d0" : "#ff8b72");
    if (game.emergencyBlackout) {
      ctx.fillStyle = `rgba(255,47,55,${.035 + Math.abs(Math.sin(game.time * 7)) * .04})`;
      ctx.fillRect(0, 0, game.world.width, game.world.height);
      drawStationLabel(800, 52, "CRITICAL BACKUP · RESTORE POWER", "#ff7168");
    }
    ctx.restore();
  }
  function drawLostUnderground() {
    if (game.levelIndex !== 6) return;
    ctx.save();
    for (const room of [
      { x: 24, y: 24, w: 496, h: 276, color: "rgba(49,83,115,.07)" },
      { x: 544, y: 24, w: 536, h: 276, color: "rgba(57,49,100,.07)" },
      { x: 1104, y: 24, w: 472, h: 276, color: "rgba(39,94,104,.07)" },
      { x: 24, y: 324, w: 496, h: 326, color: "rgba(46,83,111,.08)" },
      { x: 544, y: 324, w: 536, h: 326, color: "rgba(56,60,115,.07)" },
      { x: 1104, y: 324, w: 472, h: 326, color: "rgba(32,95,104,.07)" },
      { x: 24, y: 674, w: 496, h: 302, color: "rgba(46,83,111,.08)" },
      { x: 544, y: 674, w: 536, h: 302, color: "rgba(77,55,112,.08)" },
      { x: 1104, y: 674, w: 472, h: 302, color: "rgba(34,107,103,.08)" }
    ]) {
      ctx.fillStyle = room.color;
      ctx.fillRect(room.x, room.y, room.w, room.h);
      ctx.strokeStyle = "rgba(105,167,197,.1)";
      ctx.strokeRect(room.x + 8, room.y + 8, room.w - 16, room.h - 16);
    }
    for (const zone of game.emergencyZones) {
      const radius = zone.radius * .72;
      const glow = ctx.createRadialGradient(zone.x, zone.y, 3, zone.x, zone.y, radius);
      glow.addColorStop(0, "rgba(76,218,220,.15)");
      glow.addColorStop(.72, "rgba(76,218,220,.06)");
      glow.addColorStop(1, "rgba(76,218,220,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(zone.x - radius, zone.y - radius, radius * 2, radius * 2);
      ctx.strokeStyle = `rgba(97,224,216,${.2 + Math.sin(game.time * 2) * .04})`;
      ctx.setLineDash([5, 8]);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(zone.x, zone.y, radius, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      drawStationLabel(zone.x, zone.y + radius + 14, "ILLUMINATED SAFE ROOM", "#69e2d5");
    }
    for (const wall of game.walls) {
      ctx.fillStyle = "rgba(0,0,0,.38)";
      ctx.fillRect(wall.x + 5, wall.y + 6, wall.w, wall.h);
      const gradient = ctx.createLinearGradient(wall.x, wall.y, wall.x + wall.w, wall.y + wall.h);
      gradient.addColorStop(0, "#263650");
      gradient.addColorStop(.52, "#1a2940");
      gradient.addColorStop(1, "#101c30");
      ctx.fillStyle = gradient;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "rgba(91,205,216,.27)";
      ctx.lineWidth = 2;
      ctx.strokeRect(wall.x + 1, wall.y + 1, Math.max(0, wall.w - 2), Math.max(0, wall.h - 2));
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.setLineDash([12, 10]);
    ctx.lineDashOffset = -game.time * 17;
    ctx.strokeStyle = game.undergroundRoutingComplete ? "rgba(87,230,191,.82)" : "rgba(84,169,215,.3)";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#4dcbd4";
    ctx.shadowBlur = game.undergroundRoutingComplete ? 13 : 5;
    ctx.beginPath();
    ctx.moveTo(360, 160); ctx.lineTo(500, 160); ctx.lineTo(560, 160);
    ctx.lineTo(800, 160); ctx.lineTo(800, 455);
    if (game.undergroundRouteRevealed) {
      ctx.lineTo(800, 615); ctx.lineTo(800, 690); ctx.lineTo(800, 875);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    for (const terminal of game.undergroundTerminals) {
      const color = terminal.active ? "#70e6d0" : "#b794ff";
      ctx.save();
      ctx.translate(terminal.x, terminal.y);
      ctx.scale(1.14, 1.14);
      ctx.scale(1 + Math.sin(terminal.pulse) * .1, 1 + Math.sin(terminal.pulse) * .1);
      ctx.fillStyle = "rgba(7,15,28,.95)";
      roundedRect(-21, -19, 42, 38, 6); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.shadowColor = color;
      ctx.shadowBlur = terminal.active ? 18 : 10;
      roundedRect(-21, -19, 42, 38, 6); ctx.stroke();
      ctx.fillStyle = color; roundedRect(-13, -11, 26, 13, 3); ctx.fill();
      ctx.fillStyle = "#0c1724"; ctx.fillRect(-9, -7, 18, 2); ctx.fillRect(-9, -2, 12, 2);
      ctx.fillStyle = terminal.active ? "#baffec" : "#e4d8ff";
      ctx.beginPath(); ctx.arc(0, 9, 3 + Math.sin(terminal.pulse * 2) * .6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawStationLabel(terminal.x, terminal.y - 30, terminal.active ? `${terminal.label} · LINKED` : terminal.label, color);
    }
    for (const node of game.undergroundNodes) {
      ctx.save();
      ctx.translate(node.x, node.y);
      ctx.fillStyle = "rgba(9,17,30,.96)";
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = node.active ? "#64e0c3" : node.color;
      ctx.lineWidth = node.active ? 3 : 2;
      ctx.shadowColor = node.active ? "#64e0c3" : node.color;
      ctx.shadowBlur = node.active ? 16 : 9;
      ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = node.active ? "#bcffec" : node.color;
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawStationLabel(node.x, node.y - 26, node.label, node.active ? "#72e7cf" : node.color);
    }
    for (let step = 1; step <= game.undergroundPuzzleStep; step++) {
      const previous = game.undergroundNodes[game.undergroundPuzzleSequence[step - 1]];
      const next = game.undergroundNodes[game.undergroundPuzzleSequence[step]];
      if (!previous || !next) continue;
      ctx.strokeStyle = "rgba(100,224,195,.88)";
      ctx.shadowColor = "#64e0c3"; ctx.shadowBlur = 9; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(previous.x, previous.y); ctx.lineTo(next.x, next.y); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    drawStationLabel(800, 710, "ROUTE CHART · 3 → 1 → 4 → 2", "#d0b6ff");
    const powerSwitch = game.undergroundPowerSwitch;
    if (powerSwitch) {
      const color = powerSwitch.active ? "#70f0d0" : "#ffbd68";
      ctx.fillStyle = "#111d2b"; roundedRect(powerSwitch.x - 20, powerSwitch.y - 25, 40, 50, 5); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.shadowColor = color; ctx.shadowBlur = powerSwitch.active ? 20 : 10;
      roundedRect(powerSwitch.x - 20, powerSwitch.y - 25, 40, 50, 5); ctx.stroke();
      ctx.shadowBlur = 0; ctx.fillStyle = color; ctx.fillRect(powerSwitch.x - 9, powerSwitch.y - 12, 18, 5);
      ctx.beginPath(); ctx.arc(powerSwitch.x, powerSwitch.y + 6, 7 + Math.sin(powerSwitch.pulse) * 1.2, 0, Math.PI * 2); ctx.fill();
      drawStationLabel(powerSwitch.x, powerSwitch.y - 37, powerSwitch.active ? "GRID SWITCH · ONLINE" : "UNDERGROUND GRID SWITCH", color);
    }
    for (const movable of game.undergroundMovables) {
      const x = movable.x + (movable.moved ? -92 : 0);
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(x + 4, movable.y + 5, movable.w, movable.h);
      ctx.fillStyle = "#273041"; roundedRect(x, movable.y, movable.w, movable.h, 4); ctx.fill();
      ctx.strokeStyle = movable.moved ? "rgba(91,205,216,.3)" : "#a790ff";
      ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = "rgba(146,167,193,.6)";
      ctx.beginPath();
      ctx.moveTo(x + 10, movable.y + 9); ctx.lineTo(x + movable.w - 10, movable.y + movable.h - 9);
      ctx.moveTo(x + movable.w - 10, movable.y + 9); ctx.lineTo(x + 10, movable.y + movable.h - 9); ctx.stroke();
      if (!movable.moved) drawStationLabel(x + movable.w / 2, movable.y - 13, "MOVEABLE · CACHE BEHIND", "#c7b2ff");
    }
    drawStationLabel(260, 55, "INTAKE & NAVIGATION", "#72dce3");
    drawStationLabel(810, 345, "CENTRAL RESEARCH TUNNEL", "#a99bff");
    drawStationLabel(1320, 345, "ARCHIVES · KEYCARDS", "#72dce3");
    drawStationLabel(810, 945, game.undergroundGeneratorRestored ? "MAIN GENERATOR · ONLINE" : "LOWER POWER VAULT", "#ffd779");
    drawStationLabel(1480, 870, game.exit && game.exit.unlocked ? "EAST TUNNEL · EXIT OPEN" : "EAST TUNNEL · BULKHEAD LOCKED", game.exit && game.exit.unlocked ? "#70e6d0" : "#ffc95e");
    if (game.undergroundRouteRevealed) {
      ctx.strokeStyle = "rgba(100,224,227,.8)";
      ctx.lineWidth = 2; ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.moveTo(800, 490); ctx.lineTo(800, 620); ctx.stroke();
      ctx.setLineDash([]);
      drawStationLabel(800, 605, "ROUTE TO MAIN GENERATOR", "#72e7db");
    }
    ctx.restore();
  }
  function drawLightningStorm() {
    if (game.levelIndex !== 7) return;
    ctx.save();
    const glow = .08 + game.stormIntensity * .08;
    for (const patch of [
      { x: 48, y: 48, w: 456, h: 292, color: "rgba(45,116,158,.09)" },
      { x: 552, y: 48, w: 512, h: 292, color: "rgba(64,92,145,.08)" },
      { x: 1112, y: 48, w: 464, h: 292, color: "rgba(65,91,157,.1)" },
      { x: 55, y: 395, w: 450, h: 555, color: "rgba(23,82,121,.07)" },
      { x: 555, y: 395, w: 500, h: 555, color: "rgba(43,96,145,.06)" },
      { x: 1110, y: 395, w: 465, h: 555, color: "rgba(41,88,143,.07)" }
    ]) {
      ctx.fillStyle = patch.color;
      ctx.fillRect(patch.x, patch.y, patch.w, patch.h);
      ctx.strokeStyle = "rgba(108,167,213,.13)";
      ctx.strokeRect(patch.x + 7, patch.y + 7, patch.w - 14, patch.h - 14);
    }

    for (let i = 0; i < 10; i++) {
      const x = 95 + (i * 163) % 1410;
      const y = 410 + (i * 117) % 505;
      const rx = 24 + (i * 13) % 44;
      const ry = 5 + (i * 7) % 9;
      const puddle = ctx.createRadialGradient(x, y, 2, x, y, rx);
      puddle.addColorStop(0, `rgba(46,156,203,${glow})`);
      puddle.addColorStop(.65, "rgba(31,113,162,.08)");
      puddle.addColorStop(1, "rgba(26,79,119,0)");
      ctx.fillStyle = puddle;
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -.06, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(129,215,243,.12)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x, y, rx * .62, ry * .48, -.06, 0, Math.PI * 2); ctx.stroke();
    }

    for (const wall of game.walls) {
      ctx.fillStyle = "rgba(0,0,0,.4)";
      ctx.fillRect(wall.x + 6, wall.y + 7, wall.w, wall.h);
      const surface = ctx.createLinearGradient(wall.x, wall.y, wall.x + wall.w, wall.y + wall.h);
      surface.addColorStop(0, "#253650");
      surface.addColorStop(.52, "#1a2941");
      surface.addColorStop(1, "#101c30");
      ctx.fillStyle = surface;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "rgba(112,173,216,.3)";
      ctx.lineWidth = 2;
      ctx.strokeRect(wall.x + 1, wall.y + 1, wall.w - 2, wall.h - 2);
      if (wall.w > 140) {
        ctx.fillStyle = "rgba(79,180,224,.2)";
        for (let x = wall.x + 14; x < wall.x + wall.w - 12; x += 44) {
          ctx.fillRect(x, wall.y + 5, 23, 3);
        }
      }
    }

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(56,162,222,.46)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(350, 235); ctx.lineTo(455, 235); ctx.lineTo(490, 235);
    ctx.lineTo(490, 475); ctx.lineTo(735, 475); ctx.lineTo(735, 520); ctx.lineTo(850, 520);
    ctx.moveTo(850, 520); ctx.lineTo(1040, 520); ctx.lineTo(1040, 735);
    ctx.lineTo(1260, 735); ctx.lineTo(1380, 735);
    ctx.moveTo(850, 520); ctx.lineTo(900, 520); ctx.lineTo(900, 280);
    ctx.lineTo(1300, 280); ctx.lineTo(1300, 175);
    ctx.stroke();
    ctx.setLineDash([7, 11]);
    ctx.lineDashOffset = -game.time * 30;
    ctx.strokeStyle = game.stormStabilized ? "rgba(119,242,219,.82)" : `rgba(112,222,255,${.4 + game.stormIntensity * .35})`;
    ctx.lineWidth = 2;
    ctx.shadowColor = "#62d8ff";
    ctx.shadowBlur = game.stormStabilized ? 16 : 8;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;

    for (const tower of [{ x: 680, y: 205 }, { x: 980, y: 245 }, { x: 1160, y: 655 }]) {
      const t = game.time * 2 + tower.x;
      ctx.strokeStyle = "rgba(132,166,200,.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tower.x - 25, tower.y + 85); ctx.lineTo(tower.x, tower.y);
      ctx.lineTo(tower.x + 25, tower.y + 85);
      ctx.moveTo(tower.x - 18, tower.y + 58); ctx.lineTo(tower.x + 18, tower.y + 58);
      ctx.moveTo(tower.x - 13, tower.y + 38); ctx.lineTo(tower.x + 13, tower.y + 38);
      ctx.moveTo(tower.x - 33, tower.y + 25); ctx.lineTo(tower.x + 33, tower.y + 25);
      ctx.moveTo(tower.x - 39, tower.y + 12); ctx.lineTo(tower.x + 39, tower.y + 12);
      ctx.moveTo(tower.x - 25, tower.y + 85); ctx.lineTo(tower.x + 25, tower.y + 85);
      ctx.moveTo(tower.x - 18, tower.y + 58); ctx.lineTo(tower.x + 18, tower.y + 38);
      ctx.moveTo(tower.x + 18, tower.y + 58); ctx.lineTo(tower.x - 18, tower.y + 38);
      ctx.stroke();
      ctx.fillStyle = Math.sin(t) > .35 ? "#a5eaff" : "#ff6d79";
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(tower.x, tower.y + 7, 3, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.strokeStyle = "rgba(91,167,209,.56)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(680, 217); ctx.quadraticCurveTo(820, 280 + Math.sin(game.time) * 5, 980, 257);
    ctx.moveTo(980, 257); ctx.quadraticCurveTo(1080, 300 + Math.cos(game.time * .8) * 4, 1160, 667);
    ctx.stroke();

    for (const shelter of game.stormShelters) {
      const pulse = .72 + Math.sin(game.time * 3 + shelter.x) * .12;
      ctx.fillStyle = "rgba(7,17,31,.84)";
      ctx.beginPath(); ctx.arc(shelter.x, shelter.y, shelter.radius * .68, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(104,231,237,${pulse})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -game.time * 10;
      ctx.beginPath(); ctx.arc(shelter.x, shelter.y, shelter.radius * .68, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#25394d";
      ctx.beginPath();
      ctx.moveTo(shelter.x - 31, shelter.y - 7); ctx.lineTo(shelter.x, shelter.y - 31);
      ctx.lineTo(shelter.x + 31, shelter.y - 7); ctx.lineTo(shelter.x + 27, shelter.y + 17);
      ctx.lineTo(shelter.x - 27, shelter.y + 17); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#69dce9"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#8ff1f4"; ctx.fillRect(shelter.x - 4, shelter.y - 3, 8, 14);
      drawStationLabel(shelter.x, shelter.y + 35, shelter.label, "#7ce6ee");
    }

    for (const cover of game.stormEnemyShelters) {
      ctx.fillStyle = "rgba(13,23,36,.9)";
      ctx.beginPath();
      ctx.moveTo(cover.x - 30, cover.y + 14); ctx.lineTo(cover.x - 24, cover.y - 18);
      ctx.lineTo(cover.x + 24, cover.y - 18); ctx.lineTo(cover.x + 30, cover.y + 14);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(184,143,255,.48)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "rgba(172,134,255,.42)";
      ctx.fillRect(cover.x - 3, cover.y - 11, 6, 3);
    }

    for (const breaker of game.stormBreakers) {
      const lit = breaker.active;
      ctx.save();
      ctx.translate(breaker.x, breaker.y);
      ctx.fillStyle = "rgba(4,10,19,.94)";
      roundedRect(-21, -25, 42, 50, 5); ctx.fill();
      ctx.strokeStyle = breaker.color;
      ctx.lineWidth = 2;
      ctx.shadowColor = breaker.color; ctx.shadowBlur = lit ? 19 : 9;
      roundedRect(-21, -25, 42, 50, 5); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#30445a"; roundedRect(-14, -17, 28, 16, 3); ctx.fill();
      ctx.fillStyle = lit ? breaker.color : "#68788d";
      ctx.fillRect(-8, lit ? -12 : -7, 16, 5);
      ctx.fillStyle = lit ? "#d9ffff" : "#53677b";
      ctx.beginPath(); ctx.arc(0, 10, 5 + Math.sin(game.time * 5 + breaker.id) * .8, 0, Math.PI * 2); ctx.fill();
      if (breaker.sequencePulse) {
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 31 + Math.sin(game.time * 8) * 3, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      drawStationLabel(breaker.x, breaker.y - 37, breaker.label, lit ? breaker.color : "#c5d6e8");
    }

    const panel = game.stormControlPanel;
    if (panel) {
      panel.pulse += .025;
      const panelColor = game.stormStabilized ? "#72edce" : "#75e3ff";
      ctx.fillStyle = "rgba(5,12,23,.94)";
      roundedRect(panel.x - 32, panel.y - 35, 64, 70, 6); ctx.fill();
      ctx.strokeStyle = panelColor; ctx.lineWidth = 2;
      ctx.shadowColor = panelColor; ctx.shadowBlur = panel.active || game.stormStabilized ? 20 : 10;
      roundedRect(panel.x - 32, panel.y - 35, 64, 70, 6); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#1c3045"; roundedRect(panel.x - 22, panel.y - 25, 44, 26, 3); ctx.fill();
      ctx.fillStyle = panelColor; ctx.fillRect(panel.x - 16, panel.y - 19, 32, 3);
      ctx.fillStyle = game.stormStabilized ? "#72edce" : "#ffca62";
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = .5 + Math.abs(Math.sin(game.time * 3 + i)) * .5;
        ctx.beginPath(); ctx.arc(panel.x - 12 + i * 12, panel.y + 13, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawStationLabel(panel.x, panel.y - 48, "STORM CONTROL", panelColor);
      drawStationLabel(panel.x, panel.y + 49, "VIOLET → CYAN → AMBER", "#d4e4ff");
    }

    for (const hazard of game.stormHazards) {
      const active = hazard.active;
      const warning = hazard.warning;
      const protectedSection = game.stormBreakers[hazard.breakerId].active;
      const pulse = .45 + Math.abs(Math.sin(game.time * (active ? 14 : warning ? 8 : 2))) * .4;
      ctx.fillStyle = active
        ? protectedSection ? `rgba(50,224,220,${.1 + pulse * .12})` : `rgba(61,205,255,${.12 + pulse * .18})`
        : warning ? `rgba(255,191,74,${.08 + pulse * .1})` : "rgba(27,139,194,.035)";
      ctx.fillRect(hazard.x, hazard.y, hazard.w, hazard.h);
      ctx.strokeStyle = active ? protectedSection ? "#60e8d2" : "#7ceaff" : warning ? "#ffc75d" : "rgba(98,196,233,.3)";
      ctx.lineWidth = active ? 3 : 2;
      ctx.setLineDash(active ? [] : [8, 7]);
      ctx.lineDashOffset = -game.time * 13;
      ctx.strokeRect(hazard.x + 2, hazard.y + 2, hazard.w - 4, hazard.h - 4);
      ctx.setLineDash([]);
      if (warning || active) {
        for (let arc = 0; arc < 3; arc++) {
          const x = hazard.x + 16 + arc * ((hazard.w - 32) / 2);
          const y = hazard.y + 12 + Math.sin(game.time * (active ? 18 : 8) + arc) * 8;
          ctx.strokeStyle = active ? "#d8fbff" : "#ffd46e";
          ctx.lineWidth = active ? 2 : 1.5;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y + 9); ctx.lineTo(x - 1, y + 17); ctx.lineTo(x + 8, y + 27); ctx.stroke();
        }
      }
      if (active) drawStationLabel(hazard.x + hazard.w / 2, hazard.y - 11, protectedSection ? "LIVE · BREAKER PROTECTED" : "LIVE ARC · KEEP CLEAR", protectedSection ? "#6fe8d8" : "#9deaff");
      else if (warning) drawStationLabel(hazard.x + hazard.w / 2, hazard.y - 11, `ARC WARNING · ${Math.ceil(game.stormHazardTimer)}s`, "#ffd46e");
    }

    if (game.stormBolt.length > 1 && game.stormFlash > .12) {
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(205,244,255,.4)";
      ctx.lineWidth = 10;
      ctx.shadowColor = "#7de8ff"; ctx.shadowBlur = 30;
      ctx.beginPath(); ctx.moveTo(game.stormBolt[0].x, game.stormBolt[0].y);
      for (let i = 1; i < game.stormBolt.length; i++) {
        ctx.lineTo(game.stormBolt[i].x, game.stormBolt[i].y);
      }
      ctx.stroke();
      ctx.strokeStyle = "#e7fbff"; ctx.lineWidth = 3; ctx.stroke();
      ctx.shadowBlur = 0;
    }
    drawStationLabel(260, 55, "WEST MAINTENANCE BAY", "#80d9ff");
    drawStationLabel(795, 55, "EXTERNAL DISTRIBUTION YARD", "#80d9ff");
    drawStationLabel(1320, 55, "SWITCHGEAR & CONTROL ROOM", "#9acaff");
    drawStationLabel(800, 945, game.stormStabilized ? "BACKUP GRID · STABLE" : `BACKUP BUS · ${Math.round(game.stormIntensity * 100)}% STORM`, game.stormStabilized ? "#73e8ce" : "#8edfff");
    if (game.stormOutageActive) drawStationLabel(800, 85, "TEMPORARY POWER OUTAGE · BACKUP LIGHTS CYCLING", "#ffd16e");
    ctx.restore();
  }
  function drawLastPowerSource() {
    if (game.levelIndex !== 8) return;
    ctx.save();
    const rooms = [
      { x: 30, y: 30, w: 480, h: 320, fill: "rgba(36,74,108,.18)", label: "INTAKE ARRAY", color: "#71d9ff" },
      { x: 555, y: 30, w: 510, h: 320, fill: "rgba(92,64,126,.13)", label: "SYNCHRONIZER BAY", color: "#c5a1ff" },
      { x: 1115, y: 30, w: 450, h: 320, fill: "rgba(36,91,119,.15)", label: "CONVERTER HALL", color: "#6ce9eb" },
      { x: 30, y: 735, w: 475, h: 230, fill: "rgba(34,66,106,.15)", label: "LOWER CAPACITOR VAULT", color: "#83c6ff" },
      { x: 555, y: 735, w: 510, h: 230, fill: "rgba(73,54,112,.17)", label: "REACTOR SERVICE CHAMBER", color: "#c4a0ff" },
      { x: 1115, y: 735, w: 450, h: 230, fill: "rgba(38,77,115,.14)", label: "FINAL ACCESS CORRIDOR", color: "#77dfe8" }
    ];
    for (const room of rooms) {
      ctx.fillStyle = room.fill;
      ctx.fillRect(room.x, room.y, room.w, room.h);
      ctx.strokeStyle = "rgba(131,177,223,.15)";
      ctx.lineWidth = 1;
      ctx.strokeRect(room.x + 5, room.y + 5, room.w - 10, room.h - 10);
      drawStationLabel(room.x + room.w / 2, room.y + 25, room.label, room.color);
    }

    for (const wall of game.walls) {
      const gradient = ctx.createLinearGradient(wall.x, wall.y, wall.x, wall.y + wall.h);
      gradient.addColorStop(0, "#35425c");
      gradient.addColorStop(.28, "#222e47");
      gradient.addColorStop(1, "#111b31");
      ctx.fillStyle = "rgba(0,0,0,.32)";
      ctx.fillRect(wall.x + 5, wall.y + 6, wall.w, wall.h);
      ctx.fillStyle = gradient;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "rgba(111,179,224,.36)";
      ctx.lineWidth = 2;
      ctx.strokeRect(wall.x + 1, wall.y + 1, wall.w - 2, wall.h - 2);
      if (wall.w > 140) {
        for (let x = wall.x + 18; x < wall.x + wall.w - 12; x += 38) {
          ctx.fillStyle = "rgba(99,196,235,.25)";
          ctx.fillRect(x, wall.y + 5, 18, 3);
          ctx.fillStyle = "rgba(184,200,223,.42)";
          ctx.beginPath(); ctx.arc(x + 24, wall.y + wall.h / 2, 1.4, 0, Math.PI * 2); ctx.fill();
        }
      } else if (wall.h > 95) {
        for (let y = wall.y + 16; y < wall.y + wall.h - 10; y += 38) {
          ctx.fillStyle = "rgba(99,196,235,.23)";
          ctx.fillRect(wall.x + 5, y, 3, 18);
        }
      }
    }

    const cablePaths = [
      { id: 0, points: [[320, 220], [410, 220], [410, 500], [800, 500]] },
      { id: 1, points: [[800, 220], [800, 500]] },
      { id: 2, points: [[1280, 220], [1170, 220], [1170, 500], [800, 500]] },
      { id: 3, points: [[800, 820], [800, 615], [800, 500]] }
    ];
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (const cable of cablePaths) {
      const generator = game.generators[cable.id];
      const relay = game.coreSwitches[cable.id];
      const powered = generator.repaired && relay.online;
      const tripped = generator.repaired && !relay.online;
      const color = powered ? "#43deff" : tripped ? "#ff6387" : "#53627f";
      ctx.beginPath();
      ctx.moveTo(cable.points[0][0], cable.points[0][1]);
      for (let i = 1; i < cable.points.length; i++) ctx.lineTo(cable.points[i][0], cable.points[i][1]);
      ctx.strokeStyle = powered ? "rgba(56,206,255,.3)" : tripped ? "rgba(255,73,118,.2)" : "rgba(104,126,160,.17)";
      ctx.lineWidth = 13;
      ctx.shadowColor = color;
      ctx.shadowBlur = powered ? 19 : tripped ? 12 : 0;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = powered ? 4 : 2;
      ctx.setLineDash(powered ? [12, 9] : [5, 11]);
      ctx.lineDashOffset = -game.time * (powered ? 32 : 7);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.shadowBlur = 0;

    ctx.beginPath();
    ctx.moveTo(800, 535);
    ctx.lineTo(800, 585);
    for (const node of game.coreNodes) {
      ctx.lineTo(node.x, 585);
      ctx.lineTo(node.x, node.y - 17);
      ctx.moveTo(800, 585);
    }
    ctx.strokeStyle = "rgba(99,142,201,.42)";
    ctx.lineWidth = 3;
    ctx.stroke();
    for (const node of game.coreNodes) {
      const orderIndex = game.coreNodeSequence.indexOf(node.id);
      const color = ["#ffc86b", "#72dfff", "#bd91ff", "#64e8c3"][node.id];
      const active = node.active;
      const current = game.coreRoutingArmed && !game.coreRoutingComplete && node.id === game.coreNodeSequence[game.coreNodeStep];
      const pulse = .65 + Math.sin(game.time * 4 + node.pulse) * .2;
      ctx.save();
      ctx.translate(node.x, node.y);
      ctx.scale(1.16, 1.16);
      ctx.shadowColor = color;
      ctx.shadowBlur = active || current ? 22 : 9;
      ctx.fillStyle = active ? color : "rgba(10,18,34,.94)";
      ctx.strokeStyle = active || current ? color : "rgba(145,164,203,.58)";
      ctx.lineWidth = current ? 3 : 2;
      ctx.beginPath(); ctx.arc(0, 0, 15 + (current ? pulse * 2 : 0), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = active ? "#10182b" : "#e5f4ff";
      ctx.font = "bold 9px 'DM Mono', monospace";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(node.id + 1).padStart(2, "0"), 0, 1);
      ctx.restore();
      drawStationLabel(node.x, node.y + 34, game.coreRoutingArmed ? `STEP ${orderIndex + 1} · ${node.label}` : node.label, active ? "#70e8cf" : color);
    }
    drawStationLabel(800, 570, "ROUTE 03 → 01 → 04 → 02", game.coreRoutingComplete ? "#6ee9c3" : "#9bcaff");

    const control = game.coreControl;
    if (control) {
      const pulse = .5 + Math.sin(control.pulse) * .5;
      ctx.save();
      ctx.translate(control.x, control.y);
      ctx.fillStyle = "rgba(8,15,32,.96)";
      ctx.strokeStyle = control.active ? "#70e8ff" : "#b09aff";
      ctx.lineWidth = 2;
      ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 17 + pulse * 8;
      roundedRect(-34, -26, 68, 52, 8); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(111,226,255,.12)";
      roundedRect(-25, -18, 50, 25, 4); ctx.fill();
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = game.restored > i ? ["#5de8ff", "#be92ff", "#64e5ca", "#ffc86b"][i] : "#56627a";
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = game.restored > i ? 8 : 0;
        ctx.beginPath(); ctx.arc(-15 + i * 10, -5, 2.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#dff7ff"; ctx.font = "7px 'DM Mono', monospace";
      ctx.textAlign = "center"; ctx.fillText(control.active ? "ROUTE READY" : "CORE LINK", 0, 17);
      ctx.restore();
      drawStationLabel(control.x, control.y - 43, control.active ? "CENTRAL CONTROL · ROUTE ONLINE" : "CENTRAL CONTROL · LOCKED", control.active ? "#65e8ff" : "#b49aff");
    }

    for (const relay of game.coreSwitches) {
      const warning = game.coreFailure && game.coreFailure.switchId === relay.id;
      const inWarning = warning && game.coreFailure.phase === "warning";
      const color = inWarning ? "#ffc65e" : warning ? "#ff5d7c" : relay.online ? "#62e8d1" : "#7f8eab";
      const glow = .7 + Math.sin(game.time * (inWarning ? 10 : 4) + relay.id) * .25;
      ctx.save();
      ctx.translate(relay.x, relay.y);
      ctx.fillStyle = "rgba(8,14,28,.96)";
      ctx.strokeStyle = color;
      ctx.shadowColor = color; ctx.shadowBlur = 13 + glow * 8;
      ctx.lineWidth = 2;
      roundedRect(-19, -15, 38, 30, 5); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = color;
      ctx.fillRect(-12, -6, 8, 12);
      ctx.fillStyle = relay.online ? "#d9fbff" : "rgba(184,198,219,.6)";
      ctx.fillRect(1, -8, 11, 3);
      ctx.fillRect(1, -1, 11, 3);
      ctx.fillRect(1, 6, 11, 3);
      ctx.restore();
      if (warning) {
        const status = inWarning ? `BROWNOUT IN ${Math.ceil(game.coreFailure.timer)}s` : "SECTION OFFLINE · RECONNECT";
        drawStationLabel(relay.x, relay.y - 29, status, color);
      } else if (relay.activeUntil > game.time) {
        drawStationLabel(relay.x, relay.y - 29, `SAFE LIGHT · ${Math.ceil(relay.activeUntil - game.time)}s`, "#75e9ff");
      } else if (relay.online) {
        drawStationLabel(relay.x, relay.y - 29, relay.label, "#6ee8d0");
      } else {
        drawStationLabel(relay.x, relay.y - 29, relay.label, "#a9bad1");
      }
    }

    for (let i = 0; i < game.generators.length; i++) {
      const generator = game.generators[i];
      const relay = game.coreSwitches[i];
      const angle = game.time * (generator.repaired ? .5 : .22) + i * Math.PI / 2;
      ctx.save();
      ctx.translate(generator.x, generator.y);
      ctx.strokeStyle = generator.repaired ? "rgba(71,225,255,.58)" : "rgba(167,142,220,.35)";
      ctx.lineWidth = 2;
      ctx.setLineDash([9, 8]); ctx.lineDashOffset = -game.time * 18;
      ctx.beginPath(); ctx.arc(0, 0, 44 + Math.sin(game.time * 2 + i) * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.save(); ctx.rotate(angle);
      ctx.fillStyle = "rgba(76,111,156,.22)";
      ctx.strokeStyle = generator.repaired ? "#61e8ff" : "#8e79bd";
      ctx.beginPath();
      for (let blade = 0; blade < 8; blade++) {
        const a = blade * Math.PI / 4;
        ctx.moveTo(Math.cos(a) * 25, Math.sin(a) * 25);
        ctx.lineTo(Math.cos(a + .18) * 39, Math.sin(a + .18) * 39);
      }
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = relay.online ? "#61e8ff" : "#a17ee2";
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = generator.repaired ? 18 : 8;
      ctx.beginPath(); ctx.arc(0, 0, generator.repaired ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    const reactorX = 1450, reactorY = 500;
    const reactorReady = game.coreStabilized;
    const reactorColor = reactorReady ? "#72f0da" : game.coreRevealShown ? "#6de8ff" : "#8673af";
    const reactorPulse = .78 + Math.sin(game.time * 2.8) * .16;
    ctx.save();
    ctx.translate(reactorX, reactorY);
    ctx.rotate(game.time * .18);
    ctx.strokeStyle = reactorColor;
    ctx.globalAlpha = reactorReady ? .72 : game.coreRevealShown ? .44 : .22;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 62, 33, .38, 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(-game.time * .36);
    ctx.beginPath(); ctx.ellipse(0, 0, 50, 27, -.52, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    const coreGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, reactorReady ? 47 : 32);
    coreGlow.addColorStop(0, reactorReady ? `rgba(199,255,235,${reactorPulse})` : `rgba(92,205,255,${game.coreRevealShown ? .8 : .24})`);
    coreGlow.addColorStop(.24, reactorReady ? "rgba(65,236,190,.52)" : "rgba(73,141,255,.22)");
    coreGlow.addColorStop(1, "rgba(73,141,255,0)");
    ctx.fillStyle = coreGlow;
    ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    drawStationLabel(reactorX, reactorY + 68,
      reactorReady ? "CENTRAL REACTOR · STABLE" : game.coreRevealShown ? "REACTOR CHAMBER · UNSTABLE" : "REACTOR CHAMBER · SEALED",
      reactorColor);

    drawStationLabel(800, 950, game.coreStabilized
      ? "DISTRIBUTION NETWORK · FULL OUTPUT"
      : `CENTRAL NETWORK · ${game.restored}/4 SECTIONS ONLINE`,
    game.coreStabilized ? "#6be9c3" : "#8adfff");
    ctx.restore();
  }
  function drawFinalRestoration() {
    if (game.levelIndex !== 9) return;
    ctx.save();
    const power = game.finalRestorationProgress;
    for (const room of [
      { x: 30, y: 30, w: 480, h: 320, fill: "rgba(35,81,120,.16)", line: "rgba(98,180,224,.18)", label: "REACTOR INTAKE · TERMINAL 01", color: "#78dfff" },
      { x: 555, y: 30, w: 510, h: 320, fill: "rgba(62,52,119,.15)", line: "rgba(160,139,255,.2)", label: "SYNCHRONIZER BAY · TERMINAL 02", color: "#c5a5ff" },
      { x: 1115, y: 30, w: 450, h: 320, fill: "rgba(31,92,111,.15)", line: "rgba(94,216,223,.2)", label: "CONVERTER HALL · TERMINAL 03", color: "#74ede4" },
      { x: 30, y: 390, w: 475, h: 280, fill: "rgba(47,64,115,.1)", line: "rgba(107,154,219,.14)", label: "WEST POWER CONNECTIONS", color: "#9bcaff" },
      { x: 555, y: 390, w: 510, h: 280, fill: "rgba(87,54,112,.11)", line: "rgba(194,130,236,.16)", label: "CENTRAL DISTRIBUTION", color: "#cf9aff" },
      { x: 1115, y: 390, w: 450, h: 280, fill: "rgba(37,85,110,.11)", line: "rgba(89,208,223,.16)", label: "EAST POWER CONNECTIONS", color: "#79e9ed" },
      { x: 30, y: 720, w: 475, h: 245, fill: "rgba(33,76,112,.13)", line: "rgba(89,190,228,.16)", label: "CAPACITOR VAULT", color: "#7edcff" },
      { x: 555, y: 720, w: 510, h: 245, fill: "rgba(69,52,127,.15)", line: "rgba(155,132,255,.22)", label: "FINAL REACTOR CHAMBER", color: "#c3a6ff" },
      { x: 1115, y: 720, w: 450, h: 245, fill: "rgba(45,74,122,.13)", line: "rgba(95,197,239,.18)", label: "POWER CORE SERVICE VAULT", color: "#79e8f4" }
    ]) {
      ctx.fillStyle = room.fill;
      ctx.fillRect(room.x, room.y, room.w, room.h);
      ctx.strokeStyle = room.line;
      ctx.lineWidth = 1;
      ctx.strokeRect(room.x + 7, room.y + 7, room.w - 14, room.h - 14);
      drawStationLabel(room.x + room.w / 2, room.y + 23, room.label, room.color);
    }

    for (const wall of game.walls) {
      const gradient = ctx.createLinearGradient(wall.x, wall.y, wall.x, wall.y + wall.h);
      gradient.addColorStop(0, "#39405c");
      gradient.addColorStop(.45, "#242b46");
      gradient.addColorStop(1, "#131a31");
      ctx.fillStyle = "rgba(0,0,0,.4)";
      ctx.fillRect(wall.x + 5, wall.y + 6, wall.w, wall.h);
      ctx.fillStyle = gradient;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "rgba(118,197,231,.42)";
      ctx.lineWidth = 2;
      ctx.strokeRect(wall.x + 1, wall.y + 1, Math.max(0, wall.w - 2), Math.max(0, wall.h - 2));
      if (wall.w > 140) {
        for (let x = wall.x + 18; x < wall.x + wall.w - 12; x += 38) {
          ctx.fillStyle = "rgba(107,219,241,.3)";
          ctx.fillRect(x, wall.y + 5, 17, 3);
          ctx.fillStyle = "rgba(197,206,237,.4)";
          ctx.beginPath(); ctx.arc(x + 24, wall.y + wall.h / 2, 1.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    const paths = [
      [[300, 170], [390, 285], [390, 360], [390, 500], [520, 500], [800, 500], [800, 740]],
      [[800, 170], [800, 285], [800, 360], [800, 500], [800, 740]],
      [[1300, 170], [1300, 285], [1300, 360], [1300, 500], [1080, 500], [800, 500], [800, 740]],
      [[250, 810], [250, 688], [300, 650], [390, 500]],
      [[1350, 810], [1350, 688], [1300, 650], [1300, 500]],
      [[800, 870], [800, 740]]
    ];
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    paths.forEach((points, index) => {
      const powered = index < 5 && game.generators[index] && game.generators[index].repaired;
      const illuminated = powered || power > 0;
      ctx.beginPath();
      points.forEach(([x, y], pointIndex) => pointIndex ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.strokeStyle = illuminated ? "rgba(86,222,255,.24)" : "rgba(98,116,158,.18)";
      ctx.lineWidth = index === 5 ? 20 : 12;
      ctx.shadowColor = illuminated ? "#5ee7ff" : "transparent";
      ctx.shadowBlur = illuminated ? 18 + power * 14 : 0;
      ctx.stroke();
      ctx.strokeStyle = illuminated ? (index % 2 ? "#68e9ff" : "#b497ff") : "#5c6885";
      ctx.lineWidth = illuminated ? 3 + power * 2 : 2;
      ctx.setLineDash(illuminated ? [11, 9] : [5, 12]);
      ctx.lineDashOffset = -game.time * (illuminated ? 24 + power * 24 : 5);
      ctx.stroke();
      ctx.setLineDash([]);
    });
    ctx.shadowBlur = 0;

    const coreX = 800, coreY = 870;
    const coreRadius = 56 + power * 20;
    const coreGlow = ctx.createRadialGradient(coreX, coreY, 2, coreX, coreY, 210 + power * 80);
    coreGlow.addColorStop(0, `rgba(98,229,255,${.18 + power * .24})`);
    coreGlow.addColorStop(.3, `rgba(148,116,255,${.1 + power * .12})`);
    coreGlow.addColorStop(1, "rgba(95,131,255,0)");
    ctx.fillStyle = coreGlow;
    ctx.fillRect(coreX - 300, coreY - 300, 600, 600);
    ctx.save();
    ctx.translate(coreX, coreY);
    ctx.rotate(game.time * (.12 + power * .36));
    ctx.strokeStyle = power > 0 ? "#70eaff" : "#726ab1";
    ctx.globalAlpha = .58 + power * .35;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, coreRadius + 37, coreRadius * .53, .42, 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(-game.time * (.38 + power * .3));
    ctx.strokeStyle = "#bf9aff";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, coreRadius + 20, coreRadius * .77, -.5, 0, Math.PI * 2); ctx.stroke();
    const orb = ctx.createRadialGradient(-12, -16, 2, 0, 0, coreRadius);
    orb.addColorStop(0, "#ffffff");
    orb.addColorStop(.14, power > 0 ? "#8ef8ff" : "#9c87ff");
    orb.addColorStop(.55, power > 0 ? "#397be1" : "#34346e");
    orb.addColorStop(1, "rgba(34,35,91,.08)");
    ctx.fillStyle = orb;
    ctx.shadowColor = "#6feaff"; ctx.shadowBlur = 34 + power * 30;
    ctx.beginPath(); ctx.arc(0, 0, coreRadius, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    for (let i = 0; i < 6; i++) {
      const angle = game.time * (1.2 + i * .06) + i * Math.PI / 3;
      ctx.fillStyle = i % 2 ? "#ffd889" : "#b9f7ff";
      ctx.globalAlpha = .52 + Math.sin(game.time * 3 + i) * .28;
      ctx.beginPath(); ctx.arc(Math.cos(angle) * (coreRadius + 25 + i % 3 * 8), Math.sin(angle) * (coreRadius + 25 + i % 3 * 8), 3 + i % 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    drawStationLabel(coreX, coreY + 92, game.finalRestoring ? "FINAL RESTORATION · POWER FLOWING" : `REACTOR CORE · ${Math.round(game.finalStability)}% STABILITY`, power > .3 ? "#96f5ff" : "#d0baff");

    for (const terminal of game.finalTerminals) {
      const color = terminal.active ? "#70f1db" : "#67cfff";
      ctx.save();
      ctx.translate(terminal.x, terminal.y);
      ctx.scale(1.1, 1.1);
      ctx.fillStyle = "rgba(6,14,30,.96)";
      roundedRect(-31, -34, 62, 68, 7); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.shadowColor = color; ctx.shadowBlur = terminal.active ? 25 : 12;
      roundedRect(-31, -34, 62, 68, 7); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#192b4b"; roundedRect(-22, -24, 44, 27, 4); ctx.fill();
      ctx.fillStyle = color; ctx.fillRect(-15, -16, 30, 3);
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = terminal.active ? 1 : .35 + Math.abs(Math.sin(game.time * 2.5 + i)) * .45;
        ctx.fillStyle = i === terminal.id ? "#ffd888" : color;
        ctx.beginPath(); ctx.arc(-12 + i * 12, 14, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      drawStationLabel(terminal.x, terminal.y - 46, terminal.active ? `${terminal.label} · LINKED` : terminal.label, color);
    }

    for (const connection of game.finalConnections) {
      const from = game.finalNodes[connection.from], to = game.finalNodes[connection.to];
      ctx.strokeStyle = "rgba(105,244,221,.34)";
      ctx.lineWidth = 10; ctx.shadowColor = "#64eedc"; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
      ctx.strokeStyle = "#7fffe5"; ctx.lineWidth = 3;
      ctx.setLineDash([8, 7]); ctx.lineDashOffset = -game.time * 25;
      ctx.stroke(); ctx.setLineDash([]); ctx.shadowBlur = 0;
    }
    for (const node of game.finalNodes) {
      const stage = game.finalNodeSequences[game.finalNodeSequenceIndex] || [];
      const current = game.finalRoutingArmed && !game.finalRoutingComplete &&
        node.id === stage[game.finalNodeStep];
      const color = node.color;
      ctx.save(); ctx.translate(node.x, node.y);
      ctx.shadowColor = color; ctx.shadowBlur = current ? 24 : 11;
      ctx.fillStyle = game.finalRoutingComplete ? color : "rgba(6,14,30,.96)";
      ctx.strokeStyle = current ? "#fff2c3" : color;
      ctx.lineWidth = current ? 3 : 2;
      ctx.beginPath(); ctx.arc(0, 0, 15 + Math.sin(game.time * 4 + node.pulse) * (current ? 2 : 1), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0; ctx.fillStyle = game.finalRoutingComplete ? "#10172c" : "#eef6ff";
      ctx.font = "bold 9px 'DM Mono', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(node.id + 1).padStart(2, "0"), 0, 1);
      ctx.restore();
    }
    const sequenceLabels = ["STAGE 01 · 02 → 04 → 01", "STAGE 02 · 03 → 01 → 04 → 02"];
    drawStationLabel(800, 820, game.finalRoutingComplete ? "POWER ROUTE · STABLE" : sequenceLabels[game.finalNodeSequenceIndex], game.finalRoutingComplete ? "#7af2d8" : "#dac8ff");

    for (const stabilizer of game.finalStabilizers) {
      const active = stabilizer.active;
      const color = active ? "#75f3d9" : "#86a2ff";
      const pulse = .68 + Math.sin(game.time * 3 + stabilizer.pulse) * .2;
      ctx.save(); ctx.translate(stabilizer.x, stabilizer.y);
      ctx.strokeStyle = `rgba(102,229,255,${active ? .68 : .16 + pulse * .12})`;
      ctx.setLineDash([7, 8]); ctx.lineDashOffset = -game.time * 8;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 34 + pulse * 3, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "rgba(6,14,30,.94)"; roundedRect(-22, -19, 44, 38, 6); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.shadowColor = color; ctx.shadowBlur = active ? 23 : 8;
      roundedRect(-22, -19, 44, 38, 6); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = active ? color : "#4f5c80"; roundedRect(-11, -7, 22, 14, 3); ctx.fill();
      ctx.fillStyle = active ? "#f2ffff" : "#a8bad7";
      ctx.beginPath(); ctx.arc(0, 0, 5 + pulse, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawStationLabel(stabilizer.x, stabilizer.y + 34, active ? `${stabilizer.label} · ONLINE` : stabilizer.label, color);
    }

    const control = game.finalControl;
    const controlColor = game.finalRestoring ? "#ffe39b" : game.finalRoutingComplete ? "#75f1db" : "#bf9cff";
    ctx.fillStyle = "rgba(7,12,28,.96)";
    roundedRect(control.x - 35, control.y - 27, 70, 54, 7); ctx.fill();
    ctx.strokeStyle = controlColor; ctx.lineWidth = 2;
    ctx.shadowColor = controlColor; ctx.shadowBlur = game.finalRoutingArmed || game.finalRestoring ? 23 : 10;
    roundedRect(control.x - 35, control.y - 27, 70, 54, 7); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = "#26325c"; roundedRect(control.x - 25, control.y - 17, 50, 20, 3); ctx.fill();
    ctx.fillStyle = controlColor; ctx.fillRect(control.x - 19, control.y - 11, 38, 3);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i < game.finalStabilizers.filter((item) => item.active).length ? "#76f3db" : "#77809f";
      ctx.beginPath(); ctx.arc(control.x - 15 + i * 10, control.y + 12, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    drawStationLabel(control.x, control.y - 40, "FINAL REACTOR CONTROL", controlColor);
    drawStationLabel(control.x, control.y + 43, "STAGE 01 · 02 → 04 → 01", "#bceaff");
    drawStationLabel(control.x, control.y + 57, "STAGE 02 · 03 → 01 → 04 → 02", "#d0b7ff");

    if (power > 0) {
      const opacity = Math.min(.25, power * .2);
      ctx.fillStyle = `rgba(81,205,255,${opacity})`;
      ctx.fillRect(0, 0, game.world.width, game.world.height);
    }
    drawStationLabel(800, 55, "CENTRAL REACTOR · FINAL POWER DIVISION", "#c5d5ff");
    ctx.restore();
  }
  function drawFinalEntity() {
    const entity = game.finalEntity;
    if (game.levelIndex !== 9 || !entity) return;
    const progress = game.finalRestorationProgress;
    if (entity.contained) {
      const alpha = Math.max(0, 1 - progress);
      if (alpha <= 0) return;
      ctx.save(); ctx.globalAlpha = alpha * .5; ctx.translate(entity.x, entity.y);
      for (let i = 0; i < 7; i++) {
        const angle = game.time * .4 + i * Math.PI * 2 / 7;
        ctx.fillStyle = i % 2 ? "#8c76ff" : "#67e6ff";
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.arc(Math.cos(angle) * (18 + progress * 60), Math.sin(angle) * (18 + progress * 60), 4 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      return;
    }
    const wobble = Math.sin(entity.phase * 2.1) * 5;
    const color = entity.attackPhase === "warning" ? "#ff708d" : entity.state === "retreat" ? "#68eaff" : "#b58cff";
    ctx.save(); ctx.translate(entity.x, entity.y);
    ctx.globalAlpha = entity.active ? .84 : .28;
    const aura = ctx.createRadialGradient(0, 0, 5, 0, 0, 66);
    aura.addColorStop(0, "rgba(143,111,255,.2)");
    aura.addColorStop(.5, "rgba(95,113,220,.1)");
    aura.addColorStop(1, "rgba(64,79,157,0)");
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = entity.active ? 22 : 9;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 2, 26 + wobble * .25, 35 + wobble, Math.sin(entity.phase) * .08, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#080b1b"; ctx.beginPath(); ctx.ellipse(0, 2, 20, 30 + wobble, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(42,34,81,.88)";
    ctx.beginPath(); ctx.moveTo(-17, 9); ctx.quadraticCurveTo(-31, 24 + wobble, -21, 43); ctx.quadraticCurveTo(-11, 29, -7, 19); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(17, 9); ctx.quadraticCurveTo(31, 24 - wobble, 21, 43); ctx.quadraticCurveTo(11, 29, 7, 19); ctx.closePath(); ctx.fill();
    for (let side = -1; side <= 1; side += 2) {
      const curl = Math.sin(entity.phase * 2 + side) * 6;
      ctx.strokeStyle = entity.state === "retreat" ? "rgba(99,228,255,.75)" : "rgba(176,143,255,.78)";
      ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(side * 13, 16); ctx.bezierCurveTo(side * 34, 24 + curl, side * (18 + curl), 44, side * 8, 39 + curl); ctx.stroke();
    }
    ctx.fillStyle = entity.attackPhase === "warning" ? "#fff0a8" : "#72eaff";
    ctx.shadowColor = color; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.ellipse(-6, -7, 3.2, 2.2, -.15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, -7, 3.2, 2.2, .15, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    if (entity.attackPhase === "warning") {
      const telegraph = clamp(1 - entity.attackTimer / 1.6, 0, 1);
      ctx.strokeStyle = `rgba(255,111,139,${.45 + Math.sin(game.time * 14) * .25})`;
      ctx.lineWidth = 3; ctx.setLineDash([9, 8]); ctx.lineDashOffset = -game.time * 18;
      ctx.beginPath(); ctx.arc(0, 0, 48 + telegraph * 37, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#ffd1d8"; ctx.font = "bold 9px 'DM Mono', monospace";
      ctx.textAlign = "center"; ctx.fillText("VOID PULSE", 0, -53);
    }
    ctx.globalAlpha = .88;
    ctx.strokeStyle = "rgba(225,216,255,.6)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, -3, 30 + Math.sin(entity.phase * 2) * 2, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    ctx.restore();
    if (entity.active) drawStationLabel(entity.x, entity.y - 54, entity.state === "retreat" ? "ENTITY REPELLED BY LIGHT" : "THE REACTOR SHADE", color);
  }
  function drawStormRain() {
    if (game.levelIndex !== 7) return;
    const camera = game.camera;
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = `rgba(153,215,245,${.18 + game.stormIntensity * .2})`;
    ctx.lineWidth = 1;
    for (const drop of game.stormRain) {
      const x = drop.x - camera.x;
      const y = drop.y - camera.y;
      if (x < -20 || y < -20 || x > canvas.width + 20 || y > canvas.height + 20) continue;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y + drop.length); ctx.stroke();
    }
    ctx.restore();
  }
  function drawStormFlashOverlay() {
    if (game.levelIndex !== 7 || game.stormFlash <= 0) return;
    const alpha = Math.min(.25, game.stormFlash * .28);
    ctx.fillStyle = `rgba(157,211,255,${alpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  function drawFirstSparkStation() {
    if (game.levelIndex !== 0) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.setLineDash([9, 8]);
    ctx.lineDashOffset = -game.time * 24;
    ctx.strokeStyle = `rgba(94,198,255,${.16 + game.stationPower * .64})`;
    ctx.shadowColor = "#62caff";
    ctx.shadowBlur = 7 + game.stationPower * 14;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(480, 430); ctx.lineTo(480, 300); ctx.lineTo(480, 220); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(480, 430); ctx.lineTo(480, 300); ctx.lineTo(480, 220); ctx.lineTo(620, 220); ctx.lineTo(620, 145); ctx.lineTo(700, 145); ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    for (const wall of game.walls) {
      ctx.fillStyle = "rgba(0,0,0,.32)"; ctx.fillRect(wall.x + 4, wall.y + 5, wall.w, wall.h);
      ctx.fillStyle = "#26374b"; ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.fillStyle = "rgba(138,177,214,.22)";
      if (wall.w > wall.h) ctx.fillRect(wall.x, wall.y, wall.w, 3);
      else ctx.fillRect(wall.x, wall.y, 3, wall.h);
      ctx.strokeStyle = "rgba(148,185,220,.2)"; ctx.lineWidth = 1; ctx.strokeRect(wall.x + .5, wall.y + .5, wall.w - 1, wall.h - 1);
    }
    for (const item of game.furniture) {
      const palette = item.type === "cabinet" ? ["#3d4c61", "#7488a1"] : item.type === "console" ? ["#202e42", "#4b8db5"] : ["#334154", "#8293a8"];
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(item.x + 4, item.y + 6, item.w, item.h);
      ctx.fillStyle = palette[0]; roundedRect(item.x, item.y, item.w, item.h, 4); ctx.fill();
      ctx.strokeStyle = "rgba(170,205,233,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = palette[1];
      if (item.type === "cabinet") {
        ctx.fillRect(item.x + item.w * .48, item.y + 5, 2, item.h - 10);
        ctx.beginPath(); ctx.arc(item.x + item.w * .34, item.y + item.h / 2, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(item.x + item.w * .65, item.y + item.h / 2, 1.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillRect(item.x + 8, item.y + 6, item.w - 16, 3);
        if (item.type === "console") {
          ctx.fillStyle = "#73dbff"; ctx.shadowColor = "#73dbff"; ctx.shadowBlur = 7;
          ctx.fillRect(item.x + 14, item.y + 12, 4, 3);
          ctx.fillStyle = "#ffc967"; ctx.fillRect(item.x + 23, item.y + 12, 4, 3);
          ctx.shadowBlur = 0;
        }
      }
    }
    for (const light of game.stationLights) {
      const radius = 72 + game.stationPower * 125;
      ctx.globalAlpha = .1 + game.stationPower * .42;
      ctx.fillStyle = "#ffd779"; ctx.beginPath(); ctx.arc(light.x, light.y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = .06 + game.stationPower * .16;
      ctx.beginPath(); ctx.arc(light.x, light.y, radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawStationLabel(105, 85, "START · RESEARCH WING", "#9edbff");
    drawStationLabel(480, 265, "SERVICE PASSAGE", "#9edbff");
    drawStationLabel(480, 365, game.generators[0] && game.generators[0].repaired ? "MAIN GENERATOR · ONLINE" : "MAIN GENERATOR", "#ffd779");
    if (game.exit) drawStationLabel(game.exit.x, 78, game.exit.unlocked ? "EXIT · OPEN" : "EXIT · LOCKED", game.exit.unlocked ? "#68e5c4" : "#ffd779");
    const target = game.exit && game.exit.unlocked ? game.exit : game.generators.find((generator) => !generator.repaired);
    if (target) {
      const pulse = 1 + Math.sin(game.time * 4) * .12;
      ctx.strokeStyle = game.exit && target === game.exit ? "#71e5c6" : "#ffd779";
      ctx.lineWidth = 2; ctx.globalAlpha = .68;
      ctx.beginPath(); ctx.arc(target.x, target.y, 34 * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  function corridorLightIsOn(light) {
    if (game.levelIndex === 7 && game.stormOutageActive) return false;
    const cycle = (game.time + light.phase) % light.period;
    return cycle >= light.outage && Math.sin(game.time * 17 + light.x * .03) > -.93;
  }
  function drawDarkCorridorStation() {
    if (game.levelIndex !== 1) return;
    ctx.save();

    ctx.lineCap = "round";
    ctx.setLineDash([8, 7]);
    ctx.lineDashOffset = -game.time * 18;
    ctx.strokeStyle = `rgba(91,190,228,${.22 + game.stationPower * .55})`;
    ctx.shadowColor = "#64c9ee";
    ctx.shadowBlur = 7 + game.stationPower * 10;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(110, 120); ctx.lineTo(800, 120); ctx.lineTo(800, 410);
    ctx.lineTo(1260, 410); ctx.lineTo(1260, 700); ctx.lineTo(810, 700); ctx.lineTo(810, 910);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;

    for (const wall of game.walls) {
      ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(wall.x + 5, wall.y + 6, wall.w, wall.h);
      ctx.fillStyle = "#202c38"; ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "rgba(123,158,181,.28)"; ctx.lineWidth = 1.5;
      ctx.strokeRect(wall.x + .5, wall.y + .5, wall.w - 1, wall.h - 1);
      if (wall.w > 300 && wall.h < 35) {
        ctx.fillStyle = "rgba(255,184,76,.32)";
        for (let x = wall.x + 12; x < wall.x + wall.w - 10; x += 44) {
          ctx.fillRect(x, wall.y + 5, 15, 2);
        }
      }
    }

    for (const item of game.furniture) {
      const palette = item.type === "rack" ? ["#18232e", "#617b8c"] : item.type === "crate" ? ["#3b3028", "#a47d4a"] : ["#202a34", "#527f91"];
      ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(item.x + 5, item.y + 7, item.w, item.h);
      ctx.fillStyle = palette[0]; roundedRect(item.x, item.y, item.w, item.h, 3); ctx.fill();
      ctx.strokeStyle = "rgba(142,178,195,.42)"; ctx.lineWidth = 1.5; ctx.stroke();
      if (item.type === "rack") {
        ctx.strokeStyle = palette[1]; ctx.lineWidth = 2;
        for (let y = item.y + 12; y < item.y + item.h - 5; y += 16) {
          ctx.beginPath(); ctx.moveTo(item.x + 7, y); ctx.lineTo(item.x + item.w - 7, y); ctx.stroke();
        }
        ctx.fillStyle = "#ffb860"; ctx.fillRect(item.x + item.w - 11, item.y + 8, 3, 3);
      } else if (item.type === "crate") {
        ctx.strokeStyle = palette[1]; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(item.x + 7, item.y + 7); ctx.lineTo(item.x + item.w - 7, item.y + item.h - 7);
        ctx.moveTo(item.x + item.w - 7, item.y + 7); ctx.lineTo(item.x + 7, item.y + item.h - 7); ctx.stroke();
      } else {
        ctx.fillStyle = "#101820"; ctx.fillRect(item.x + 8, item.y + 7, item.w - 16, item.h - 14);
        ctx.fillStyle = "#54c9e8"; ctx.shadowColor = "#54c9e8"; ctx.shadowBlur = 6;
        ctx.fillRect(item.x + 14, item.y + 13, 5, 3);
        ctx.fillStyle = "#ff675e"; ctx.fillRect(item.x + 24, item.y + 13, 4, 3);
        ctx.shadowBlur = 0;
      }
    }

    for (const light of game.corridorLights) {
      const active = corridorLightIsOn(light);
      const flicker = active ? .75 + Math.abs(Math.sin(game.time * 11 + light.phase)) * .25 : 0;
      ctx.globalAlpha = active ? .72 : .25;
      ctx.fillStyle = active ? "#b9edff" : "#596b77";
      ctx.fillRect(light.x - 12, light.y - 4, 24, 8);
      ctx.globalAlpha = 1;
      ctx.fillStyle = active ? `rgba(129,214,245,${.18 * flicker})` : "rgba(255,74,63,.12)";
      ctx.beginPath(); ctx.arc(light.x, light.y + 8, 19, 0, Math.PI * 2); ctx.fill();
    }

    for (const zone of game.emergencyZones) {
      const radius = zone.radius;
      const pulse = 1 + Math.sin(game.time * 2.2 + zone.x) * .025;
      ctx.fillStyle = "rgba(255,190,86,.07)";
      ctx.beginPath(); ctx.arc(zone.x, zone.y, radius * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,211,126,.45)"; ctx.lineWidth = 2;
      ctx.setLineDash([5, 7]); ctx.beginPath(); ctx.arc(zone.x, zone.y, radius * .62, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(255,221,150,.7)";
      ctx.beginPath(); ctx.arc(zone.x, zone.y, 4, 0, Math.PI * 2); ctx.fill();
    }

    drawStationLabel(115, 77, "START · NORTH ACCESS", "#a4dbef");
    drawStationLabel(800, 350, game.generators[0] && game.generators[0].repaired ? "BACKUP BAY A · ONLINE" : "BACKUP BAY A", "#9bdcf1");
    drawStationLabel(1260, 640, game.generators[1] && game.generators[1].repaired ? "BACKUP BAY B · ONLINE" : "BACKUP BAY B", "#9bdcf1");
    drawStationLabel(810, 870, game.exit && game.exit.unlocked ? "EMERGENCY EXIT · OPEN" : "EMERGENCY EXIT · LOCKED", game.exit && game.exit.unlocked ? "#6fe0bd" : "#ffd077");
    drawStationLabel(800, 474, "EMERGENCY LIGHT ZONE", "#ffd077");
    drawStationLabel(1260, 770, "EMERGENCY LIGHT ZONE", "#ffd077");

    const hazard = game.hazard;
    if (hazard) {
      ctx.save();
      ctx.beginPath(); ctx.rect(hazard.x, hazard.y, hazard.w, hazard.h); ctx.clip();
      ctx.fillStyle = hazard.active ? "rgba(255,67,70,.2)" : "rgba(255,181,70,.1)";
      ctx.fillRect(hazard.x, hazard.y, hazard.w, hazard.h);
      ctx.strokeStyle = hazard.active ? "#ff575d" : "#e4ae59";
      ctx.lineWidth = hazard.active ? 3 : 1.5;
      ctx.setLineDash(hazard.active ? [5, 4] : [8, 7]);
      ctx.strokeRect(hazard.x + 2, hazard.y + 2, hazard.w - 4, hazard.h - 4);
      ctx.setLineDash([]);
      ctx.strokeStyle = hazard.active ? "rgba(255,92,90,.52)" : "rgba(230,177,89,.3)";
      ctx.lineWidth = 8;
      for (let x = hazard.x - hazard.h; x < hazard.x + hazard.w; x += 28) {
        ctx.beginPath(); ctx.moveTo(x, hazard.y + hazard.h); ctx.lineTo(x + hazard.h, hazard.y); ctx.stroke();
      }
      ctx.restore();
      drawStationLabel(hazard.x + hazard.w / 2, hazard.y + hazard.h / 2, hazard.active ? "LIVE CONDUIT · SLOW ZONE" : "CONDUIT SURGE · WATCH LIGHT", hazard.active ? "#ff8c7c" : "#ffd077");
    }
    ctx.restore();
  }
  function drawElectricTroubleStation() {
    if (game.levelIndex !== 2) return;
    ctx.save();
    for (const wall of game.walls) {
      ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(wall.x + 5, wall.y + 6, wall.w, wall.h);
      ctx.fillStyle = "#263740"; ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "rgba(116,187,203,.34)"; ctx.lineWidth = 1.5;
      ctx.strokeRect(wall.x + .5, wall.y + .5, wall.w - 1, wall.h - 1);
      if (wall.w > wall.h) {
        ctx.fillStyle = "rgba(78,116,126,.38)";
        for (let x = wall.x + 10; x < wall.x + wall.w - 8; x += 38) ctx.fillRect(x, wall.y + 5, 15, 3);
      }
    }

    ctx.strokeStyle = "rgba(72,113,125,.18)";
    ctx.lineWidth = 1;
    for (let x = 70; x < game.world.width; x += 160) {
      ctx.beginPath(); ctx.moveTo(x, 25); ctx.lineTo(x, 975); ctx.stroke();
    }
    drawElectricWirePaths(false);

    const equipment = [
      { x: 166, y: 506, label: "STEP-UP TRANSFORMER", color: "#47dfff" },
      { x: 1398, y: 456, label: "DISTRIBUTION BANK", color: "#4ed8f5" }
    ];
    for (const unit of equipment) {
      ctx.save(); ctx.translate(unit.x, unit.y);
      ctx.fillStyle = "rgba(0,0,0,.4)"; roundedRect(-51, -38, 102, 76, 5); ctx.fill();
      ctx.fillStyle = "#172b36"; roundedRect(-55, -43, 102, 76, 5); ctx.fill();
      ctx.strokeStyle = "#456773"; ctx.lineWidth = 2; roundedRect(-55, -43, 102, 76, 5); ctx.stroke();
      ctx.fillStyle = "#294550";
      for (let x = -44; x < 36; x += 12) ctx.fillRect(x, -32, 5, 53);
      ctx.strokeStyle = unit.color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-44, 26); ctx.lineTo(39, 26); ctx.stroke();
      ctx.fillStyle = unit.color; ctx.shadowColor = unit.color; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(34, -29, 3 + Math.sin(game.time * 5 + unit.x) * .8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawStationLabel(unit.x, unit.y - 56, unit.label, unit.color);
    }

    for (const station of game.electricalStations) {
      const color = station.repaired ? "#55e6ff" : "#ffbd68";
      const pulse = .8 + Math.sin(game.time * 4 + station.pulse) * .2;
      ctx.save(); ctx.translate(station.x, station.y);
      ctx.globalAlpha = .12 + pulse * .08; ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#12232d"; roundedRect(-25, -31, 50, 62, 4); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.shadowColor = color; ctx.shadowBlur = station.repaired ? 15 : 7;
      roundedRect(-25, -31, 50, 62, 4); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = "#1f3a47"; ctx.fillRect(-18, -23, 36, 16);
      for (let terminal = 0; terminal < 4; terminal++) {
        const tx = -12 + terminal * 8;
        ctx.fillStyle = station.repaired ? "#55e6ff" : ["#65caff", "#ffd16e", "#b794ff", "#64e0c3"][terminal];
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = station.repaired ? 9 : 4;
        ctx.beginPath(); ctx.arc(tx, -15, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = station.repaired ? "#8deeff" : "#ffcf89";
      ctx.fillRect(-15, 4, 30, 3); ctx.fillRect(-10, 12, 20, 2);
      ctx.restore();
      drawStationLabel(station.x, station.y + 48, station.repaired ? `${station.label} · ONLINE` : station.label, color);
      if (!station.repaired && game.electricalStep === (station.id === 0 ? 0 : 2)) {
        ctx.strokeStyle = `rgba(255,209,116,${.48 + pulse * .35})`;
        ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(station.x, station.y, 37 + pulse * 5, 0, Math.PI * 2); ctx.stroke();
      }
    }

    for (const item of game.electricalSwitches) {
      const color = item.final ? (item.on ? "#66efc3" : "#55dfff") : (item.on ? "#64e0c3" : "#ffbd68");
      ctx.save(); ctx.translate(item.x, item.y);
      ctx.fillStyle = "#12232c"; roundedRect(-24, -18, 48, 36, 4); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.shadowColor = color; ctx.shadowBlur = item.on ? 12 : 4;
      roundedRect(-24, -18, 48, 36, 4); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = "#253b43"; roundedRect(-16, -12, 13, 24, 2); ctx.fill();
      ctx.fillStyle = item.on ? "#69e7c2" : "#ff7a72"; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 7;
      ctx.beginPath(); ctx.arc(-9.5, item.on ? -5 : 5, 3, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#a9c1c7"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(6, 8); ctx.lineTo(12, item.on ? -7 : 7); ctx.stroke();
      ctx.restore();
      drawStationLabel(item.x, item.y + 29, `${item.label} · ${item.on ? "ON" : "OFF"}`, color);
    }

    for (const hazard of game.electricalHazards) {
      const pulse = .5 + Math.abs(Math.sin(game.time * (hazard.warning ? 12 : 2.4)));
      const color = hazard.active ? "#ff5868" : hazard.warning ? "#ffd46e" : "#56828e";
      ctx.save();
      ctx.fillStyle = hazard.active
        ? `rgba(255,59,83,${.12 + pulse * .12})`
        : hazard.warning ? `rgba(255,194,81,${.055 + pulse * .08})` : "rgba(29,66,79,.14)";
      ctx.fillRect(hazard.x, hazard.y, hazard.w, hazard.h);
      ctx.strokeStyle = color; ctx.globalAlpha = hazard.warning || hazard.active ? pulse : .38;
      ctx.lineWidth = hazard.active ? 3 : 1.5; ctx.setLineDash([8, 6]);
      ctx.strokeRect(hazard.x + 2, hazard.y + 2, hazard.w - 4, hazard.h - 4);
      ctx.setLineDash([]);
      ctx.strokeStyle = hazard.active ? "rgba(255,93,105,.7)" : "rgba(255,198,98,.3)";
      ctx.lineWidth = 5;
      for (let x = hazard.x - hazard.h; x < hazard.x + hazard.w; x += 24) {
        ctx.beginPath(); ctx.moveTo(x, hazard.y + hazard.h); ctx.lineTo(x + hazard.h, hazard.y); ctx.stroke();
      }
      ctx.restore();
      drawStationLabel(hazard.x + hazard.w / 2, hazard.y - 14,
        hazard.active ? "LIVE ARC · CLEAR THE STRIP" : hazard.warning ? "SURGE WARNING · MOVE CLEAR" : "HIGH-VOLTAGE CONDUIT",
        color);
    }

    drawStationLabel(118, 82, "START · INTAKE BAY", "#8ce8ff");
    drawStationLabel(535, 183, game.spareFuse ? "FUSE CACHE · EMPTY" : "SPARE FUSE · REQUIRED", "#ffd46e");
    drawStationLabel(1205, 459, game.generators[0] && game.generators[0].repaired ? "MAIN GENERATOR · ONLINE" : "MAIN GENERATOR · OFFLINE", "#8ce8ff");
    if (game.exit) drawStationLabel(game.exit.x, game.exit.y + 34,
      game.exit.unlocked ? "CONTROL ROOM EXIT · OPEN" : "CONTROL ROOM EXIT · LOCKED",
      game.exit.unlocked ? "#66efc3" : "#ffbd68");
    ctx.restore();
  }
  function drawShadowsAwakeStation() {
    if (game.levelIndex !== 3) return;
    ctx.save();
    for (const wall of game.walls) {
      ctx.fillStyle = "rgba(0,0,0,.42)"; ctx.fillRect(wall.x + 5, wall.y + 6, wall.w, wall.h);
      ctx.fillStyle = "#222d43"; ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = "rgba(123,158,196,.34)"; ctx.lineWidth = 1.5;
      ctx.strokeRect(wall.x + .5, wall.y + .5, wall.w - 1, wall.h - 1);
      if (wall.w > wall.h && wall.w > 150) {
        ctx.fillStyle = "rgba(93,131,172,.35)";
        for (let x = wall.x + 10; x < wall.x + wall.w - 8; x += 42) ctx.fillRect(x, wall.y + 5, 16, 2);
      }
    }
    ctx.strokeStyle = "rgba(88,128,171,.14)"; ctx.lineWidth = 1;
    for (let x = 56; x < game.world.width; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 25); ctx.lineTo(x, 975); ctx.stroke();
    }
    for (const monitor of [{ x: 290, y: 80 }, { x: 700, y: 440 }, { x: 1190, y: 755 }]) {
      ctx.fillStyle = "rgba(0,0,0,.34)"; roundedRect(monitor.x - 33, monitor.y - 22, 66, 44, 4); ctx.fill();
      ctx.fillStyle = "#111a2b"; roundedRect(monitor.x - 35, monitor.y - 25, 66, 44, 4); ctx.fill();
      ctx.strokeStyle = "rgba(95,154,204,.42)"; ctx.lineWidth = 1.5; roundedRect(monitor.x - 35, monitor.y - 25, 66, 44, 4); ctx.stroke();
      ctx.fillStyle = "rgba(56,104,144,.4)"; ctx.fillRect(monitor.x - 27, monitor.y - 17, 50, 26);
      ctx.strokeStyle = "rgba(115,207,255,.55)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(monitor.x - 24, monitor.y + 2); ctx.lineTo(monitor.x - 13, monitor.y - 6);
      ctx.lineTo(monitor.x - 3, monitor.y + 1); ctx.lineTo(monitor.x + 8, monitor.y - 11);
      ctx.lineTo(monitor.x + 20, monitor.y - 7); ctx.stroke();
      ctx.fillStyle = game.time % 2 < 1 ? "#ff586b" : "#ffd46e";
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 7;
      ctx.beginPath(); ctx.arc(monitor.x + 27, monitor.y - 17, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }
    for (const zone of game.emergencyZones) {
      const pulse = .9 + Math.sin(game.time * 2.2 + zone.x) * .1;
      ctx.fillStyle = "rgba(77,186,255,.055)";
      ctx.beginPath(); ctx.arc(zone.x, zone.y, zone.radius * .72 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(99,204,255,.58)"; ctx.lineWidth = 2; ctx.setLineDash([6, 8]);
      ctx.beginPath(); ctx.arc(zone.x, zone.y, zone.radius * .72, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "rgba(117,221,255,.8)"; ctx.shadowColor = "#62caff"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(zone.x, zone.y, 4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }
    for (const light of game.securityLights) {
      const active = light.activeUntil > game.time;
      const cooling = light.cooldownUntil > game.time && !active;
      const color = active ? "#8de8ff" : cooling ? "#66778e" : "#ffc96e";
      ctx.fillStyle = "rgba(0,0,0,.36)"; roundedRect(light.x - 21, light.y - 15, 42, 30, 4); ctx.fill();
      ctx.fillStyle = "#172437"; roundedRect(light.x - 23, light.y - 17, 42, 30, 4); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.shadowColor = color; ctx.shadowBlur = active ? 16 : 5;
      roundedRect(light.x - 23, light.y - 17, 42, 30, 4); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = active ? "#b4f1ff" : cooling ? "#718096" : "#d9a74f";
      ctx.fillRect(light.x - 14, light.y - 8, 24, 5);
      ctx.fillStyle = active ? "#65dfff" : "#ff605e";
      ctx.beginPath(); ctx.arc(light.x + 13, light.y + 7, 3, 0, Math.PI * 2); ctx.fill();
      if (active) {
        ctx.strokeStyle = `rgba(111,221,255,${.28 + Math.sin(game.time * 8) * .08})`;
        ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(light.x, light.y, light.radius, 0, Math.PI * 2); ctx.stroke();
      }
      drawStationLabel(light.x, light.y + 28,
        active ? `${light.label} · ON` : cooling ? `${light.label} · RECHARGING` : light.label, color);
    }
    for (const spot of game.hidingSpots) {
      ctx.fillStyle = "rgba(0,0,0,.4)"; roundedRect(spot.x - 23, spot.y - 19, 46, 38, 4); ctx.fill();
      ctx.fillStyle = "#172236"; roundedRect(spot.x - 26, spot.y - 22, 46, 38, 4); ctx.fill();
      ctx.strokeStyle = spot.occupied ? "#70e5c4" : "#8295ae"; ctx.lineWidth = 1.5;
      roundedRect(spot.x - 26, spot.y - 22, 46, 38, 4); ctx.stroke();
      ctx.strokeStyle = "rgba(156,180,210,.48)"; ctx.beginPath(); ctx.moveTo(spot.x - 4, spot.y - 18); ctx.lineTo(spot.x - 4, spot.y + 12); ctx.stroke();
      ctx.fillStyle = "#ffc96e"; ctx.beginPath(); ctx.arc(spot.x + 11, spot.y - 3, 2, 0, Math.PI * 2); ctx.fill();
      drawStationLabel(spot.x, spot.y + 25, spot.label + " · E TO HIDE", spot.occupied ? "#70e5c4" : "#bdcbe0");
    }
    for (const shadow of game.distantShadows) {
      const sway = Math.sin(game.time * 1.8 + shadow.phase) * 20;
      const fade = .08 + Math.abs(Math.sin(game.time * .8 + shadow.phase)) * .12;
      ctx.save(); ctx.globalAlpha = fade; ctx.fillStyle = "#050610"; ctx.shadowColor = "#9272cf"; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.ellipse(shadow.x + sway, shadow.y, 11, 27 + Math.sin(game.time * 2 + shadow.phase) * 4, sway * .01, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#9e79ff"; ctx.shadowBlur = 8; ctx.fillRect(shadow.x + sway - 4, shadow.y - 6, 2, 2); ctx.fillRect(shadow.x + sway + 3, shadow.y - 6, 2, 2);
      ctx.restore();
    }
    drawStationLabel(115, 82, "START · SECURITY INTAKE", "#a9d8ff");
    drawStationLabel(365, 180, "GENERATOR 01 · INTAKE", "#a9d8ff");
    drawStationLabel(815, 510, "GENERATOR 02 · RESEARCH", "#a9d8ff");
    drawStationLabel(1360, 470, "GENERATOR 03 · SECURITY", "#a9d8ff");
    drawStationLabel(game.exit.x, game.exit.y + 34,
      game.exit.unlocked ? "ESCAPE EXIT · OPEN" : "ESCAPE EXIT · LOCKED",
      game.exit.unlocked ? "#70e5c4" : "#ffbd68");
    if (game.escapeActive) {
      ctx.strokeStyle = `rgba(104,224,255,${.55 + Math.sin(game.time * 5) * .22})`;
      ctx.lineWidth = 3; ctx.setLineDash([9, 8]); ctx.lineDashOffset = -game.time * 30;
      ctx.beginPath(); ctx.moveTo(1360, 520); ctx.lineTo(1360, 690); ctx.lineTo(1510, 690); ctx.lineTo(1510, 924); ctx.stroke();
    }
    ctx.restore();
  }
  function drawElectricWirePaths(glowOnly) {
    const isolators = game.electricalSwitches;
    const paths = [
      { points: [[326, 224], [430, 224], [535, 224]], live: game.electricalStep >= 1 },
      { points: [[535, 224], [535, 300], [650, 300], [650, 500], [694, 500]], live: game.electricalStep >= 3 },
      { points: [[694, 500], [930, 500], [1010, 500], [1205, 515]], live: game.electricalStep >= 4 && !(isolators[0] && isolators[0].on) },
      { points: [[1205, 515], [1248, 515], [1248, 620], [1330, 620], [1330, 756], [1372, 756]], live: game.distributionOnline && !(isolators[1] && isolators[1].on) }
    ];
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const wire of paths) {
      if (glowOnly && !wire.live) continue;
      ctx.beginPath();
      wire.points.forEach(([x, y], index) => index ? ctx.lineTo(x - (glowOnly ? game.camera.x : 0), y - (glowOnly ? game.camera.y : 0)) : ctx.moveTo(x - (glowOnly ? game.camera.x : 0), y - (glowOnly ? game.camera.y : 0)));
      if (glowOnly) {
        ctx.strokeStyle = "rgba(66,217,255,.82)"; ctx.lineWidth = 3;
        ctx.shadowColor = "#39cfff"; ctx.shadowBlur = 13;
        ctx.setLineDash([3, 12]); ctx.lineDashOffset = -game.time * 34;
      } else {
        ctx.strokeStyle = wire.live ? "rgba(61,208,239,.9)" : "rgba(126,91,70,.7)";
        ctx.lineWidth = wire.live ? 4 : 3;
        ctx.shadowColor = wire.live ? "#39cfff" : "#ff9866"; ctx.shadowBlur = wire.live ? 10 : 2;
        ctx.setLineDash(wire.live ? [12, 8] : [5, 9]); ctx.lineDashOffset = -game.time * (wire.live ? 30 : 8);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawStationLabel(x, y, text, color) {
    ctx.save();
    ctx.font = "bold 11px 'DM Mono', monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const width = ctx.measureText(text).width + 20;
    ctx.fillStyle = "rgba(8,15,28,.84)";
    roundedRect(x - width / 2, y - 11, width, 22, 6); ctx.fill();
    ctx.strokeStyle = `${color}88`; ctx.lineWidth = 1.25; ctx.stroke();
    ctx.fillStyle = color; ctx.fillText(text, x, y);
    ctx.restore();
  }
  function drawExit() {
    const exit = game.exit;
    if (!exit) return;
    const { x, y, door, unlocked } = exit;
    const color = unlocked ? "#70e8c7" : "#ffd779";
    const doorX = door.x + door.w / 2, doorY = door.y + door.h / 2;
    ctx.save();
    ctx.fillStyle = unlocked ? "rgba(91,230,196,.22)" : "rgba(255,199,97,.17)";
    ctx.fillRect(door.x - 5, door.y - 5, door.w + 10, door.h + 10);
    ctx.strokeStyle = color;
    ctx.shadowColor = color; ctx.shadowBlur = unlocked ? 24 : 15;
    ctx.lineWidth = 3.5; ctx.strokeRect(door.x + 1.5, door.y + 1.5, door.w - 3, door.h - 3);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash([5, 7]); ctx.lineDashOffset = -game.time * 12;
    ctx.beginPath(); ctx.moveTo(doorX, doorY); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = unlocked ? "#aaffdf" : "#fff0bc";
    ctx.beginPath(); ctx.arc(doorX, doorY, 5 + Math.sin(game.time * 4), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = unlocked ? "rgba(79,222,188,.22)" : "rgba(255,205,111,.2)";
    ctx.beginPath(); ctx.arc(x, y, 34 + Math.sin(game.time * 3) * 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.shadowColor = color; ctx.shadowBlur = 15;
    ctx.beginPath(); ctx.arc(x, y, 39 + Math.sin(game.time * 3) * 4, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    drawStationLabel(x, y - 48, unlocked ? "EXIT · OPEN" : "EXIT · LOCKED", color);
  }
  function drawDecor() {
    const palette = LEVELS[game.levelIndex].palette;
    for (const detail of game.decor) {
      ctx.globalAlpha = .32 + .15 * Math.sin(game.time + detail.phase);
      if (detail.type === 0) {
        ctx.fillStyle = palette[1]; ctx.fillRect(detail.x, detail.y, 22, 3);
        ctx.fillStyle = "rgba(160,194,225,.36)"; ctx.fillRect(detail.x + 3, detail.y - 2, 2, 7);
      } else if (detail.type === 1) {
        ctx.fillStyle = "#1c2639"; ctx.fillRect(detail.x, detail.y, 24, 16);
        ctx.fillStyle = "rgba(107,131,171,.6)"; ctx.fillRect(detail.x + 3, detail.y + 3, 18, 2);
      } else if (detail.type === 2) {
        ctx.strokeStyle = "#61738e"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(detail.x, detail.y, 8, 0, Math.PI * 1.7); ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(90,116,151,.55)"; ctx.fillRect(detail.x, detail.y, 8, 2);
      }
      ctx.globalAlpha = 1;
    }
  }
  function drawObstacles() {
    for (const o of game.obstacles) {
      ctx.fillStyle = "rgba(0,0,0,.24)"; ctx.fillRect(o.x + 5, o.y + 7, o.w, o.h);
      const surface = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y + o.h);
      surface.addColorStop(0, "#354c63"); surface.addColorStop(1, "#1a293d");
      ctx.shadowColor = "rgba(101,188,234,.3)"; ctx.shadowBlur = 9;
      ctx.fillStyle = surface; ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(155,207,237,.72)"; ctx.lineWidth = 2; ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
      ctx.fillStyle = "rgba(176,216,239,.35)"; ctx.fillRect(o.x + 5, o.y + 6, o.w - 10, 3);
      ctx.strokeStyle = "rgba(160,198,226,.24)"; ctx.lineWidth = 1;
      for (let x = o.x + 17; x < o.x + o.w - 8; x += 23) { ctx.beginPath(); ctx.moveTo(x, o.y + 10); ctx.lineTo(x, o.y + o.h - 8); ctx.stroke(); }
    }
  }
  function drawItems() {
    for (const item of game.items) {
      const y = item.y + Math.sin(item.bob) * 4;
      ctx.save(); ctx.translate(item.x, y);
      const colors = { kit: "#67c8ff", battery: "#ffd56d", energy: "#b794ff", keycard: "#ffe17b", fuse: "#55dfff", supplies: "#64e0c3", stormBattery: "#74eaff" };
      const color = colors[item.type];
      const pulse = .9 + Math.sin(item.bob * 1.7) * .1;
      ctx.globalAlpha = item.hidden ? .62 : .18; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, 25 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = item.hidden ? .78 : .95; ctx.shadowColor = color; ctx.shadowBlur = item.hidden ? 7 : 14;
      ctx.scale(1.16, 1.16);
      if (item.type === "kit") {
        ctx.fillStyle = "#203d57"; roundedRect(-12, -10, 24, 20, 4); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 2; roundedRect(-12, -10, 24, 20, 4); ctx.stroke();
        ctx.fillStyle = color; ctx.fillRect(-2, -6, 4, 12); ctx.fillRect(-6, -2, 12, 4);
      } else if (item.type === "battery") {
        ctx.fillStyle = "#4b402a"; roundedRect(-8, -13, 16, 26, 4); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 2; roundedRect(-8, -13, 16, 26, 4); ctx.stroke();
        ctx.fillStyle = color; ctx.fillRect(-3, -9, 6, 2); ctx.fillRect(-3, 7, 6, 2);
      } else if (item.type === "energy") {
        ctx.fillStyle = "#312b49"; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, -5); ctx.lineTo(7, 10); ctx.lineTo(0, 15); ctx.lineTo(-7, 10); ctx.lineTo(-10, -5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#e5d7ff"; ctx.beginPath(); ctx.moveTo(1, -8); ctx.lineTo(-4, 1); ctx.lineTo(0, 1); ctx.lineTo(-1, 8); ctx.lineTo(5, -2); ctx.lineTo(1, -2); ctx.closePath(); ctx.fill();
      } else if (item.type === "keycard") {
        ctx.fillStyle = "#51472c"; roundedRect(-13, -8, 26, 16, 3); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 2; roundedRect(-13, -8, 26, 16, 3); ctx.stroke();
        ctx.fillStyle = color; ctx.fillRect(-8, -2, 9, 2); ctx.beginPath(); ctx.arc(7, 0, 2, 0, Math.PI * 2); ctx.fill();
      } else if (item.type === "fuse") {
        ctx.strokeStyle = color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-8, 3); ctx.lineTo(8, 3); ctx.lineTo(8, -3); ctx.stroke();
        ctx.fillStyle = color; ctx.fillRect(-11, -7, 6, 4); ctx.fillRect(5, -7, 6, 4);
        ctx.fillRect(-11, 3, 6, 4); ctx.fillRect(5, 3, 6, 4);
      } else if (item.type === "stormBattery") {
        ctx.fillStyle = "#163b4b"; ctx.beginPath();
        ctx.moveTo(0, -15); ctx.lineTo(11, -5); ctx.lineTo(8, 10); ctx.lineTo(0, 15); ctx.lineTo(-8, 10); ctx.lineTo(-11, -5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(2, -10); ctx.lineTo(-4, 1); ctx.lineTo(0, 1); ctx.lineTo(-2, 9); ctx.lineTo(5, -3); ctx.lineTo(1, -3); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = "#203b39"; roundedRect(-13, -11, 26, 22, 4); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 2; roundedRect(-13, -11, 26, 22, 4); ctx.stroke();
        ctx.fillStyle = color; ctx.fillRect(-7, -5, 14, 2); ctx.fillRect(-7, 0, 10, 2); ctx.fillRect(-7, 5, 12, 2);
      }
      ctx.restore();
    }
  }
  function drawDoors() {
    for (const door of game.doors) {
      ctx.save();
      ctx.translate(door.x, door.y);
      if (door.locked) {
        const accessColor = game.levelIndex === 9 ? "#76dfff" : "#ffd46e";
        ctx.shadowColor = accessColor; ctx.shadowBlur = 22;
        ctx.fillStyle = "#29263a"; ctx.fillRect(0, 0, door.w, door.h);
        ctx.strokeStyle = accessColor; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, door.w - 3, door.h - 3);
        ctx.shadowBlur = 0; ctx.fillStyle = accessColor; ctx.fillRect(6, 14, door.w - 12, 4);
        ctx.fillStyle = "#fff4d1"; ctx.beginPath(); ctx.arc(door.w / 2, door.h / 2, 6, 0, Math.PI * 2); ctx.fill();
        const accessCode = game.levelIndex === 8
          ? door.requiresCoreStabilized ? "CORE" : `P${door.coreSections}`
          : game.levelIndex === 9 && door.requiresTerminals ? `T${door.requiresTerminals}`
            : "ACCESS";
        ctx.fillStyle = "#d8e7f8"; ctx.font = door.w < 40 ? "8px monospace" : "9px monospace";
        ctx.textAlign = "center"; ctx.fillText(accessCode, door.w / 2, door.h - 12);
      } else {
        ctx.fillStyle = "rgba(100,224,195,.14)"; ctx.fillRect(0, 0, door.w, door.h);
        ctx.strokeStyle = "rgba(112,245,210,.8)"; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, door.w - 3, door.h - 3);
      }
      ctx.restore();
    }
  }
  function drawGenerators() {
    for (const g of game.generators) {
      const colors = ["#62bbf7", "#b794ff", "#64e0c3"];
      const style = g.style || 0;
      const color = g.repaired ? game.levelIndex === 8 || game.levelIndex === 9 ? "#68e9ff" : "#ffd46e" : colors[style];
      const pulse = 1 + Math.sin(g.pulse) * .1;
      const repairing = game.state === "repairing" && game.repair && game.repair.generator === g;
      ctx.save(); ctx.translate(g.x, g.y);
      ctx.scale(1.13, 1.13);
      if (repairing) {
        ctx.strokeStyle = "rgba(110,220,255,.82)";
        ctx.lineWidth = 2;
        ctx.shadowColor = "#6edcff";
        ctx.shadowBlur = 16;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -g.pulse * 5;
        ctx.beginPath();
        ctx.arc(0, 0, 39 + Math.sin(g.pulse * 1.7) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;
      }
      ctx.scale(pulse, pulse);
      ctx.globalAlpha = g.repaired ? .16 : .12; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, 45, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#151e2c";
      if (style === 1) {
        ctx.beginPath(); ctx.moveTo(-17, -29); ctx.lineTo(17, -29); ctx.lineTo(23, -20); ctx.lineTo(20, 24); ctx.lineTo(12, 29); ctx.lineTo(-18, 24); ctx.lineTo(-23, 14); ctx.lineTo(-20, -22); ctx.closePath(); ctx.fill();
      } else if (style === 2) {
        roundedRect(-20, -29, 40, 58, 4); ctx.fill();
        ctx.fillRect(-24, -20, 4, 40); ctx.fillRect(20, -20, 4, 40);
      } else {
        roundedRect(-23, -29, 46, 58, 6); ctx.fill();
      }
      ctx.strokeStyle = g.repaired ? "rgba(255,212,110,.85)" : color; ctx.lineWidth = 2;
      if (style === 1) {
        ctx.beginPath(); ctx.moveTo(-17, -29); ctx.lineTo(17, -29); ctx.lineTo(23, -20); ctx.lineTo(20, 24); ctx.lineTo(12, 29); ctx.lineTo(-18, 24); ctx.lineTo(-23, 14); ctx.lineTo(-20, -22); ctx.closePath(); ctx.stroke();
      } else if (style === 2) {
        roundedRect(-20, -29, 40, 58, 4); ctx.stroke();
      } else {
        roundedRect(-23, -29, 46, 58, 6); ctx.stroke();
      }
      ctx.fillStyle = g.repaired ? "#f5bc55" : "#303f55"; ctx.fillRect(-15, -20, 30, 7);
      ctx.fillStyle = g.repaired ? "#ffe596" : color; ctx.shadowColor = color; ctx.shadowBlur = 12;
      if (style === 1) {
        ctx.fillRect(-10, -5, 5, 19); ctx.fillRect(5, -5, 5, 19);
        ctx.beginPath(); ctx.arc(0, 3, 5, 0, Math.PI * 2); ctx.fill();
      } else if (style === 2) {
        ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(9, 0); ctx.lineTo(0, 9); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(0, 1, 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0; ctx.fillStyle = "#657892"; ctx.fillRect(-15, 15, 30, 4);
      if (!g.repaired) {
        ctx.fillStyle = "#b9d8f6"; ctx.font = "10px DM Mono, monospace"; ctx.textAlign = "center";
        ctx.fillText(`GEN-${String(g.id + 1).padStart(2, "0")}`, 0, -39);
        ctx.beginPath(); ctx.moveTo(0, -51); ctx.lineTo(5, -43); ctx.lineTo(0, -43); ctx.lineTo(4, -35); ctx.lineTo(-4, -43); ctx.lineTo(0, -43); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  }
  function drawEnemies() {
    for (const e of game.enemies) {
      const wobble = Math.sin(e.phase * 2) * 4;
      const color = e.state === "retreat" ? "#66dcff" : e.state === "chase" ? "#ff607b" :
        e.state === "investigate" || e.state === "search" ? "#ffc86b" : e.kind === "wisp" ? "#54e8ff" : "#b47cff";
      ctx.save(); ctx.translate(e.x, e.y); ctx.scale((e.sizeScale || 1) * 1.14, (e.sizeScale || 1) * 1.14);
      ctx.globalAlpha = e.state === "retreat" ? .3 : .24 + Math.sin(e.phase * 3) * .05;
      ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 22;
      ctx.beginPath(); ctx.ellipse(0, 2, 23 + Math.sin(e.phase) * 2, 29 + wobble, 0, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.globalAlpha = .9;
      ctx.fillStyle = "#100e1b"; ctx.beginPath(); ctx.ellipse(0, -1, 13, 19 + wobble * .35, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#211a32"; ctx.beginPath(); ctx.ellipse(0, 4, 10, 15, Math.sin(e.phase) * .08, 0, Math.PI * 2); ctx.fill();
      for (let tendril = -1; tendril <= 1; tendril += 2) {
        ctx.strokeStyle = "#30203e"; ctx.lineWidth = 3; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(tendril * 7, 7); ctx.quadraticCurveTo(tendril * (16 + wobble), 12, tendril * (10 + wobble), 25); ctx.stroke();
        ctx.fillStyle = "#30203e"; ctx.beginPath();
        ctx.moveTo(tendril * 8, 8); ctx.lineTo(tendril * (15 + wobble), 23); ctx.lineTo(tendril * (3 + wobble * .2), 18); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.ellipse(-4.5, -4, 2.4, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(4.5, -4, 2.4, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      if (e.kind === "wisp") {
        ctx.globalAlpha = .68;
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(-7, 17); ctx.quadraticCurveTo(0, 32 + wobble, 8, 17); ctx.quadraticCurveTo(2, 22, -7, 17); ctx.fill();
        ctx.globalAlpha = .8;
        for (let mote = 0; mote < 3; mote++) {
          ctx.beginPath();
          ctx.arc(Math.sin(e.phase * 1.7 + mote) * (11 + mote * 3), 24 + mote * 5 + Math.cos(e.phase + mote) * 2, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = `rgba(218,204,255,${.35 + Math.sin(e.phase * 2) * .15})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, -1, 21 + Math.sin(e.phase * 2) * 2, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.restore();
    }
  }
  function drawPlayer() {
    const p = game.player;
    if (!p || p.hidden) return;
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.scale(1.13, 1.13);
    const moving = Math.hypot(p.vx, p.vy) > 8;
    const stride = moving ? Math.sin(p.walk) * 3 : 0;
    const bob = moving ? Math.abs(Math.sin(p.walk * 0.5)) * 1.2 : Math.sin(game.time * 2.2) * 0.45;
    ctx.fillStyle = "rgba(0,0,0,.48)"; ctx.beginPath(); ctx.ellipse(0, 12, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = .5; ctx.fillStyle = "#66c7ff"; ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.translate(0, -bob);
    ctx.rotate(p.facing + Math.PI / 2);

    ctx.fillStyle = "#101a29";
    roundedRect(-8 + stride, 6, 6, 9, 2); ctx.fill();
    roundedRect(2 - stride, 6, 6, 9, 2); ctx.fill();
    ctx.fillStyle = "#2f80ad";
    roundedRect(-9 + stride, 8, 6, 5, 2); ctx.fill();
    roundedRect(3 - stride, 8, 6, 5, 2); ctx.fill();

    ctx.fillStyle = "#14283d"; roundedRect(-11, -7, 22, 21, 7); ctx.fill();
    ctx.fillStyle = "#3482b2"; roundedRect(-9, -8, 18, 20, 6); ctx.fill();
    ctx.strokeStyle = "rgba(190,231,255,.8)"; ctx.lineWidth = 1.4; roundedRect(-9, -8, 18, 20, 6); ctx.stroke();
    ctx.fillStyle = "#1a3854"; roundedRect(-6, -2, 12, 9, 3); ctx.fill();
    ctx.fillStyle = "#f4c767"; roundedRect(-2, -1, 4, 6, 1); ctx.fill();

    ctx.fillStyle = "#273b50"; roundedRect(-7, 3, 14, 8, 3); ctx.fill();
    ctx.strokeStyle = "rgba(136,194,228,.8)"; ctx.lineWidth = 1; roundedRect(-7, 3, 14, 8, 3); ctx.stroke();
    ctx.fillStyle = "#a9e3ff"; ctx.beginPath(); ctx.arc(0, -11, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#e5f7ff"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#203b58"; ctx.beginPath(); ctx.arc(0, -12, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#142b42"; roundedRect(-4, -11, 8, 4, 2); ctx.fill();

    ctx.fillStyle = "#34495b"; roundedRect(5, -12, 4, 10, 2); ctx.fill();
    ctx.fillStyle = "#ffcf70"; ctx.shadowColor = "#ffc957"; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(7, -13, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawParticles() {
    for (const p of game.particles) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawDarknessOverlay() {
    const w = canvas.width, h = canvas.height, p = game.player, c = game.camera, light = game.flashlight;
    lightCtx.clearRect(0, 0, w, h);
    const overlayDarkness = game.levelIndex === 7
      ? clamp(.5 + game.darkness * .0032 + (game.stormOutageActive ? .14 : 0) - game.stormFlash * .42, .16, .86)
      : game.levelIndex === 8
        ? clamp(.5 + game.darkness * .0032 + (game.coreFailure && game.coreFailure.phase === "offline" ? .13 : 0) - (game.coreStabilized ? .22 : 0), .16, .86)
        : game.levelIndex === 9
          ? clamp(.55 + game.darkness * .0031 - game.finalRestorationProgress * .55, .13, .86)
        : .5 + game.darkness * .0032;
    lightCtx.fillStyle = `rgba(3, 6, 16, ${overlayDarkness})`;
    lightCtx.fillRect(0, 0, w, h);
    lightCtx.globalCompositeOperation = "destination-out";
    if (p && p.lightOn && game.battery > 0) {
      const x = (light ? light.x : p.x) - c.x, y = (light ? light.y : p.y) - c.y;
      const facing = light ? light.facing : p.facing;
      const radius = 180 + game.battery * .45;
      const flicker = game.battery < 12 ? .88 + Math.sin(game.time * 17) * .08 : 1;
      eraseDarkness(x, y, radius * flicker, .98);
      const coneX = x + Math.cos(facing) * radius * .36, coneY = y + Math.sin(facing) * radius * .36;
      eraseDarkness(coneX, coneY, radius * .75, .42);
    } else {
      const x = p ? p.x - c.x : w / 2, y = p ? p.y - c.y : h / 2;
      eraseDarkness(x, y, 76, .68);
    }
    for (const generator of game.generators) {
      const x = generator.x - c.x, y = generator.y - c.y;
      const coreRelay = game.levelIndex === 8 && game.coreSwitches[generator.id];
      const generatorLit = generator.repaired && !(game.levelIndex === 7 && game.stormOutageActive) &&
        !(game.levelIndex === 8 && coreRelay && !coreRelay.online);
      const radius = generatorLit ? 252 : 48;
      if (x < -radius || y < -radius || x > w + radius || y > h + radius) continue;
      if (generatorLit) eraseDarkness(x, y, radius + Math.sin(generator.pulse) * 7, .9);
      else eraseDarkness(x, y, radius, .82);
    }
    for (const item of game.items) {
      const x = item.x - c.x, y = item.y - c.y;
      if (x > -38 && y > -38 && x < w + 38 && y < h + 38) eraseDarkness(x, y, item.type === "battery" ? 33 : 29, .78);
    }
    for (const zone of game.emergencyZones) {
      const x = zone.x - c.x, y = zone.y - c.y;
      if (x > -zone.radius && y > -zone.radius && x < w + zone.radius && y < h + zone.radius) {
        eraseDarkness(x, y, zone.radius, .97);
      }
    }
    if (game.levelIndex === 4) {
      for (const lamp of game.stationLights) {
        const active = lamp.stage === undefined || game.waterPumps[lamp.stage] && game.waterPumps[lamp.stage].active;
        if (!active) continue;
        const x = lamp.x - c.x, y = lamp.y - c.y;
        eraseDarkness(x, y, 105, .68);
      }
    }
    for (const corridorLight of game.corridorLights) {
      if (!corridorLightIsOn(corridorLight)) continue;
      const x = corridorLight.x - c.x, y = corridorLight.y - c.y;
      if (x > -100 && y > -100 && x < w + 100 && y < h + 100) eraseDarkness(x, y, 100, .76);
    }
    for (const light of game.securityLights) {
      if (light.activeUntil <= game.time) continue;
      const x = light.x - c.x, y = light.y - c.y;
      if (x > -light.radius && y > -light.radius && x < w + light.radius && y < h + light.radius) {
        eraseDarkness(x, y, light.radius, .98);
      }
    }
    if (game.levelIndex === 2) {
      for (const station of game.electricalStations) {
        eraseDarkness(station.x - c.x, station.y - c.y, station.repaired ? 88 : 62, .8);
      }
      for (const item of game.electricalSwitches) eraseDarkness(item.x - c.x, item.y - c.y, 48, .72);
    }
    if (game.levelIndex === 5) {
      for (const panel of game.emergencyPanels) eraseDarkness(panel.x - c.x, panel.y - c.y, 78, .82);
      for (const item of game.emergencySwitches) {
        eraseDarkness(item.x - c.x, item.y - c.y, item.activeUntil > game.time ? item.radius : 46, .88);
      }
      for (const machine of game.emergencyMachines) {
        if (machine.warning || machine.active) eraseDarkness(machine.x + machine.w / 2 - c.x, machine.y + machine.h / 2 - c.y, 94, .72);
      }
    }
    if (game.levelIndex === 7) {
      for (const breaker of game.stormBreakers) {
        eraseDarkness(breaker.x - c.x, breaker.y - c.y, breaker.active ? 88 : 56, breaker.active ? .9 : .7);
      }
      if (game.stormControlPanel) {
        eraseDarkness(game.stormControlPanel.x - c.x, game.stormControlPanel.y - c.y, game.stormStabilized ? 145 : 92, .9);
      }
      for (const hazard of game.stormHazards) {
        if (hazard.warning || hazard.active) {
          eraseDarkness(hazard.x + hazard.w / 2 - c.x, hazard.y + hazard.h / 2 - c.y, 90, .75);
        }
      }
    }
    if (game.levelIndex === 8) {
      if (game.coreControl) {
        eraseDarkness(game.coreControl.x - c.x, game.coreControl.y - c.y, game.coreStabilized ? 220 : game.coreControl.active ? 105 : 64, .9);
      }
      for (const node of game.coreNodes) {
        eraseDarkness(node.x - c.x, node.y - c.y, node.active ? 72 : game.coreRoutingArmed ? 54 : 38, node.active ? .9 : .68);
      }
      for (const relay of game.coreSwitches) {
        const warning = game.coreFailure && game.coreFailure.switchId === relay.id;
        const radius = warning ? 94 : relay.activeUntil > game.time ? relay.radius : relay.online ? 74 : 46;
        eraseDarkness(relay.x - c.x, relay.y - c.y, radius, warning ? .94 : .8);
      }
      if (game.coreStabilized) {
        eraseDarkness(1450 - c.x, 500 - c.y, 210, .9);
      }
    }
    lightCtx.globalCompositeOperation = "source-over";
    ctx.drawImage(lightCanvas, 0, 0);
  }
  function eraseDarkness(x, y, radius, strength) {
    const gradient = lightCtx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(0,0,0,${strength})`);
    gradient.addColorStop(.62, `rgba(0,0,0,${strength * .82})`);
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    lightCtx.fillStyle = gradient;
    lightCtx.beginPath(); lightCtx.arc(x, y, radius, 0, Math.PI * 2); lightCtx.fill();
  }
  function drawLightGlowEffects() {
    const c = game.camera, p = game.player, light = game.flashlight;
    if (p && p.lightOn && game.battery > 0) {
      const x = (light ? light.x : p.x) - c.x, y = (light ? light.y : p.y) - c.y;
      const radius = 230, glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, "rgba(255,220,157,.15)");
      glow.addColorStop(.28, "rgba(109,187,255,.085)");
      glow.addColorStop(1, "rgba(68,139,255,0)");
      ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    for (const generator of game.generators) {
      const coreRelay = game.levelIndex === 8 && game.coreSwitches[generator.id];
      if (!generator.repaired || game.levelIndex === 7 && game.stormOutageActive ||
          game.levelIndex === 8 && coreRelay && !coreRelay.online) continue;
      const x = generator.x - c.x, y = generator.y - c.y;
      const radius = (game.levelIndex === 8 || game.levelIndex === 9 ? 220 : 255) + Math.sin(generator.pulse) * 8;
      if (x < -radius || y < -radius || x > canvas.width + radius || y > canvas.height + radius) continue;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, game.levelIndex === 8 || game.levelIndex === 9 ? "rgba(91,229,255,.2)" : "rgba(255,213,112,.18)");
      glow.addColorStop(.3, game.levelIndex === 8 || game.levelIndex === 9 ? "rgba(105,119,255,.12)" : "rgba(255,189,86,.105)");
      glow.addColorStop(1, game.levelIndex === 8 || game.levelIndex === 9 ? "rgba(88,130,255,0)" : "rgba(255,169,68,0)");
      ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    if (game.levelIndex === 8) {
      for (const relay of game.coreSwitches) {
        const warning = game.coreFailure && game.coreFailure.switchId === relay.id;
        const color = warning ? "255,90,120" : relay.activeUntil > game.time ? "92,226,255" : relay.online ? "83,225,199" : "114,129,160";
        const x = relay.x - c.x, y = relay.y - c.y;
        const radius = warning ? 115 : relay.activeUntil > game.time ? 130 : 70;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, `rgba(${color},${warning ? .25 : .2})`);
        glow.addColorStop(1, `rgba(${color},0)`);
        ctx.fillStyle = glow;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      if (game.coreControl) {
        const x = game.coreControl.x - c.x, y = game.coreControl.y - c.y;
        const radius = game.coreStabilized ? 260 : game.coreControl.active ? 125 : 70;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, game.coreStabilized ? "rgba(95,244,197,.25)" : "rgba(103,201,255,.18)");
        glow.addColorStop(.42, "rgba(115,120,255,.09)");
        glow.addColorStop(1, "rgba(89,146,255,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      if (game.coreStabilized) {
        const x = 1450 - c.x, y = 500 - c.y, radius = 260;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, "rgba(94,247,205,.24)");
        glow.addColorStop(.4, "rgba(81,182,255,.12)");
        glow.addColorStop(1, "rgba(87,122,255,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
    }
    if (game.levelIndex === 9) {
      for (const terminal of game.finalTerminals) {
        const x = terminal.x - c.x, y = terminal.y - c.y, radius = terminal.active ? 145 : 80;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, terminal.active ? "rgba(94,247,218,.26)" : "rgba(98,198,255,.15)");
        glow.addColorStop(.42, "rgba(104,135,255,.08)");
        glow.addColorStop(1, "rgba(75,151,255,0)");
        ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      const x = 800 - c.x, y = 870 - c.y;
      const radius = 175 + game.finalRestorationProgress * 240;
      const coreGlow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      coreGlow.addColorStop(0, `rgba(94,229,255,${.18 + game.finalRestorationProgress * .24})`);
      coreGlow.addColorStop(.4, `rgba(150,117,255,${.11 + game.finalRestorationProgress * .1})`);
      coreGlow.addColorStop(1, "rgba(88,137,255,0)");
      ctx.fillStyle = coreGlow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    if (game.levelIndex === 0) {
      for (const stationLight of game.stationLights) {
        const x = stationLight.x - c.x, y = stationLight.y - c.y;
        const radius = 72 + game.stationPower * 128;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, game.stationPower > .15 ? "rgba(255,221,143,.28)" : "rgba(255,91,100,.14)");
        glow.addColorStop(.28, game.stationPower > .15 ? "rgba(255,203,113,.12)" : "rgba(255,74,89,.05)");
        glow.addColorStop(1, "rgba(255,183,91,0)");
        ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
    }
    if (game.levelIndex === 5) {
      for (const panel of game.emergencyPanels) {
        const x = panel.x - c.x, y = panel.y - c.y, radius = panel.active ? 106 : 76;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, panel.active ? "rgba(91,242,207,.24)" : "rgba(255,154,90,.18)");
        glow.addColorStop(1, "rgba(73,186,255,0)");
        ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      for (const machine of game.emergencyMachines) {
        if (!machine.warning && !machine.active) continue;
        const x = machine.x + machine.w / 2 - c.x, y = machine.y + machine.h / 2 - c.y, radius = 115;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, machine.active ? "rgba(255,65,68,.25)" : "rgba(255,186,76,.18)");
        glow.addColorStop(1, "rgba(255,106,65,0)");
        ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      if (game.emergencyStabilized) {
        const radius = Math.max(canvas.width, canvas.height) * .75;
        const glow = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 0, canvas.width / 2, canvas.height / 2, radius);
        glow.addColorStop(0, "rgba(255,174,90,.12)");
        glow.addColorStop(.58, "rgba(91,210,255,.07)");
        glow.addColorStop(1, "rgba(71,190,255,0)");
        ctx.fillStyle = glow; ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
    if (game.levelIndex === 7) {
      for (const breaker of game.stormBreakers) {
        const x = breaker.x - c.x, y = breaker.y - c.y, radius = breaker.active ? 100 : 63;
        const breakerGlow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        breakerGlow.addColorStop(0, breaker.active ? `${breaker.color}66` : "rgba(91,169,208,.12)");
        breakerGlow.addColorStop(1, "rgba(57,146,197,0)");
        ctx.fillStyle = breakerGlow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      if (game.stormControlPanel) {
        const x = game.stormControlPanel.x - c.x, y = game.stormControlPanel.y - c.y;
        const radius = game.stormStabilized ? 175 : 115;
        const panelGlow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        panelGlow.addColorStop(0, game.stormStabilized ? "rgba(91,242,207,.24)" : "rgba(81,205,255,.2)");
        panelGlow.addColorStop(1, "rgba(60,163,227,0)");
        ctx.fillStyle = panelGlow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      if (game.stormStabilized) {
        const radius = Math.max(canvas.width, canvas.height) * .78;
        const stableGlow = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 0, canvas.width / 2, canvas.height / 2, radius);
        stableGlow.addColorStop(0, "rgba(98,239,213,.14)");
        stableGlow.addColorStop(.58, "rgba(66,155,228,.08)");
        stableGlow.addColorStop(1, "rgba(66,155,228,0)");
        ctx.fillStyle = stableGlow; ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
    for (const zone of game.emergencyZones) {
      const x = zone.x - c.x, y = zone.y - c.y, radius = zone.radius;
      if (x < -radius || y < -radius || x > canvas.width + radius || y > canvas.height + radius) continue;
      const glow = ctx.createRadialGradient(x, y, 2, x, y, radius);
      glow.addColorStop(0, game.levelIndex === 4 ? "rgba(90,231,223,.3)" : game.levelIndex === 7 ? "rgba(91,231,237,.3)" : game.levelIndex === 8 || game.levelIndex === 9 ? "rgba(95,220,255,.3)" : "rgba(255,215,132,.3)");
      glow.addColorStop(.38, game.levelIndex === 4 ? "rgba(66,186,202,.16)" : game.levelIndex === 7 ? "rgba(63,185,216,.16)" : game.levelIndex === 8 || game.levelIndex === 9 ? "rgba(131,105,227,.16)" : "rgba(255,184,90,.16)");
      glow.addColorStop(1, game.levelIndex === 4 ? "rgba(47,165,184,0)" : game.levelIndex === 7 ? "rgba(63,185,216,0)" : game.levelIndex === 8 || game.levelIndex === 9 ? "rgba(80,140,242,0)" : "rgba(255,174,79,0)");
      ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    if (game.levelIndex === 4) {
      for (const lamp of game.stationLights) {
        const active = lamp.stage === undefined || game.waterPumps[lamp.stage] && game.waterPumps[lamp.stage].active;
        if (!active) continue;
        const x = lamp.x - c.x, y = lamp.y - c.y, radius = lamp.stage === undefined ? 95 : 135;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, "rgba(93,232,224,.22)");
        glow.addColorStop(.36, "rgba(60,186,200,.1)");
        glow.addColorStop(1, "rgba(60,186,200,0)");
        ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
    }
    for (const corridorLight of game.corridorLights) {
      if (!corridorLightIsOn(corridorLight)) continue;
      const x = corridorLight.x - c.x, y = corridorLight.y - c.y, radius = 108;
      if (x < -radius || y < -radius || x > canvas.width + radius || y > canvas.height + radius) continue;
      const flicker = .75 + Math.abs(Math.sin(game.time * 11 + corridorLight.phase)) * .25;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, `rgba(129,214,245,${.22 * flicker})`);
      glow.addColorStop(.35, `rgba(96,182,225,${.09 * flicker})`);
      glow.addColorStop(1, "rgba(96,182,225,0)");
      ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    for (const light of game.securityLights) {
      if (light.activeUntil <= game.time) continue;
      const x = light.x - c.x, y = light.y - c.y, radius = light.radius;
      if (x < -radius || y < -radius || x > canvas.width + radius || y > canvas.height + radius) continue;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, "rgba(120,226,255,.23)");
      glow.addColorStop(.38, "rgba(81,185,255,.13)");
      glow.addColorStop(1, "rgba(81,185,255,0)");
      ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    if (game.levelIndex === 2) {
      drawElectricWirePaths(true);
      for (const station of game.electricalStations) {
        const x = station.x - c.x, y = station.y - c.y;
        const radius = station.repaired ? 112 : 66;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, station.repaired ? "rgba(54,218,255,.28)" : "rgba(255,185,93,.2)");
        glow.addColorStop(1, "rgba(54,218,255,0)");
        ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      for (const hazard of game.electricalHazards) {
        if (!hazard.warning && !hazard.active) continue;
        const x = hazard.x + hazard.w / 2 - c.x, y = hazard.y + hazard.h / 2 - c.y;
        const radius = 115;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, hazard.active ? "rgba(255,63,82,.24)" : "rgba(255,198,83,.19)");
        glow.addColorStop(1, "rgba(255,100,83,0)");
        ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
    }
    if (game.hazard && game.hazard.active) {
      const x = game.hazard.x + game.hazard.w / 2 - c.x;
      const y = game.hazard.y + game.hazard.h / 2 - c.y;
      const radius = 150;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, "rgba(255,77,83,.19)");
      glow.addColorStop(1, "rgba(255,77,83,0)");
      ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    for (const item of game.items) drawItemBeacon(item, item.x - c.x, item.y - c.y);
  }
  function drawItemBeacon(item, x, y) {
    if (x < -32 || y < -32 || x > canvas.width + 32 || y > canvas.height + 32) return;
    const color = item.type === "battery" ? "#ffd46e" : item.type === "fuse" ? "#55dfff" : "#6ecaff";
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = .68;
    ctx.shadowColor = color; ctx.shadowBlur = 12; ctx.strokeStyle = color; ctx.fillStyle = "rgba(9,17,30,.88)"; ctx.lineWidth = 1.5;
    if (item.type === "battery") {
      roundedRect(-5, -9, 10, 18, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = color; ctx.fillRect(-2, -6, 4, 2); ctx.fillRect(-2, 4, 4, 2);
    } else {
      roundedRect(-8, -7, 16, 14, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = color; ctx.fillRect(-1.5, -5, 3, 10); ctx.fillRect(-5, -1.5, 10, 3);
    }
    ctx.restore();
  }
  function drawLightMotes() {
    const p = game.player, light = game.flashlight;
    if (!p || !p.lightOn || game.battery <= 0) return;
    const centerX = (light ? light.x : p.x) - game.camera.x;
    const centerY = (light ? light.y : p.y) - game.camera.y;
    const maxRadius = 150 + game.battery * .3;
    ctx.save();
    for (let i = 0; i < 10; i++) {
      const angle = i * 2.4 + game.time * (.1 + (i % 3) * .025);
      const radius = 24 + (i * 43 % Math.max(50, maxRadius * .72));
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius * .72;
      const alpha = .08 + (Math.sin(game.time * 1.7 + i * 2) + 1) * .045;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = i % 3 === 0 ? "#ffd987" : "#9edbff";
      ctx.beginPath(); ctx.arc(x, y, i % 3 === 0 ? 1.5 : 1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function drawVisiblePlayer() {
    if (!game.player) return;
    ctx.save();
    ctx.translate(-game.camera.x, -game.camera.y);
    drawPlayer();
    ctx.restore();
  }
  function drawEnemyAwareness() {
    if (!game.player || game.player.hidden) return;
    for (const enemy of game.enemies) {
      if (distance(enemy, game.player) > 260 || !hasClearEnemySight(enemy, game.player)) continue;
      const color = enemy.state === "chase" ? "#ff607b" :
        enemy.state === "retreat" ? "#66dcff" : "#ffd077";
      const x = enemy.x - game.camera.x, y = enemy.y - game.camera.y;
      const pulse = 1 + Math.sin(enemy.phase * 2) * .08;
      ctx.save();
      ctx.globalAlpha = .68;
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 34 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x - 5, y - 3, 2.5, 0, Math.PI * 2);
      ctx.arc(x + 5, y - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  function drawBlockedMoveFeedback() {
    if (!game.player || game.player.hidden || blockedMoveFeedback <= 0) return;
    const alpha = clamp(blockedMoveFeedback / .24, 0, 1);
    ctx.save();
    ctx.translate(game.player.x - game.camera.x, game.player.y - game.camera.y);
    ctx.rotate(blockedMoveAngle);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = "#ffb76d";
    ctx.shadowColor = "#ff8c63";
    ctx.shadowBlur = 14;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let index = 0; index < 3; index++) {
      const x = 20 + index * 6;
      ctx.beginPath();
      ctx.moveTo(x, -8);
      ctx.lineTo(x + 4, 0);
      ctx.lineTo(x, 8);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawNavigationIndicator() {
    const target = getNavigationTarget();
    if (!target) return;
    const width = canvas.width, height = canvas.height;
    const targetX = target.x - game.camera.x, targetY = target.y - game.camera.y;
    const inset = Math.min(42, Math.min(width, height) * .18);
    if (targetX >= inset && targetX <= width - inset && targetY >= inset && targetY <= height - inset) return;
    const dx = targetX - width / 2, dy = targetY - height / 2;
    const edgeX = Math.max(1, width / 2 - inset), edgeY = Math.max(1, height / 2 - inset);
    const scale = Math.min(
      Math.abs(dx) > 0 ? edgeX / Math.abs(dx) : Infinity,
      Math.abs(dy) > 0 ? edgeY / Math.abs(dy) : Infinity
    );
    const x = width / 2 + dx * scale, y = height / 2 + dy * scale;
    const angle = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = "rgba(5,12,24,.9)";
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = target.color;
    ctx.shadowColor = target.color;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = target.color;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = target.color;
    ctx.font = "bold 9px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.shadowColor = "#050b15";
    ctx.shadowBlur = 5;
    ctx.fillText(target.label, x, clamp(y + 31, 12, height - 8));
    ctx.restore();
  }
  function drawVignette() {
    const w = canvas.width, h = canvas.height;
    const vignette = ctx.createRadialGradient(w / 2, h / 2, h * .25, w / 2, h / 2, h * .78);
    vignette.addColorStop(.45, "rgba(0,0,0,0)"); vignette.addColorStop(1, "rgba(0,0,0,.34)");
    ctx.fillStyle = vignette; ctx.fillRect(0, 0, w, h);
  }
  function roundedRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function handleAction(action) {
    switch (action) {
      case "play": startLevel(game.levelIndex <= saved.unlocked ? game.levelIndex : saved.unlocked); break;
      case "how": showScreen("how-screen"); break;
      case "levels": buildLevelButtons(); showScreen("levels-screen"); break;
      case "settings": {
        const activeScreen = screens.find((screen) => screen.classList.contains("active"));
        settingsReturnScreen = activeScreen ? activeScreen.id : "menu-screen";
        syncSettings();
        showScreen("settings-screen");
        break;
      }
      case "back-settings": showScreen(settingsReturnScreen); break;
      case "menu": game.state = "menu"; showScreen("menu-screen"); break;
      case "inventory":
        if (game.state === "playing") {
          stopPlayerMotion(); game.state = "inventory"; renderInventory(); showScreen("inventory-screen");
        }
        break;
      case "close-inventory":
        if (game.state === "inventory") { game.state = "playing"; showScreen("hud-screen"); updateHud(); }
        break;
      case "use-battery": useBatteryPack(); break;
      case "use-supplies": useEmergencySupplies(); break;
      case "pause":
        if (game.state === "playing") { game.state = "paused"; stopPlayerMotion(); showScreen("pause-screen"); }
        break;
      case "resume":
        if (game.state === "paused") { stopPlayerMotion(); game.state = "playing"; showScreen("hud-screen"); }
        break;
      case "cancel-repair": cancelGeneratorRepair(); break;
      case "restart":
        activateAudioHook(330, .16, "triangle");
        startLevel(game.levelIndex);
        break;
      case "next": startLevel(Math.min(game.levelIndex + 1, saved.unlocked)); break;
      default: break;
    }
  }
  function syncSettings() {
    $("shake-toggle").setAttribute("aria-pressed", String(settings.shake));
    $("shake-toggle").textContent = settings.shake ? "ON" : "OFF";
    $("music-toggle").setAttribute("aria-pressed", String(settings.musicOn));
    $("music-toggle").textContent = settings.musicOn ? "ON" : "OFF";
    $("sound-effects-toggle").setAttribute("aria-pressed", String(settings.soundEffectsOn));
    $("sound-effects-toggle").textContent = settings.soundEffectsOn ? "ON" : "OFF";
    $("music-volume").value = String(Math.round(settings.musicVolume * 100));
    $("music-volume-value").textContent = `${Math.round(settings.musicVolume * 100)}%`;
    $("sound-effects-volume").value = String(Math.round(settings.soundEffectsVolume * 100));
    $("sound-effects-volume-value").textContent = `${Math.round(settings.soundEffectsVolume * 100)}%`;
    applyAudioVolumes();
    syncMusic();
  }
  document.addEventListener("click", (event) => {
    unlockAudio();
    const action = event.target.closest("[data-action]");
    if (action) { handleAction(action.dataset.action); return; }
    const terminal = event.target.closest("[data-terminal]");
    if (terminal && !terminal.disabled) { chooseTerminal(Number(terminal.dataset.terminal)); return; }
    const levelButton = event.target.closest("[data-level]");
    if (levelButton && !levelButton.disabled) startLevel(Number(levelButton.dataset.level));
  });
  $("shake-toggle").addEventListener("click", () => { settings.shake = !settings.shake; saveSettings(); syncSettings(); });
  $("music-toggle").addEventListener("click", () => {
    settings.musicOn = !settings.musicOn;
    saveSettings();
    syncSettings();
    if (settings.musicOn) unlockAudio();
  });
  $("sound-effects-toggle").addEventListener("click", () => {
    settings.soundEffectsOn = !settings.soundEffectsOn;
    saveSettings();
    syncSettings();
    if (settings.soundEffectsOn) { unlockAudio(); activateAudioHook(660, .1, "triangle"); }
  });
  $("music-volume").addEventListener("input", (event) => {
    settings.musicVolume = Number(event.target.value) / 100;
    saveSettings();
    syncSettings();
  });
  $("sound-effects-volume").addEventListener("input", (event) => {
    settings.soundEffectsVolume = Number(event.target.value) / 100;
    saveSettings();
    syncSettings();
  });
  $("brand-home").addEventListener("click", (event) => { event.preventDefault(); handleAction("menu"); });

  document.addEventListener("keydown", (event) => {
    unlockAudio();
    if (game.state === "repairing") {
      event.preventDefault();
      if (event.code === "Escape") cancelGeneratorRepair();
      else if (event.code === "Digit1" || event.code === "Numpad1") chooseTerminal(0);
      else if (event.code === "Digit2" || event.code === "Numpad2") chooseTerminal(1);
      else if (event.code === "Digit3" || event.code === "Numpad3") chooseTerminal(2);
      else if (event.code === "Digit4" || event.code === "Numpad4") chooseTerminal(3);
      return;
    }
    if (game.state === "inventory") {
      if (event.code === "Escape" || event.code === "KeyI") { event.preventDefault(); handleAction("close-inventory"); }
      else if (event.code === "KeyB") { event.preventDefault(); useBatteryPack(); }
      else if (event.code === "KeyH") { event.preventDefault(); useEmergencySupplies(); }
      return;
    }
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) event.preventDefault();
    if (event.code === "Escape" || event.code === "KeyP") {
      if (game.state === "playing") handleAction("pause");
      else if (game.state === "paused") handleAction("resume");
      return;
    }
    if (event.code === "KeyE" && !event.repeat) interact();
    if (event.code === "KeyI" && !event.repeat && game.state === "playing") { handleAction("inventory"); return; }
    if (event.code === "KeyB" && !event.repeat && game.state === "playing") { useBatteryPack(); return; }
    if (event.code === "KeyH" && !event.repeat && game.state === "playing") { useEmergencySupplies(); return; }
    if (event.code === "KeyF" && !event.repeat && game.state === "playing") {
      if (game.battery <= 0) showToast("Your flashlight is out of charge.");
      else {
        game.player.lightOn = !game.player.lightOn;
        if (LEVELS[game.levelIndex].tutorial && game.tutorialStep === 1) {
          if (!game.player.lightOn) {
            game.tutorialFlashlightToggledOff = true;
            showToast("Flashlight off · Press F once more to switch it back on.");
          } else if (game.tutorialFlashlightToggledOff) {
            setTutorialStep(2);
          } else {
            showToast("Flashlight on · press F to switch it off, then on again.");
          }
        } else showToast(game.player.lightOn ? "Flashlight on" : "Flashlight off");
      }
    }
    game.keys[event.code] = true;
  });
  document.addEventListener("keyup", (event) => { game.keys[event.code] = false; });
  window.addEventListener("blur", () => { stopPlayerMotion(); if (game.state === "playing") handleAction("pause"); });
  window.addEventListener("resize", updateGameplayViewport);
  const hudResizeObserver = new ResizeObserver(updateGameplayViewport);
  hudResizeObserver.observe(hudTop);
  hudResizeObserver.observe(hudBottom);

  function frame(timestamp) {
    const dt = Math.min(.04, (timestamp - (game.lastFrame || timestamp)) / 1000);
    game.lastFrame = timestamp;
    updateGame(dt);
    if (game.state === "repairing") updateRepair(dt);
    draw();
    if (game.state === "playing") $("timer").textContent = formatTime(game.time);
    requestAnimationFrame(frame);
  }
  buildLevelButtons();
  syncSettings();
  updateGameplayViewport();
  desiredMusicScene = "menu";
  requestAnimationFrame(frame);
})();
