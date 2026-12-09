(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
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
  const LEVELS = [
    { name: "First Spark", zone: "RESEARCH WING", objective: "Repair the main generator and reach the exit", generators: 1, darknessRate: 0.12, enemies: 0, palette: ["#17263a", "#24364b", "#ffc85e"], tutorial: true, description: "A quiet first shift. Learn the basics and bring one generator online." },
    { name: "The Dark Corridor", zone: "NORTH PASSAGE", objective: "Restore 2 corridor generators", generators: 2, darknessRate: 0.16, enemies: 1, palette: ["#182535", "#263447", "#78c5ff"], description: "Long sightlines and your first shadow in the halls." },
    { name: "Electric Trouble", zone: "ELECTRICAL MAINTENANCE FACILITY", objective: "Find the first damaged cable", generators: 1, darknessRate: 0.18, enemies: 0, palette: ["#111e29", "#263642", "#42d9ff"], description: "A distribution fault has cut power to the main control room." },
    { name: "Shadows Awake", zone: "SERVICE LEVEL", objective: "Restore 3 service generators", generators: 3, darknessRate: 0.27, enemies: 3, palette: ["#17233b", "#29304d", "#8ba6ff"], description: "More generators. More movement in the dark." },
    { name: "The Flooded Station", zone: "PUMP CHAMBER", objective: "Restore 3 pump generators", generators: 3, darknessRate: 0.3, enemies: 3, palette: ["#102b39", "#1c4351", "#52d8dc"], description: "Water slows your escape. Watch your route and your battery." },
    { name: "Emergency Mode", zone: "REACTOR ACCESS", objective: "Restore 3 emergency generators", generators: 3, darknessRate: 0.34, enemies: 4, palette: ["#322334", "#49303b", "#ff8c70"], description: "Emergency lights are failing. Restore power before the station goes black." },
    { name: "Lost Underground", zone: "LOWER VAULT", objective: "Restore 4 vault generators", generators: 4, darknessRate: 0.36, enemies: 4, palette: ["#1d2140", "#30294f", "#a484ff"], description: "A maze of equipment bays with very little light." },
    { name: "Lightning Storm", zone: "EXTERNAL GRID", objective: "Restore 4 grid generators", generators: 4, darknessRate: 0.39, enemies: 5, palette: ["#192d45", "#2b3a5b", "#75e3ff"], description: "The storm keeps knocking out your bearings and drawing attention." },
    { name: "Last Power Source", zone: "CORE APPROACH", objective: "Restore 4 core generators", generators: 4, darknessRate: 0.42, enemies: 5, palette: ["#352335", "#4b304a", "#ffb15e"], description: "The last backup power is guarded by everything the dark has woken." },
    { name: "Final Restoration", zone: "POWER CORE", objective: "Restore all 5 core generators", generators: 5, darknessRate: 0.45, enemies: 6, palette: ["#29233f", "#443250", "#ffe17b"], description: "One final shift. Bring the entire station back to life." }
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
    world: WORLD, obstacles: [], walls: [], furniture: [], stationLights: [], corridorLights: [], emergencyZones: [], hazard: null, electricalStations: [], electricalSwitches: [], electricalHazards: [], electricalStep: 0, spareFuse: false, distributionOnline: false, decor: [], exit: null,
    keys: Object.create(null), camera: { x: 0, y: 0 }, time: 0,
    flashlight: null, repair: null, darkness: 12, battery: 100, lowBatteryWarned: false, stationPower: 0, stationPowerTarget: 0,
    health: 100, lowHealthWarned: false, kits: 0, inventory: { batteries: 0, energyCells: 0, keycards: 0, supplies: 0 }, score: 0, restored: 0, bonusSummary: null, lastDamage: 0,
    toastTimeout: null, scoreTimeout: null, tutorialStep: 0, tutorialMoved: 0, tutorialFlashlightToggledOff: false, lastFrame: 0, shake: 0, levelStartScore: 0
  };
  let audioContext = null;

  function readProgress() {
    try {
      const value = JSON.parse(localStorage.getItem("powerOutageProgress") || "{}");
      const unlocked = Math.max(0, Math.min(9, Number(value.unlocked) || 0));
      return { unlocked, completed: Math.max(unlocked, Math.min(10, Number(value.completed) || unlocked)), best: Number(value.best) || 0 };
    } catch (error) {
      console.warn("Progress could not be loaded.", error);
      return { unlocked: 0, completed: 0, best: 0 };
    }
  }
  function readSettings() {
    try { return Object.assign({ shake: true, audio: false }, JSON.parse(localStorage.getItem("powerOutageSettings") || "{}")); }
    catch (error) { console.warn("Settings could not be loaded.", error); return { shake: true, audio: false }; }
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

  function buildLevelButtons() {
    const grid = $("level-grid");
    grid.replaceChildren();
    LEVELS.forEach((level, index) => {
      const button = document.createElement("button");
      const unlocked = index <= saved.unlocked;
      button.className = `level-card${unlocked ? " unlocked" : ""}`;
      button.disabled = !unlocked;
      button.dataset.level = String(index);
      button.innerHTML = `<span class="level-num">SECTOR ${String(index + 1).padStart(2, "0")}</span><span class="level-name">${level.name}</span><span class="level-tag">${unlocked ? (index < saved.completed ? "✓" : "↗") : "🔒"}</span>`;
      grid.appendChild(button);
    });
    $("progress-label").textContent = `${saved.completed} / 10 SECTORS RESTORED`;
  }

  function activateAudioHook(frequency = 440, duration = .12, type = "sine") {
    if (!settings.audio) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      audioContext = audioContext || new AudioContext();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.035, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(); oscillator.stop(audioContext.currentTime + duration + .01);
    } catch (error) { console.warn("Audio effect unavailable.", error); }
  }

  function startLevel(index) {
    if (index < 0 || index >= LEVELS.length || index > saved.unlocked) return;
    game.levelIndex = index;
    const level = LEVELS[index];
    game.state = "playing";
    game.time = 0; game.darkness = 12; game.battery = 100; game.lowBatteryWarned = false; game.health = 100; game.lowHealthWarned = false;
    game.kits = 0; game.inventory = { batteries: 0, energyCells: 0, keycards: 0, supplies: 0 };
    game.score = 0; game.restored = 0; game.bonusSummary = null; game.lastDamage = 0;
    game.world = index === 0 ? { width: 960, height: 680 } : WORLD;
    game.walls = index === 0 ? makeFirstSparkWalls() : index === 1 ? makeDarkCorridorWalls() : index === 2 ? makeElectricTroubleWalls() : [];
    game.furniture = index === 0 ? makeFirstSparkFurniture() : index === 1 ? makeDarkCorridorFurniture() : [];
    game.stationLights = index === 0 ? [{ x: 72, y: 48 }, { x: 500, y: 320 }, { x: 850, y: 50 }, { x: 875, y: 450 }] : [];
    game.corridorLights = index === 1 ? [
      { x: 180, y: 115, phase: 1.4, period: 7.2, outage: 1.8 },
      { x: 590, y: 410, phase: 3.7, period: 6.4, outage: 1.6 },
      { x: 1040, y: 405, phase: 0.6, period: 7.8, outage: 2 },
      { x: 1450, y: 685, phase: 4.9, period: 6.8, outage: 1.7 },
      { x: 810, y: 875, phase: 2.2, period: 7.5, outage: 1.7 }
    ] : [];
    game.emergencyZones = index === 1
      ? [{ x: 800, y: 410, radius: 150 }, { x: 1260, y: 700, radius: 145 }]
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
    game.player = { x: 105, y: 120, vx: 0, vy: 0, facing: 0, lightOn: true, walk: 0 };
    game.flashlight = { x: game.player.x, y: game.player.y, facing: game.player.facing };
    game.generators = [];
    game.items = [];
    game.enemies = [];
    game.particles = [];
    game.obstacles = index === 2 ? makeElectricTroubleObstacles() : index <= 1 ? [] : makeObstacles(index);
    game.decor = makeDecor(index);
    game.doors = index >= 3 ? [{ x: 1300, y: 610, w: 30, h: 100, locked: true }] : [];
    game.exit = index === 0
      ? { door: { x: 690, y: 110, w: 20, h: 70 }, x: 850, y: 130, unlocked: false }
      : index === 1
        ? { door: { x: 780, y: 812, w: 60, h: 18 }, x: 810, y: 910, unlocked: false }
        : index === 2
          ? { door: { x: 1472, y: 855, w: 78, h: 20 }, x: 1510, y: 922, unlocked: false }
          : null;
    if (index >= 3) {
      game.obstacles.push(
        { x: 1300, y: 420, w: 300, h: 28 }, { x: 1300, y: 900, w: 300, h: 28 },
        { x: 1570, y: 420, w: 30, h: 508 }, { x: 1300, y: 420, w: 30, h: 185 },
        { x: 1300, y: 710, w: 30, h: 190 }
      );
    }
    const generatorSpots = index === 0 ? [{ x: 480, y: 430 }] : index === 1 ? [
      { x: 800, y: 410 }, { x: 1260, y: 700 }
    ] : index === 2 ? [{ x: 1205, y: 515 }] : [
      { x: 420, y: 300 }, { x: 1140, y: 255 }, { x: 465, y: 760 },
      { x: 1215, y: 740 }, { x: 820, y: 500 }
    ];
    generatorSpots.slice(0, level.generators).forEach((spot, generatorIndex) => {
      game.generators.push({ ...spot, repaired: false, pulse: Math.random() * Math.PI * 2, id: generatorIndex, style: (index + generatorIndex) % 3 });
    });
    const kitSpots = index === 0 ? [{ x: 250, y: 220 }] : index === 1
      ? [{ x: 300, y: 120 }, { x: 920, y: 365 }, { x: 1260, y: 630 }]
      : [{ x: 200, y: 155 }, { x: 690, y: 180 }, { x: 1340, y: 340 }, { x: 265, y: 630 }, { x: 940, y: 820 }, { x: 1390, y: 860 }];
    const batterySpots = index === 0
      ? [{ x: 155, y: 165 }, { x: 620, y: 550 }, { x: 810, y: 220 }]
      : index === 1
        ? [{ x: 430, y: 145 }, { x: 1080, y: 365 }, { x: 1450, y: 700 }, { x: 520, y: 900 }]
        : index === 2
          ? [{ x: 330, y: 580 }, { x: 1110, y: 590 }, { x: 1450, y: 575 }]
        : [{ x: 285, y: 360 }, { x: 875, y: 290 }, { x: 1080, y: 595 }, { x: 585, y: 850 }, { x: 1450, y: 575 }, { x: 520, y: 910 }, { x: 1510, y: 250 }];
    const addItem = (type, spot, bob, hidden = false) => game.items.push({ ...spot, type, bob, hidden });
    if (index !== 2) kitSpots.slice(0, Math.min(kitSpots.length, level.tutorial ? 1 : level.generators + 1)).forEach((spot, i) => addItem("kit", spot, i));
    const batteryCount = level.tutorial ? 3 : Math.min(5, Math.max(3, level.generators));
    for (let i = 0; i < batteryCount; i++) {
      const spotIndex = index === 1 ? i : (i + index) % batterySpots.length;
      addItem("battery", batterySpots[spotIndex], i);
    }
    const energySpots = [{ x: 1500, y: 120 }, { x: 80, y: 890 }, { x: 1080, y: 870 }, { x: 570, y: 520 }];
    if (index === 1 || index >= 3) addItem("energy", energySpots[index % energySpots.length], 0);
    if (index === 2) {
      addItem("fuse", { x: 535, y: 225 }, 0);
      addItem("energy", { x: 185, y: 240 }, 0);
      addItem("energy", { x: 1450, y: 300 }, 1);
    } else if (index >= 3) {
      addItem("keycard", { x: 1090, y: 680 }, 0);
      addItem("energy", { x: 1430, y: 570 }, 0);
    }
    if (index >= 3 && index % 2 === 1) addItem("energy", energySpots[(index + 2) % energySpots.length], 1, true);
    if (index >= 4) addItem("supplies", { x: 450 + (index * 97) % 700, y: 150 + (index * 113) % 700 }, 0);
    if (index >= 3) {
      addItem("energy", { x: 1390, y: 820 }, 1);
      if (index >= 4) addItem("supplies", { x: 1460, y: 820 }, 1);
    }
    for (let i = 0; i < level.enemies; i++) {
      const positions = [{ x: 1450, y: 120 }, { x: 870, y: 180 }, { x: 780, y: 790 }, { x: 1460, y: 850 }, { x: 500, y: 485 }, { x: 1080, y: 500 }];
      const position = index === 1 ? { x: 1450, y: 420 } : positions[i];
      const speed = index === 1 ? 25 + Math.random() * 4 : 39 + index * 1.15 + Math.random() * 8;
      game.enemies.push({ ...position, speed, phase: Math.random() * Math.PI * 2, attack: 0 });
    }
    showScreen("hud-screen");
    updateHud();
    if (level.tutorial) {
      updateObjective(tutorialObjectives[0]);
      showToast("STATION LOG · Research wing offline. Restore the main generator and reach the exit.");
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
  function setTutorialStep(step, notify = true) {
    if (step !== game.tutorialStep + 1) return;
    game.tutorialStep = step;
    const text = tutorialObjectives[step];
    if (text) { updateObjective(text); if (notify) showToast(text); }
  }

  function movePlayer(dx, dy, dt) {
    const p = game.player;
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
    const speedScale = inSurgeZone ? .55 : 1;
    const targetVx = dx * PLAYER_SPEED * speedScale, targetVy = dy * PLAYER_SPEED * speedScale;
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
    else p.vx = 0;
    const nextY = clamp(p.y + p.vy * dt, PLAYER_RADIUS, game.world.height - PLAYER_RADIUS);
    if (!collides(p.x, nextY, PLAYER_RADIUS)) p.y = nextY;
    else p.vy = 0;
    if (p.x === PLAYER_RADIUS || p.x === game.world.width - PLAYER_RADIUS) p.vx = 0;
    if (p.y === PLAYER_RADIUS || p.y === game.world.height - PLAYER_RADIUS) p.vy = 0;

    const moved = Math.hypot(p.x - startX, p.y - startY);
    const speed = dt > 0 ? moved / dt : 0;
    if (speed > 2) {
      p.walk += moved * 0.075;
      game.tutorialMoved += moved;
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
    return game.obstacles.some(hitsRect) ||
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
  function updateGame(dt) {
    if (game.state !== "playing") return;
    const level = LEVELS[game.levelIndex];
    game.time += dt;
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
    movePlayer(dx, dy, dt);
    updateFlashlight(dt);
    updateElectricalHazards();
    if (game.state !== "playing") return;
    if (level.tutorial && game.tutorialStep === 0 && game.tutorialMoved > 85) setTutorialStep(1);

    game.darkness = level.tutorial
      ? clamp(12 + game.time * 0.025, 12, 30)
      : clamp(12 + game.time * level.darknessRate * 2.45, 12, 100);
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
    updateEnemies(dt);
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
  function updateEnemies(dt) {
    const intensity = game.darkness / 100;
    const levelTwo = game.levelIndex === 1;
    const inEmergencyZone = (point) => levelTwo && game.emergencyZones.some((zone) => distance(point, zone) < zone.radius * .82);
    for (const enemy of game.enemies) {
      enemy.phase += dt * (1.2 + intensity);
      enemy.attack = Math.max(0, enemy.attack - dt);
      const range = levelTwo ? 330 + intensity * 140 : 480 + intensity * 290;
      const d = distance(enemy, game.player);
      if (d < range) {
        const speed = enemy.speed * (levelTwo ? .48 + intensity * .2 : 0.62 + intensity * 0.8);
        const vx = (game.player.x - enemy.x) / Math.max(d, 1);
        const vy = (game.player.y - enemy.y) / Math.max(d, 1);
        const nx = enemy.x + vx * speed * dt, ny = enemy.y + vy * speed * dt;
        if (!inEmergencyZone(enemy) && !inEmergencyZone({ x: nx, y: enemy.y }) && !collides(nx, enemy.y, 13)) enemy.x = nx;
        if (!inEmergencyZone(enemy) && !inEmergencyZone({ x: enemy.x, y: ny }) && !collides(enemy.x, ny, 13)) enemy.y = ny;
      }
      if (d < 26 && enemy.attack === 0 && !inEmergencyZone(game.player)) {
        enemy.attack = levelTwo ? 1.6 : 1.1;
        game.health = Math.max(0, game.health - (levelTwo ? 5 : 8 + game.levelIndex * 0.8));
        if (settings.shake) game.shake = 4;
        burst(game.player.x, game.player.y, "#ff7188", 5);
        showToast("A shadow found you · keep moving!");
        if (game.health <= 25 && !game.lowHealthWarned) {
          game.lowHealthWarned = true;
          showToast("LOW HEALTH · Find emergency supplies and keep moving");
        } else if (game.health > 35) game.lowHealthWarned = false;
        if (game.health <= 0) finishLevel(false);
      }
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
    const level = LEVELS[game.levelIndex];
    const item = game.items.find((candidate) => distance(game.player, candidate) < 48 &&
      !(level.tutorial && candidate.type === "battery" && game.tutorialStep < 2));
    if (item) { collectItem(item); return; }
    const door = game.doors.find((candidate) => candidate.locked && distance(game.player, { x: candidate.x + candidate.w / 2, y: candidate.y + candidate.h / 2 }) < 82);
    if (door) {
      if (game.inventory.keycards <= 0) {
        showToast("Restricted vault · find its yellow keycard");
        return;
      }
      game.inventory.keycards--;
      door.locked = false;
      game.score += 150;
      burst(door.x + door.w / 2, door.y + door.h / 2, "#ffd46e", 18);
      activateAudioHook(650, .2);
      showToast("Vault keycard accepted · restricted cache unlocked");
      renderInventory();
      updateHud();
      return;
    }
    if (game.levelIndex === 2) {
      interactWithElectricalNetwork();
      return;
    }
    const generator = game.generators.find((g) => !g.repaired && distance(game.player, g) < GENERATOR_INTERACT_RADIUS);
    if (!generator) { showToast("No nearby item or generator to interact with."); return; }
    if (level.tutorial && game.tutorialStep !== 4 && game.tutorialStep !== 5) {
      showToast(game.tutorialStep < 4 ? "Follow the tutorial steps before interacting." : "Generator already restored · reach the emergency exit.");
      return;
    }
    if (game.kits <= 0) { showToast("No repair kits. Find a glowing blue supply crate."); return; }
    beginGeneratorRepair(generator);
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
      supplies: { name: "Emergency supplies", color: "#64e0c3", points: 100 }
    };
    const reward = rewards[item.type];
    if (item.type === "kit") {
      game.kits++;
      if (LEVELS[game.levelIndex].tutorial && game.tutorialStep === 1) setTutorialStep(2);
    } else if (item.type === "battery") {
      game.inventory.batteries++;
      if (LEVELS[game.levelIndex].tutorial && game.tutorialStep === 2) setTutorialStep(3);
    }
    else if (item.type === "energy") game.inventory.energyCells++;
    else if (item.type === "keycard") game.inventory.keycards++;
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
      if (game.exit) game.exit.unlocked = true;
      setTutorialStep(6);
      showToast("MAIN GENERATOR ONLINE · Room lights restoring · Emergency exit unlocked");
      updateHud();
      return;
    }
    if (game.levelIndex === 1) {
      game.stationPowerTarget = game.restored / game.generators.length;
      if (game.restored >= game.generators.length) {
        if (game.exit) game.exit.unlocked = true;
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
        : `${game.generators.length}/${game.generators.length} generators restored · mission complete`);
      if (game.exit) burst(game.exit.x, game.exit.y, "#ffe17b", 48);
    } else {
      game.bonusSummary = { mission: 0, efficiency: 0, exploration: 0, survival: 0, stars: 0 };
    }
    game.state = won ? "won" : "lost";
    showScreen("result-screen");
    $("result-symbol").textContent = won ? "ϟ" : "!";
    $("result-eyebrow").textContent = won ? "MISSION COMPLETE" : "SHIFT TERMINATED";
    $("result-title").innerHTML = won
      ? game.levelIndex === 0 ? "RESEARCH <span>RESTORED</span>" : "SECTOR <span>SECURED</span>"
      : "GAME <span>OVER</span>";
    $("result-message").textContent = won
      ? game.levelIndex === 0
        ? `You brought the research station back online and reached the exit in ${formatTime(game.time)}.`
        : game.levelIndex === 2
          ? `You repaired both cable panels, restored the main generator, and powered the control room in ${formatTime(game.time)}.`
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
      saveProgress();
      next.textContent = game.levelIndex === 9 ? "PLAY FINAL SECTOR AGAIN →" : "NEXT SECTOR →";
      next.dataset.action = game.levelIndex === 9 ? "restart" : "next";
    } else {
      next.textContent = "TRY AGAIN →";
      next.dataset.action = "restart";
    }
    buildLevelButtons();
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
    const threat = game.enemies.length ? clamp(Math.round(game.darkness * .7 + game.levelIndex * 4), 0, 100) : Math.floor(game.darkness * .15);
    $("threat-value").textContent = threat < 28 ? "LOW" : threat < 62 ? "ELEVATED" : "HIGH";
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
      : game.generators.length ? Math.round(game.restored / game.generators.length * 100) : 0;
    $("mission-progress-fill").style.width = `${objectiveProgress}%`;
    $("mission-progress").setAttribute("aria-valuenow", String(objectiveProgress));
    $("mission-progress").setAttribute("aria-label", level.tutorial ? "Tutorial steps completed" : game.levelIndex === 2 ? "Electrical network objectives completed" : "Generator objectives completed");
    $("mission-status").textContent = level.tutorial
      ? `${clamp(game.tutorialStep, 0, 7)}/7 STEPS · ${7 - clamp(game.tutorialStep, 0, 7)} LEFT`
      : game.levelIndex === 2
        ? `${clamp(game.electricalStep, 0, 6)}/6 TASKS · ${6 - clamp(game.electricalStep, 0, 6)} LEFT`
      : `${game.restored}/${game.generators.length} COMPLETE · ${game.generators.length - game.restored} LEFT`;
    const nearbyItem = game.state === "playing" && game.items.find((item) => distance(game.player, item) < 48 &&
      !(level.tutorial && item.type === "battery" && game.tutorialStep < 2));
    const nearbyDoor = game.state === "playing" && game.doors.find((door) => door.locked && distance(game.player, { x: door.x + door.w / 2, y: door.y + door.h / 2 }) < 82);
    const nearbyGenerator = game.state === "playing" && game.generators.some((g) => !g.repaired && distance(game.player, g) < GENERATOR_INTERACT_RADIUS);
    const nearbyElectricalStation = game.state === "playing" && game.electricalStations.some((item) =>
      !item.repaired && distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    const nearbyElectricalSwitch = game.state === "playing" && game.electricalSwitches.find((item) =>
      distance(game.player, item) < GENERATOR_INTERACT_RADIUS);
    const nearbyExit = game.state === "playing" && game.exit && game.exit.unlocked && distance(game.player, game.exit) < 55;
    const prompt = $("interaction-prompt");
    prompt.classList.toggle("visible", Boolean(nearbyItem || nearbyDoor || nearbyGenerator || nearbyElectricalStation || nearbyElectricalSwitch || nearbyExit));
    if (nearbyItem) $("interaction-label").textContent = `COLLECT ${nearbyItem.type === "kit" ? "REPAIR KIT" : nearbyItem.type === "energy" ? "ENERGY CELL" : nearbyItem.type === "keycard" ? "KEYCARD" : nearbyItem.type === "fuse" ? "SPARE FUSE" : nearbyItem.type === "supplies" ? "EMERGENCY SUPPLIES" : "BATTERY PACK"}`;
    else if (nearbyDoor) $("interaction-label").textContent = "USE KEYCARD · VAULT DOOR";
    else if (nearbyElectricalSwitch) $("interaction-label").textContent = nearbyElectricalSwitch.final
      ? `${nearbyElectricalSwitch.on ? "DEACTIVATE" : "ACTIVATE"} MAIN CONTROL SWITCH`
      : `TOGGLE ${nearbyElectricalSwitch.label}`;
    else if (nearbyElectricalStation) $("interaction-label").textContent = `REPAIR ${game.electricalStations.find((item) => !item.repaired && distance(game.player, item) < GENERATOR_INTERACT_RADIUS).label}`;
    else if (nearbyGenerator) $("interaction-label").textContent = "REPAIR GENERATOR";
    else if (nearbyExit) $("interaction-label").textContent = "EMERGENCY EXIT · STEP INSIDE";
    else $("interaction-label").textContent = "INTERACT";
  }
  function renderInventory() {
    updateHud();
    $("use-battery").disabled = game.inventory.batteries === 0 || game.battery >= 100;
    $("use-supplies").disabled = game.inventory.supplies === 0 || (game.health >= 100 && game.battery >= 100);
    $("inventory-door-status").textContent = game.doors.some((door) => door.locked)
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
    drawDecor();
    drawObstacles();
    drawFirstSparkStation();
    drawDarkCorridorStation();
    drawElectricTroubleStation();
    drawDoors();
    drawExit();
    drawItems();
    drawGenerators();
    drawEnemies();
    drawPlayer();
    drawParticles();
    ctx.restore();
    drawDarknessOverlay();
    drawLightGlowEffects();
    drawLightMotes();
    drawVisiblePlayer();
    drawVignette();
  }
  function drawFloor() {
    const palette = LEVELS[game.levelIndex].palette;
    ctx.fillStyle = palette[0]; ctx.fillRect(0, 0, game.world.width, game.world.height);
    ctx.strokeStyle = "rgba(131,164,203,.075)"; ctx.lineWidth = 1;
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
    ctx.font = "bold 10px 'DM Mono', monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const width = ctx.measureText(text).width + 16;
    ctx.fillStyle = "rgba(8,15,28,.84)";
    roundedRect(x - width / 2, y - 10, width, 20, 6); ctx.fill();
    ctx.strokeStyle = `${color}66`; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = color; ctx.fillText(text, x, y);
    ctx.restore();
  }
  function drawExit() {
    const exit = game.exit;
    if (!exit) return;
    const { x, y, door, unlocked } = exit;
    ctx.save();
    ctx.fillStyle = unlocked ? "rgba(91,230,196,.14)" : "rgba(255,199,97,.1)";
    ctx.fillRect(door.x - 3, door.y - 3, door.w + 6, door.h + 6);
    ctx.strokeStyle = unlocked ? "#70e8c7" : "#ffd779";
    ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = unlocked ? 18 : 8;
    ctx.lineWidth = 2; ctx.strokeRect(door.x + 2, door.y + 2, door.w - 4, door.h - 4);
    ctx.shadowBlur = 0;
    ctx.fillStyle = unlocked ? "#7ce9cb" : "#ffd779";
    ctx.beginPath(); ctx.arc(door.x + door.w / 2, door.y + door.h / 2, 3 + Math.sin(game.time * 4) * .7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = unlocked ? "rgba(79,222,188,.18)" : "rgba(255,205,111,.14)";
    ctx.beginPath(); ctx.arc(x, y, 27 + Math.sin(game.time * 3) * 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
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
      ctx.fillStyle = "#1d2a3e"; ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeStyle = "rgba(132,166,208,.26)"; ctx.lineWidth = 2; ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
      ctx.fillStyle = "rgba(123,158,198,.17)"; ctx.fillRect(o.x + 5, o.y + 6, o.w - 10, 3);
      ctx.strokeStyle = "rgba(123,158,198,.12)"; ctx.lineWidth = 1;
      for (let x = o.x + 17; x < o.x + o.w - 8; x += 23) { ctx.beginPath(); ctx.moveTo(x, o.y + 10); ctx.lineTo(x, o.y + o.h - 8); ctx.stroke(); }
    }
  }
  function drawItems() {
    for (const item of game.items) {
      const y = item.y + Math.sin(item.bob) * 4;
      ctx.save(); ctx.translate(item.x, y);
      const colors = { kit: "#67c8ff", battery: "#ffd56d", energy: "#b794ff", keycard: "#ffe17b", fuse: "#55dfff", supplies: "#64e0c3" };
      const color = colors[item.type];
      const pulse = .9 + Math.sin(item.bob * 1.7) * .1;
      ctx.globalAlpha = item.hidden ? .62 : .18; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, 25 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = item.hidden ? .78 : .95; ctx.shadowColor = color; ctx.shadowBlur = item.hidden ? 7 : 14;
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
        ctx.shadowColor = "#ffd46e"; ctx.shadowBlur = 18;
        ctx.fillStyle = "#29263a"; ctx.fillRect(0, 0, door.w, door.h);
        ctx.strokeStyle = "#ffd46e"; ctx.lineWidth = 2; ctx.strokeRect(1, 1, door.w - 2, door.h - 2);
        ctx.shadowBlur = 0; ctx.fillStyle = "#ffd46e"; ctx.fillRect(6, 14, door.w - 12, 4);
        ctx.fillStyle = "#fff0bc"; ctx.beginPath(); ctx.arc(door.w / 2, door.h / 2, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#a9b5ca"; ctx.font = "8px monospace"; ctx.textAlign = "center"; ctx.fillText("ACCESS", door.w / 2, door.h - 12);
      } else {
        ctx.fillStyle = "rgba(100,224,195,.14)"; ctx.fillRect(0, 0, door.w, door.h);
        ctx.strokeStyle = "rgba(100,224,195,.5)"; ctx.lineWidth = 2; ctx.strokeRect(1, 1, door.w - 2, door.h - 2);
      }
      ctx.restore();
    }
  }
  function drawGenerators() {
    for (const g of game.generators) {
      const colors = ["#62bbf7", "#b794ff", "#64e0c3"];
      const style = g.style || 0;
      const color = g.repaired ? "#ffd46e" : colors[style];
      const pulse = 1 + Math.sin(g.pulse) * .1;
      ctx.save(); ctx.translate(g.x, g.y); ctx.scale(pulse, pulse);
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
      const wobble = Math.sin(e.phase * 2) * 3;
      ctx.save(); ctx.translate(e.x, e.y);
      ctx.globalAlpha = .2; ctx.fillStyle = "#b74bff"; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = .9; ctx.fillStyle = "#161324"; ctx.beginPath(); ctx.ellipse(0, 0, 12, 16 + wobble * .2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#31203e"; ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(-14, 17); ctx.lineTo(-3, 13); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(8, 4); ctx.lineTo(14, 17); ctx.lineTo(3, 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ff7189"; ctx.shadowColor = "#ff466d"; ctx.shadowBlur = 8;
      ctx.fillRect(-6, -4, 3, 2); ctx.fillRect(3, -4, 3, 2);
      ctx.restore();
    }
  }
  function drawPlayer() {
    const p = game.player;
    if (!p) return;
    ctx.save(); ctx.translate(p.x, p.y);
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
    lightCtx.fillStyle = `rgba(3, 6, 16, ${0.5 + game.darkness * .0032})`;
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
      const radius = generator.repaired ? 252 : 48;
      if (x < -radius || y < -radius || x > w + radius || y > h + radius) continue;
      if (generator.repaired) eraseDarkness(x, y, radius + Math.sin(generator.pulse) * 7, .9);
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
    for (const corridorLight of game.corridorLights) {
      if (!corridorLightIsOn(corridorLight)) continue;
      const x = corridorLight.x - c.x, y = corridorLight.y - c.y;
      if (x > -100 && y > -100 && x < w + 100 && y < h + 100) eraseDarkness(x, y, 100, .76);
    }
    if (game.levelIndex === 2) {
      for (const station of game.electricalStations) {
        eraseDarkness(station.x - c.x, station.y - c.y, station.repaired ? 88 : 62, .8);
      }
      for (const item of game.electricalSwitches) eraseDarkness(item.x - c.x, item.y - c.y, 48, .72);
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
      if (!generator.repaired) continue;
      const x = generator.x - c.x, y = generator.y - c.y;
      const radius = 255 + Math.sin(generator.pulse) * 8;
      if (x < -radius || y < -radius || x > canvas.width + radius || y > canvas.height + radius) continue;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, "rgba(255,213,112,.18)");
      glow.addColorStop(.3, "rgba(255,189,86,.105)");
      glow.addColorStop(1, "rgba(255,169,68,0)");
      ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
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
    for (const zone of game.emergencyZones) {
      const x = zone.x - c.x, y = zone.y - c.y, radius = zone.radius;
      if (x < -radius || y < -radius || x > canvas.width + radius || y > canvas.height + radius) continue;
      const glow = ctx.createRadialGradient(x, y, 2, x, y, radius);
      glow.addColorStop(0, "rgba(255,215,132,.3)");
      glow.addColorStop(.38, "rgba(255,184,90,.16)");
      glow.addColorStop(1, "rgba(255,174,79,0)");
      ctx.fillStyle = glow; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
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
      case "settings": syncSettings(); showScreen("settings-screen"); break;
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
      case "restart": startLevel(game.levelIndex); break;
      case "next": startLevel(Math.min(game.levelIndex + 1, saved.unlocked)); break;
      default: break;
    }
  }
  function syncSettings() {
    $("shake-toggle").setAttribute("aria-pressed", String(settings.shake));
    $("shake-toggle").textContent = settings.shake ? "ON" : "OFF";
    $("audio-toggle").setAttribute("aria-pressed", String(settings.audio));
    $("audio-toggle").textContent = settings.audio ? "ON" : "OFF";
  }
  document.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]");
    if (action) { handleAction(action.dataset.action); return; }
    const terminal = event.target.closest("[data-terminal]");
    if (terminal && !terminal.disabled) { chooseTerminal(Number(terminal.dataset.terminal)); return; }
    const levelButton = event.target.closest("[data-level]");
    if (levelButton && !levelButton.disabled) startLevel(Number(levelButton.dataset.level));
  });
  $("shake-toggle").addEventListener("click", () => { settings.shake = !settings.shake; saveSettings(); syncSettings(); });
  $("audio-toggle").addEventListener("click", () => { settings.audio = !settings.audio; saveSettings(); syncSettings(); if (settings.audio) activateAudioHook(); });
  $("brand-home").addEventListener("click", (event) => { event.preventDefault(); handleAction("menu"); });

  document.addEventListener("keydown", (event) => {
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
  window.addEventListener("resize", resizeCanvas);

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
  resizeCanvas();
  requestAnimationFrame(frame);
})();
