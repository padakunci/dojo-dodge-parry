(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // HUD elements
  const hudLevel = document.getElementById('hudLevel');
  const hudCombo = document.getElementById('hudCombo');
  const hudScore = document.getElementById('hudScore');
  const hudTopScore = document.getElementById('hudTopScore');
  const hudLastScore = document.getElementById('hudLastScore');
  const hudHp = document.getElementById('hudHp');
  const subtitleText = document.getElementById('subtitleText');

  // Overlay elements
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlayTitle');
  const overlayDesc = document.getElementById('overlayDesc');
  const summaryStats = document.getElementById('summaryStats');
  const sumLevel = document.getElementById('sumLevel');
  const sumScore = document.getElementById('sumScore');
  const sumTopScore = document.getElementById('sumTopScore');
  const sumLastScore = document.getElementById('sumLastScore');
  const sumBestCombo = document.getElementById('sumBestCombo');
  const sumAccuracy = document.getElementById('sumAccuracy');
  const btnStart = document.getElementById('btnStart');

  // Control & setting elements
  const btnMode1 = document.getElementById('btnMode1');
  const btnMode2 = document.getElementById('btnMode2');
  const btnDodge = document.getElementById('btnDodge');
  const btnParry = document.getElementById('btnParry');
  const dodgeKeyLabel = document.getElementById('dodgeKeyLabel');
  const parryKeyLabel = document.getElementById('parryKeyLabel');
  const hintDodgeKey = document.getElementById('hintDodgeKey');
  const hintParryKey = document.getElementById('hintParryKey');
  const btnBindDodge = document.getElementById('btnBindDodge');
  const btnBindParry = document.getElementById('btnBindParry');
  const bindDodgeText = document.getElementById('bindDodgeText');
  const bindParryText = document.getElementById('bindParryText');
  const parryWindowSlider = document.getElementById('parryWindowSlider');
  const parryWindowValue = document.getElementById('parryWindowValue');
  const chkPracticeMode = document.getElementById('chkPracticeMode');
  const chkSound = document.getElementById('chkSound');
  const btnPause = document.getElementById('btnPause');
  const btnReset = document.getElementById('btnReset');

  // Keybindings & Score Records (persisted in localStorage)
  const KEYBIND_STORAGE = 'dojo_dodge_parry_keys_v1';
  const SCORE_STORAGE = 'dojo_dodge_parry_scores_v1';
  const scoreRecord = {
    topScore: 0,
    lastScore: 0,
  };
  try {
    const savedScores = JSON.parse(localStorage.getItem(SCORE_STORAGE) || 'null');
    if (savedScores) {
      if (typeof savedScores.topScore === 'number' && savedScores.topScore >= 0) {
        scoreRecord.topScore = savedScores.topScore;
      }
      if (typeof savedScores.lastScore === 'number' && savedScores.lastScore >= 0) {
        scoreRecord.lastScore = savedScores.lastScore;
      }
    }
  } catch (_) {
    // Ignore storage errors
  }

  function saveScoreRecord() {
    try {
      localStorage.setItem(SCORE_STORAGE, JSON.stringify(scoreRecord));
    } catch (_) {
      // Ignore storage errors
    }
  }

  const keybinds = {
    dodge: 'KeyA',
    parry: 'KeyD',
  };
  let listeningFor = null; // 'dodge' | 'parry' | null

  try {
    const saved = JSON.parse(localStorage.getItem(KEYBIND_STORAGE) || 'null');
    if (saved && typeof saved.dodge === 'string' && typeof saved.parry === 'string') {
      keybinds.dodge = saved.dodge;
      keybinds.parry = saved.parry;
    }
  } catch (_) {
    // Ignore storage errors
  }

  function formatKeyCode(code) {
    if (!code) return '?';
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    if (code.startsWith('Numpad')) return 'NUM ' + code.slice(6);
    const map = {
      Space: 'SPACE',
      ArrowLeft: '←',
      ArrowRight: '→',
      ArrowUp: '↑',
      ArrowDown: '↓',
      ShiftLeft: 'L-SHIFT',
      ShiftRight: 'R-SHIFT',
      ControlLeft: 'L-CTRL',
      ControlRight: 'R-CTRL',
      AltLeft: 'L-ALT',
      AltRight: 'R-ALT',
      Enter: 'ENTER',
      Tab: 'TAB',
      Backspace: 'BKSP',
      Semicolon: ';',
      Comma: ',',
      Period: '.',
      Slash: '/',
      BracketLeft: '[',
      BracketRight: ']',
    };
    return map[code] || code.toUpperCase();
  }

  function updateKeybindUI() {
    const dodgeLabel = formatKeyCode(keybinds.dodge);
    const parryLabel = formatKeyCode(keybinds.parry);

    dodgeKeyLabel.textContent = dodgeLabel;
    parryKeyLabel.textContent = parryLabel;
    hintDodgeKey.textContent = dodgeLabel;
    hintParryKey.textContent = parryLabel;

    bindDodgeText.textContent = listeningFor === 'dodge' ? 'Press key...' : dodgeLabel;
    bindParryText.textContent = listeningFor === 'parry' ? 'Press key...' : parryLabel;

    btnBindDodge.classList.toggle('listening', listeningFor === 'dodge');
    btnBindParry.classList.toggle('listening', listeningFor === 'parry');
  }

  function saveKeybinds() {
    try {
      localStorage.setItem(KEYBIND_STORAGE, JSON.stringify(keybinds));
    } catch (_) {
      // Ignore storage errors
    }
  }

  // Audio synthesizer (Web Audio API, no external files)
  let audioCtx = null;
  function ensureAudio() {
    if (!chkSound.checked) return null;
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) audioCtx = new AudioContextClass();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.12, gain = 0.16 }) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  const sfx = {
    signalWhite() {
      playTone({ freq: 880, endFreq: 1320, type: 'triangle', duration: 0.11, gain: 0.12 });
    },
    signalRed() {
      playTone({ freq: 240, endFreq: 180, type: 'sawtooth', duration: 0.15, gain: 0.13 });
    },
    parrySuccess() {
      const ac = ensureAudio();
      if (!ac) return;
      const now = ac.currentTime;
      // Slight pitch variation so rapid parry combos sound natural
      const detune = 0.96 + Math.random() * 0.08;

      // 1. Sharp metallic steel-on-steel impact burst (filtered noise)
      const noiseLen = Math.floor(ac.sampleRate * 0.075);
      const noiseBuf = ac.createBuffer(1, noiseLen, ac.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (noiseLen * 0.22));
      }
      const noiseSrc = ac.createBufferSource();
      noiseSrc.buffer = noiseBuf;

      const hpFilter = ac.createBiquadFilter();
      hpFilter.type = 'bandpass';
      hpFilter.frequency.setValueAtTime(3400 * detune, now);
      hpFilter.Q.setValueAtTime(1.8, now);

      const noiseGain = ac.createGain();
      noiseGain.gain.setValueAtTime(0.45, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      noiseSrc.connect(hpFilter);
      hpFilter.connect(noiseGain);
      noiseGain.connect(ac.destination);
      noiseSrc.start(now);

      // 2. Inharmonic steel blade ring (metallic overtones)
      const partials = [
        { freq: 1780, dur: 0.34, gain: 0.14, type: 'triangle' },
        { freq: 2690, dur: 0.42, gain: 0.12, type: 'sine' },
        { freq: 3840, dur: 0.30, gain: 0.10, type: 'sine' },
        { freq: 5210, dur: 0.24, gain: 0.07, type: 'sine' },
        { freq: 6780, dur: 0.18, gain: 0.05, type: 'sine' },
      ];
      for (const p of partials) {
        const osc = ac.createOscillator();
        const amp = ac.createGain();
        osc.type = p.type;
        osc.frequency.setValueAtTime(p.freq * detune, now);
        osc.frequency.exponentialRampToValueAtTime(p.freq * detune * 0.985, now + p.dur);

        amp.gain.setValueAtTime(0.001, now);
        amp.gain.linearRampToValueAtTime(p.gain, now + 0.003);
        amp.gain.exponentialRampToValueAtTime(0.0008, now + p.dur);

        osc.connect(amp);
        amp.connect(ac.destination);
        osc.start(now);
        osc.stop(now + p.dur);
      }

      // 3. Heavy blade clash punch (low-mid metallic thud)
      playTone({ freq: 520 * detune, endFreq: 170, type: 'triangle', duration: 0.065, gain: 0.22 });
    },
    dodgeSuccess() {
      playTone({ freq: 520, endFreq: 220, type: 'sine', duration: 0.14, gain: 0.16 });
    },
    whiff() {
      playTone({ freq: 260, endFreq: 160, type: 'sine', duration: 0.07, gain: 0.07 });
    },
    hit() {
      playTone({ freq: 140, endFreq: 48, type: 'sawtooth', duration: 0.22, gain: 0.24 });
    },
    levelUp() {
      playTone({ freq: 523, endFreq: 659, type: 'triangle', duration: 0.12, gain: 0.16 });
      setTimeout(() => playTone({ freq: 659, endFreq: 1046, type: 'triangle', duration: 0.2, gain: 0.18 }), 110);
    },
  };

  // Game Constants (2.5D Third-Person Perspective)
  const W = canvas.width;
  const H = canvas.height;
  const VP_X = W * 0.5;
  const VP_Y = H * 0.34;
  const FOV = 520;
  const CAM_HEIGHT = 152;

  const PLAYER_BASE_WX = -72;
  const PLAYER_BASE_WZ = 1.02;
  const ENEMY_BASE_WX = 24;
  const ENEMY_BASE_WZ = 2.65;
  const MAX_HP = 5;

  // 16-Bit Pixel-Art Offscreen Sprite Buffer (88x88 crisp integer grid)
  const PX_SIZE = 88;
  const pxCanvas = document.createElement('canvas');
  pxCanvas.width = PX_SIZE;
  pxCanvas.height = PX_SIZE;
  const pxCtx = pxCanvas.getContext('2d', { willReadFrequently: true });
  pxCtx.imageSmoothingEnabled = false;

  // Color parser cache for fast pixel plotting
  const colorCache = {};
  function parseHex(hex) {
    if (colorCache[hex]) return colorCache[hex];
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    colorCache[hex] = rgb;
    return rgb;
  }

  let pxImg = pxCtx.createImageData(PX_SIZE, PX_SIZE);
  let pxBuf = pxImg.data;

  function pxClear() {
    pxBuf.fill(0);
  }

  function pxSet(x, y, hex) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 1 || ix >= PX_SIZE - 1 || iy < 1 || iy >= PX_SIZE - 1) return;
    const [r, g, b] = parseHex(hex);
    const idx = (iy * PX_SIZE + ix) * 4;
    pxBuf[idx] = r;
    pxBuf[idx + 1] = g;
    pxBuf[idx + 2] = b;
    pxBuf[idx + 3] = 255;
  }

  function pxRect(x, y, w, h, hex) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    const x1 = Math.round(x + w);
    const y1 = Math.round(y + h);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        pxSet(px, py, hex);
      }
    }
  }

  function pxEllipse(cx, cy, rx, ry, hex) {
    const x0 = Math.floor(cx - rx);
    const x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry);
    const y1 = Math.ceil(cy + ry);
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const dx = (px - cx) / Math.max(0.5, rx);
        const dy = (py - cy) / Math.max(0.5, ry);
        if (dx * dx + dy * dy <= 1.0) pxSet(px, py, hex);
      }
    }
  }

  function pxLine(x0, y0, x1, y1, radius, hex) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.4));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = x0 + dx * t;
      const cy = y0 + dy * t;
      if (radius <= 0.6) {
        pxSet(cx, cy, hex);
      } else {
        pxEllipse(cx, cy, radius, radius, hex);
      }
    }
  }

  function pxPoly(pts, hex) {
    let minY = PX_SIZE, maxY = 0;
    for (const p of pts) {
      if (p[1] < minY) minY = p[1];
      if (p[1] > maxY) maxY = p[1];
    }
    const yStart = Math.max(1, Math.floor(minY));
    const yEnd = Math.min(PX_SIZE - 2, Math.ceil(maxY));
    for (let y = yStart; y <= yEnd; y++) {
      const nodes = [];
      let j = pts.length - 1;
      for (let i = 0; i < pts.length; i++) {
        const yi = pts[i][1], yj = pts[j][1];
        if ((yi < y && yj >= y) || (yj < y && yi >= y)) {
          nodes.push(pts[i][0] + ((y - yi) / (yj - yi)) * (pts[j][0] - pts[i][0]));
        }
        j = i;
      }
      nodes.sort((a, b) => a - b);
      for (let i = 0; i < nodes.length - 1; i += 2) {
        const x0 = Math.round(nodes[i]);
        const x1 = Math.round(nodes[i + 1]);
        for (let x = x0; x <= x1; x++) pxSet(x, y, hex);
      }
    }
  }

  // Crisp 1px 16-bit dark outline pass around filled sprite silhouette
  function pxOutline(hex = '#090c14') {
    const [r, g, b] = parseHex(hex);
    const alphaCopy = new Uint8Array(PX_SIZE * PX_SIZE);
    for (let i = 0; i < PX_SIZE * PX_SIZE; i++) {
      alphaCopy[i] = pxBuf[i * 4 + 3];
    }
    for (let y = 1; y < PX_SIZE - 1; y++) {
      for (let x = 1; x < PX_SIZE - 1; x++) {
        const i = y * PX_SIZE + x;
        if (alphaCopy[i] === 0) {
          if (
            alphaCopy[i - 1] > 0 ||
            alphaCopy[i + 1] > 0 ||
            alphaCopy[i - PX_SIZE] > 0 ||
            alphaCopy[i + PX_SIZE] > 0
          ) {
            const idx = i * 4;
            pxBuf[idx] = r;
            pxBuf[idx + 1] = g;
            pxBuf[idx + 2] = b;
            pxBuf[idx + 3] = 255;
          }
        }
      }
    }
  }

  function pxCommit() {
    pxCtx.putImageData(pxImg, 0, 0);
  }

  // Smooth articulated joint rig interpolation
  function lerpRig(cur, target, speed) {
    for (const k of Object.keys(target)) {
      cur[k] = cur[k] === undefined ? target[k] : cur[k] + (target[k] - cur[k]) * speed;
    }
  }

  // Exact normalized blend between two poses (for tempo-synced windup animation)
  function mixRig(cur, poseA, poseB, t) {
    const clamped = Math.max(0, Math.min(1, t));
    for (const k of Object.keys(poseB)) {
      const a = poseA[k] !== undefined ? poseA[k] : poseB[k];
      cur[k] = a + (poseB[k] - a) * clamped;
    }
  }

  function easeOutCubic(t) {
    const x = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - x, 3);
  }

  const playerRig = {};
  const enemyRig = {};

  // Game State
  const state = {
    running: false,
    paused: false,
    gameOver: false,
    time: 0,
    hitStop: 0,
    shakeTime: 0,
    shakeIntensity: 0,
    cameraX: 0,
    screenFlashAlpha: 0,
    screenFlashColor: '#ffffff',

    // Settings
    mode: 'thirdperson', // 'thirdperson' (Mode 1) | 'isometric' (Mode 2)
    parryWindow: parseFloat(parryWindowSlider.value), // 0.10 - 0.60s
    practiceMode: chkPracticeMode.checked,

    // Progress
    level: 1,
    levelProgress: 0,
    levelGoal: 5,
    score: 0,
    combo: 0,
    bestCombo: 0,
    hp: MAX_HP,
    totalAttacks: 0,
    successDefenses: 0,

    // Entities (3D world coordinates: wx, wy, wz)
    player: {
      wx: PLAYER_BASE_WX,
      wz: PLAYER_BASE_WZ,
      action: 'idle', // idle | parry | dodge | hit
      actionTimer: 0,
      cooldown: 0,
      parryActiveTimer: 0, // active window (parryWindow seconds)
      dodgeActiveTimer: 0, // active dodge i-frame window
      flashTimer: 0,
      afterimages: [],
    },

    enemy: {
      wx: ENEMY_BASE_WX,
      wz: ENEMY_BASE_WZ,
      phase: 'idle', // idle | windup | telegraph (window open) | strike | recover | stunned
      timer: 1.2,
      attackType: null, // 'white' (parry) | 'red' (dodge)
      windupDuration: 0.28,
      telegraphDuration: 0.25,
      signalFired: false,
      comboQueue: 0, // remaining rapid follow-up attacks
      resolved: false,
      slashAlpha: 0,
    },

    // Feedback & VFX
    particles: [],
    floatingTexts: [],
    bannerText: '',
    bannerTimer: 0,
    lastTimingText: '',
  };

  // Difficulty curve: higher level = higher attack frequency & more combos
  function getLevelConfig(lvl) {
    const clamped = Math.max(1, lvl);
    // Attack interval decreases smoothly with level
    const minIdle = Math.max(0.28, 1.35 - (clamped - 1) * 0.12);
    const maxIdle = Math.max(0.45, 2.05 - (clamped - 1) * 0.16);
    // Wind-up gets slightly brisker but always leaves room for parryWindow
    const telegraph = Math.max(0.44, 0.72 - (clamped - 1) * 0.025);
    // Chance of rapid multi-hit flurry increases with level
    const flurryChance = Math.min(0.68, Math.max(0, (clamped - 1) * 0.11));
    const maxFlurry = clamped >= 6 ? 3 : clamped >= 3 ? 2 : 1;
    const flurryGap = Math.max(0.26, 0.52 - (clamped - 1) * 0.025);

    return { minIdle, maxIdle, telegraph, flurryChance, maxFlurry, flurryGap };
  }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function updateHUD() {
    hudLevel.textContent = state.level;
    hudCombo.textContent = state.combo;
    hudScore.textContent = state.score;
    hudTopScore.textContent = scoreRecord.topScore;
    hudLastScore.textContent = scoreRecord.lastScore;
    if (state.practiceMode) {
      hudHp.textContent = '∞';
      hudHp.style.color = '#38bdf8';
    } else {
      hudHp.textContent = state.hp > 8
        ? `♥ ×${state.hp}`
        : '♥'.repeat(Math.max(0, state.hp)) + '♡'.repeat(Math.max(0, MAX_HP - state.hp));
      hudHp.style.color = '#ff3b4e';
    }
  }

  function addFloatingText(text, x, y, color = '#ffffff', size = 22) {
    state.floatingTexts.push({
      text,
      x,
      y,
      vy: -55,
      color,
      size,
      life: 0.9,
      maxLife: 0.9,
    });
  }

  function spawnParticles(x, y, color, count = 16, speed = 260) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = randRange(speed * 0.35, speed);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 40,
        size: randRange(2.5, 6),
        color,
        life: randRange(0.25, 0.55),
        maxLife: 0.55,
      });
    }
  }

  function triggerShake(intensity = 8, duration = 0.18) {
    state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
    state.shakeTime = Math.max(state.shakeTime, duration);
  }

  function resetGame(autoStart = true) {
    // Record previous run's score as lastScore if the player already played
    if (state.totalAttacks > 0 && !state.gameOver) {
      scoreRecord.lastScore = state.score;
      if (state.score > scoreRecord.topScore) {
        scoreRecord.topScore = state.score;
      }
      saveScoreRecord();
    }

    state.running = autoStart;
    state.paused = false;
    state.gameOver = false;
    state.hitStop = 0;
    state.shakeTime = 0;
    state.cameraX = 0;
    state.screenFlashAlpha = 0;
    state.level = 1;
    state.levelProgress = 0;
    state.levelGoal = 5;
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.hp = MAX_HP;
    state.totalAttacks = 0;
    state.successDefenses = 0;
    state.particles = [];
    state.floatingTexts = [];
    state.bannerText = autoStart ? 'LEVEL 1 - READY!' : '';
    state.bannerTimer = autoStart ? 1.1 : 0;
    state.lastTimingText = '';

    Object.assign(state.player, {
      wx: PLAYER_BASE_WX,
      wz: PLAYER_BASE_WZ,
      action: 'idle',
      actionTimer: 0,
      cooldown: 0,
      parryActiveTimer: 0,
      dodgeActiveTimer: 0,
      flashTimer: 0,
      afterimages: [],
    });

    Object.assign(state.enemy, {
      wx: ENEMY_BASE_WX,
      wz: ENEMY_BASE_WZ,
      phase: 'idle',
      timer: 1.1,
      attackType: null,
      windupDuration: state.parryWindow * 1.15,
      telegraphDuration: state.parryWindow,
      signalFired: false,
      comboQueue: 0,
      resolved: false,
      slashAlpha: 0,
    });

    btnPause.textContent = 'Pause';
    overlay.classList.toggle('hidden', autoStart);
    updateHUD();
  }

  function endGame() {
    state.running = false;
    state.gameOver = true;
    const prevLastScore = scoreRecord.lastScore;
    if (state.score > scoreRecord.topScore) {
      scoreRecord.topScore = state.score;
    }
    scoreRecord.lastScore = state.score;
    saveScoreRecord();
    updateHUD();

    const acc = state.totalAttacks > 0
      ? Math.round((state.successDefenses / state.totalAttacks) * 100)
      : 0;

    overlayTitle.textContent = 'TRAINING COMPLETE';
    overlayDesc.innerHTML = 'Your reflexes and timing are getting sharper! Adjust the <strong>Parry Window</strong> or play again to beat your record.';
    sumLevel.textContent = state.level;
    sumScore.textContent = state.score;
    sumTopScore.textContent = scoreRecord.topScore;
    sumLastScore.textContent = prevLastScore;
    sumBestCombo.textContent = state.bestCombo;
    sumAccuracy.textContent = `${acc}%`;
    summaryStats.classList.remove('hidden');
    btnStart.textContent = 'PLAY AGAIN';
    overlay.classList.remove('hidden');
  }

  function scheduleNextAttack(isFlurryFollowUp = false) {
    const cfg = getLevelConfig(state.level);
    const e = state.enemy;
    e.phase = 'idle';
    e.attackType = null;
    e.resolved = false;
    e.timer = isFlurryFollowUp ? cfg.flurryGap : randRange(cfg.minIdle, cfg.maxIdle);
  }

  function startEnemyAttack() {
    const cfg = getLevelConfig(state.level);
    const e = state.enemy;
    // Phase 1: Wind-up to peak of attack.
    // Duration scales directly with parryWindow: longer window = slower, longer rise to peak!
    e.phase = 'windup';
    e.windupDuration = state.parryWindow * 1.15;
    e.telegraphDuration = state.parryWindow;
    e.timer = e.windupDuration;
    e.resolved = false;
    e.signalFired = false;

    // 55% white (parry), 45% red (dodge)
    e.attackType = Math.random() < 0.55 ? 'white' : 'red';

    // Decide if this starts a rapid combo sequence at higher levels
    if (e.comboQueue === 0 && Math.random() < cfg.flurryChance) {
      e.comboQueue = Math.floor(randRange(1, cfg.maxFlurry + 0.99));
    }
  }

  function registerSuccess(type, timingMs = null) {
    state.totalAttacks += 1;
    state.successDefenses += 1;
    state.combo += 1;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;

    const bonus = Math.round((100 + state.combo * 15) * (0.45 / Math.max(0.1, state.parryWindow)));
    state.score += bonus;
    if (state.score > scoreRecord.topScore) {
      scoreRecord.topScore = state.score;
      saveScoreRecord();
    }

    if (type === 'parry') {
      sfx.parrySuccess();
      state.hitStop = 0.075;
      triggerShake(10, 0.16);
      state.screenFlashColor = '#ffffff';
      state.screenFlashAlpha = 0.24;
      const clashPos = state.mode === 'isometric'
        ? isoProject(-25, 68, 45)
        : project(state.player.wx + 42, 92, state.player.wz + 0.12);
      spawnParticles(clashPos.x, clashPos.y, '#ffffff', 26, 380);
      spawnParticles(clashPos.x, clashPos.y, '#fbbf24', 16, 290);
      const msLabel = timingMs !== null ? ` (${Math.round(timingMs)}ms)` : '';
      addFloatingText(`PARRY!${msLabel}`, clashPos.x, clashPos.y - 55, '#f8fbff', 26);
      state.lastTimingText = `Parry success! Timing: ${Math.round(timingMs || 0)} ms before impact`;

      // Enemy recoils backward on parry
      state.enemy.phase = 'stunned';
      state.enemy.timer = state.enemy.comboQueue > 0 ? 0.24 : 0.45;
    } else {
      sfx.dodgeSuccess();
      triggerShake(5, 0.1);
      const dodgePos = state.mode === 'isometric'
        ? isoProject(-90, 58, 115)
        : project(state.player.wx, 75, state.player.wz);
      spawnParticles(dodgePos.x, dodgePos.y, '#38bdf8', 18, 260);
      addFloatingText('DODGE!', dodgePos.x, dodgePos.y - 60, '#38bdf8', 26);
      state.lastTimingText = 'Perfect dodge!';
    }

    // Level progression
    state.levelProgress += 1;
    if (state.levelProgress >= state.levelGoal) {
      state.level += 1;
      state.levelProgress = 0;
      state.levelGoal = Math.min(12, 5 + Math.floor(state.level * 1.2));
      state.hp += 1;
      state.bannerText = `LEVEL ${state.level} (+1 HP) - FASTER ATTACKS!`;
      state.bannerTimer = 1.6;
      addFloatingText('+1 ♥', W / 2, 118, '#34d399', 24);
      sfx.levelUp();
      spawnParticles(W / 2, 120, '#fbbf24', 24, 280);
    }

    updateHUD();
  }

  function registerDamage(reasonText) {
    state.totalAttacks += 1;
    state.combo = 0;
    sfx.hit();
    state.hitStop = 0.08;
    triggerShake(14, 0.24);
    state.screenFlashColor = '#ff2a40';
    state.screenFlashAlpha = 0.32;

    const p = state.player;
    p.action = 'hit';
    p.actionTimer = 0.34;
    p.flashTimer = 0.34;
    p.parryActiveTimer = 0;
    p.dodgeActiveTimer = 0;

    const hitPos = state.mode === 'isometric'
      ? isoProject(-75, 62, 95)
      : project(p.wx, 85, p.wz);
    spawnParticles(hitPos.x, hitPos.y, '#ff3b4e', 24, 320);
    addFloatingText(reasonText, hitPos.x, hitPos.y - 65, '#ff3b4e', 23);
    state.lastTimingText = reasonText;

    if (!state.practiceMode) {
      state.hp = Math.max(0, state.hp - 1);
      if (state.hp <= 0) {
        updateHUD();
        setTimeout(() => {
          if (state.hp <= 0 && !state.gameOver) endGame();
        }, 320);
        return;
      }
    }
    updateHUD();
  }

  // Player Inputs (Only 2 buttons: Dodge & Parry)
  function triggerDodge() {
    if (!state.running || state.paused || state.gameOver) return;
    const p = state.player;
    if (p.cooldown > 0 || p.action === 'hit') return;

    p.action = 'dodge';
    p.actionTimer = Math.max(0.30, state.parryWindow);
    p.dodgeActiveTimer = Math.max(0.30, state.parryWindow); // Covers full window when dodging on red flash
    p.parryActiveTimer = 0;
    p.cooldown = Math.max(0.32, state.parryWindow + 0.08);

    // Create 2.5D dash afterimages
    p.afterimages = [
      { wx: PLAYER_BASE_WX, wz: PLAYER_BASE_WZ, alpha: 0.52 },
      { wx: PLAYER_BASE_WX - 48, wz: PLAYER_BASE_WZ + 0.04, alpha: 0.32 },
    ];

    flashButton(btnDodge);
    sfx.whiff();

    // If enemy is currently striking a red attack, resolve immediately!
    if (state.enemy.phase === 'strike' && !state.enemy.resolved) {
      resolveStrike();
    }
  }

  function triggerParry() {
    if (!state.running || state.paused || state.gameOver) return;
    const p = state.player;
    if (p.cooldown > 0 || p.action === 'hit') return;

    p.action = 'parry';
    p.actionTimer = Math.max(0.22, state.parryWindow);
    p.parryActiveTimer = state.parryWindow; // Exact user-configured 0.1s - 0.4s window
    p.dodgeActiveTimer = 0;
    p.cooldown = Math.max(0.32, state.parryWindow + 0.12);

    flashButton(btnParry);
    sfx.whiff();

    // If enemy is currently at the strike impact, resolve immediately!
    if (state.enemy.phase === 'strike' && !state.enemy.resolved) {
      resolveStrike();
    }
  }

  function flashButton(el) {
    el.classList.add('active');
    setTimeout(() => el.classList.remove('active'), 140);
  }

  function resolveStrike() {
    const e = state.enemy;
    const p = state.player;
    if (e.resolved) return;

    if (e.attackType === 'white') {
      // Must be parried!
      if (p.parryActiveTimer > 0) {
        e.resolved = true;
        const elapsedMs = (state.parryWindow - p.parryActiveTimer) * 1000;
        p.parryActiveTimer = 0;
        p.cooldown = 0.12; // Reset cooldown fast so player can parry combos!
        registerSuccess('parry', elapsedMs);
      } else if (p.dodgeActiveTimer > 0) {
        e.resolved = true;
        registerDamage(state.mode === 'isometric' ? 'HIGH CLEAVE = PARRY!' : 'WHITE = PARRY!');
      } else {
        e.resolved = true;
        registerDamage('HIT! (PARRY)');
      }
    } else if (e.attackType === 'red') {
      // Must be dodged!
      if (p.dodgeActiveTimer > 0) {
        e.resolved = true;
        p.cooldown = 0.14; // Quick recovery for combos
        registerSuccess('dodge');
      } else if (p.parryActiveTimer > 0) {
        e.resolved = true;
        registerDamage(state.mode === 'isometric' ? 'LOW THRUST = DODGE!' : 'RED = DODGE!');
      } else {
        e.resolved = true;
        registerDamage('HIT! (DODGE)');
      }
    }
  }

  // Update Loop
  function update(dt) {
    state.time += dt;

    if (state.bannerTimer > 0) {
      state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    }

    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
      if (state.shakeTime === 0) state.shakeIntensity = 0;
    }

    if (state.screenFlashAlpha > 0) {
      state.screenFlashAlpha = Math.max(0, state.screenFlashAlpha - dt * 1.9);
    }

    // Update particles & floating text even during hit-stop for visual smoothness
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 520 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    if (!state.running || state.paused || state.gameOver) return;

    if (state.hitStop > 0) {
      state.hitStop = Math.max(0, state.hitStop - dt);
      return;
    }

    // Update Player
    const p = state.player;
    if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - dt);
    if (p.parryActiveTimer > 0) p.parryActiveTimer = Math.max(0, p.parryActiveTimer - dt);
    if (p.dodgeActiveTimer > 0) p.dodgeActiveTimer = Math.max(0, p.dodgeActiveTimer - dt);
    if (p.flashTimer > 0) p.flashTimer = Math.max(0, p.flashTimer - dt);

    if (p.actionTimer > 0) {
      p.actionTimer -= dt;
      if (p.actionTimer <= 0) {
        p.action = 'idle';
        p.actionTimer = 0;
      }
    }

    // Player 2.5D position & smooth third-person camera follow
    const targetPlayerWx = p.action === 'dodge'
      ? PLAYER_BASE_WX - 115
      : p.action === 'parry'
        ? PLAYER_BASE_WX + 24
        : PLAYER_BASE_WX;
    const targetPlayerWz = p.action === 'hit'
      ? PLAYER_BASE_WZ - 0.14
      : p.action === 'parry'
        ? PLAYER_BASE_WZ + 0.06
        : PLAYER_BASE_WZ;

    p.wx += (targetPlayerWx - p.wx) * Math.min(1, dt * 18);
    p.wz += (targetPlayerWz - p.wz) * Math.min(1, dt * 16);

    const targetCamX = (p.wx - PLAYER_BASE_WX) * 0.28;
    state.cameraX += (targetCamX - state.cameraX) * Math.min(1, dt * 10);

    // Fade dodge afterimages
    for (let i = p.afterimages.length - 1; i >= 0; i--) {
      p.afterimages[i].alpha -= dt * 1.9;
      if (p.afterimages[i].alpha <= 0) p.afterimages.splice(i, 1);
    }

    // Update Enemy (depth movement along Z toward player!)
    const e = state.enemy;
    if (e.slashAlpha > 0) e.slashAlpha = Math.max(0, e.slashAlpha - dt * 4.2);

    e.timer -= dt;
    if (e.phase === 'idle') {
      e.wx += (ENEMY_BASE_WX - e.wx) * Math.min(1, dt * 9);
      e.wz += (ENEMY_BASE_WZ - e.wz) * Math.min(1, dt * 8);
      if (e.timer <= 0) {
        startEnemyAttack();
      }
    } else if (e.phase === 'windup') {
      // Enemy smoothly moves into peak attack pose; parry/dodge window is NOT open yet
      const windupT = 1 - Math.max(0, e.timer / Math.max(0.01, e.windupDuration));
      e.wx += (ENEMY_BASE_WX - e.wx) * Math.min(1, dt * 10);
      e.wz += ((ENEMY_BASE_WZ + 0.14 * windupT) - e.wz) * Math.min(1, dt * 12);
      if (e.timer <= 0) {
        // Enemy hand/blade has reached the PEAK -> Parry/Dodge window OPENS now!
        e.phase = 'telegraph';
        e.telegraphDuration = state.parryWindow;
        e.timer = state.parryWindow;
        e.signalFired = true;
        if (state.mode === 'thirdperson') {
          if (e.attackType === 'white') {
            sfx.signalWhite();
          } else {
            sfx.signalRed();
          }
        }
      }
    } else if (e.phase === 'telegraph') {
      // At peak of attack: parry/dodge window is actively OPEN for state.parryWindow seconds
      e.wx += (ENEMY_BASE_WX - e.wx) * Math.min(1, dt * 12);
      e.wz += ((ENEMY_BASE_WZ + 0.14) - e.wz) * Math.min(1, dt * 12);
      if (e.timer <= 0) {
        e.phase = 'strike';
        e.timer = 0.09; // Brief impact frame
        e.slashAlpha = 1;
        resolveStrike();
      }
    } else if (e.phase === 'strike') {
      // Dramatic third-person lunge straight forward toward player!
      e.wx += ((PLAYER_BASE_WX + 52) - e.wx) * Math.min(1, dt * 26);
      e.wz += ((PLAYER_BASE_WZ + 0.34) - e.wz) * Math.min(1, dt * 26);
      if (!e.resolved) resolveStrike();
      if (e.timer <= 0) {
        e.phase = 'recover';
        e.timer = e.comboQueue > 0 ? 0.16 : 0.38;
      }
    } else if (e.phase === 'recover' || e.phase === 'stunned') {
      const targetWz = e.phase === 'stunned' ? ENEMY_BASE_WZ + 0.45 : ENEMY_BASE_WZ;
      e.wx += (ENEMY_BASE_WX - e.wx) * Math.min(1, dt * 9);
      e.wz += (targetWz - e.wz) * Math.min(1, dt * 9);
      if (e.timer <= 0) {
        if (e.comboQueue > 0) {
          e.comboQueue -= 1;
          scheduleNextAttack(true);
        } else {
          scheduleNextAttack(false);
        }
      }
    }
  }

  // 2.5D Perspective Projection Helper (Mode 1: Third-Person)
  function project(wx, wy, wz) {
    const z = Math.max(0.25, wz);
    const scale = FOV / (z * 320);
    return {
      x: VP_X + (wx - state.cameraX) * scale,
      y: VP_Y + (CAM_HEIGHT - wy) * scale,
      scale,
    };
  }

  // 2.5D Isometric Projection Helper (Mode 2: Isometric)
  function isoProject(ix, iy, iz) {
    return {
      x: W * 0.5 + (ix - iz) * 0.86,
      y: H * 0.56 + (ix + iz) * 0.43 - iy,
      scale: 0.94,
    };
  }

  function drawBackgroundIsometric() {
    // Deep ambient dojo backdrop
    const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.48, 40, W * 0.5, H * 0.52, W * 0.65);
    bgGrad.addColorStop(0, '#1a2336');
    bgGrad.addColorStop(0.65, '#111623');
    bgGrad.addColorStop(1, '#090c14');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const half = 205;
    const thickness = 22;
    const cTop = isoProject(-half, 0, -half);
    const cRight = isoProject(half, 0, -half);
    const cBot = isoProject(half, 0, half);
    const cLeft = isoProject(-half, 0, half);

    // Platform drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.moveTo(cTop.x, cTop.y + thickness + 12);
    ctx.lineTo(cRight.x + 12, cRight.y + thickness + 12);
    ctx.lineTo(cBot.x, cBot.y + thickness + 16);
    ctx.lineTo(cLeft.x - 12, cLeft.y + thickness + 12);
    ctx.closePath();
    ctx.fill();

    // Raised wooden platform front-left side wall
    ctx.fillStyle = '#1b1615';
    ctx.beginPath();
    ctx.moveTo(cLeft.x, cLeft.y);
    ctx.lineTo(cBot.x, cBot.y);
    ctx.lineTo(cBot.x, cBot.y + thickness);
    ctx.lineTo(cLeft.x, cLeft.y + thickness);
    ctx.closePath();
    ctx.fill();

    // Raised wooden platform front-right side wall
    ctx.fillStyle = '#120f0e';
    ctx.beginPath();
    ctx.moveTo(cBot.x, cBot.y);
    ctx.lineTo(cRight.x, cRight.y);
    ctx.lineTo(cRight.x, cRight.y + thickness);
    ctx.lineTo(cBot.x, cBot.y + thickness);
    ctx.closePath();
    ctx.fill();

    // Main isometric wooden dojo floor surface
    const floorGrad = ctx.createLinearGradient(cTop.x, cTop.y, cBot.x, cBot.y);
    floorGrad.addColorStop(0, '#222b3e');
    floorGrad.addColorStop(0.5, '#1d2536');
    floorGrad.addColorStop(1, '#171e2d');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.moveTo(cTop.x, cTop.y);
    ctx.lineTo(cRight.x, cRight.y);
    ctx.lineTo(cBot.x, cBot.y);
    ctx.lineTo(cLeft.x, cLeft.y);
    ctx.closePath();
    ctx.fill();

    // Inner Tatami sparring mat
    const mat = 152;
    const mTop = isoProject(-mat, 0, -mat);
    const mRight = isoProject(mat, 0, -mat);
    const mBot = isoProject(mat, 0, mat);
    const mLeft = isoProject(-mat, 0, mat);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.055)';
    ctx.beginPath();
    ctx.moveTo(mTop.x, mTop.y);
    ctx.lineTo(mRight.x, mRight.y);
    ctx.lineTo(mBot.x, mBot.y);
    ctx.lineTo(mLeft.x, mLeft.y);
    ctx.closePath();
    ctx.fill();

    // Crisp isometric tatami tile grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1.5;
    const step = 68.3;
    for (let v = -half; v <= half + 1; v += step) {
      const a1 = isoProject(v, 0, -half);
      const a2 = isoProject(v, 0, half);
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(a2.x, a2.y);
      ctx.stroke();

      const b1 = isoProject(-half, 0, v);
      const b2 = isoProject(half, 0, v);
      ctx.beginPath();
      ctx.moveTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.stroke();
    }

    // Center duel line & dojo circle on isometric floor
    ctx.strokeStyle = 'rgba(248, 251, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.56, 78, 39, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Outer wooden border trim
    ctx.strokeStyle = '#3b4a66';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cTop.x, cTop.y);
    ctx.lineTo(cRight.x, cRight.y);
    ctx.lineTo(cBot.x, cBot.y);
    ctx.lineTo(cLeft.x, cLeft.y);
    ctx.closePath();
    ctx.stroke();

    // Back corner lanterns (top, left, right) for warm samurai dojo atmosphere
    const lanternCoords = [
      [-half + 14, -half + 14],
      [half - 14, -half + 14],
      [-half + 14, half - 14],
    ];
    for (const [lx, lz] of lanternCoords) {
      const base = isoProject(lx, 0, lz);
      const top = isoProject(lx, 54, lz);
      // Wooden post
      ctx.fillStyle = '#0f1420';
      ctx.fillRect(base.x - 4, top.y, 8, base.y - top.y);
      // Warm glow
      const glow = ctx.createRadialGradient(top.x, top.y, 2, top.x, top.y, 38);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.42)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(top.x, top.y, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(top.x - 5, top.y - 7, 10, 13);
    }
  }

  // Rendering Helpers (2.5D Third-Person Dojo Corridor)
  function drawBackground() {
    const hallHalfW = 330;
    const hallH = 310;
    const nearZ = 0.55;
    const farZ = 5.4;

    const flFar = project(-hallHalfW, 0, farZ);
    const frFar = project(hallHalfW, 0, farZ);
    const clFar = project(-hallHalfW, hallH, farZ);
    const crFar = project(hallHalfW, hallH, farZ);

    const flNear = project(-hallHalfW, 0, nearZ);
    const frNear = project(hallHalfW, 0, nearZ);
    const clNear = project(-hallHalfW, hallH, nearZ);
    const crNear = project(hallHalfW, hallH, nearZ);

    // Ceiling
    const ceilGrad = ctx.createLinearGradient(0, 0, 0, clFar.y);
    ceilGrad.addColorStop(0, '#0a0d14');
    ceilGrad.addColorStop(1, '#141b2b');
    ctx.fillStyle = ceilGrad;
    ctx.fillRect(0, 0, W, H);

    // Left wall (receding)
    const leftGrad = ctx.createLinearGradient(0, 0, flFar.x, 0);
    leftGrad.addColorStop(0, '#131927');
    leftGrad.addColorStop(1, '#1b2436');
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.moveTo(clNear.x, clNear.y);
    ctx.lineTo(clFar.x, clFar.y);
    ctx.lineTo(flFar.x, flFar.y);
    ctx.lineTo(flNear.x, flNear.y);
    ctx.closePath();
    ctx.fill();

    // Right wall (receding)
    const rightGrad = ctx.createLinearGradient(W, 0, frFar.x, 0);
    rightGrad.addColorStop(0, '#131927');
    rightGrad.addColorStop(1, '#1b2436');
    ctx.fillStyle = rightGrad;
    ctx.beginPath();
    ctx.moveTo(crNear.x, crNear.y);
    ctx.lineTo(crFar.x, crFar.y);
    ctx.lineTo(frFar.x, frFar.y);
    ctx.lineTo(frNear.x, frNear.y);
    ctx.closePath();
    ctx.fill();

    // Back Dojo Wall
    ctx.fillStyle = '#182033';
    ctx.fillRect(clFar.x, clFar.y, crFar.x - clFar.x, flFar.y - clFar.y);

    // Back Shoji Doorway + Glowing Moon Emblem
    const doorL = project(-135, 0, farZ);
    const doorR = project(135, 0, farZ);
    const doorT = project(0, 215, farZ);
    ctx.fillStyle = '#202b42';
    ctx.fillRect(doorL.x, doorT.y, doorR.x - doorL.x, doorL.y - doorT.y);

    // Moon emblem inside back shoji
    const moonC = project(0, 130, farZ);
    ctx.fillStyle = 'rgba(248, 251, 255, 0.08)';
    ctx.beginPath();
    ctx.arc(moonC.x, moonC.y, 44 * moonC.scale * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Shoji lattice lines on back door
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 5; i++) {
      const lx = doorL.x + ((doorR.x - doorL.x) * i) / 6;
      ctx.beginPath();
      ctx.moveTo(lx, doorT.y);
      ctx.lineTo(lx, doorL.y);
      ctx.stroke();
    }
    for (let j = 1; j <= 3; j++) {
      const ly = doorT.y + ((doorL.y - doorT.y) * j) / 4;
      ctx.beginPath();
      ctx.moveTo(doorL.x, ly);
      ctx.lineTo(doorR.x, ly);
      ctx.stroke();
    }

    // Receding Wooden Dojo Floor
    const floorGrad = ctx.createLinearGradient(0, flFar.y, 0, H);
    floorGrad.addColorStop(0, '#141a26');
    floorGrad.addColorStop(0.5, '#1e2638');
    floorGrad.addColorStop(1, '#111622');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.moveTo(flFar.x, flFar.y);
    ctx.lineTo(frFar.x, frFar.y);
    ctx.lineTo(frNear.x, frNear.y);
    ctx.lineTo(flNear.x, flNear.y);
    ctx.closePath();
    ctx.fill();

    // Center Tatami Mat Runner
    const matL_f = project(-165, 0, farZ);
    const matR_f = project(165, 0, farZ);
    const matL_n = project(-165, 0, nearZ);
    const matR_n = project(165, 0, nearZ);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.045)';
    ctx.beginPath();
    ctx.moveTo(matL_f.x, matL_f.y);
    ctx.lineTo(matR_f.x, matR_f.y);
    ctx.lineTo(matR_n.x, matR_n.y);
    ctx.lineTo(matL_n.x, matL_n.y);
    ctx.closePath();
    ctx.fill();

    // Floor perspective plank lines (Z-axis)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1.5;
    for (let wx = -hallHalfW; wx <= hallHalfW; wx += 82.5) {
      const pFar = project(wx, 0, farZ);
      const pNear = project(wx, 0, nearZ);
      ctx.beginPath();
      ctx.moveTo(pFar.x, pFar.y);
      ctx.lineTo(pNear.x, pNear.y);
      ctx.stroke();
    }

    // Horizontal floor depth lines (gives strong third-person depth feel)
    for (let z = 1.0; z <= farZ; z += 0.55) {
      const pL = project(-hallHalfW, 0, z);
      const pR = project(hallHalfW, 0, z);
      ctx.strokeStyle = `rgba(148, 163, 184, ${Math.max(0.05, 0.18 - z * 0.025)})`;
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pR.x, pR.y);
      ctx.stroke();
    }

    // Receding Side Pillars & Warm Hanging Lanterns (far to near)
    const pillarZs = [4.9, 3.6, 2.45, 1.45];
    for (const pz of pillarZs) {
      for (const side of [-1, 1]) {
        const px = side * (hallHalfW - 8);
        const bot = project(px, 0, pz);
        const top = project(px, hallH, pz);
        const pw = Math.max(4, 24 * bot.scale);

        // Wooden Pillar
        ctx.fillStyle = '#0f1420';
        ctx.fillRect(bot.x - pw / 2, top.y, pw, bot.y - top.y);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fillRect(bot.x - pw / 2, top.y, pw * 0.25, bot.y - top.y);

        // Hanging warm lantern
        const lant = project(side * (hallHalfW - 42), 215, pz);
        const lr = Math.max(3, 10 * lant.scale);
        const lGlow = ctx.createRadialGradient(lant.x, lant.y, 1, lant.x, lant.y, lr * 4.2);
        lGlow.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
        lGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = lGlow;
        ctx.beginPath();
        ctx.arc(lant.x, lant.y, lr * 4.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.ellipse(lant.x, lant.y, lr * 0.75, lr * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 16-Bit Articulated Samurai Pose Presets (in 88x88 pixel grid, feet around y = 80, center x = 44)
  const PLAYER_POSES = {
    idle: {
      hipX: 44, hipY: 54, torsoX: 44, torsoY: 36, headX: 45, headY: 22,
      lFootX: 34, lFootY: 80, lKneeX: 36, lKneeY: 67,
      rFootX: 54, rFootY: 80, rKneeX: 52, rKneeY: 67,
      lShX: 34, lShY: 34, lElbX: 29, lElbY: 44, lHandX: 33, lHandY: 51,
      rShX: 54, rShY: 34, rElbX: 59, rElbY: 43, rHandX: 60, rHandY: 50,
      bladeTipX: 80, bladeTipY: 62,
      haoriFlare: 0,
    },
    parry: {
      hipX: 44, hipY: 56, torsoX: 47, torsoY: 37, headX: 48, headY: 24,
      lFootX: 28, lFootY: 80, lKneeX: 33, lKneeY: 67,
      rFootX: 60, rFootY: 80, rKneeX: 56, rKneeY: 67,
      lShX: 37, lShY: 35, lElbX: 43, lElbY: 28, lHandX: 52, lHandY: 25,
      rShX: 56, rShY: 34, rElbX: 62, rElbY: 29, rHandX: 57, rHandY: 24,
      bladeTipX: 81, bladeTipY: 44,
      haoriFlare: 6,
    },
    dodge: {
      hipX: 39, hipY: 59, torsoX: 34, torsoY: 42, headX: 31, headY: 29,
      lFootX: 24, lFootY: 80, lKneeX: 25, lKneeY: 68,
      rFootX: 64, rFootY: 80, rKneeX: 53, rKneeY: 68,
      lShX: 26, lShY: 41, lElbX: 23, lElbY: 50, lHandX: 30, lHandY: 54,
      rShX: 44, rShY: 39, rElbX: 54, rElbY: 45, rHandX: 61, rHandY: 48,
      bladeTipX: 82, bladeTipY: 55,
      haoriFlare: 12,
    },
    hit: {
      hipX: 44, hipY: 56, torsoX: 40, torsoY: 39, headX: 37, headY: 26,
      lFootX: 33, lFootY: 80, lKneeX: 35, lKneeY: 67,
      rFootX: 55, rFootY: 80, rKneeX: 53, rKneeY: 67,
      lShX: 31, lShY: 38, lElbX: 23, lElbY: 44, lHandX: 19, lHandY: 50,
      rShX: 50, rShY: 37, rElbX: 60, rElbY: 44, rHandX: 66, rHandY: 49,
      bladeTipX: 82, bladeTipY: 66,
      haoriFlare: -4,
    },
  };

  const ENEMY_POSES = {
    idle: {
      hipX: 44, hipY: 53, torsoX: 44, torsoY: 35, headX: 44, headY: 22,
      lFootX: 33, lFootY: 80, lKneeX: 35, lKneeY: 66,
      rFootX: 55, rFootY: 80, rKneeX: 53, rKneeY: 66,
      lShX: 33, lShY: 34, lElbX: 29, lElbY: 44, lHandX: 41, lHandY: 46,
      rShX: 55, rShY: 34, rElbX: 58, rElbY: 43, rHandX: 46, rHandY: 43,
      bladeTipX: 68, bladeTipY: 16,
      haoriFlare: 4,
    },
    telegraph: {
      hipX: 44, hipY: 55, torsoX: 45, torsoY: 36, headX: 44, headY: 23,
      lFootX: 29, lFootY: 80, lKneeX: 33, lKneeY: 67,
      rFootX: 59, rFootY: 80, rKneeX: 55, rKneeY: 67,
      lShX: 34, lShY: 35, lElbX: 45, lElbY: 24, lHandX: 55, lHandY: 15,
      rShX: 56, rShY: 34, rElbX: 64, rElbY: 24, rHandX: 60, rHandY: 17,
      bladeTipX: 24, bladeTipY: 8,
      haoriFlare: 8,
    },
    strike: {
      hipX: 43, hipY: 58, torsoX: 42, torsoY: 40, headX: 42, headY: 27,
      lFootX: 26, lFootY: 80, lKneeX: 31, lKneeY: 68,
      rFootX: 62, rFootY: 80, rKneeX: 57, rKneeY: 68,
      lShX: 31, lShY: 39, lElbX: 38, lElbY: 47, lHandX: 51, lHandY: 42,
      rShX: 54, rShY: 38, rElbX: 62, rElbY: 35, rHandX: 56, rHandY: 38,
      bladeTipX: 16, bladeTipY: 66,
      haoriFlare: 14,
    },
    stunned: {
      hipX: 44, hipY: 54, torsoX: 46, torsoY: 35, headX: 48, headY: 22,
      lFootX: 33, lFootY: 80, lKneeX: 35, lKneeY: 66,
      rFootX: 55, rFootY: 80, rKneeX: 53, rKneeY: 66,
      lShX: 35, lShY: 34, lElbX: 23, lElbY: 32, lHandX: 17, lHandY: 38,
      rShX: 57, rShY: 33, rElbX: 67, rElbY: 30, rHandX: 72, rHandY: 36,
      bladeTipX: 83, bladeTipY: 18,
      haoriFlare: 6,
    },
    // Mode 2 (Isometric) — 2 clearly distinct readable attack animations!
    // 1) PARRY ATTACK (No light signal): HIGH OVERHEAD CLEAVE (katana raised straight above hat!)
    iso_parry_windup: {
      hipX: 45, hipY: 53, torsoX: 46, torsoY: 34, headX: 46, headY: 22,
      lFootX: 31, lFootY: 80, lKneeX: 35, lKneeY: 66,
      rFootX: 59, rFootY: 80, rKneeX: 55, rKneeY: 66,
      lShX: 35, lShY: 33, lElbX: 38, lElbY: 20, lHandX: 46, lHandY: 13,
      rShX: 57, rShY: 32, rElbX: 60, rElbY: 19, rHandX: 51, rHandY: 14,
      bladeTipX: 58, bladeTipY: 2,
      haoriFlare: 5,
    },
    iso_parry_strike: {
      hipX: 41, hipY: 57, torsoX: 38, torsoY: 39, headX: 38, headY: 26,
      lFootX: 25, lFootY: 80, lKneeX: 30, lKneeY: 68,
      rFootX: 61, rFootY: 80, rKneeX: 56, rKneeY: 68,
      lShX: 28, lShY: 38, lElbX: 26, lElbY: 49, lHandX: 30, lHandY: 56,
      rShX: 49, rShY: 37, rElbX: 42, rElbY: 48, rHandX: 34, rHandY: 54,
      bladeTipX: 7, bladeTipY: 73,
      haoriFlare: 14,
    },
    // 2) DODGE ATTACK (With Red light signal): LOW CROUCHED HORIZONTAL THRUST!
    iso_dodge_windup: {
      hipX: 48, hipY: 62, torsoX: 50, torsoY: 46, headX: 48, headY: 34,
      lFootX: 28, lFootY: 80, lKneeX: 33, lKneeY: 70,
      rFootX: 66, rFootY: 80, rKneeX: 62, rKneeY: 70,
      lShX: 39, lShY: 45, lElbX: 46, lElbY: 54, lHandX: 58, lHandY: 54,
      rShX: 60, rShY: 45, rElbX: 68, rElbY: 53, rHandX: 64, rHandY: 53,
      bladeTipX: 84, bladeTipY: 49,
      haoriFlare: 12,
    },
    iso_dodge_strike: {
      hipX: 38, hipY: 61, torsoX: 33, torsoY: 46, headX: 32, headY: 34,
      lFootX: 20, lFootY: 80, lKneeX: 24, lKneeY: 70,
      rFootX: 66, rFootY: 80, rKneeX: 56, rKneeY: 70,
      lShX: 25, lShY: 45, lElbX: 22, lElbY: 52, lHandX: 25, lHandY: 50,
      rShX: 44, rShY: 44, rElbX: 34, rElbY: 50, rHandX: 28, rHandY: 50,
      bladeTipX: 3, bladeTipY: 49,
      haoriFlare: 16,
    },
  };

  // Front-facing 16-Bit Pixel-Art Enemy Ronin Samurai
  function drawEnemy25D(wx, wz, { pose, breathe, signalColor = null, screenPos = null, blendFrom = null, blendT = null }) {
    const base = screenPos || project(wx, 0, wz);
    const s = base.scale;
    const preset = ENEMY_POSES[pose] || ENEMY_POSES.idle;
    if (blendFrom && blendT !== null) {
      mixRig(enemyRig, ENEMY_POSES[blendFrom] || ENEMY_POSES.idle, preset, blendT);
    } else {
      lerpRig(enemyRig, preset, 0.36);
    }

    const bob = Math.sin(breathe) * 1.1;
    const r = enemyRig;

    pxClear();

    // 1. Back flowing haori coat tails (dark crimson-charcoal)
    const flare = r.haoriFlare;
    pxPoly([
      [r.hipX - 11, r.hipY - 4 + bob],
      [r.hipX + 11, r.hipY - 4 + bob],
      [r.hipX + 18 + flare, r.hipY + 14 + bob],
      [r.hipX + 8 + flare * 0.4, r.hipY + 11 + bob],
      [r.hipX - 8 - flare * 0.4, r.hipY + 11 + bob],
      [r.hipX - 18 - flare, r.hipY + 14 + bob],
    ], '#1a141b');
    // Crimson haori lining edge
    pxLine(r.hipX - 17 - flare, r.hipY + 13 + bob, r.hipX - 10, r.hipY + 9 + bob, 0.8, '#9f1239');
    pxLine(r.hipX + 17 + flare, r.hipY + 13 + bob, r.hipX + 10, r.hipY + 9 + bob, 0.8, '#9f1239');

    // 2. Athletic Hakama Legs + Armored Shin Guards (Suneate) + Sandals
    // Left leg
    pxPoly([
      [r.hipX - 10, r.hipY - 2 + bob],
      [r.hipX - 1, r.hipY - 2 + bob],
      [r.lKneeX + 5, r.lKneeY],
      [r.lKneeX - 6, r.lKneeY],
    ], '#202633');
    pxLine(r.lKneeX - 3, r.lKneeY - 5, r.lKneeX - 4, r.lKneeY, 1.2, '#333d52'); // fold highlight
    pxLine(r.lKneeX, r.lKneeY, r.lFootX, r.lFootY - 2, 2.5, '#334155'); // shin armor
    pxLine(r.lKneeX - 1, r.lKneeY + 2, r.lFootX - 1, r.lFootY - 4, 0.8, '#64748b'); // metal sheen
    pxRect(r.lFootX - 4, r.lFootY - 2, 7, 3, '#a16207'); // waraji sandal

    // Right leg
    pxPoly([
      [r.hipX + 1, r.hipY - 2 + bob],
      [r.hipX + 10, r.hipY - 2 + bob],
      [r.rKneeX + 6, r.rKneeY],
      [r.rKneeX - 5, r.rKneeY],
    ], '#181d27');
    pxLine(r.rKneeX + 2, r.rKneeY - 5, r.rKneeX + 3, r.rKneeY, 1.2, '#2d3648');
    pxLine(r.rKneeX, r.rKneeY, r.rFootX, r.rFootY - 2, 2.5, '#273244');
    pxLine(r.rKneeX + 1, r.rKneeY + 2, r.rFootX + 1, r.rFootY - 4, 0.8, '#475569');
    pxRect(r.rFootX - 3, r.rFootY - 2, 7, 3, '#a16207');

    // 3. Broad Tapered Samurai Torso & Crimson Kimono V-Collar
    pxPoly([
      [r.lShX, r.lShY + bob],
      [r.rShX, r.rShY + bob],
      [r.hipX + 9, r.hipY + bob],
      [r.hipX - 9, r.hipY + bob],
    ], '#2b2029');
    // Shading on right side of torso
    pxPoly([
      [r.torsoX + 2, r.torsoY - 2 + bob],
      [r.rShX, r.rShY + bob],
      [r.hipX + 9, r.hipY + bob],
      [r.hipX + 2, r.hipY + bob],
    ], '#1d151c');
    // Crimson kimono collar V
    pxLine(r.torsoX - 5, r.torsoY - 3 + bob, r.torsoX, r.torsoY + 8 + bob, 1.3, '#be123c');
    pxLine(r.torsoX + 5, r.torsoY - 3 + bob, r.torsoX, r.torsoY + 8 + bob, 1.3, '#e11d48');
    // Crimson Obi belt sash
    pxRect(r.hipX - 10, r.hipY - 5 + bob, 20, 4, '#be123c');
    pxRect(r.hipX - 8, r.hipY - 4 + bob, 14, 2, '#e11d48');

    // 4. Segmented Samurai Shoulder Armor (Sode)
    pxRect(r.lShX - 5, r.lShY - 1 + bob, 7, 9, '#3f3f46');
    pxRect(r.lShX - 4, r.lShY + 1 + bob, 5, 1, '#71717a');
    pxRect(r.lShX - 4, r.lShY + 4 + bob, 5, 1, '#e11d48');
    pxRect(r.rShX - 2, r.rShY - 1 + bob, 7, 9, '#27272a');
    pxRect(r.rShX - 1, r.rShY + 1 + bob, 5, 1, '#52525b');
    pxRect(r.rShX - 1, r.rShY + 4 + bob, 5, 1, '#be123c');

    // 5. Head: Crimson Oni Half-Mask + Glowing Eyes + Conical Woven Kasa Hat
    pxEllipse(r.headX, r.headY + 2 + bob, 5.5, 6, '#1c1917');
    // Oni half-mask (lower face)
    pxPoly([
      [r.headX - 5, r.headY + 2 + bob],
      [r.headX + 5, r.headY + 2 + bob],
      [r.headX + 3, r.headY + 8 + bob],
      [r.headX - 3, r.headY + 8 + bob],
    ], '#9f1239');
    pxRect(r.headX - 3, r.headY + 3 + bob, 6, 2, '#e11d48'); // mask cheekbones
    pxSet(r.headX - 2, r.headY + 6 + bob, '#f8fafc'); // left fang
    pxSet(r.headX + 2, r.headY + 6 + bob, '#f8fafc'); // right fang
    // Piercing glowing eyes under hat shadow
    const eyeCol = signalColor || '#ff3b4e';
    pxRect(r.headX - 4, r.headY + bob, 2, 1.2, eyeCol);
    pxRect(r.headX + 2, r.headY + bob, 2, 1.2, eyeCol);

    // Conical Straw Kasa Hat (3-tone pixel shading)
    pxPoly([
      [r.headX, r.headY - 11 + bob],
      [r.headX + 18, r.headY - 1 + bob],
      [r.headX, r.headY + 1 + bob],
      [r.headX - 18, r.headY - 1 + bob],
    ], '#6b4f35');
    // Hat highlight left slope
    pxPoly([
      [r.headX, r.headY - 11 + bob],
      [r.headX - 1, r.headY + bob],
      [r.headX - 16, r.headY - 1 + bob],
    ], '#8c6947');
    // Hat underside shadow
    pxLine(r.headX - 16, r.headY - 1 + bob, r.headX + 16, r.headY - 1 + bob, 0.9, '#3d2b1b');
    // Woven hat crown highlight
    pxRect(r.headX - 2, r.headY - 10 + bob, 4, 2, '#b08962');

    // 6. Articulated Arms & Katana Blade
    // Left arm
    pxLine(r.lShX, r.lShY + 2 + bob, r.lElbX, r.lElbY + bob, 2.4, '#2b2029');
    pxLine(r.lElbX, r.lElbY + bob, r.lHandX, r.lHandY + bob, 2.0, '#334155');
    pxEllipse(r.lHandX, r.lHandY + bob, 1.8, 1.8, '#e2b89b');

    // Katana hilt & blade
    const hiltX = (r.lHandX + r.rHandX) * 0.5;
    const hiltY = (r.lHandY + r.rHandY) * 0.5 + bob;
    const bladeCol = signalColor || '#e2e8f0';
    const bladeCore = '#ffffff';
    pxLine(r.lHandX, r.lHandY + bob, r.rHandX, r.rHandY + bob, 1.3, '#1e293b'); // tsuka wrap
    pxEllipse(r.rHandX, r.rHandY + bob, 2.2, 2.2, '#f59e0b'); // gold tsuba guard
    pxLine(r.rHandX, r.rHandY + bob, r.bladeTipX, r.bladeTipY + bob, 1.4, bladeCol);
    pxLine(r.rHandX, r.rHandY - 0.5 + bob, r.bladeTipX, r.bladeTipY - 0.5 + bob, 0.6, bladeCore);

    // Right arm (in front of hilt)
    pxLine(r.rShX, r.rShY + 2 + bob, r.rElbX, r.rElbY + bob, 2.4, '#241a22');
    pxLine(r.rElbX, r.rElbY + bob, r.rHandX, r.rHandY + bob, 2.0, '#334155');
    pxEllipse(r.rHandX, r.rHandY + bob, 1.8, 1.8, '#e2b89b');

    pxOutline('#090c14');
    pxCommit();

    // Draw onto main 2.5D canvas with crisp nearest-neighbor pixel scaling
    ctx.save();
    ctx.translate(base.x, base.y);
    ctx.scale(s, s);

    // Floor contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(0, 4, pose === 'strike' ? 68 : 54, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    if (signalColor && (pose === 'telegraph' || pose === 'strike')) {
      ctx.shadowColor = signalColor;
      ctx.shadowBlur = 20;
    }

    const drawSize = 235;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pxCanvas, -drawSize / 2, -drawSize + 20, drawSize, drawSize);
    ctx.imageSmoothingEnabled = true;

    ctx.restore();
  }

  // Back-view 16-Bit Pixel-Art Player Samurai (foreground third-person / isometric)
  function drawPlayer25D(wx, wz, { pose, breathe, alpha = 1, flash = false, tint = null, screenPos = null }) {
    const base = screenPos || project(wx, 0, wz);
    const s = base.scale;
    const preset = PLAYER_POSES[pose] || PLAYER_POSES.idle;
    if (!tint) {
      lerpRig(playerRig, preset, 0.36);
    }

    const bob = tint ? 0 : Math.sin(breathe) * 1.0;
    const r = tint ? preset : playerRig;

    const haoriBase = tint || (flash ? '#ff5c6c' : '#1e3a5f');
    const haoriDark = tint || (flash ? '#d63345' : '#12243d');
    const haoriLight = tint || (flash ? '#ff8a96' : '#315a8f');
    const hakamaBase = tint || (flash ? '#d63345' : '#263142');
    const hakamaDark = tint || (flash ? '#a61c2c' : '#18202c');
    const hakamaLight = tint || (flash ? '#ff7080' : '#3a4a63');
    const accent = tint || '#38bdf8';
    const accentDark = tint || '#0284c7';
    const hairCol = tint || '#111827';
    const hairLight = tint || '#263245';

    pxClear();

    // 1. Katana (drawn behind torso when raised in parry or extending forward-right)
    const bladeCol = tint || (pose === 'parry' ? '#ffffff' : '#cbd5e1');
    pxLine(r.rHandX, r.rHandY + bob, r.bladeTipX, r.bladeTipY + bob, 1.3, bladeCol);
    if (!tint) {
      pxLine(r.rHandX, r.rHandY - 0.6 + bob, r.bladeTipX, r.bladeTipY - 0.6 + bob, 0.5, '#ffffff');
    }

    // 2. Athletic Hakama Legs (Back View) + Tabi & Sandals
    // Left leg
    pxPoly([
      [r.hipX - 10, r.hipY - 2 + bob],
      [r.hipX, r.hipY - 2 + bob],
      [r.lKneeX + 5, r.lKneeY + 4],
      [r.lKneeX - 6, r.lKneeY + 4],
    ], hakamaBase);
    pxPoly([
      [r.lKneeX - 6, r.lKneeY + 2],
      [r.lKneeX + 5, r.lKneeY + 2],
      [r.lFootX + 5, r.lFootY - 4],
      [r.lFootX - 6, r.lFootY - 4],
    ], hakamaBase);
    pxLine(r.lKneeX - 2, r.lKneeY - 4, r.lFootX - 2, r.lFootY - 5, 1.1, hakamaLight);
    pxRect(r.lFootX - 3, r.lFootY - 4, 6, 2, tint || '#e2e8f0'); // tabi sock
    pxRect(r.lFootX - 4, r.lFootY - 2, 7, 3, tint || '#92400e'); // sandal

    // Right leg
    pxPoly([
      [r.hipX, r.hipY - 2 + bob],
      [r.hipX + 10, r.hipY - 2 + bob],
      [r.rKneeX + 6, r.rKneeY + 4],
      [r.rKneeX - 5, r.rKneeY + 4],
    ], hakamaDark);
    pxPoly([
      [r.rKneeX - 5, r.rKneeY + 2],
      [r.rKneeX + 6, r.rKneeY + 2],
      [r.rFootX + 6, r.rFootY - 4],
      [r.rFootX - 5, r.rFootY - 4],
    ], hakamaDark);
    pxLine(r.rKneeX + 2, r.rKneeY - 4, r.rFootX + 2, r.rFootY - 5, 1.1, hakamaBase);
    pxRect(r.rFootX - 3, r.rFootY - 4, 6, 2, tint || '#cbd5e1');
    pxRect(r.rFootX - 3, r.rFootY - 2, 7, 3, tint || '#78350f');

    // Black Katana Scabbard (Saya) at left hip
    pxLine(r.hipX - 6, r.hipY - 1 + bob, r.hipX - 21, r.hipY + 13 + bob, 1.4, tint || '#0f172a');

    // 3. Broad Athletic Back Torso (Indigo Haori Jacket with dynamic hem)
    const flare = r.haoriFlare;
    pxPoly([
      [r.lShX, r.lShY + bob],
      [r.rShX, r.rShY + bob],
      [r.hipX + 11 + flare * 0.4, r.hipY + 5 + bob],
      [r.hipX - 11 + flare * 0.2, r.hipY + 5 + bob],
    ], haoriBase);
    // Back shoulder highlight & center seam shadow (gives sculpted 3D back)
    pxPoly([
      [r.lShX + 1, r.lShY + 1 + bob],
      [r.torsoX - 1, r.torsoY - 2 + bob],
      [r.hipX - 2, r.hipY - 3 + bob],
      [r.lShX + 2, r.lShY + 11 + bob],
    ], haoriLight);
    pxLine(r.torsoX, r.torsoY - 3 + bob, r.hipX, r.hipY + 3 + bob, 0.9, haoriDark);
    // Subtle white wave trim along lower haori hem
    pxLine(r.hipX - 10 + flare * 0.2, r.hipY + 4 + bob, r.hipX + 10 + flare * 0.4, r.hipY + 4 + bob, 0.8, tint || '#94a3b8');

    // Cyan Obi Sash tied at back
    pxRect(r.hipX - 10, r.hipY - 5 + bob, 20, 4, accentDark);
    pxRect(r.hipX - 9, r.hipY - 4 + bob, 18, 2, accent);
    pxRect(r.hipX - 3, r.hipY - 5 + bob, 6, 5, accent); // back obi knot

    // 4. Articulated Left & Right Arms (wide haori sleeves + forearms + hands)
    // Left arm
    pxLine(r.lShX, r.lShY + 2 + bob, r.lElbX, r.lElbY + bob, 3.2, haoriBase);
    pxLine(r.lElbX, r.lElbY + bob, r.lHandX, r.lHandY + bob, 1.9, tint || '#1e293b');
    pxEllipse(r.lHandX, r.lHandY + bob, 1.8, 1.8, tint || '#e2b89b');

    // Right arm
    pxLine(r.rShX, r.rShY + 2 + bob, r.rElbX, r.rElbY + bob, 3.2, haoriDark);
    pxLine(r.rElbX, r.rElbY + bob, r.rHandX, r.rHandY + bob, 1.9, tint || '#1e293b');
    pxEllipse(r.rHandX, r.rHandY + bob, 1.8, 1.8, tint || '#e2b89b');
    // Katana hilt & gold tsuba in right hand
    pxEllipse(r.rHandX + 1, r.rHandY + bob, 1.7, 1.7, tint || '#f59e0b');

    // 5. Head from Behind (Spiky Samurai Hair + Animated Cyan Headband Tails)
    pxRect(r.headX - 3, r.headY + 5 + bob, 6, 4, tint || '#e2b89b'); // neck
    pxEllipse(r.headX, r.headY + bob, 6.2, 6.2, hairCol);
    // Hair highlight & spiky silhouette tufts
    pxEllipse(r.headX - 1, r.headY - 2 + bob, 4, 2.5, hairLight);
    pxPoly([
      [r.headX - 6, r.headY - 3 + bob],
      [r.headX - 3, r.headY - 8 + bob],
      [r.headX, r.headY - 5 + bob],
      [r.headX + 3, r.headY - 8 + bob],
      [r.headX + 6, r.headY - 3 + bob],
    ], hairCol);

    // Cyan headband wrapped around back of head + animated fluttering tails
    pxRect(r.headX - 6, r.headY - 1 + bob, 12, 2.5, accent);
    const sway = Math.sin(state.time * 8) * 2.5 + (pose === 'dodge' ? 5 : 0);
    pxLine(r.headX - 1, r.headY + bob, r.headX - 10 + sway * 0.5, r.headY + 3 + Math.sin(state.time * 7) * 2 + bob, 1.2, accent);
    pxLine(r.headX - 1, r.headY + 1 + bob, r.headX - 8 + sway, r.headY + 7 + bob, 1.0, accentDark);

    pxOutline(tint ? '#0ea5e9' : '#090c14');
    pxCommit();

    // Blit crisp 16-bit pixel sprite onto 2.5D canvas
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(base.x, base.y);
    ctx.scale(s, s);

    if (!tint) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 54, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const drawSize = 196;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pxCanvas, -drawSize / 2, -drawSize + 18, drawSize, drawSize);
    ctx.imageSmoothingEnabled = true;

    // Crisp pixel-styled parry shield glint along katana
    if (pose === 'parry' && !tint) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 18;
      ctx.lineWidth = 4;
      ctx.lineCap = 'square';
      ctx.beginPath();
      ctx.arc(30, -102, 52, -1.65, -0.25);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawEnemySignal() {
    const e = state.enemy;
    // Mode 2 (Isometric): NO light signal at all (pure animation reading!)
    if (e.phase !== 'telegraph' || state.mode === 'isometric') return;

    const isRed = e.attackType === 'red';
    const sigColor = isRed ? '#ff3b4e' : '#ffffff';
    const glowRgb = isRed ? '255, 59, 78' : '255, 255, 255';

    // Projected directly at enemy's raised overhead blade in 2.5D space
    const pos = project(e.wx + 18, 178, e.wz);
    const cx = pos.x;
    const cy = pos.y;
    const s = Math.max(0.75, pos.scale * 1.45);

    ctx.save();

    // Instant bright radial light aura (pure light, no text, no preparation ring)
    const auraR = 66 * s;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, auraR);
    grad.addColorStop(0, `rgba(${glowRgb}, 0.98)`);
    grad.addColorStop(0.38, `rgba(${glowRgb}, 0.48)`);
    grad.addColorStop(1, `rgba(${glowRgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Pure light lens-flare cross (4-point star glint)
    const rayLen = 40 * s;
    const rayThick = 5 * s;
    ctx.shadowColor = sigColor;
    ctx.shadowBlur = 26;
    ctx.fillStyle = sigColor;
    ctx.beginPath();
    ctx.moveTo(cx, cy - rayLen);
    ctx.lineTo(cx + rayThick, cy - rayThick);
    ctx.lineTo(cx + rayLen, cy);
    ctx.lineTo(cx + rayThick, cy + rayThick);
    ctx.lineTo(cx, cy + rayLen);
    ctx.lineTo(cx - rayThick, cy + rayThick);
    ctx.lineTo(cx - rayLen, cy);
    ctx.lineTo(cx - rayThick, cy - rayThick);
    ctx.closePath();
    ctx.fill();

    // Bright core orb
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 8 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawSlashEffect() {
    const e = state.enemy;
    if (e.slashAlpha <= 0) return;

    const isRed = e.attackType === 'red';
    ctx.save();
    ctx.globalAlpha = e.slashAlpha;
    ctx.strokeStyle = isRed ? '#ff3b4e' : '#ffffff';
    ctx.shadowColor = isRed ? '#ff3b4e' : '#ffffff';
    ctx.shadowBlur = 26;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    if (state.mode === 'isometric') {
      if (isRed) {
        // Horizontal piercing crimson thrust streak across isometric arena
        const p1 = isoProject(65, 58, -75);
        const p2 = isoProject(-85, 52, 95);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      } else {
        // Overhead downward vertical-diagonal cleave arc
        const c = isoProject(-25, 68, 40);
        ctx.beginPath();
        ctx.arc(c.x, c.y, 68, -1.35, 1.1);
        ctx.stroke();
      }
    } else {
      // Dramatic diagonal third-person slash sweeping across foreground
      ctx.beginPath();
      ctx.moveTo(W * 0.68, H * 0.24);
      ctx.quadraticCurveTo(W * 0.48, H * 0.48, W * 0.24, H * 0.68);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawArenaHUD() {
    // Level progress bar at top center of canvas
    const barW = 240;
    const barH = 8;
    const bx = (W - barW) / 2;
    const by = 22;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    roundRect(ctx, bx, by, barW, barH, 4);
    ctx.fill();

    const pct = Math.min(1, state.levelProgress / state.levelGoal);
    ctx.fillStyle = '#38bdf8';
    roundRect(ctx, bx, by, barW * pct, barH, 4);
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`LEVEL ${state.level} PROGRESS: ${state.levelProgress}/${state.levelGoal}`, W / 2, by + 22);

    // Active Parry Window indicator at bottom of canvas
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 12px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Parry Window: ${state.parryWindow.toFixed(2)} s`, 22, H - 16);

    if (state.lastTimingText) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(state.lastTimingText, W - 22, H - 16);
    }

    // Banner text (Level Up / Ready)
    if (state.bannerTimer > 0 && state.bannerText) {
      const alpha = Math.min(1, state.bannerTimer * 1.5);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fbbf24';
      ctx.font = '900 24px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.bannerText, W / 2, 82);
    }
    ctx.restore();
  }

  function render() {
    ctx.save();

    // Screen shake
    if (state.shakeTime > 0) {
      const dx = (Math.random() - 0.5) * state.shakeIntensity * 2;
      const dy = (Math.random() - 0.5) * state.shakeIntensity * 2;
      ctx.translate(dx, dy);
    }

    // 1. Arena Background (Mode 1: Third-Person | Mode 2: Isometric)
    if (state.mode === 'isometric') {
      drawBackgroundIsometric();
    } else {
      drawBackground();
    }

    const e = state.enemy;
    const p = state.player;

    if (state.mode === 'isometric') {
      // Mode 2 (Isometric): Tempo-synced windup -> peak (window open) -> strike
      let enemyPose = 'idle';
      let blendFrom = null;
      let blendT = null;
      const peakPose = e.attackType === 'red' ? 'iso_dodge_windup' : 'iso_parry_windup';
      const strikePose = e.attackType === 'red' ? 'iso_dodge_strike' : 'iso_parry_strike';

      if (e.phase === 'windup') {
        enemyPose = peakPose;
        blendFrom = 'idle';
        blendT = easeOutCubic(1 - Math.max(0, e.timer / Math.max(0.01, e.windupDuration)));
      } else if (e.phase === 'telegraph') {
        // Holding at peak & starting downward/forward commitment while window is open
        enemyPose = strikePose;
        blendFrom = peakPose;
        const openT = 1 - Math.max(0, e.timer / Math.max(0.01, e.telegraphDuration));
        blendT = openT * 0.16;
      } else if (e.phase === 'strike') {
        enemyPose = strikePose;
      } else if (e.phase === 'stunned') {
        enemyPose = 'stunned';
      }

      // Mode 2 (Isometric): Pure animation reading — NO red or white light signal!
      const isoSigColor = null;

      // Interpolate enemy isometric lunge from (75, -95) to (-8, 22)
      const lungeT = Math.max(0, Math.min(1, (ENEMY_BASE_WZ - e.wz) / (ENEMY_BASE_WZ - (PLAYER_BASE_WZ + 0.34))));
      const stunBack = e.phase === 'stunned' ? 28 : 0;
      const eIx = 75 + (-8 - 75) * lungeT + stunBack;
      const eIz = -95 + (22 - -95) * lungeT - stunBack;
      const enemyScreen = isoProject(eIx, 0, eIz);

      // Player isometric position & perpendicular dodge dash
      const dodgeT = Math.max(0, Math.min(1, (PLAYER_BASE_WX - p.wx) / 115));
      const pIx = -75 - dodgeT * 46;
      const pIz = 95 + dodgeT * 64;
      const playerScreen = isoProject(pIx, 0, pIz);
      playerScreen.scale = 1.02;

      // Draw Enemy (back-right on isometric mat)
      drawEnemy25D(e.wx, e.wz, {
        pose: enemyPose,
        breathe: state.time * 4.5 + 1.5,
        signalColor: isoSigColor,
        screenPos: enemyScreen,
        blendFrom,
        blendT,
      });

      // Red Dodge Light Signal (only on red attacks!)
      drawEnemySignal();

      // Isometric Slash / Thrust VFX
      drawSlashEffect();

      // Player Dodge Afterimages
      for (const img of p.afterimages) {
        const aT = Math.max(0, Math.min(1, (PLAYER_BASE_WX - img.wx) / 115));
        const aScreen = isoProject(-75 - aT * 46, 0, 95 + aT * 64);
        aScreen.scale = 1.02;
        drawPlayer25D(img.wx, img.wz, {
          pose: 'dodge',
          breathe: 0,
          alpha: img.alpha,
          tint: '#38bdf8',
          screenPos: aScreen,
        });
      }

      // Draw Player (front-left on isometric mat)
      drawPlayer25D(p.wx, p.wz, {
        pose: p.action,
        breathe: state.time * 4.2,
        flash: p.flashTimer > 0,
        screenPos: playerScreen,
      });
    } else {
      // Mode 1 (Third-Person): Tempo-synced rise to peak -> light signal opens at peak -> strike
      let enemyPose = e.phase;
      let blendFrom = null;
      let blendT = null;

      if (e.phase === 'windup') {
        enemyPose = 'telegraph';
        blendFrom = 'idle';
        blendT = easeOutCubic(1 - Math.max(0, e.timer / Math.max(0.01, e.windupDuration)));
      } else if (e.phase === 'telegraph') {
        enemyPose = 'strike';
        blendFrom = 'telegraph';
        const openT = 1 - Math.max(0, e.timer / Math.max(0.01, e.telegraphDuration));
        blendT = openT * 0.14;
      }

      const sigColor = e.phase === 'telegraph' || e.phase === 'strike'
        ? (e.attackType === 'red' ? '#ff3b4e' : '#ffffff')
        : null;

      drawEnemy25D(e.wx, e.wz, {
        pose: enemyPose,
        breathe: state.time * 4.5 + 1.5,
        signalColor: sigColor,
        blendFrom,
        blendT,
      });

      // Instant Pure Light Signal
      drawEnemySignal();

      // Foreground Slash VFX
      drawSlashEffect();

      // Player Dodge Afterimages
      for (const img of p.afterimages) {
        drawPlayer25D(img.wx, img.wz, {
          pose: 'dodge',
          breathe: 0,
          alpha: img.alpha,
          tint: '#38bdf8',
        });
      }

      // Player (foreground third-person back-view)
      drawPlayer25D(p.wx, p.wz, {
        pose: p.action,
        breathe: state.time * 4.2,
        flash: p.flashTimer > 0,
      });
    }

    // 7. Particles
    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      ctx.restore();
    }

    // 8. Screen flash / vignette on parry or hit
    if (state.screenFlashAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = state.screenFlashAlpha;
      const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.18, W / 2, H / 2, W * 0.65);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, state.screenFlashColor);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // 9. Floating feedback texts
    for (const ft of state.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = `900 ${ft.size}px Segoe UI, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = ft.color;
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 10;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    drawArenaHUD();

    // Pause Dimmer
    if (state.paused && state.running) {
      ctx.fillStyle = 'rgba(10, 13, 20, 0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', W / 2, H / 2);
    }

    ctx.restore();
  }

  // Main Animation Loop
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Event Listeners
  btnStart.addEventListener('click', () => {
    ensureAudio();
    summaryStats.classList.add('hidden');
    resetGame(true);
  });

  btnDodge.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    triggerDodge();
  });

  btnParry.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    triggerParry();
  });

  btnBindDodge.addEventListener('click', () => {
    listeningFor = listeningFor === 'dodge' ? null : 'dodge';
    updateKeybindUI();
    btnBindDodge.blur();
  });

  btnBindParry.addEventListener('click', () => {
    listeningFor = listeningFor === 'parry' ? null : 'parry';
    updateKeybindUI();
    btnBindParry.blur();
  });

  window.addEventListener('keydown', (ev) => {
    // Handle keybinding capture first
    if (listeningFor) {
      ev.preventDefault();
      if (ev.code === 'Escape') {
        listeningFor = null;
        updateKeybindUI();
        return;
      }

      const other = listeningFor === 'dodge' ? 'parry' : 'dodge';
      if (keybinds[other] === ev.code) {
        // Swap if user picks the key already assigned to the other action
        keybinds[other] = keybinds[listeningFor];
      }
      keybinds[listeningFor] = ev.code;
      listeningFor = null;
      saveKeybinds();
      updateKeybindUI();
      return;
    }

    if (ev.repeat) return;

    if (ev.code === keybinds.dodge) {
      ev.preventDefault();
      triggerDodge();
    } else if (ev.code === keybinds.parry) {
      ev.preventDefault();
      triggerParry();
    } else if (ev.code === 'Escape') {
      if (state.running && !state.gameOver) togglePause();
    } else if ((ev.code === 'Enter' || ev.code === 'Space') && !state.running) {
      ev.preventDefault();
      ensureAudio();
      summaryStats.classList.add('hidden');
      resetGame(true);
    }
  });

  parryWindowSlider.addEventListener('input', () => {
    state.parryWindow = parseFloat(parryWindowSlider.value);
    parryWindowValue.textContent = `${state.parryWindow.toFixed(2)} s`;
  });

  chkPracticeMode.addEventListener('change', () => {
    state.practiceMode = chkPracticeMode.checked;
    updateHUD();
  });

  function togglePause() {
    if (!state.running || state.gameOver) return;
    state.paused = !state.paused;
    btnPause.textContent = state.paused ? 'Resume' : 'Pause';
  }

  function setGameMode(newMode) {
    state.mode = newMode;
    const isIso = newMode === 'isometric';
    btnMode1.classList.toggle('active', !isIso);
    btnMode2.classList.toggle('active', isIso);

    if (isIso) {
      subtitleText.innerHTML =
        'Isometric Mode (No Signals): <strong class="txt-red">Low Crouch (Thrust)</strong> = Dodge &bull; <strong class="txt-white">High Overhead (Cleave)</strong> = Parry';
    } else {
      subtitleText.innerHTML =
        '<strong class="txt-red">RED</strong> Signal = Dodge &bull; <strong class="txt-white">WHITE</strong> Signal = Parry';
    }

    if (state.running && !state.gameOver) {
      resetGame(true);
      state.bannerText = isIso ? 'MODE 2: ISOMETRIC (READ ANIMATIONS)' : 'MODE 1: THIRD-PERSON';
      state.bannerTimer = 1.4;
    }
  }

  btnMode1.addEventListener('click', () => {
    setGameMode('thirdperson');
    btnMode1.blur();
  });

  btnMode2.addEventListener('click', () => {
    setGameMode('isometric');
    btnMode2.blur();
  });

  btnPause.addEventListener('click', togglePause);
  btnReset.addEventListener('click', () => {
    summaryStats.classList.add('hidden');
    resetGame(true);
  });

  // Initial render
  updateKeybindUI();
  updateHUD();
  requestAnimationFrame(loop);
})();
