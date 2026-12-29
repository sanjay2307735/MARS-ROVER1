/* ==========================================================================
   ARES-7 — Mars Rover (HTML5 Canvas Game)
   Zero external dependencies • 100% offline local play
   ========================================================================== */

(function () {
  'use strict';

  // ----------------------------- Constants -----------------------------
  const PPM = 18; // Pixels per meter
  const SECTOR_LENGTH_M = 1500;
  const SECTOR_LENGTH_PX = SECTOR_LENGTH_M * PPM;
  const RELAY_INTERVAL_M = 500;
  const GRAVITY = 520;
  const FIXED_DT = 1 / 60;
  const MAX_DT = 0.05;
  const STORAGE_KEY = 'ares7_mars_rover_save_v1';

  const SURFACE_PROPS = {
    sand: { label: 'SOFT SAND', traction: 0.74, speedMult: 0.88, dragMult: 1.45, color: '#e69a5a', spark: false },
    rock: { label: 'BEDROCK', traction: 1.18, speedMult: 1.12, dragMult: 0.65, color: '#9aa8b8', spark: true },
    crater: { label: 'CRATER SILT', traction: 0.64, speedMult: 0.80, dragMult: 1.65, color: '#8f4428', spark: false },
    steep: { label: 'STEEP SLOPE', traction: 0.78, speedMult: 0.92, dragMult: 1.10, color: '#ff8c42', spark: true },
  };

  const SECTORS = [
    {
      index: 0,
      tag: 'LEVEL 1',
      code: 'LVL-01',
      name: 'FIRST CONTACTS',
      coords: '18.38° N • 77.58° E',
      sampleGoal: 10,
      relicGoal: 1,
      desc: 'First Contacts complete! Steep canyon walls detected ahead in Valles Marineris.',
      skyTop: '#191326',
      skyMid: '#7d3a2c',
      skyHorizon: '#e59254',
      hazeColor: 'rgba(240, 152, 92, 0.24)',
      farMountain: '#522526',
      midMountain: '#7d3324',
      nearMountain: '#a14325',
      terrainTop: '#d46b38',
      terrainMid: '#8f3920',
      terrainDeep: '#3d1512',
      strata: 'rgba(255, 194, 140, 0.14)',
      amplitude: 0.72,
      roughness: 0.75,
      stormChance: 0.12,
      meteorRate: 0,
      dustDevilRate: 0.0,
      geyserRate: 0.0,
      rockDensity: 0.55,
    },
    {
      index: 1,
      tag: 'LEVEL 2',
      code: 'LVL-02',
      name: 'STORM FRONT',
      coords: '13.90° S • 59.20° W',
      sampleGoal: 18,
      relicGoal: 2,
      desc: 'Storm Front conquered! Prepare for volcanic vents on Olympus Mons Ridge.',
      skyTop: '#1a0c1b',
      skyMid: '#682124',
      skyHorizon: '#cf643c',
      hazeColor: 'rgba(218, 102, 62, 0.28)',
      farMountain: '#3d1820',
      midMountain: '#632220',
      nearMountain: '#8a2e22',
      terrainTop: '#bd4c2c',
      terrainMid: '#732419',
      terrainDeep: '#2e0d0f',
      strata: 'rgba(255, 150, 110, 0.12)',
      amplitude: 1.45,
      roughness: 1.38,
      stormChance: 0.58,
      meteorRate: 0.34,
      dustDevilRate: 0.55,
      geyserRate: 0.0,
      rockDensity: 1.15,
    },
    {
      index: 2,
      tag: 'SECTOR 3',
      code: 'SEC-03',
      name: 'OLYMPUS MONS RIDGE',
      coords: '18.65° N • 226.20° E',
      sampleGoal: 30,
      relicGoal: 2,
      desc: 'High-altitude summit uplink transmitted! All mission objectives achieved.',
      skyTop: '#0d0c24',
      skyMid: '#3c2142',
      skyHorizon: '#b9553e',
      hazeColor: 'rgba(182, 92, 98, 0.28)',
      farMountain: '#241530',
      midMountain: '#431d2f',
      nearMountain: '#69262a',
      terrainTop: '#9c4330',
      terrainMid: '#591e1c',
      terrainDeep: '#210b12',
      strata: 'rgba(220, 165, 255, 0.10)',
      amplitude: 1.56,
      roughness: 1.48,
      stormChance: 0.65,
      meteorRate: 0.52,
      dustDevilRate: 0.55,
      geyserRate: 0.55,
      rockDensity: 1.18,
    },
  ];

  // ----------------------------- Utilities -----------------------------
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function hash1(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function loadSave() {
    const defaults = {
      bestScore: 0,
      bestDist: 0,
      totalRelics: 0,
      muted: false,
      musicVolume: 60,
      sfxVolume: 80,
      sensitivity: 100,
      roverSpeed: 100,
      difficulty: 'standard',
      reducedStorms: false,
      scanlines: true,
      tutorialDismissed: false,
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      const mVol = parsed.musicVolume === undefined ? 60 : clamp(Number(parsed.musicVolume) || 0, 0, 100);
      const sVol = parsed.sfxVolume === undefined ? 80 : clamp(Number(parsed.sfxVolume) || 0, 0, 100);
      const sens = parsed.sensitivity === undefined ? 100 : clamp(Number(parsed.sensitivity) || 100, 60, 150);
      const spd = parsed.roverSpeed === undefined ? 100 : clamp(Number(parsed.roverSpeed) || 100, 60, 150);
      const diff = ['explorer', 'standard', 'hardcore'].includes(parsed.difficulty) ? parsed.difficulty : 'standard';
      return {
        bestScore: Number(parsed.bestScore) || 0,
        bestDist: Number(parsed.bestDist) || 0,
        totalRelics: Number(parsed.totalRelics) || 0,
        muted: Boolean(parsed.muted),
        musicVolume: mVol,
        sfxVolume: sVol,
        sensitivity: sens,
        roverSpeed: spd,
        difficulty: diff,
        reducedStorms: Boolean(parsed.reducedStorms),
        scanlines: parsed.scanlines === undefined ? true : Boolean(parsed.scanlines),
        tutorialDismissed: Boolean(parsed.tutorialDismissed),
      };
    } catch (_) {
      return defaults;
    }
  }

  function writeSave(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore storage quota errors in private mode
    }
  }

  // ------------------------ Procedural Web Audio ------------------------
  class SoundEngine {
    constructor(muted, musicPct = 60, sfxPct = 80) {
      this.ctx = null;
      this.master = null;
      this.noiseBuffer = null;
      this.muted = muted;
      this.musicVol = clamp(musicPct / 100, 0, 1);
      this.sfxVol = clamp(sfxPct / 100, 0, 1) * 0.6;
      this.motorOsc = null;
      this.motorGain = null;
      this.thrusterGain = null;
      this.thrusterFilter = null;
      this.windGain = null;
      this.windFilter = null;
      this.wheelGain = null;
      this.wheelFilter = null;
      this.musicGain = null;
      this.unlocked = false;
    }

    unlock() {
      if (this.unlocked) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : this.sfxVol;
        this.master.connect(this.ctx.destination);

        // Shared white noise buffer
        const len = this.ctx.sampleRate * 2;
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        // Electric rover motor hum
        this.motorOsc = this.ctx.createOscillator();
        this.motorOsc.type = 'sawtooth';
        this.motorOsc.frequency.value = 55;
        const motorFilter = this.ctx.createBiquadFilter();
        motorFilter.type = 'lowpass';
        motorFilter.frequency.value = 210;
        this.motorGain = this.ctx.createGain();
        this.motorGain.gain.value = 0;
        this.motorOsc.connect(motorFilter);
        motorFilter.connect(this.motorGain);
        this.motorGain.connect(this.master);
        this.motorOsc.start();

        // RCS Thruster hiss
        const thrustSrc = this.ctx.createBufferSource();
        thrustSrc.buffer = this.noiseBuffer;
        thrustSrc.loop = true;
        this.thrusterFilter = this.ctx.createBiquadFilter();
        this.thrusterFilter.type = 'bandpass';
        this.thrusterFilter.frequency.value = 460;
        this.thrusterFilter.Q.value = 0.7;
        this.thrusterGain = this.ctx.createGain();
        this.thrusterGain.gain.value = 0;
        thrustSrc.connect(this.thrusterFilter);
        this.thrusterFilter.connect(this.thrusterGain);
        this.thrusterGain.connect(this.master);
        thrustSrc.start();

        // Martian wind bed
        const windSrc = this.ctx.createBufferSource();
        windSrc.buffer = this.noiseBuffer;
        windSrc.loop = true;
        this.windFilter = this.ctx.createBiquadFilter();
        this.windFilter.type = 'bandpass';
        this.windFilter.frequency.value = 180;
        this.windFilter.Q.value = 1.6;
        this.windGain = this.ctx.createGain();
        this.windGain.gain.value = 0.03;
        windSrc.connect(this.windFilter);
        this.windFilter.connect(this.windGain);
        this.windGain.connect(this.master);
        windSrc.start();

        // Wheel gravel roll crunch (active when grounded & moving)
        const wheelSrc = this.ctx.createBufferSource();
        wheelSrc.buffer = this.noiseBuffer;
        wheelSrc.loop = true;
        this.wheelFilter = this.ctx.createBiquadFilter();
        this.wheelFilter.type = 'bandpass';
        this.wheelFilter.frequency.value = 320;
        this.wheelFilter.Q.value = 1.4;
        this.wheelGain = this.ctx.createGain();
        this.wheelGain.gain.value = 0;
        wheelSrc.connect(this.wheelFilter);
        this.wheelFilter.connect(this.wheelGain);
        this.wheelGain.connect(this.master);
        wheelSrc.start();

        // Atmospheric Mars ambient background music (warm D-minor/sus2 space pad)
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.065 * this.musicVol;
        const musicFilter = this.ctx.createBiquadFilter();
        musicFilter.type = 'lowpass';
        musicFilter.frequency.value = 360;
        this.musicGain.connect(musicFilter);
        musicFilter.connect(this.master);

        const padFreqs = [73.42, 110.0, 164.81]; // D2, A2, E3
        padFreqs.forEach((f, idx) => {
          const osc = this.ctx.createOscillator();
          osc.type = idx === 0 ? 'sine' : 'triangle';
          osc.frequency.value = f;
          const g = this.ctx.createGain();
          g.gain.value = idx === 0 ? 0.5 : 0.25;
          osc.connect(g);
          g.connect(this.musicGain);
          osc.start();
        });

        this.unlocked = true;
      } catch (_) {
        // Web Audio unavailable
      }
    }

    setMuted(muted) {
      this.muted = muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(muted ? 0 : this.sfxVol, this.ctx.currentTime, 0.04);
      }
    }

    setMusicVolume(pct) {
      this.musicVol = clamp(pct / 100, 0, 1);
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(0.065 * this.musicVol, this.ctx.currentTime, 0.05);
      }
    }

    setSfxVolume(pct) {
      this.sfxVol = clamp(pct / 100, 0, 1) * 0.6;
      if (this.master && this.ctx && !this.muted) {
        this.master.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.04);
      }
    }

    playHover() {
      this.playTone(720, 820, 0.032, 'sine', 0.045);
    }

    updateContinuous(speedRatio, isBoosting, stormStrength, active, grounded = true) {
      if (!this.unlocked || !this.ctx) return;
      const now = this.ctx.currentTime;
      const targetMotor = active ? clamp(speedRatio * 0.14, 0, 0.14) : 0;
      this.motorGain.gain.setTargetAtTime(targetMotor, now, 0.06);
      this.motorOsc.frequency.setTargetAtTime(52 + speedRatio * 125, now, 0.06);

      const targetWheel = active && grounded && speedRatio > 0.04 ? clamp(speedRatio * 0.09, 0, 0.09) : 0;
      if (this.wheelGain) {
        this.wheelGain.gain.setTargetAtTime(targetWheel, now, 0.05);
        this.wheelFilter.frequency.setTargetAtTime(240 + speedRatio * 420, now, 0.06);
      }

      const targetThrust = active && isBoosting ? 0.34 : 0;
      this.thrusterGain.gain.setTargetAtTime(targetThrust, now, 0.04);
      this.thrusterFilter.frequency.setTargetAtTime(isBoosting ? 620 + Math.random() * 140 : 400, now, 0.05);

      const targetWind = active ? 0.035 + stormStrength * 0.22 : 0.045;
      this.windGain.gain.setTargetAtTime(targetWind, now, 0.25);
      this.windFilter.frequency.setTargetAtTime(160 + stormStrength * 340, now, 0.3);

      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime((active ? 0.065 : 0.045) * this.musicVol, now, 0.4);
      }
    }

    playTone(freq, endFreq, duration, type = 'sine', gainVal = 0.22, delay = 0) {
      if (!this.unlocked || !this.ctx || this.muted) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playNoiseBurst(duration, freq, gainVal = 0.24) {
      if (!this.unlocked || !this.ctx || this.muted || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq, now);
      filter.frequency.exponentialRampToValueAtTime(75, now + duration);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gainVal, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    playPickup(tier = 1, combo = 1) {
      const pitchBoost = Math.pow(1.06, clamp(combo - 1, 0, 10));
      const base = tier === 3 ? 660 : tier === 2 ? 540 : 440;
      this.playTone(base * pitchBoost, base * 1.48 * pitchBoost, 0.14, 'triangle', 0.2);
      this.playTone(base * 1.5 * pitchBoost, base * 2.0 * pitchBoost, 0.2, 'sine', 0.16, 0.055);
    }

    playBattery() {
      this.playTone(340, 620, 0.16, 'sine', 0.18);
      this.playTone(510, 880, 0.22, 'triangle', 0.16, 0.08);
    }

    playRepair() {
      this.playTone(392, 523, 0.12, 'triangle', 0.18);
      this.playTone(523, 659, 0.16, 'triangle', 0.18, 0.09);
      this.playTone(659, 784, 0.24, 'sine', 0.16, 0.18);
    }

    playScan() {
      this.playTone(980, 260, 0.55, 'sine', 0.18);
      this.playTone(620, 1280, 0.35, 'triangle', 0.08, 0.04);
    }

    playRelic() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.playTone(n, n * 1.02, 0.32, 'triangle', 0.17, i * 0.07);
      });
    }

    playImpact(intensity = 0.6) {
      const k = clamp(intensity, 0.2, 1.0);
      this.playNoiseBurst(0.22 * k + 0.08, 320 + 480 * k, 0.36 * k);
      this.playTone(130 * k + 40, 38, 0.22, 'sawtooth', 0.22 * k);
    }

    playStunt() {
      this.playTone(587, 880, 0.18, 'triangle', 0.18);
      this.playTone(880, 1174, 0.24, 'sine', 0.16, 0.08);
    }

    playCheckpoint() {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((n, i) => {
        this.playTone(n, n, 0.26, 'sine', 0.17, i * 0.085);
      });
    }

    playSectorClear() {
      const notes = [392, 523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.playTone(n, n * 1.01, 0.42, 'triangle', 0.2, i * 0.09);
      });
    }

    playGameOver() {
      this.playTone(260, 175, 0.32, 'sawtooth', 0.16);
      this.playTone(175, 92, 0.52, 'sawtooth', 0.18, 0.16);
    }

    playClick() {
      this.playTone(520, 660, 0.06, 'sine', 0.1);
    }

    playWarning() {
      this.playTone(680, 520, 0.11, 'square', 0.09);
      this.playTone(680, 520, 0.11, 'square', 0.09, 0.14);
    }
  }

  // ------------------------- Terrain Generator -------------------------
  class MarsTerrain {
    constructor(seed = 1) {
      this.seed = seed;
    }

    getSectorConfigForX(x) {
      const sectorNum = Math.max(0, Math.floor(x / SECTOR_LENGTH_PX));
      return SECTORS[sectorNum % SECTORS.length];
    }

    // Smooth height profile (higher value = lower on screen because +Y is down)
    getHeight(x) {
      if (x < 0) return 420;

      const s = this.seed * 0.71;
      const distInSector = x % SECTOR_LENGTH_PX;
      const sectorNum = Math.floor(x / SECTOR_LENGTH_PX);
      const baseCfg = SECTORS[sectorNum % SECTORS.length];
      const endlessScale = sectorNum >= 3 ? 1 + (sectorNum - 2) * 0.1 : 1;

      const amp = baseCfg.amplitude * endlessScale;
      const rough = baseCfg.roughness;

      // Gently flatten start area, relay pads, and sector gates
      let flatMask = smoothstep(140, 620, x);
      const distToRelay = Math.abs((x / PPM) % RELAY_INTERVAL_M);
      const relayFlat = Math.min(distToRelay, RELAY_INTERVAL_M - distToRelay);
      if (x > 250 && relayFlat < 28) {
        flatMask *= smoothstep(9, 28, relayFlat);
      }
      if (distInSector < 320 || distInSector > SECTOR_LENGTH_PX - 320) {
        const edgeDist = Math.min(distInSector, SECTOR_LENGTH_PX - distInSector);
        flatMask *= smoothstep(80, 320, edgeDist);
      }

      // Layered sinusoidal dunes + gentle canyon swells
      const h1 = Math.sin(x * 0.0017 + s) * 92;
      const h2 = Math.sin(x * 0.0041 + s * 1.9 + 1.4) * 52 * amp;
      const h3 = Math.cos(x * 0.0092 * rough + s * 2.7) * 26 * amp;
      const h4 = Math.sin(x * 0.0205 * rough + s * 0.8 + 4.1) * 9 * amp;

      // Periodic smooth crater bowls
      const craterPeriod = 1480;
      const cell = Math.floor(x / craterPeriod);
      const craterSeed = hash1(cell + this.seed * 13.3);
      let craterOffset = 0;
      if (craterSeed > 0.42 && x > 700) {
        const local = x - cell * craterPeriod - (340 + craterSeed * 680);
        const radius = 120 + craterSeed * 115;
        const norm = local / radius;
        if (Math.abs(norm) < 1.35) {
          const bowl = Math.max(0, 1 - norm * norm);
          const rim = Math.exp(-Math.pow((Math.abs(norm) - 1.0) / 0.19, 2));
          craterOffset = bowl * 54 * amp - rim * 18 * amp;
        }
      }

      // Slight overall rolling descent/ascent per sector for drama
      const trend = Math.sin(x * 0.00055 + s) * 58;

      return 435 + (h1 + h2 + h3 + h4 + craterOffset + trend) * flatMask;
    }

    getSlope(x) {
      const dx = 8;
      const y1 = this.getHeight(x - dx);
      const y2 = this.getHeight(x + dx);
      return Math.atan2(y2 - y1, dx * 2);
    }

    getNormal(x) {
      const slope = this.getSlope(x);
      return { x: Math.sin(slope), y: -Math.cos(slope) };
    }

    isCraterAt(x) {
      if (x < 700) return false;
      const craterPeriod = 1480;
      const cell = Math.floor(x / craterPeriod);
      const craterSeed = hash1(cell + this.seed * 13.3);
      if (craterSeed <= 0.42) return false;
      const local = x - cell * craterPeriod - (340 + craterSeed * 680);
      const radius = 120 + craterSeed * 115;
      return Math.abs(local / radius) < 0.95;
    }

    getSurfaceType(x) {
      const slope = Math.abs(this.getSlope(x));
      if (slope >= 0.34) return 'steep';
      if (this.isCraterAt(x)) return 'crater';
      const patch = Math.sin(x * 0.0045 + this.seed * 1.7) + Math.cos(x * 0.011);
      return patch > 0.35 ? 'rock' : 'sand';
    }
  }

  // ---------------------------- Main Game ----------------------------
  class MarsRoverGame {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.engine = new window.MarsRenderers.CanvasRenderEngine(this.canvas, {
        maxDt: MAX_DT,
        baseWidth: 1200,
        baseHeight: 675,
      });
      this.ctx = this.engine.ctx;
      this.terrainRenderer = new window.MarsRenderers.TerrainRenderer();
      this.roverRenderer = new window.MarsRenderers.RoverRenderer();
      this.obstacleRenderer = new window.MarsRenderers.ObstacleRenderer();
      this.collectibleRenderer = new window.MarsRenderers.CollectibleRenderer();
      this.save = loadSave();
      this.sound = new SoundEngine(this.save.muted, this.save.musicVolume, this.save.sfxVolume);

      // UI References
      this.ui = {
        hud: document.getElementById('hud'),
        hullBar: document.getElementById('hull-bar'),
        hullVal: document.getElementById('hull-val'),
        batBar: document.getElementById('bat-bar'),
        batVal: document.getElementById('bat-val'),
        boostBar: document.getElementById('boost-bar'),
        boostVal: document.getElementById('boost-val'),
        hullGauge: document.querySelector('.gauge[data-type="hull"]'),
        batGauge: document.querySelector('.gauge[data-type="battery"]'),
        sectorTag: document.getElementById('sector-tag'),
        sectorName: document.getElementById('sector-name'),
        distFill: document.getElementById('distance-fill'),
        relayMarkers: document.getElementById('relay-markers'),
        roverDot: document.getElementById('rover-dot'),
        distVal: document.getElementById('dist-val'),
        speedVal: document.getElementById('speed-val'),
        goalVal: document.getElementById('goal-val'),
        scoreVal: document.getElementById('score-val'),
        hudTimer: document.getElementById('hud-timer'),
        hudMissionStatus: document.getElementById('hud-mission-status'),
        dataVal: document.getElementById('data-val'),
        comboBadge: document.getElementById('combo-badge'),
        scanBtnHud: document.getElementById('btn-scan-hud'),
        scanCd: document.getElementById('scan-cd'),
        muteBtn: document.getElementById('btn-mute'),
        pauseBtn: document.getElementById('btn-pause'),
        alertBanner: document.getElementById('alert-banner'),
        screenStart: document.getElementById('screen-start'),
        screenPause: document.getElementById('screen-pause'),
        screenSector: document.getElementById('screen-sector'),
        screenGameover: document.getElementById('screen-gameover'),
        touchControls: document.getElementById('touch-controls'),
        bestScore: document.getElementById('start-best-score'),
        bestDist: document.getElementById('start-best-dist'),
        bestRelics: document.getElementById('start-best-relics'),
        missionPanel: document.getElementById('mission-panel'),
        btnMissionToggle: document.getElementById('btn-mission-toggle'),
        btnMissionClose: document.getElementById('btn-mission-close'),
        edgeGlow: document.getElementById('status-edge-glow'),
        mpSectorCode: document.getElementById('mp-sector-code'),
        mpEnvBadge: document.getElementById('mp-env-badge'),
        mpSectorTitle: document.getElementById('mp-sector-title'),
        mpCoords: document.getElementById('mp-coords'),
        mpObjCount: document.getElementById('mp-obj-count'),
        objTraverse: document.getElementById('obj-traverse'),
        objTraverseVal: document.getElementById('obj-traverse-val'),
        objTraverseFill: document.getElementById('obj-traverse-fill'),
        objSamples: document.getElementById('obj-samples'),
        objSamplesVal: document.getElementById('obj-samples-val'),
        objSamplesFill: document.getElementById('obj-samples-fill'),
        objRelics: document.getElementById('obj-relics'),
        objRelicsVal: document.getElementById('obj-relics-val'),
        objRelicsFill: document.getElementById('obj-relics-fill'),
        telePitch: document.getElementById('tele-pitch'),
        teleAlt: document.getElementById('tele-alt'),
        teleWind: document.getElementById('tele-wind'),
        teleScan: document.getElementById('tele-scan'),
        teleSurface: document.getElementById('tele-surface'),
        radarBlip: document.getElementById('radar-blip'),
        commsLog: document.getElementById('comms-log'),
        goStatusChip: document.getElementById('go-status-chip'),
        menuHome: document.getElementById('menu-home'),
        menuSettings: document.getElementById('menu-settings'),
        menuCredits: document.getElementById('menu-credits'),
        setAudioToggle: document.getElementById('set-audio-toggle'),
        setMusicSlider: document.getElementById('set-music-slider'),
        setMusicVal: document.getElementById('set-music-val'),
        setSfxSlider: document.getElementById('set-sfx-slider'),
        setSfxVal: document.getElementById('set-sfx-val'),
        setSensSlider: document.getElementById('set-sens-slider'),
        setSensVal: document.getElementById('set-sens-val'),
        setSpeedSlider: document.getElementById('set-speed-slider'),
        setSpeedVal: document.getElementById('set-speed-val'),
        setStormsToggle: document.getElementById('set-storms-toggle'),
        setScanlinesToggle: document.getElementById('set-scanlines-toggle'),
        btnResetRecords: document.getElementById('btn-reset-records'),
        fpsVal: document.getElementById('fps-val'),
        tutorialCard: document.getElementById('tutorial-card'),
        tutStepTag: document.getElementById('tut-step-tag'),
        tutTitle: document.getElementById('tut-title'),
        tutBody: document.getElementById('tut-body'),
        btnTutNext: document.getElementById('btn-tut-next'),
        btnTutDismiss: document.getElementById('btn-tut-dismiss'),
        minimapWrap: document.getElementById('minimap-wrap'),
        minimapCanvas: document.getElementById('minimapCanvas'),
      };
      this.minimapCtx = this.ui.minimapCanvas ? this.ui.minimapCanvas.getContext('2d') : null;

      this.currentMenuView = 'home';
      this.isLaunching = false;
      this.resetConfirmTimer = null;
      this.applySettingsUI();

      this.missionPanelOpen = window.innerWidth >= 1080;
      this.missionElapsed = 0;
      this.sectorSamplesStart = 0;
      this.sectorRelicsStart = 0;
      this.objLogged = { traverse: false, samples: false, relics: false };
      this.tutorialStage = 0;
      this.extractionLockCooldown = 0;

      // Game State
      this.mode = 'campaign'; // 'campaign' | 'endless'
      this.state = 'title';   // 'title' | 'playing' | 'paused' | 'sectorClear' | 'gameover'
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = 1;
      this.time = 0;
      this.shake = 0;
      this.hitFlash = 0;

      // Input state
      this.keys = {
        left: false,
        right: false,
        boost: false,
        brake: false,
      };
      this.boostJustPressed = false;
      this.wasBoostDown = false;
      this.physicsAccum = 0;

      // World
      this.terrain = new MarsTerrain(1);
      this.stars = [];
      this.ambientDust = [];
      this.particles = [];
      this.floatingTexts = [];
      this.scanWaves = [];
      this.collectionAnims = [];
      this.collectibles = [];
      this.obstacles = [];
      this.relays = [];
      this.sunZones = [];
      this.dustDevils = [];
      this.geysers = [];
      this.meteors = [];
      this.rollingRocks = [];
      this.bgPebbles = [];
      this.generatedUpTo = 0;

      // Atmosphere
      this.stormTimer = 18;
      this.seismicTimer = 16;
      this.stormActive = false;
      this.stormDuration = 0;
      this.stormStrength = 0;
      this.bannerMsg = '';
      this.bannerKind = 'warn';
      this.bannerTimer = 0;
      this.physicsAccum = 0;

      // Progression
      this.currentSector = 0;
      this.score = 0;
      this.dataCount = 0;
      this.relicCount = 0;
      this.maxDistM = 0;
      this.combo = 1;
      this.comboTimer = 0;
      this.scanCooldown = 0;
      this.meteorSpawnTimer = 2.4;

      // Rover
      this.rover = this.createRover(120);
      this.camera = { x: 0, y: 0, lookAhead: 190 };

      this.initBackgroundDecor();
      this.bindEvents();
      this.engine.onResize = (eng) => {
        this.width = eng.viewWidth;
        this.height = eng.viewHeight;
      };
      this.width = this.engine.viewWidth;
      this.height = this.engine.viewHeight;
      this.updateBestUI();
      this.updateMuteIcon();
      this.resetWorld(false);

      this.engine.start(
        (dt) => this.updateFrame(dt),
        (ctx, eng) => this.render(ctx, eng)
      );
    }

    createRover(startX) {
      const groundY = this.terrain.getHeight(startX);
      return {
        x: startX,
        y: groundY - 26,
        vx: 0,
        vy: 0,
        angle: this.terrain.getSlope(startX),
        angVel: 0,
        wheelRot: 0,
        grounded: true,
        airTime: 0,
        flipAccum: 0,
        flipTimer: 0,
        invuln: 0,
        hull: 100,
        battery: 100,
        boost: 100,
        mastAngle: 0,
        wheelBounce: [0, 0, 0],
        thrusterPower: 0,
        inSunlight: false,
      };
    }

    initBackgroundDecor() {
      this.stars = [];
      for (let i = 0; i < 110; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random() * 0.62,
          r: randRange(0.7, 2.0),
          twinkle: Math.random() * Math.PI * 2,
          alpha: randRange(0.35, 0.95),
        });
      }

      this.ambientDust = [];
      for (let i = 0; i < 55; i++) {
        this.ambientDust.push({
          x: Math.random(),
          y: Math.random(),
          r: randRange(0.8, 2.8),
          speed: randRange(0.03, 0.14),
          alpha: randRange(0.18, 0.55),
        });
      }
    }

    bindEvents() {
      window.addEventListener('resize', () => this.resize());

      this.canvas.addEventListener('wheel', (e) => {
        if (this.state !== 'playing' && this.state !== 'paused') return;
        e.preventDefault();
        this.engine.adjustZoom(e.deltaY < 0 ? 0.08 : -0.08);
      }, { passive: false });

      window.addEventListener('keydown', (e) => {
        const code = e.code;
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
          e.preventDefault();
        }
        this.sound.unlock();

        if (code === 'KeyA' || code === 'ArrowLeft') this.keys.left = true;
        if (code === 'KeyD' || code === 'ArrowRight') this.keys.right = true;
        if (code === 'KeyW' || code === 'ArrowUp' || code === 'Space') this.keys.boost = true;
        if (code === 'KeyS' || code === 'ArrowDown') this.keys.brake = true;

        if (code === 'KeyF' && this.state === 'playing') {
          this.triggerScan();
        }
        if (code === 'KeyE' && this.state === 'playing') {
          this.collectNearbySample();
        }
        if ((code === 'KeyP' || code === 'Escape') && (this.state === 'playing' || this.state === 'paused')) {
          this.togglePause();
        }
        if (code === 'Escape' && this.state === 'title' && this.currentMenuView !== 'home') {
          this.sound.playClick();
          this.switchMenuView('home');
        }
        if (code === 'KeyR' && (this.state === 'playing' || this.state === 'paused' || this.state === 'gameover')) {
          this.startNewRun();
        }
        if (code === 'KeyM') {
          this.toggleMute();
        }
        if (code === 'Equal' || code === 'NumpadAdd') {
          this.engine.adjustZoom(0.08);
        }
        if (code === 'Minus' || code === 'NumpadSubtract') {
          this.engine.adjustZoom(-0.08);
        }
        if (code === 'Tab' && (this.state === 'playing' || this.state === 'paused')) {
          e.preventDefault();
          this.toggleMissionPanel();
        }
        if (code === 'Enter' && this.state === 'title' && this.currentMenuView === 'home' && !this.isLaunching) {
          this.launchFromMenu();
        }
        if (code === 'Enter' && this.state === 'sectorClear') {
          this.advanceNextSector();
        }
      });

      window.addEventListener('keyup', (e) => {
        const code = e.code;
        if (code === 'KeyA' || code === 'ArrowLeft') this.keys.left = false;
        if (code === 'KeyD' || code === 'ArrowRight') this.keys.right = false;
        if (code === 'KeyW' || code === 'ArrowUp' || code === 'Space') this.keys.boost = false;
        if (code === 'KeyS' || code === 'ArrowDown') this.keys.brake = false;
      });

      // Mode buttons
      document.querySelectorAll('.mode-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.unlock();
          this.sound.playClick();
          document.querySelectorAll('.mode-btn').forEach((b) => {
            b.classList.remove('active');
            b.setAttribute('aria-checked', 'false');
          });
          btn.classList.add('active');
          btn.setAttribute('aria-checked', 'true');
          this.mode = btn.dataset.mode;
        });
      });

      document.getElementById('btn-start').addEventListener('click', () => {
        this.sound.unlock();
        this.sound.playClick();
        this.launchFromMenu();
      });

      document.getElementById('btn-open-settings').addEventListener('click', () => {
        this.sound.unlock();
        this.sound.playClick();
        this.switchMenuView('settings');
      });

      document.getElementById('btn-open-credits').addEventListener('click', () => {
        this.sound.unlock();
        this.sound.playClick();
        this.switchMenuView('credits');
      });

      document.getElementById('btn-settings-back').addEventListener('click', () => {
        this.sound.playClick();
        if (this.state === 'paused') {
          this.ui.menuSettings.classList.add('hidden');
          this.ui.screenStart.classList.add('hidden');
          this.ui.screenPause.classList.remove('hidden');
        } else {
          this.switchMenuView('home');
        }
      });

      document.getElementById('btn-credits-back').addEventListener('click', () => {
        this.sound.playClick();
        this.switchMenuView('home');
      });

      // Soft hover feedback on menu buttons
      document.querySelectorAll('.menu-btn, .mode-btn, .seg-btn, .toggle-chip').forEach((btn) => {
        btn.addEventListener('mouseenter', () => {
          this.sound.playHover();
        });
      });

      // Settings controls
      this.ui.setAudioToggle.addEventListener('click', () => {
        this.sound.unlock();
        this.toggleMute();
        this.applySettingsUI();
      });

      this.ui.setMusicSlider.addEventListener('input', (e) => {
        this.sound.unlock();
        const val = Number(e.target.value);
        this.save.musicVolume = val;
        this.sound.setMusicVolume(val);
        this.ui.setMusicVal.textContent = `${val}%`;
        writeSave(this.save);
      });

      this.ui.setSfxSlider.addEventListener('input', (e) => {
        this.sound.unlock();
        const val = Number(e.target.value);
        this.save.sfxVolume = val;
        if (val > 0 && this.save.muted) {
          this.save.muted = false;
          this.updateMuteIcon();
        }
        this.sound.setSfxVolume(val);
        this.ui.setSfxVal.textContent = `${val}%`;
        writeSave(this.save);
      });

      this.ui.setSensSlider.addEventListener('input', (e) => {
        const val = clamp(Number(e.target.value) || 100, 60, 150);
        this.save.sensitivity = val;
        this.ui.setSensVal.textContent = `${val}%`;
        writeSave(this.save);
      });

      if (this.ui.setSpeedSlider) {
        this.ui.setSpeedSlider.addEventListener('input', (e) => {
          const val = clamp(Number(e.target.value) || 100, 60, 150);
          this.save.roverSpeed = val;
          this.ui.setSpeedVal.textContent = `${val}%`;
          writeSave(this.save);
        });
      }

      document.querySelectorAll('.seg-btn[data-diff]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.unlock();
          this.sound.playClick();
          this.save.difficulty = btn.dataset.diff;
          writeSave(this.save);
          this.applySettingsUI();
        });
      });

      this.ui.setStormsToggle.addEventListener('click', () => {
        this.sound.unlock();
        this.sound.playClick();
        this.save.reducedStorms = !this.save.reducedStorms;
        writeSave(this.save);
        this.applySettingsUI();
      });

      this.ui.setScanlinesToggle.addEventListener('click', () => {
        this.sound.unlock();
        this.sound.playClick();
        this.save.scanlines = !this.save.scanlines;
        writeSave(this.save);
        this.applySettingsUI();
      });

      this.ui.btnResetRecords.addEventListener('click', () => {
        this.sound.unlock();
        this.sound.playClick();
        if (!this.ui.btnResetRecords.classList.contains('confirming')) {
          this.ui.btnResetRecords.classList.add('confirming');
          this.ui.btnResetRecords.textContent = 'CONFIRM?';
          clearTimeout(this.resetConfirmTimer);
          this.resetConfirmTimer = setTimeout(() => {
            this.ui.btnResetRecords.classList.remove('confirming');
            this.ui.btnResetRecords.textContent = 'RESET';
          }, 3000);
          return;
        }
        clearTimeout(this.resetConfirmTimer);
        this.save.bestScore = 0;
        this.save.bestDist = 0;
        this.save.totalRelics = 0;
        writeSave(this.save);
        this.updateBestUI();
        this.ui.btnResetRecords.classList.remove('confirming');
        this.ui.btnResetRecords.textContent = 'CLEARED ✓';
        setTimeout(() => {
          this.ui.btnResetRecords.textContent = 'RESET';
        }, 1600);
      });

      document.getElementById('btn-resume').addEventListener('click', () => {
        this.sound.playClick();
        this.togglePause();
      });

      document.getElementById('btn-replay-tutorial').addEventListener('click', () => {
        this.sound.playClick();
        this.replayTutorial();
      });

      document.getElementById('btn-settings-pause').addEventListener('click', () => {
        this.sound.playClick();
        this.ui.screenPause.classList.add('hidden');
        this.ui.screenStart.classList.remove('hidden');
        this.ui.menuHome.classList.add('hidden');
        this.ui.menuCredits.classList.add('hidden');
        this.ui.menuSettings.classList.remove('hidden');
        this.ui.menuSettings.classList.add('active');
        this.currentMenuView = 'settings';
      });

      document.getElementById('btn-restart-pause').addEventListener('click', () => {
        this.sound.playClick();
        this.startNewRun();
      });

      document.getElementById('btn-menu-pause').addEventListener('click', () => {
        this.sound.playClick();
        this.returnToTitle();
      });

      document.getElementById('btn-next-sector').addEventListener('click', () => {
        this.sound.playClick();
        this.advanceNextSector();
      });

      document.getElementById('btn-retry').addEventListener('click', () => {
        this.sound.playClick();
        this.startNewRun();
      });

      document.getElementById('btn-menu-go').addEventListener('click', () => {
        this.sound.playClick();
        this.returnToTitle();
      });

      this.ui.pauseBtn.addEventListener('click', () => {
        this.sound.playClick();
        this.togglePause();
      });

      this.ui.muteBtn.addEventListener('click', () => {
        this.sound.unlock();
        this.toggleMute();
      });

      this.ui.scanBtnHud.addEventListener('click', () => {
        this.sound.unlock();
        if (this.state === 'playing') this.triggerScan();
      });

      this.ui.btnMissionToggle.addEventListener('click', () => {
        this.sound.unlock();
        this.sound.playClick();
        this.toggleMissionPanel();
      });

      this.ui.btnMissionClose.addEventListener('click', () => {
        this.sound.playClick();
        this.toggleMissionPanel(false);
      });

      this.ui.btnTutNext.addEventListener('click', () => {
        this.sound.playClick();
        this.advanceTutorialCard();
      });

      this.ui.btnTutDismiss.addEventListener('click', () => {
        this.sound.playClick();
        this.dismissTutorial();
      });

      // Touch buttons
      this.bindHoldButton('tc-left', 'left');
      this.bindHoldButton('tc-right', 'right');
      this.bindHoldButton('tc-boost', 'boost');

      const tcScan = document.getElementById('tc-scan');
      tcScan.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.sound.unlock();
        tcScan.classList.add('pressed');
        if (this.state === 'playing') this.triggerScan();
      });
      tcScan.addEventListener('pointerup', () => tcScan.classList.remove('pressed'));
      tcScan.addEventListener('pointercancel', () => tcScan.classList.remove('pressed'));

      // Detect touch device once
      window.addEventListener('touchstart', () => {
        if (this.state === 'playing') {
          this.ui.touchControls.classList.add('active-touch');
          this.ui.touchControls.classList.remove('hidden');
        }
      }, { once: true, passive: true });
    }

    bindHoldButton(id, keyName) {
      const btn = document.getElementById(id);
      if (!btn) return;
      const press = (e) => {
        e.preventDefault();
        this.sound.unlock();
        this.keys[keyName] = true;
        btn.classList.add('pressed');
      };
      const release = (e) => {
        e.preventDefault();
        this.keys[keyName] = false;
        btn.classList.remove('pressed');
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
    }

    resize() {
      this.engine.resize();
      this.width = this.engine.viewWidth;
      this.height = this.engine.viewHeight;
    }

    updateBestUI() {
      this.ui.bestScore.textContent = Math.floor(this.save.bestScore).toLocaleString();
      this.ui.bestDist.textContent = `${Math.floor(this.save.bestDist)}m`;
      this.ui.bestRelics.textContent = String(this.save.totalRelics);
    }

    updateMuteIcon() {
      this.ui.muteBtn.textContent = this.save.muted ? '🔇' : '🔊';
      this.sound.setMuted(this.save.muted);
      if (this.ui.setAudioToggle) {
        this.ui.setAudioToggle.textContent = this.save.muted ? 'OFF' : 'ON';
        this.ui.setAudioToggle.classList.toggle('on', !this.save.muted);
      }
    }

    applySettingsUI() {
      if (this.ui.setAudioToggle) {
        this.ui.setAudioToggle.textContent = this.save.muted ? 'OFF' : 'ON';
        this.ui.setAudioToggle.classList.toggle('on', !this.save.muted);
      }
      if (this.ui.setMusicSlider) {
        this.ui.setMusicSlider.value = String(this.save.musicVolume);
        this.ui.setMusicVal.textContent = `${this.save.musicVolume}%`;
      }
      if (this.ui.setSfxSlider) {
        this.ui.setSfxSlider.value = String(this.save.sfxVolume);
        this.ui.setSfxVal.textContent = `${this.save.sfxVolume}%`;
      }
      if (this.ui.setSensSlider) {
        this.ui.setSensSlider.value = String(this.save.sensitivity);
        this.ui.setSensVal.textContent = `${this.save.sensitivity}%`;
      }
      if (this.ui.setSpeedSlider) {
        this.ui.setSpeedSlider.value = String(this.save.roverSpeed);
        this.ui.setSpeedVal.textContent = `${this.save.roverSpeed}%`;
      }
      document.querySelectorAll('.seg-btn[data-diff]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.diff === this.save.difficulty);
      });
      if (this.ui.setStormsToggle) {
        this.ui.setStormsToggle.textContent = this.save.reducedStorms ? 'REDUCED' : 'NORMAL';
        this.ui.setStormsToggle.classList.toggle('on', !this.save.reducedStorms);
      }
      if (this.ui.setScanlinesToggle) {
        this.ui.setScanlinesToggle.textContent = this.save.scanlines ? 'ON' : 'OFF';
        this.ui.setScanlinesToggle.classList.toggle('on', this.save.scanlines);
      }
      document.body.classList.toggle('no-scanlines', !this.save.scanlines);
    }

    switchMenuView(target) {
      const views = {
        home: this.ui.menuHome,
        settings: this.ui.menuSettings,
        credits: this.ui.menuCredits,
      };
      if (!views[target] || target === this.currentMenuView) return;
      const oldEl = views[this.currentMenuView];
      const newEl = views[target];
      this.currentMenuView = target;

      // Reset inline reset-records confirmation when leaving settings
      if (oldEl === this.ui.menuSettings && this.ui.btnResetRecords) {
        this.ui.btnResetRecords.classList.remove('confirming');
        this.ui.btnResetRecords.textContent = 'RESET';
      }

      oldEl.classList.remove('active');
      oldEl.classList.add('exiting');
      setTimeout(() => {
        oldEl.classList.add('hidden');
        oldEl.classList.remove('exiting');
        newEl.classList.remove('hidden');
        newEl.classList.add('active');
      }, 210);
    }

    launchFromMenu() {
      if (this.isLaunching) return;
      this.isLaunching = true;
      this.ui.screenStart.classList.add('launching');
      setTimeout(() => {
        this.ui.screenStart.classList.remove('launching');
        this.isLaunching = false;
        this.startNewRun();
      }, 290);
    }

    toggleMute() {
      this.save.muted = !this.save.muted;
      writeSave(this.save);
      this.updateMuteIcon();
      if (!this.save.muted) this.sound.playClick();
    }

    togglePause() {
      if (this.state === 'playing') {
        this.state = 'paused';
        this.ui.screenPause.classList.remove('hidden');
        this.sound.updateContinuous(0, false, 0, false);
      } else if (this.state === 'paused') {
        this.state = 'playing';
        this.ui.screenPause.classList.add('hidden');
        this.engine.resetClock();
      }
    }

    showBanner(text, kind = 'warn', duration = 2.4) {
      this.bannerMsg = text;
      this.bannerKind = kind;
      this.bannerTimer = duration;
      this.ui.alertBanner.textContent = text;
      this.ui.alertBanner.className = `alert-banner ${kind}`;
    }

    showTutorialStep(stepIdx) {
      if (!this.ui.tutorialCard || this.save.tutorialDismissed) return;
      const steps = [
        {
          tag: 'TUTORIAL 1/4',
          title: 'ROVER MOVEMENT',
          body: 'Use A / D or ← / → to drive forward and reverse. Hold S / ↓ to brake smoothly.',
          btn: 'NEXT →',
        },
        {
          tag: 'TUTORIAL 2/4',
          title: 'NAVIGATION & RCS',
          body: 'Press W, ↑, or Space to fire RCS thrusters and jump over boulders and craters.',
          btn: 'NEXT →',
        },
        {
          tag: 'TUTORIAL 3/4',
          title: 'SAMPLE COLLECTION',
          body: 'Drive over crystals or press E near rock specimens & data capsules to collect 10 samples.',
          btn: 'NEXT →',
        },
        {
          tag: 'TUTORIAL 4/4',
          title: 'EXTRACTION ZONE',
          body: 'Follow the top progress bar to the 1500m Extraction Zone once your sample quota is met.',
          btn: 'GOT IT ✓',
        },
      ];
      if (stepIdx >= steps.length) {
        this.dismissTutorial(false);
        return;
      }
      this.tutorialCardStep = stepIdx;
      const s = steps[stepIdx];
      this.ui.tutStepTag.textContent = s.tag;
      this.ui.tutTitle.textContent = s.title;
      this.ui.tutBody.textContent = s.body;
      this.ui.btnTutNext.textContent = s.btn;
      this.ui.tutorialCard.classList.remove('hidden');
    }

    advanceTutorialCard() {
      this.showTutorialStep((this.tutorialCardStep || 0) + 1);
    }

    dismissTutorial(persist = true) {
      if (this.ui.tutorialCard) {
        this.ui.tutorialCard.classList.add('hidden');
      }
      if (persist) {
        this.save.tutorialDismissed = true;
        writeSave(this.save);
      }
    }

    replayTutorial() {
      this.save.tutorialDismissed = false;
      writeSave(this.save);
      this.tutorialStage = 0;
      if (this.state === 'paused') {
        this.state = 'playing';
        this.ui.screenPause.classList.add('hidden');
        this.engine.resetClock();
      }
      this.showTutorialStep(0);
    }

    toggleMissionPanel(forceState) {
      this.missionPanelOpen = typeof forceState === 'boolean' ? forceState : !this.missionPanelOpen;
      this.ui.missionPanel.classList.toggle('hidden', !this.missionPanelOpen);
      this.ui.btnMissionToggle.classList.toggle('active', this.missionPanelOpen);
      this.ui.btnMissionToggle.setAttribute('aria-expanded', String(this.missionPanelOpen));
      if (this.ui.minimapWrap) {
        this.ui.minimapWrap.classList.toggle('panel-open', this.missionPanelOpen);
      }
    }

    logComm(message, kind = 'info') {
      if (!this.ui.commsLog) return;
      const totalSec = Math.floor(this.missionElapsed);
      const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
      const ss = String(totalSec % 60).padStart(2, '0');
      const li = document.createElement('li');
      li.className = `log-entry ${kind}`;
      const timeSpan = document.createElement('span');
      timeSpan.className = 'log-time';
      timeSpan.textContent = `${mm}:${ss}`;
      const msgSpan = document.createElement('span');
      msgSpan.textContent = message;
      li.appendChild(timeSpan);
      li.appendChild(msgSpan);
      this.ui.commsLog.prepend(li);
      while (this.ui.commsLog.children.length > 5) {
        this.ui.commsLog.removeChild(this.ui.commsLog.lastChild);
      }
    }

    resetWorld(newSeed = true) {
      if (newSeed) {
        this.terrain = new MarsTerrain(Math.floor(Math.random() * 900) + 1);
      }
      this.particles = [];
      this.floatingTexts = [];
      this.scanWaves = [];
      this.collectionAnims = [];
      this.collectibles = [];
      this.obstacles = [];
      this.relays = [];
      this.sunZones = [];
      this.dustDevils = [];
      this.geysers = [];
      this.meteors = [];
      this.bgPebbles = [];
      this.generatedUpTo = 0;

      this.currentSector = 0;
      this.score = 0;
      this.dataCount = 0;
      this.relicCount = 0;
      this.maxDistM = 0;
      this.combo = 1;
      this.comboTimer = 0;
      this.scanCooldown = 0;
      this.stormActive = false;
      this.stormStrength = 0;
      this.stormTimer = 20;
      this.seismicTimer = 16;
      this.shake = 0;
      this.hitFlash = 0;
      this.bannerTimer = 0;
      this.physicsAccum = 0;
      this.missionElapsed = 0;
      this.sectorSamplesStart = 0;
      this.sectorRelicsStart = 0;
      this.objLogged = { traverse: false, samples: false, relics: false };
      this.tutorialStage = 0;
      this.extractionLockCooldown = 0;
      if (this.ui.commsLog) {
        this.ui.commsLog.innerHTML = '';
        this.logComm('Standing by for surface deploy.', 'info');
      }
      this.ui.alertBanner.classList.add('hidden');
      this.ui.edgeGlow.className = 'status-edge-glow';

      this.rover = this.createRover(120);
      this.ensureWorldGenerated(this.rover.x + 2800);
      this.camera.x = Math.max(0, this.rover.x - this.width * 0.28);
      this.camera.y = this.rover.y - this.height * 0.54;
      this.rebuildRelayMarkers();
    }

    startNewRun() {
      this.resetWorld(true);
      this.state = 'playing';
      this.ui.screenStart.classList.add('hidden');
      this.ui.screenPause.classList.add('hidden');
      this.ui.screenSector.classList.add('hidden');
      this.ui.screenGameover.classList.add('hidden');
      this.ui.hud.classList.remove('hidden');
      if (this.ui.minimapWrap) this.ui.minimapWrap.classList.remove('hidden');
      this.toggleMissionPanel(window.innerWidth >= 1080);
      if (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
        this.ui.touchControls.classList.add('active-touch');
        this.ui.touchControls.classList.remove('hidden');
      }
      this.keys.left = false;
      this.keys.right = false;
      this.keys.boost = false;
      this.keys.brake = false;
      this.showBanner('LEVEL 1: FIRST CONTACTS — USE A/D OR ←/→ TO DRIVE', 'info', 3.4);
      this.logComm('Level 1: First Contacts — Drive with A/D, collect with E.', 'ok');
      if (!this.save.tutorialDismissed) {
        this.showTutorialStep(0);
      }
      this.engine.resetClock();
    }

    returnToTitle() {
      this.state = 'title';
      this.resetWorld(true);
      this.ui.hud.classList.add('hidden');
      this.ui.missionPanel.classList.add('hidden');
      if (this.ui.minimapWrap) this.ui.minimapWrap.classList.add('hidden');
      if (this.ui.tutorialCard) this.ui.tutorialCard.classList.add('hidden');
      this.ui.touchControls.classList.add('hidden');
      this.ui.screenPause.classList.add('hidden');
      this.ui.screenSector.classList.add('hidden');
      this.ui.screenGameover.classList.add('hidden');
      this.ui.screenStart.classList.remove('hidden');
      this.currentMenuView = 'home';
      this.ui.menuHome.classList.remove('hidden', 'exiting');
      this.ui.menuHome.classList.add('active');
      this.ui.menuSettings.classList.add('hidden');
      this.ui.menuSettings.classList.remove('active', 'exiting');
      this.ui.menuCredits.classList.add('hidden');
      this.ui.menuCredits.classList.remove('active', 'exiting');
      this.updateBestUI();
      this.sound.updateContinuous(0, false, 0, false);
    }

    advanceNextSector() {
      this.currentSector += 1;
      const startX = this.currentSector * SECTOR_LENGTH_PX + 100;
      const cfg = SECTORS[this.currentSector % SECTORS.length];
      this.rover.x = startX;
      this.rover.y = this.terrain.getHeight(startX) - 26;
      this.rover.vx = 180;
      this.rover.vy = 0;
      this.rover.angle = this.terrain.getSlope(startX);
      this.rover.angVel = 0;
      this.rover.hull = Math.min(100, this.rover.hull + 30);
      this.rover.battery = Math.min(100, this.rover.battery + 45);
      this.rover.boost = 100;
      this.rover.flipTimer = 0;
      this.stormActive = false;
      this.stormStrength = 0;
      this.stormTimer = 14;
      this.sectorSamplesStart = this.dataCount;
      this.sectorRelicsStart = this.relicCount;
      this.objLogged = { traverse: false, samples: false, relics: false };
      this.tutorialStage = 0;
      this.extractionLockCooldown = 0;
      this.ensureWorldGenerated(startX + 3200);
      this.rebuildRelayMarkers();

      this.state = 'playing';
      this.ui.screenSector.classList.add('hidden');
      this.showBanner(`${cfg.tag} — ${cfg.name}`, 'info', 3.0);
      this.logComm(`Entering ${cfg.name}.`, 'info');
      this.engine.resetClock();
    }

    rebuildRelayMarkers() {
      this.ui.relayMarkers.innerHTML = '';
      if (this.mode === 'campaign') {
        const count = Math.floor(SECTOR_LENGTH_M / RELAY_INTERVAL_M);
        for (let i = 1; i < count; i++) {
          const pct = (i * RELAY_INTERVAL_M) / SECTOR_LENGTH_M * 100;
          const m = document.createElement('div');
          m.className = 'relay-marker';
          m.style.left = `${pct}%`;
          m.dataset.meter = String(this.currentSector * SECTOR_LENGTH_M + i * RELAY_INTERVAL_M);
          this.ui.relayMarkers.appendChild(m);
        }
      }
    }

    // ----------------------- Procedural Chunk Spawner -----------------------
    ensureWorldGenerated(targetX) {
      const chunk = 600;
      if (this.generatedUpTo === 0) {
        this.generatedUpTo = 320;
      }

      while (this.generatedUpTo < targetX) {
        const start = this.generatedUpTo;
        const end = start + chunk;
        const midX = (start + end) * 0.5;
        const sectorNum = Math.floor(midX / SECTOR_LENGTH_PX);
        const cfg = SECTORS[sectorNum % SECTORS.length];

        // Relays every 500m & sector exit beacon
        const mStart = Math.floor(start / PPM);
        const mEnd = Math.floor(end / PPM);
        const nextRelayM = Math.ceil(mStart / RELAY_INTERVAL_M) * RELAY_INTERVAL_M;
        if (nextRelayM > 0 && nextRelayM > mStart && nextRelayM <= mEnd) {
          const rx = nextRelayM * PPM;
          const isSectorGate = nextRelayM % SECTOR_LENGTH_M === 0;
          this.relays.push({
            x: rx,
            y: this.terrain.getHeight(rx),
            meter: nextRelayM,
            isSectorGate,
            activated: false,
            pulse: 0,
          });
        }

        // Foreground surface pebbles/strata accents
        for (let i = 0; i < 6; i++) {
          const px = randRange(start, end);
          this.bgPebbles.push({
            x: px,
            depth: randRange(12, 120),
            w: randRange(6, 22),
            h: randRange(3, 8),
            alpha: randRange(0.12, 0.28),
          });
        }

        // Crystal clusters (skip directly on top of spawn)
        if (start > 360) {
          const clusterCount = Math.random() < 0.85 ? 1 : 2;
          for (let c = 0; c < clusterCount; c++) {
            const cx = randRange(start + 70, end - 70);
            const pattern = Math.random();
            const n = pattern < 0.45 ? 3 : pattern < 0.8 ? 4 : 5;
            const elevated = Math.random() < 0.34;
            for (let i = 0; i < n; i++) {
              const x = cx + i * 44;
              const groundY = this.terrain.getHeight(x);
              const arc = elevated ? Math.sin((i / (n - 1)) * Math.PI) * 78 + 38 : 26;
              const r = Math.random();
              const tier = r > 0.88 ? 3 : r > 0.58 ? 2 : 1;
              this.collectibles.push({
                kind: 'crystal',
                tier,
                x,
                y: groundY - arc,
                bob: Math.random() * Math.PI * 2,
                collected: false,
              });
            }
          }
        }

        // Rock Specimens (surface geological samples)
        if (start > 420 && Math.random() < 0.68) {
          const sx = randRange(start + 75, end - 75);
          this.collectibles.push({
            kind: 'specimen',
            tier: 2,
            x: sx,
            y: this.terrain.getHeight(sx) - 24,
            bob: Math.random() * Math.PI * 2,
            collected: false,
          });
        }

        // Scientific Data Capsules (elevated or ridge drops)
        if (start > 520 && Math.random() < 0.45) {
          const dx = randRange(start + 90, end - 90);
          const arcH = Math.random() < 0.5 ? 58 : 30;
          this.collectibles.push({
            kind: 'capsule',
            tier: 3,
            x: dx,
            y: this.terrain.getHeight(dx) - arcH,
            bob: Math.random() * Math.PI * 2,
            collected: false,
          });
        }

        // Solar battery or Repair kit
        if (Math.random() < 0.42 && start > 500) {
          const ux = randRange(start + 80, end - 80);
          const isRepair = Math.random() < 0.38;
          this.collectibles.push({
            kind: isRepair ? 'repair' : 'battery',
            tier: 2,
            x: ux,
            y: this.terrain.getHeight(ux) - 32,
            bob: Math.random() * Math.PI * 2,
            collected: false,
          });
        }

        // Buried Ancient Relic (revealed via Scanner Pulse F!)
        if (Math.random() < 0.32 && start > 620) {
          const rx = randRange(start + 100, end - 100);
          this.collectibles.push({
            kind: 'relic',
            tier: 4,
            x: rx,
            y: this.terrain.getHeight(rx) - 10,
            revealed: false,
            revealAnim: 0,
            bob: Math.random() * Math.PI * 2,
            collected: false,
          });
        }

        // Sunlight Beam Zones (recharge battery & boost!)
        if (Math.random() < 0.24 && start > 450) {
          const sx = randRange(start + 60, end - 60);
          this.sunZones.push({
            x: sx,
            w: randRange(150, 230),
          });
        }

        // Solid Obstacles: Large Boulders, Jagged Rocks & Abandoned Scientific Equipment (keep clear of relay pads)
        const nearRelay = this.relays.some((r) => Math.abs(r.x - midX) < 260);
        if (!nearRelay && start > 620 && Math.random() < 0.72 * cfg.rockDensity) {
          const bx = randRange(start + 90, end - 90);
          const roll = Math.random();
          if (roll < 0.22) {
            this.obstacles.push({
              kind: 'equipment',
              x: bx,
              y: this.terrain.getHeight(bx),
              r: 20,
              dmgCooldown: 0,
            });
          } else if (roll < 0.56) {
            const size = randRange(12, 18);
            this.obstacles.push({
              kind: 'rock',
              x: bx,
              y: this.terrain.getHeight(bx),
              r: size,
              dmgCooldown: 0,
            });
          } else {
            const size = randRange(22, 34);
            this.obstacles.push({
              kind: 'boulder',
              x: bx,
              y: this.terrain.getHeight(bx),
              r: size,
              dmgCooldown: 0,
            });
          }
        }

        // Rolling Rocks (independent slope-rolling physics + collision)
      for (let i = this.rollingRocks.length - 1; i >= 0; i--) {
        const rr = this.rollingRocks[i];
        if (rr.dmgCooldown > 0) rr.dmgCooldown -= dt;
        const rSlope = this.terrain.getSlope(rr.x);
        rr.vx += Math.sin(rSlope) * 420 * dt;
        rr.vx = clamp(rr.vx, -320, 220);
        rr.vy += GRAVITY * dt;
        rr.x += rr.vx * dt;
        rr.y += rr.vy * dt;
        rr.rot += (rr.vx * dt) / rr.r;

        const rGround = this.terrain.getHeight(rr.x);
        if (rr.y + rr.r >= rGround) {
          rr.y = rGround - rr.r;
          if (rr.vy > 110) {
            rr.vy = -rr.vy * 0.32;
            this.spawnDustPuff(rr.x, rGround - 2, 2, 'rgba(218, 124, 72, 0.6)', 0.6);
          } else {
            rr.vy = 0;
          }
        }

        // Collision with rover
        const dx = r.x - rr.x;
        const dy = r.y - rr.y;
        const dist = Math.hypot(dx, dy);
        const minDist = rr.r + 24;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          r.x += nx * (minDist - dist);
          r.y += ny * (minDist - dist);
          if (rr.dmgCooldown <= 0) {
            rr.dmgCooldown = 0.85;
            this.damageRover(15, 'Struck by a rolling Martian boulder.', nx * 130, -140);
            this.spawnBurst(rr.x, rr.y, '#ff9c66', 14, 210);
          }
        }

        if (rr.x < r.x - 1000) {
          this.rollingRocks.splice(i, 1);
        }
      }

      // Dust Devils (Sector 2+)
        if (!nearRelay && cfg.dustDevilRate > 0 && Math.random() < 0.42 * cfg.dustDevilRate) {
          const dx = randRange(start + 120, end - 120);
          this.dustDevils.push({
            x: dx,
            baseX: dx,
            phase: Math.random() * Math.PI * 2,
            w: randRange(36, 52),
            h: randRange(155, 225),
            cooldown: 0,
          });
        }

        // Gas/Lava Geysers (Sector 3+)
        if (!nearRelay && cfg.geyserRate > 0 && Math.random() < 0.45 * cfg.geyserRate) {
          const gx = randRange(start + 120, end - 120);
          this.geysers.push({
            x: gx,
            y: this.terrain.getHeight(gx),
            cycle: randRange(3.2, 4.6),
            timer: Math.random() * 3.5,
            cooldown: 0,
          });
        }

        this.generatedUpTo = end;
      }

      // Prune far-behind entities to keep memory small
      const cullX = this.rover.x - 1800;
      if (this.collectibles.length > 140) {
        this.collectibles = this.collectibles.filter((c) => !c.collected && c.x > cullX);
      }
      if (this.obstacles.length > 80) {
        this.obstacles = this.obstacles.filter((o) => o.x > cullX);
      }
      if (this.bgPebbles.length > 180) {
        this.bgPebbles = this.bgPebbles.filter((p) => p.x > cullX);
      }
      this.sunZones = this.sunZones.filter((s) => s.x + s.w > cullX);
      this.dustDevils = this.dustDevils.filter((d) => d.baseX > cullX);
      this.geysers = this.geysers.filter((g) => g.x > cullX);
      this.relays = this.relays.filter((r) => r.x > cullX - 200);
    }

    // -------------------------- Actions & FX --------------------------
    triggerScan() {
      if (this.scanCooldown > 0) return;
      this.scanCooldown = 4.2;
      this.sound.playScan();
      this.scanWaves.push({
        x: this.rover.x,
        y: this.rover.y - 20,
        r: 20,
        maxR: 540,
        alpha: 1,
      });

      let found = 0;
      for (const c of this.collectibles) {
        if (c.collected) continue;
        const d = Math.hypot(c.x - this.rover.x, c.y - this.rover.y);
        if (c.kind === 'relic' && !c.revealed && d < 560) {
          c.revealed = true;
          c.revealAnim = 1;
          c.y = this.terrain.getHeight(c.x) - 42;
          found++;
          this.spawnBurst(c.x, c.y, '#7ef9ff', 14, 180);
          this.addFloatingText(c.x, c.y - 28, 'RELIC DETECTED!', '#7ef9ff', 14);
        }
      }
      if (found > 0) {
        this.showBanner(`SCANNER: ${found} ANCIENT RELIC${found > 1 ? 'S' : ''} REVEALED`, 'info', 2.0);
        this.logComm(`Scanner revealed ${found} buried relic${found > 1 ? 's' : ''}!`, 'ok');
      } else {
        this.logComm('Scanner pulse emitted — area clear.', 'info');
      }
    }

    collectNearbySample() {
      const r = this.rover;
      const range = 135;
      let nearest = null;
      let bestDist = range;

      for (const c of this.collectibles) {
        if (c.collected) continue;
        if (!['specimen', 'capsule', 'relic', 'crystal'].includes(c.kind)) continue;
        const d = Math.hypot(c.x - r.x, c.y - r.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = c;
        }
      }

      if (!nearest) {
        this.sound.playClick();
        this.showBanner('NO RESEARCH OBJECT IN RANGE', 'warn', 1.2);
        return;
      }

      nearest.collected = true;
      if (nearest.kind === 'relic' && !nearest.revealed) {
        nearest.revealed = true;
      }

      let samplesAdded = 1;
      let pts = 80 * this.combo;
      let col = '#7ef9ff';
      let label = 'SAMPLE';

      if (nearest.kind === 'specimen') {
        samplesAdded = 2;
        pts = 210 * this.combo;
        col = '#ffbe78';
        label = 'SPECIMEN';
        this.sound.playPickup(2, this.combo);
      } else if (nearest.kind === 'capsule') {
        samplesAdded = 3;
        pts = 330 * this.combo;
        col = '#4de8f4';
        label = 'DATA CAPSULE';
        r.battery = Math.min(100, r.battery + 10);
        this.sound.playPickup(3, this.combo);
      } else if (nearest.kind === 'relic') {
        samplesAdded = 2;
        this.relicCount += 1;
        pts = 500 * this.combo;
        col = '#7ef9ff';
        label = 'ANCIENT RELIC';
        this.sound.playRelic();
      } else {
        samplesAdded = nearest.tier || 1;
        pts = (nearest.tier === 3 ? 280 : nearest.tier === 2 ? 150 : 80) * this.combo;
        col = nearest.tier === 3 ? '#d896ff' : nearest.tier === 2 ? '#ffd166' : '#7ef9ff';
        label = 'MINERAL';
        this.sound.playPickup(nearest.tier || 1, this.combo);
      }

      this.dataCount += samplesAdded;
      this.score += pts;
      this.combo = Math.min(8, this.combo + 1);
      this.comboTimer = 3.5;

      this.collectionAnims.push({ x: nearest.x, y: nearest.y, color: col, life: 0.45, maxLife: 0.45 });
      this.spawnBurst(nearest.x, nearest.y, col, 18, 210);
      this.addFloatingText(nearest.x, nearest.y - 24, `+${pts} ${label} (+${samplesAdded})`, col, 15);
      this.showBanner(`${label} COLLECTED — +${samplesAdded} SAMPLES`, 'info', 1.8);
      this.logComm(`[E] Collected ${label.toLowerCase()} (+${samplesAdded} samples).`, 'ok');
    }

    spawnBurst(x, y, color, count = 10, speed = 150, upward = false) {
      for (let i = 0; i < count; i++) {
        const a = upward ? randRange(-Math.PI * 0.85, -Math.PI * 0.15) : Math.random() * Math.PI * 2;
        const s = randRange(speed * 0.35, speed);
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          r: randRange(2, 5),
          color,
          life: randRange(0.28, 0.72),
          maxLife: 0.72,
          gravity: 280,
        });
      }
    }

    spawnDustPuff(x, y, count = 3, color = '#d97a49', velScale = 1) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: x + randRange(-8, 8),
          y: y + randRange(-3, 4),
          vx: randRange(-65, 35) * velScale,
          vy: randRange(-75, -18) * velScale,
          r: randRange(4, 10),
          color,
          life: randRange(0.32, 0.75),
          maxLife: 0.75,
          gravity: -15,
        });
      }
    }

    addFloatingText(x, y, text, color = '#ffe599', size = 15) {
      this.floatingTexts.push({
        x,
        y,
        text,
        color,
        size,
        vy: -56,
        life: 1.15,
        maxLife: 1.15,
      });
    }

    damageRover(amount, reason, knockX = 0, knockY = -120) {
      if (this.rover.invuln > 0 || this.state !== 'playing') return;
      const diffMult = this.save.difficulty === 'explorer' ? 0.65 : this.save.difficulty === 'hardcore' ? 1.45 : 1.0;
      const finalDmg = amount * diffMult;
      this.rover.hull = Math.max(0, this.rover.hull - finalDmg);
      this.rover.invuln = 0.75;
      this.shake = Math.max(this.shake, Math.min(18, finalDmg * 0.75));
      this.hitFlash = 0.38;
      this.rover.vx += knockX;
      this.rover.vy += knockY;
      this.sound.playImpact(finalDmg / 28);
      this.spawnBurst(this.rover.x, this.rover.y, '#ff9c66', 12, 210);
      this.addFloatingText(this.rover.x, this.rover.y - 48, `-${Math.round(finalDmg)} HULL`, '#ff7c7c', 15);

      if (this.ui.hullGauge) {
        this.ui.hullGauge.classList.remove('damaged');
        void this.ui.hullGauge.offsetWidth;
        this.ui.hullGauge.classList.add('damaged');
        clearTimeout(this.hullDmgTimer);
        this.hullDmgTimer = setTimeout(() => {
          this.ui.hullGauge.classList.remove('damaged');
        }, 380);
      }

      if (this.rover.hull <= 0) {
        this.endRun(reason);
      }
    }

    endRun(reason) {
      this.state = 'gameover';
      this.sound.playGameOver();
      this.sound.updateContinuous(0, false, 0, false);

      let newRecord = false;
      if (this.score > this.save.bestScore) {
        this.save.bestScore = Math.floor(this.score);
        newRecord = true;
      }
      if (this.maxDistM > this.save.bestDist) {
        this.save.bestDist = Math.floor(this.maxDistM);
        newRecord = true;
      }
      this.save.totalRelics += this.relicCount;
      writeSave(this.save);

      document.getElementById('go-eyebrow').textContent = 'SIGNAL LOST';
      document.getElementById('go-eyebrow').className = 'eyebrow danger-text';
      if (this.ui.goStatusChip) this.ui.goStatusChip.innerHTML = '<i class="live-dot err"></i> OFFLINE';
      this.logComm('Critical failure — telemetry lost.', 'danger');
      document.getElementById('go-title').textContent = 'MISSION ENDED';
      document.getElementById('go-reason').textContent = reason;
      document.getElementById('go-score').textContent = Math.floor(this.score).toLocaleString();
      document.getElementById('go-dist').textContent = `${Math.floor(this.maxDistM)}m`;
      document.getElementById('go-data').textContent = String(this.dataCount);
      document.getElementById('go-relics').textContent = String(this.relicCount);
      document.getElementById('go-new-record').classList.toggle('hidden', !newRecord);
      this.ui.screenGameover.classList.remove('hidden');
      this.ui.alertBanner.classList.add('hidden');
    }

    triggerVictory() {
      this.state = 'gameover';
      this.sound.playSectorClear();
      this.sound.updateContinuous(0, false, 0, false);

      const bonus = 1500 + Math.round(this.rover.hull * 10);
      this.score += bonus;

      let newRecord = false;
      if (this.score > this.save.bestScore) {
        this.save.bestScore = Math.floor(this.score);
        newRecord = true;
      }
      if (this.maxDistM > this.save.bestDist) {
        this.save.bestDist = Math.floor(this.maxDistM);
        newRecord = true;
      }
      this.save.totalRelics += this.relicCount;
      writeSave(this.save);

      document.getElementById('go-eyebrow').textContent = 'EXPEDITION ACCOMPLISHED';
      document.getElementById('go-eyebrow').className = 'eyebrow success-text';
      if (this.ui.goStatusChip) this.ui.goStatusChip.innerHTML = '<i class="live-dot ok"></i> COMPLETE';
      this.logComm('All sectors conquered! Uplink sent.', 'ok');
      document.getElementById('go-title').textContent = 'VICTORY!';
      document.getElementById('go-reason').textContent = `All 3 Martian sectors conquered! Mission completion bonus +${bonus} pts.`;
      document.getElementById('go-score').textContent = Math.floor(this.score).toLocaleString();
      document.getElementById('go-dist').textContent = `${Math.floor(this.maxDistM)}m`;
      document.getElementById('go-data').textContent = String(this.dataCount);
      document.getElementById('go-relics').textContent = String(this.relicCount);
      document.getElementById('go-new-record').classList.toggle('hidden', !newRecord);
      this.ui.screenGameover.classList.remove('hidden');
      this.ui.alertBanner.classList.add('hidden');
    }

    triggerSectorClear(sectorCfg) {
      if (this.currentSector >= SECTORS.length - 1) {
        this.triggerVictory();
        return;
      }
      this.state = 'sectorClear';
      this.score += 750;
      this.sound.playSectorClear();
      this.sound.updateContinuous(0, false, 0, false);

      document.getElementById('sector-clear-title').textContent = `${sectorCfg.tag} CLEARED`;
      document.getElementById('sector-clear-desc').textContent = sectorCfg.desc;
      document.getElementById('sc-score').textContent = Math.floor(this.score).toLocaleString();
      document.getElementById('sc-data').textContent = String(this.dataCount);
      document.getElementById('sc-relics').textContent = String(this.relicCount);
      document.getElementById('sc-hull').textContent = `${Math.round(this.rover.hull)}%`;
      this.ui.screenSector.classList.remove('hidden');
      this.ui.alertBanner.classList.add('hidden');
    }

    // -------------------------- Update Loop --------------------------
    updateFrame(dt) {
      if (this.state === 'title') {
        this.updateAttract(dt);
      } else if (this.state === 'playing') {
        this.updatePlaying(dt);
      }
    }

    updateAttract(dt) {
      this.time += dt;
      // Gentle rover autopilot cruise on the title screen
      const r = this.rover;
      r.x += 90 * dt;
      const gy = this.terrain.getHeight(r.x);
      r.y = gy - 26;
      r.angle = lerp(r.angle, this.terrain.getSlope(r.x), dt * 6);
      r.wheelRot += (90 * dt) / 11;
      r.mastAngle = Math.sin(this.time * 0.9) * 0.16;
      if (Math.random() < 0.28) {
        this.spawnDustPuff(r.x - 32, gy - 2, 1, 'rgba(220,130,82,0.55)', 0.5);
      }
      this.ensureWorldGenerated(r.x + 2200);
      this.camera.x = lerp(this.camera.x, r.x - this.width * 0.34, dt * 4);
      this.camera.y = lerp(this.camera.y, r.y - this.height * 0.56, dt * 4);
      this.updateParticles(dt);
      this.updateDust(dt, 0.2);
    }

    updatePlaying(dt) {
      this.physicsAccum = Math.min(this.physicsAccum + dt, FIXED_DT * 4);
      while (this.physicsAccum >= FIXED_DT) {
        this.stepPhysics(FIXED_DT);
        this.physicsAccum -= FIXED_DT;
        if (this.state !== 'playing') break;
      }
    }

    stepPhysics(dt) {
      this.time += dt;
      this.missionElapsed += dt;
      const r = this.rover;
      const cfg = this.terrain.getSectorConfigForX(r.x);

      // Edge-detect jump key
      this.boostJustPressed = this.keys.boost && !this.wasBoostDown;
      this.wasBoostDown = this.keys.boost;

      // Cooldowns & timers
      if (r.invuln > 0) r.invuln -= dt;
      if (this.scanCooldown > 0) this.scanCooldown = Math.max(0, this.scanCooldown - dt);
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 34);
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 1.4);
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 1;
      }
      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) this.ui.alertBanner.classList.add('hidden');
      }
      if (this.extractionLockCooldown > 0) {
        this.extractionLockCooldown = Math.max(0, this.extractionLockCooldown - dt);
      }

      // Periodic Seismic Tremor Event (Sector 2+ only, keeping Level 1 beginner-friendly)
      if (this.currentSector >= 1) {
        this.seismicTimer -= dt;
        if (this.seismicTimer <= 0) {
          this.seismicTimer = randRange(14, 22);
          this.shake = Math.max(this.shake, 7);
          this.sound.playImpact(0.32);
          this.showBanner('SEISMIC TREMOR — WATCH FOR ROLLING ROCKS', 'warn', 2.6);
          this.logComm('Seismic tremor detected! Falling boulders ahead.', 'warn');
          const count = 2;
          for (let i = 0; i < count; i++) {
            const rx = r.x + randRange(520, 880) + i * 160;
            const rad = randRange(16, 24);
            this.rollingRocks.push({
              x: rx,
              y: this.terrain.getHeight(rx) - rad,
              vx: -randRange(90, 170),
              vy: -80,
              r: rad,
              rot: 0,
              dmgCooldown: 0,
            });
          }
        }
      }

      // Dynamic Dust Storms
      this.stormTimer -= dt;
      if (!this.stormActive && this.stormTimer <= 0) {
        const stormProb = cfg.stormChance * (this.save.reducedStorms ? 0.35 : 1.0);
        if (Math.random() < stormProb) {
          this.stormActive = true;
          this.stormDuration = randRange(7.5, 11.5);
          this.sound.playWarning();
          this.showBanner('DUST STORM INCOMING — BRACE FOR WIND', 'warn', 3.0);
          this.logComm('Dust storm alert — high headwind.', 'warn');
        } else {
          this.stormTimer = randRange(12, 18);
        }
      } else if (this.stormActive) {
        this.stormDuration -= dt;
        if (this.stormDuration <= 0) {
          this.stormActive = false;
          this.stormTimer = randRange(15, 23);
          this.logComm('Dust storm subsiding. Skies clearing.', 'info');
        }
      }
      this.stormStrength = lerp(this.stormStrength, this.stormActive ? 1 : 0, dt * 0.85);

      // Sunlight check
      r.inSunlight = this.sunZones.some((s) => r.x >= s.x && r.x <= s.x + s.w);
      if (r.inSunlight) {
        r.battery = Math.min(100, r.battery + 18 * dt);
        r.boost = Math.min(100, r.boost + 30 * dt);
      }

      // Rover input & physics
      const throttle = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      const slope = this.terrain.getSlope(r.x);
      const surfaceType = this.terrain.getSurfaceType(r.x);
      const surf = SURFACE_PROPS[surfaceType] || SURFACE_PROPS.sand;
      r.surfaceType = surfaceType;
      const canDrive = r.battery > 0.1;
      const speedMult = ((this.save.roverSpeed || 100) / 100) * surf.speedMult;
      const sensMult = (this.save.sensitivity || 100) / 100;

      if (r.grounded) {
        // Traction & normal force on Martian regolith (scaled by surface type, slope & storms)
        const normalFactor = Math.max(0.28, Math.cos(slope));
        const stormGrip = 1 - this.stormStrength * 0.18;
        const traction = normalFactor * stormGrip * surf.traction;

        const maxSpeed = 490 * speedMult;
        const maxReverse = -240 * speedMult;
        const isOpposing = throttle !== 0 && r.vx !== 0 && Math.sign(throttle) !== Math.sign(r.vx);

        if (this.keys.brake) {
          // Smooth active braking limited by surface traction
          const brakeForce = 960 * traction * dt;
          if (Math.abs(r.vx) <= brakeForce) {
            r.vx = 0;
          } else {
            r.vx -= Math.sign(r.vx) * brakeForce;
          }
          r.battery = Math.max(0, r.battery - 0.5 * dt);
        } else if (throttle !== 0 && canDrive) {
          const baseAccel = isOpposing ? 860 : throttle > 0 ? 600 : 480;
          const accel = baseAccel * speedMult * sensMult * traction;
          r.vx += throttle * accel * dt;
          r.battery = Math.max(0, r.battery - 1.75 * dt);
        } else {
          // Rolling resistance + aerodynamic drag (scaled by surface type)
          const rollingFriction = 38 * surf.dragMult * dt;
          if (Math.abs(r.vx) <= rollingFriction) {
            r.vx = 0;
          } else {
            r.vx -= Math.sign(r.vx) * rollingFriction;
          }
          r.vx *= Math.pow(0.72, dt * surf.dragMult);
          r.battery = Math.max(0, r.battery - 0.35 * dt);
        }
        // Slope resistance & downhill gravity component along terrain
        r.vx += Math.sin(slope) * GRAVITY * 0.72 * dt;
        r.vx = clamp(r.vx, maxReverse, maxSpeed);

        // Passive boost recharge on ground
        r.boost = Math.min(100, r.boost + (r.inSunlight ? 46 : 30) * dt);

        // Storm wind push
        if (this.stormStrength > 0.1) {
          r.vx -= this.stormStrength * 62 * dt;
        }

        // Jump impulse when boost tapped on ground
        if (this.boostJustPressed && r.boost >= 8 && r.battery > 0.2) {
          const n = this.terrain.getNormal(r.x);
          r.vy = -315 + Math.min(0, n.y * 55);
          r.vx += n.x * 80;
          r.grounded = false;
          r.boost = Math.max(0, r.boost - 12);
          r.battery = Math.max(0, r.battery - 1.1);
          this.spawnDustPuff(r.x, this.terrain.getHeight(r.x) - 2, 7, '#e2905b', 1.4);
          this.sound.playTone(170, 290, 0.14, 'triangle', 0.12);
        }
      } else {
        // Airborne physics
        r.airTime += dt;
        r.vy += GRAVITY * dt;
        if (this.stormStrength > 0.1) {
          r.vx -= this.stormStrength * 75 * dt;
        }
        // Mid-air pitch control & brake stabilization
        if (this.keys.brake) {
          r.angVel *= Math.pow(0.04, dt);
        } else if (throttle !== 0) {
          r.angVel = clamp(r.angVel + throttle * 9.8 * sensMult * dt, -5.6, 5.6);
        } else {
          r.angVel *= Math.pow(0.22, dt);
        }
        r.angle += r.angVel * dt;
        r.flipAccum += r.angVel * dt;

        // Detect full 360° flips
        if (Math.abs(r.flipAccum) >= Math.PI * 1.85) {
          const isBackflip = r.flipAccum < 0;
          r.flipAccum = 0;
          this.score += 250 * this.combo;
          this.combo = Math.min(8, this.combo + 1);
          this.comboTimer = 3.6;
          r.boost = Math.min(100, r.boost + 24);
          this.sound.playStunt();
          this.spawnBurst(r.x, r.y, '#ffd166', 14, 190);
          this.addFloatingText(
            r.x,
            r.y - 54,
            `${isBackflip ? 'BACKFLIP' : 'FRONTFLIP'}! +${250 * (this.combo - 1 || 1)}`,
            '#ffe066',
            16
          );
        }
      }

      // Continuous RCS hover thrust while holding W/Up/Space
      let boosting = false;
      if (this.keys.boost && r.boost > 0 && r.battery > 0.1) {
        boosting = true;
        r.boost = Math.max(0, r.boost - 34 * dt);
        r.battery = Math.max(0, r.battery - 1.9 * dt);
        r.thrusterPower = lerp(r.thrusterPower, 1, dt * 14);
        // Upward biased thrust so players can recover from flips too
        r.vy -= 760 * dt;
        r.vx += Math.sin(r.angle) * 145 * dt;
        r.vy = Math.max(r.vy, -370);
        // Gentle self-righting assist while boosting
        const uprightDiff = wrapAngle(slope - r.angle);
        if (Math.abs(uprightDiff) > 0.6) {
          r.angVel += Math.sign(uprightDiff) * 5.2 * dt;
        }
        // Exhaust particles
        const ex = r.x - Math.sin(r.angle) * 16;
        const ey = r.y + Math.cos(r.angle) * 16;
        this.particles.push({
          x: ex + randRange(-5, 5),
          y: ey + randRange(-2, 4),
          vx: r.vx * 0.25 + randRange(-38, 38),
          vy: randRange(120, 240),
          r: randRange(3.5, 7.5),
          color: Math.random() < 0.5 ? '#7ef9ff' : '#ffb86c',
          life: randRange(0.14, 0.28),
          maxLife: 0.28,
          gravity: 40,
        });
      } else {
        r.thrusterPower = lerp(r.thrusterPower, 0, dt * 12);
      }

      // Integrate position
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.wheelRot += (r.vx * dt) / 11;

      // Enforce playable map boundaries (left wall & sky ceiling)
      if (r.x < 60) {
        r.x = 60;
        if (r.vx < 0) r.vx = 0;
      }
      const groundY = this.terrain.getHeight(r.x);
      const minCeilingY = groundY - 520;
      if (r.y < minCeilingY) {
        r.y = minCeilingY;
        if (r.vy < 0) r.vy = 0;
      }

      // Ground contact & suspension
      const rideHeight = 25;

      if (r.y + rideHeight >= groundY) {
        const impactVy = r.vy;
        const angleDiff = Math.abs(wrapAngle(r.angle - slope));

        // Transition from air -> ground
        if (!r.grounded) {
          if (impactVy > 460 || (angleDiff > 1.2 && impactVy > 190)) {
            const dmg = clamp((impactVy - 350) * 0.055 + (angleDiff > 1.2 ? 12 : 0), 6, 36);
            this.damageRover(dmg, 'Hull breached during a hard landing.', 0, -90);
          } else if (r.airTime > 0.7 && angleDiff < 0.48) {
            // Smooth landing bonus!
            const bonus = 100 * this.combo;
            this.score += bonus;
            r.boost = Math.min(100, r.boost + 20);
            this.sound.playStunt();
            this.spawnBurst(r.x, groundY - 4, '#5ce6a0', 10, 140, true);
            this.addFloatingText(r.x, r.y - 50, `PERFECT LANDING +${bonus}`, '#72ffbd', 14);
          } else if (impactVy > 150) {
            this.sound.playImpact(0.25);
            this.shake = Math.max(this.shake, 3);
          }
          this.spawnDustPuff(r.x, groundY - 2, clamp(Math.floor(impactVy / 45), 3, 12), '#d97a49', 1.2);
          r.airTime = 0;
          r.flipAccum = 0;
        }

        r.y = groundY - rideHeight;
        r.vy = 0;
        r.grounded = true;

        // Check capsize / upside down
        if (angleDiff > 1.95) {
          r.flipTimer += dt;
          r.vx *= Math.pow(0.08, dt);
          if (throttle !== 0) {
            // Allow player to rock rover back upright
            r.angle += throttle * 2.1 * dt;
          }
          this.showBanner(`FLIP RISK! PRESS RCS OR A/D (${(2.6 - r.flipTimer).toFixed(1)}s)`, 'danger', 0.3);
          if (r.flipTimer >= 2.6) {
            this.endRun('Rover capsized and lost structural stability.');
            return;
          }
        } else {
          r.flipTimer = Math.max(0, r.flipTimer - dt * 3);
          // Smoothly align chassis to terrain slope
          const diff = wrapAngle(slope - r.angle);
          r.angle += diff * Math.min(1, dt * 11);
          r.angVel = 0;
        }

        // Surface-specific tire dust & rock/steep sparks
        if (Math.abs(r.vx) > 85 && Math.random() < (surfaceType === 'sand' || surfaceType === 'crater' ? 0.72 : 0.42)) {
          const dustCol = surfaceType === 'crater'
            ? 'rgba(138, 66, 38, 0.78)'
            : surfaceType === 'rock'
              ? 'rgba(165, 175, 188, 0.55)'
              : 'rgba(232, 148, 86, 0.75)';
          this.spawnDustPuff(r.x - Math.sign(r.vx) * 28, groundY - 2, 1, dustCol, surfaceType === 'crater' ? 1.05 : 0.75);
        }
        if (surf.spark && (this.keys.brake || Math.abs(throttle) > 0) && Math.abs(r.vx) > 140 && Math.random() < 0.25) {
          this.particles.push({
            x: r.x - Math.sign(r.vx) * 24,
            y: groundY - 3,
            vx: -Math.sign(r.vx) * randRange(40, 110),
            vy: randRange(-90, -30),
            r: randRange(1.5, 2.8),
            color: surfaceType === 'steep' ? '#ff9d42' : '#ffe399',
            life: 0.22,
            maxLife: 0.22,
            gravity: 340,
          });
        }
      } else {
        r.grounded = false;
        r.flipTimer = 0;
      }

      // Per-wheel visual suspension bounce
      const wheelOffsets = [-32, 0, 32];
      for (let i = 0; i < 3; i++) {
        const wx = r.x + Math.cos(r.angle) * wheelOffsets[i];
        const wy = r.y + Math.sin(r.angle) * wheelOffsets[i] + 15;
        const wGround = this.terrain.getHeight(wx);
        const targetOffset = r.grounded ? clamp(wGround - (wy + 11), -9, 9) : 6;
        r.wheelBounce[i] = lerp(r.wheelBounce[i], targetOffset, dt * 16);
      }

      // Camera mast tracks velocity gently
      r.mastAngle = lerp(r.mastAngle, clamp(r.vx / 700, -0.15, 0.25) + Math.sin(this.time * 1.4) * 0.04, dt * 4);

      // Update distance & score
      const distM = Math.max(0, r.x / PPM);
      if (distM > this.maxDistM) {
        this.score += (distM - this.maxDistM) * 2.0;
        this.maxDistM = distM;
      }

      // Level 1 (FIRST CONTACTS) beginner-friendly tutorial prompts
      if (this.currentSector === 0 && this.mode === 'campaign') {
        if (this.tutorialStage === 0 && distM >= 95) {
          this.tutorialStage = 1;
          this.showBanner('PRESS [E] NEAR SAMPLES TO COLLECT RESEARCH DATA', 'info', 3.2);
          this.logComm('Tip: Press [E] near specimens & capsules.', 'info');
          if (!this.save.tutorialDismissed && this.tutorialCardStep < 2) this.showTutorialStep(2);
        } else if (this.tutorialStage === 1 && distM >= 290) {
          this.tutorialStage = 2;
          this.showBanner('PRESS [W / SPACE] TO RCS JUMP OVER BOULDERS', 'info', 3.2);
          this.logComm('Tip: Use [W / Space] to jump over boulders.', 'info');
          if (!this.save.tutorialDismissed && this.tutorialCardStep < 1) this.showTutorialStep(1);
        } else if (this.tutorialStage === 2 && distM >= 1260) {
          this.tutorialStage = 3;
          this.showBanner('EXTRACTION ZONE AHEAD — REACH THE BEACON!', 'info', 3.4);
          this.logComm('Extraction Zone ahead at 1500m!', 'ok');
          if (!this.save.tutorialDismissed) this.showTutorialStep(3);
        }
      }

      // Low battery warning / depletion
      if (r.battery <= 0 && Math.abs(r.vx) < 12) {
        this.endRun('Solar battery completely depleted on the Martian surface.');
        return;
      } else if (r.battery < 22 && this.bannerTimer <= 0 && !r.inSunlight) {
        this.showBanner('LOW BATTERY — SEEK SOLAR CELLS OR SUNLIGHT', 'warn', 1.2);
      }

      // Check Sector Gate (Campaign mode)
      if (this.mode === 'campaign') {
        const gateM = (this.currentSector + 1) * SECTOR_LENGTH_M;
        if (distM >= gateM) {
          if (this.currentSector === 0 || this.currentSector === 1) {
            const secSamples = Math.max(0, this.dataCount - this.sectorSamplesStart);
            const secRelics = Math.max(0, this.relicCount - this.sectorRelicsStart);
            const sampleGoal = cfg.sampleGoal || 10;
            const relicGoal = this.currentSector === 1 ? (cfg.relicGoal || 2) : 0;
            const missingSamples = Math.max(0, sampleGoal - secSamples);
            const missingRelics = Math.max(0, relicGoal - secRelics);

            if (missingSamples > 0 || missingRelics > 0) {
              if (this.extractionLockCooldown <= 0) {
                this.extractionLockCooldown = 2.6;
                this.sound.playWarning();
                const parts = [];
                if (missingSamples > 0) parts.push(`${missingSamples} SAMPLE${missingSamples > 1 ? 'S' : ''}`);
                if (missingRelics > 0) parts.push(`${missingRelics} RELIC${missingRelics > 1 ? 'S' : ''}`);
                this.showBanner(`EXTRACTION LOCKED — NEED ${parts.join(' & ')}`, 'warn', 2.4);
                this.logComm(`Extraction locked: need ${parts.join(' & ').toLowerCase()}.`, 'warn');
              }
            } else {
              this.triggerSectorClear(SECTORS[this.currentSector]);
              return;
            }
          } else {
            this.triggerSectorClear(SECTORS[this.currentSector]);
            return;
          }
        }
      } else {
        const newSector = Math.floor(distM / SECTOR_LENGTH_M);
        if (newSector > this.currentSector) {
          this.currentSector = newSector;
          const nextCfg = SECTORS[newSector % SECTORS.length];
          this.showBanner(`ENTERING ${nextCfg.name}`, 'info', 3.0);
        }
      }

      // Ensure chunked world ahead
      this.ensureWorldGenerated(r.x + 2800);

      // Update interactive entities
      this.updateCollectibles(dt);
      this.updateObstaclesAndHazards(dt, cfg);
      this.updateRelays(dt);
      this.updateScanWaves(dt);
      this.updateParticles(dt);
      this.updateDust(dt, this.stormStrength);

      // Camera smooth follow with forward look-ahead & strict level boundaries
      const targetLook = clamp(r.vx * 0.44 + 135, 110, 290);
      this.camera.lookAhead = lerp(this.camera.lookAhead, targetLook, dt * 3.2);
      const targetCamX = r.x - this.width * 0.34 + (this.camera.lookAhead - 135);
      const targetCamY = Math.min(r.y - this.height * 0.54, this.terrain.getHeight(r.x) - this.height * 0.62);
      this.camera.x = lerp(this.camera.x, targetCamX, dt * 7);
      this.camera.y = lerp(this.camera.y, targetCamY, dt * 4.5);

      const maxCamX = this.mode === 'campaign'
        ? Math.max(0, SECTORS.length * SECTOR_LENGTH_PX - this.width + 240)
        : Infinity;
      this.camera.x = clamp(this.camera.x, 0, maxCamX);
      const minCamY = groundY - this.height * 0.92;
      const maxCamY = groundY - this.height * 0.35;
      this.camera.y = clamp(this.camera.y, minCamY, maxCamY);

      // Sound modulation (motor, wheels, RCS thrusters, wind, music)
      this.sound.updateContinuous(Math.abs(r.vx) / 480, boosting, this.stormStrength, true, r.grounded);

      // Update HUD DOM
      this.updateHUD(cfg, distM);
    }

    updateCollectibles(dt) {
      const r = this.rover;
      const magnetRange = this.scanWaves.length > 0 ? 220 : 72;

      for (const c of this.collectibles) {
        if (c.collected) continue;
        c.bob += dt * 3.1;
        if (c.revealAnim > 0) c.revealAnim = Math.max(0, c.revealAnim - dt * 1.4);

        const dx = r.x - c.x;
        const dy = r.y - c.y;
        const dist = Math.hypot(dx, dy);

        // Mild magnet pull for crystals
        if (c.kind === 'crystal' && dist < magnetRange && dist > 1) {
          const pull = (1 - dist / magnetRange) * 420 * dt;
          c.x += (dx / dist) * pull;
          c.y += (dy / dist) * pull;
        }

        // Auto-reveal relic if rover drives right next to it
        if (c.kind === 'relic' && !c.revealed && dist < 85) {
          c.revealed = true;
          c.y = this.terrain.getHeight(c.x) - 42;
          this.spawnBurst(c.x, c.y, '#7ef9ff', 10, 130);
        }

        // Pickup radius
        if (dist < (c.kind === 'relic' ? 54 : 44)) {
          if (c.kind === 'relic' && !c.revealed) continue;
          c.collected = true;

          if (c.kind === 'crystal') {
            this.dataCount += c.tier;
            const pts = (c.tier === 3 ? 250 : c.tier === 2 ? 120 : 50) * this.combo;
            this.score += pts;
            this.combo = Math.min(8, this.combo + (c.tier >= 2 ? 1 : 0));
            this.comboTimer = 3.2;
            const col = c.tier === 3 ? '#d896ff' : c.tier === 2 ? '#ffd166' : '#7ef9ff';
            this.collectionAnims.push({ x: c.x, y: c.y, color: col, life: 0.38, maxLife: 0.38 });
            this.sound.playPickup(c.tier, this.combo);
            this.spawnBurst(c.x, c.y, col, 10, 160);
            this.addFloatingText(c.x, c.y - 16, `+${pts}`, col, c.tier === 3 ? 16 : 13);
          } else if (c.kind === 'specimen') {
            this.dataCount += 2;
            const pts = 160 * this.combo;
            this.score += pts;
            this.combo = Math.min(8, this.combo + 1);
            this.comboTimer = 3.4;
            this.collectionAnims.push({ x: c.x, y: c.y, color: '#ffbe78', life: 0.42, maxLife: 0.42 });
            this.sound.playPickup(2, this.combo);
            this.spawnBurst(c.x, c.y, '#ffbe78', 12, 170);
            this.addFloatingText(c.x, c.y - 18, `+${pts} SPECIMEN`, '#ffbe78', 14);
          } else if (c.kind === 'capsule') {
            this.dataCount += 3;
            const pts = 280 * this.combo;
            this.score += pts;
            r.battery = Math.min(100, r.battery + 10);
            this.combo = Math.min(8, this.combo + 1);
            this.comboTimer = 3.6;
            this.collectionAnims.push({ x: c.x, y: c.y, color: '#4de8f4', life: 0.45, maxLife: 0.45 });
            this.sound.playPickup(3, this.combo);
            this.spawnBurst(c.x, c.y, '#4de8f4', 15, 190);
            this.addFloatingText(c.x, c.y - 20, `+${pts} DATA CAPSULE`, '#7ef9ff', 15);
            this.logComm('Scientific data capsule secured (+3 samples).', 'info');
          } else if (c.kind === 'battery') {
            r.battery = Math.min(100, r.battery + 30);
            r.boost = Math.min(100, r.boost + 35);
            this.score += 80;
            this.sound.playBattery();
            this.spawnBurst(c.x, c.y, '#ffd166', 12, 160);
            this.addFloatingText(c.x, c.y - 20, '+30% BATTERY', '#ffe066', 14);
          } else if (c.kind === 'repair') {
            r.hull = Math.min(100, r.hull + 28);
            this.score += 80;
            this.sound.playRepair();
            this.spawnBurst(c.x, c.y, '#5ce6a0', 12, 160);
            this.addFloatingText(c.x, c.y - 20, '+28% HULL', '#7affc2', 14);
          } else if (c.kind === 'relic') {
            this.relicCount += 1;
            const pts = 450 * this.combo;
            this.score += pts;
            this.sound.playRelic();
            this.spawnBurst(c.x, c.y, '#7ef9ff', 22, 230);
            this.addFloatingText(c.x, c.y - 24, `RELIC! +${pts}`, '#a8fbff', 18);
            this.logComm('Ancient Martian relic recovered!', 'ok');
          }
        }
      }
      for (let i = this.collectionAnims.length - 1; i >= 0; i--) {
        this.collectionAnims[i].life -= dt;
        if (this.collectionAnims[i].life <= 0) {
          this.collectionAnims.splice(i, 1);
        }
      }
    }

    updateObstaclesAndHazards(dt, cfg) {
      const r = this.rover;

      // Solid Obstacles (always solid — rover cannot pass through or collect)
      for (const o of this.obstacles) {
        if (o.dmgCooldown > 0) o.dmgCooldown -= dt;
        const bx = o.x;
        const by = o.kind === 'equipment' ? o.y - 12 : o.y - o.r * 0.45;
        const dx = r.x - bx;
        const dy = (r.y + 6) - by;
        const dist = Math.hypot(dx, dy);
        const minDist = o.r + 24;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          // Solid overlap separation
          const overlap = minDist - dist;
          r.x += nx * overlap;
          r.y += ny * overlap;
          // Reflect velocity along collision normal
          const vn = r.vx * nx + r.vy * ny;
          if (vn < 0) {
            const restitution = o.kind === 'equipment' ? 0.35 : 0.45;
            r.vx -= (1 + restitution) * vn * nx;
            r.vy -= (1 + restitution) * vn * ny;
          }
          if (o.dmgCooldown <= 0) {
            o.dmgCooldown = 0.85;
            const impactSpeed = Math.abs(vn);
            const baseDmg = o.kind === 'rock' ? 6 : o.kind === 'equipment' ? 12 : 10;
            const dmg = clamp(baseDmg + impactSpeed * 0.024, baseDmg, 24);
            const msg = o.kind === 'equipment'
              ? 'Chassis collided with abandoned scientific equipment.'
              : 'Hull fractured against a Martian boulder.';
            this.damageRover(dmg, msg, nx * 85, Math.min(-95, ny * 125));
            this.spawnBurst(bx, by, o.kind === 'equipment' ? '#9eb0c2' : '#b85a36', 12, 190);
          }
        }
      }

      // Rolling Rocks (independent slope-rolling physics + collision)
      for (let i = this.rollingRocks.length - 1; i >= 0; i--) {
        const rr = this.rollingRocks[i];
        if (rr.dmgCooldown > 0) rr.dmgCooldown -= dt;
        const rSlope = this.terrain.getSlope(rr.x);
        rr.vx += Math.sin(rSlope) * 420 * dt;
        rr.vx = clamp(rr.vx, -320, 220);
        rr.vy += GRAVITY * dt;
        rr.x += rr.vx * dt;
        rr.y += rr.vy * dt;
        rr.rot += (rr.vx * dt) / rr.r;

        const rGround = this.terrain.getHeight(rr.x);
        if (rr.y + rr.r >= rGround) {
          rr.y = rGround - rr.r;
          if (rr.vy > 110) {
            rr.vy = -rr.vy * 0.32;
            this.spawnDustPuff(rr.x, rGround - 2, 2, 'rgba(218, 124, 72, 0.6)', 0.6);
          } else {
            rr.vy = 0;
          }
        }

        // Collision with rover
        const dx = r.x - rr.x;
        const dy = r.y - rr.y;
        const dist = Math.hypot(dx, dy);
        const minDist = rr.r + 24;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          r.x += nx * (minDist - dist);
          r.y += ny * (minDist - dist);
          if (rr.dmgCooldown <= 0) {
            rr.dmgCooldown = 0.85;
            this.damageRover(15, 'Struck by a rolling Martian boulder.', nx * 130, -140);
            this.spawnBurst(rr.x, rr.y, '#ff9c66', 14, 210);
          }
        }

        if (rr.x < r.x - 1000) {
          this.rollingRocks.splice(i, 1);
        }
      }

      // Dust Devils
      for (const d of this.dustDevils) {
        d.phase += dt * 1.3;
        d.x = d.baseX + Math.sin(d.phase) * 90;
        if (d.cooldown > 0) d.cooldown -= dt;
        const gy = this.terrain.getHeight(d.x);
        if (Math.abs(r.x - d.x) < d.w * 0.8 && r.y > gy - d.h && r.y < gy + 20) {
          r.vy -= 420 * dt;
          r.vx -= 140 * dt;
          r.angVel += Math.sin(this.time * 12) * 5 * dt;
          if (d.cooldown <= 0) {
            d.cooldown = 1.0;
            this.damageRover(9, 'Rover battered inside a Martian dust devil.', -60, -140);
          }
        }
      }

      // Gas/Magma Geysers
      for (const g of this.geysers) {
        g.timer = (g.timer + dt) % g.cycle;
        if (g.cooldown > 0) g.cooldown -= dt;
        const erupting = g.timer > g.cycle - 1.1;
        if (erupting) {
          if (Math.random() < 0.8) {
            this.particles.push({
              x: g.x + randRange(-14, 14),
              y: g.y - 6,
              vx: randRange(-35, 35),
              vy: randRange(-420, -250),
              r: randRange(5, 11),
              color: Math.random() < 0.45 ? '#ffae42' : '#ff5e3a',
              life: randRange(0.28, 0.55),
              maxLife: 0.55,
              gravity: 120,
            });
          }
          if (Math.abs(r.x - g.x) < 34 && r.y > g.y - 230 && g.cooldown <= 0) {
            g.cooldown = 0.9;
            this.damageRover(18, 'Thermal vent eruption damaged the chassis.', 0, -290);
          }
        }
      }

      // Micrometeorites (Sector 2+)
      if (cfg.meteorRate > 0) {
        this.meteorSpawnTimer -= dt;
        if (this.meteorSpawnTimer <= 0) {
          this.meteorSpawnTimer = randRange(1.8, 3.8) / Math.max(0.3, cfg.meteorRate);
          const tx = r.x + randRange(220, 720);
          this.meteors.push({
            x: tx + randRange(160, 280),
            y: this.camera.y - 120,
            vx: -240,
            vy: 420,
            r: randRange(10, 15),
          });
        }
      }

      for (let i = this.meteors.length - 1; i >= 0; i--) {
        const m = this.meteors[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (Math.random() < 0.75) {
          this.particles.push({
            x: m.x,
            y: m.y,
            vx: randRange(-25, 25),
            vy: randRange(-30, 10),
            r: randRange(3, 6.5),
            color: Math.random() < 0.5 ? '#ffd166' : '#ff6b35',
            life: 0.25,
            maxLife: 0.25,
            gravity: 0,
          });
        }
        // Check rover hit
        if (Math.hypot(m.x - r.x, m.y - r.y) < m.r + 28) {
          this.damageRover(22, 'Direct micrometeorite impact destroyed the rover.', -110, -160);
          this.spawnBurst(m.x, m.y, '#ff9c4a', 18, 250);
          this.meteors.splice(i, 1);
          continue;
        }
        // Check ground impact
        if (m.y >= this.terrain.getHeight(m.x)) {
          this.spawnBurst(m.x, this.terrain.getHeight(m.x) - 4, '#ff7b3b', 14, 210, true);
          this.shake = Math.max(this.shake, 5);
          if (Math.abs(m.x - r.x) < 600) {
            this.sound.playImpact(0.38);
          }
          this.meteors.splice(i, 1);
        }
      }
    }

    updateRelays(dt) {
      const r = this.rover;
      for (const rel of this.relays) {
        rel.pulse += dt * 3;
        if (!rel.activated && r.x >= rel.x - 18) {
          rel.activated = true;
          if (!rel.isSectorGate || this.mode === 'endless') {
            r.hull = Math.min(100, r.hull + 20);
            r.battery = Math.min(100, r.battery + 35);
            r.boost = 100;
            this.score += 200;
            this.sound.playCheckpoint();
            this.spawnBurst(rel.x, rel.y - 75, '#5ce6a0', 18, 190);
            this.addFloatingText(rel.x, rel.y - 95, 'RELAY UPLINK! +200', '#7affc2', 16);
            this.showBanner(`COMM RELAY ${rel.meter}m — SYSTEMS RECHARGED`, 'info', 2.2);
            this.logComm(`Relay ${rel.meter}m linked (+Hull/Bat).`, 'ok');

            const marker = this.ui.relayMarkers.querySelector(`[data-meter="${rel.meter}"]`);
            if (marker) marker.classList.add('reached');
          }
        }
      }
    }

    updateScanWaves(dt) {
      for (let i = this.scanWaves.length - 1; i >= 0; i--) {
        const w = this.scanWaves[i];
        w.r += 760 * dt;
        w.alpha = clamp(1 - w.r / w.maxR, 0, 1);
        if (w.r >= w.maxR) this.scanWaves.splice(i, 1);
      }
    }

    updateParticles(dt) {
      if (this.particles.length > 220) {
        this.particles.splice(0, this.particles.length - 220);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const t = this.floatingTexts[i];
        t.life -= dt;
        if (t.life <= 0) {
          this.floatingTexts.splice(i, 1);
          continue;
        }
        t.y += t.vy * dt;
      }
    }

    updateDust(dt, stormStr) {
      const speedMult = 1 + stormStr * 5.2;
      for (const d of this.ambientDust) {
        d.x -= d.speed * speedMult * dt;
        d.y += Math.sin(this.time * 1.4 + d.x * 10) * 0.015 * dt;
        if (d.x < -0.05) {
          d.x = 1.05;
          d.y = Math.random();
        }
      }
    }

    updateHUD(cfg, distM) {
      const r = this.rover;
      const hullPct = Math.round(r.hull);
      const batPct = Math.round(r.battery);
      const boostPct = Math.round(r.boost);

      this.ui.hullBar.style.width = `${hullPct}%`;
      this.ui.hullBar.classList.toggle('low', hullPct <= 28);
      this.ui.hullVal.textContent = `${hullPct}%`;
      this.ui.hullGauge.classList.toggle('critical', hullPct <= 28);

      this.ui.batBar.style.width = `${batPct}%`;
      this.ui.batVal.textContent = `${batPct}%`;
      this.ui.batGauge.classList.toggle('critical', batPct <= 22);

      this.ui.boostBar.style.width = `${boostPct}%`;
      this.ui.boostVal.textContent = `${boostPct}%`;

      this.ui.sectorTag.textContent = this.mode === 'endless' ? `ZONE ${this.currentSector + 1}` : cfg.tag;
      this.ui.sectorName.textContent = cfg.name;

      const sectorStartM = this.currentSector * SECTOR_LENGTH_M;
      const progress = clamp((distM - sectorStartM) / SECTOR_LENGTH_M, 0, 1);
      this.ui.distFill.style.width = `${progress * 100}%`;
      this.ui.roverDot.style.left = `${progress * 100}%`;
      this.ui.distVal.textContent = `${Math.floor(distM)}m`;
      this.ui.speedVal.textContent = `${Math.abs(r.vx / PPM).toFixed(1)} m/s`;
      this.ui.goalVal.textContent = this.mode === 'campaign'
        ? `/ ${(this.currentSector + 1) * SECTOR_LENGTH_M}m`
        : 'ENDLESS';

      this.ui.scoreVal.textContent = Math.floor(this.score).toLocaleString();
      this.ui.dataVal.textContent = String(this.dataCount);
      if (this.ui.hudTimer) {
        const totalSec = Math.floor(this.missionElapsed);
        const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
        const ss = String(totalSec % 60).padStart(2, '0');
        this.ui.hudTimer.textContent = `${mm}:${ss}`;
      }
      if (this.ui.hudMissionStatus) {
        const secDist = clamp(distM - sectorStartM, 0, SECTOR_LENGTH_M);
        const secSamples = Math.max(0, this.dataCount - this.sectorSamplesStart);
        const secRelics = Math.max(0, this.relicCount - this.sectorRelicsStart);
        const sGoal = cfg.sampleGoal || 15;
        const rGoal = cfg.relicGoal || 1;
        const doneCount = (secDist >= SECTOR_LENGTH_M ? 1 : 0) + (secSamples >= sGoal ? 1 : 0) + (secRelics >= rGoal ? 1 : 0);
        if (hullPct <= 28) {
          this.ui.hudMissionStatus.textContent = `OBJ ${doneCount}/3 • LOW HULL`;
          this.ui.hudMissionStatus.className = 'hud-status warn';
        } else if (this.stormActive) {
          this.ui.hudMissionStatus.textContent = `OBJ ${doneCount}/3 • STORM`;
          this.ui.hudMissionStatus.className = 'hud-status warn';
        } else if (secSamples >= sGoal && (this.currentSector === 0 || secRelics >= rGoal)) {
          this.ui.hudMissionStatus.textContent = `OBJ ${doneCount}/3 • EXTRACT READY`;
          this.ui.hudMissionStatus.className = 'hud-status ready';
        } else {
          this.ui.hudMissionStatus.textContent = `OBJ ${doneCount}/3 • ACTIVE`;
          this.ui.hudMissionStatus.className = 'hud-status';
        }
      }
      if (this.ui.fpsVal) {
        this.ui.fpsVal.textContent = `${this.engine.fps} FPS`;
      }

      if (this.combo > 1) {
        this.ui.comboBadge.textContent = `x${this.combo}`;
        this.ui.comboBadge.classList.remove('hidden');
      } else {
        this.ui.comboBadge.classList.add('hidden');
      }

      if (this.scanCooldown > 0) {
        this.ui.scanBtnHud.classList.add('cooling');
        this.ui.scanCd.textContent = `${Math.ceil(this.scanCooldown)}`;
      } else {
        this.ui.scanBtnHud.classList.remove('cooling');
        this.ui.scanCd.textContent = '';
      }

      // Viewport edge glow state
      if (this.ui.edgeGlow) {
        if (hullPct <= 28 || r.flipTimer > 0.25) {
          this.ui.edgeGlow.className = 'status-edge-glow danger';
        } else if (this.stormStrength > 0.25) {
          this.ui.edgeGlow.className = 'status-edge-glow storm';
        } else {
          this.ui.edgeGlow.className = 'status-edge-glow';
        }
      }

      // Mission Control Panel live telemetry & objectives
      if (this.missionPanelOpen && this.ui.mpSectorCode) {
        this.ui.mpSectorCode.textContent = this.mode === 'endless' ? `ZONE-0${this.currentSector + 1}` : cfg.code;
        this.ui.mpSectorTitle.textContent = cfg.name;
        this.ui.mpCoords.textContent = cfg.coords;

        if (this.stormActive || this.stormStrength > 0.28) {
          this.ui.mpEnvBadge.textContent = 'STORM';
          this.ui.mpEnvBadge.className = 'env-badge storm';
        } else if (r.inSunlight) {
          this.ui.mpEnvBadge.textContent = 'SOLAR+';
          this.ui.mpEnvBadge.className = 'env-badge solar';
        } else {
          this.ui.mpEnvBadge.textContent = 'CLEAR';
          this.ui.mpEnvBadge.className = 'env-badge clear';
        }

        // Objectives
        const secDist = clamp(distM - sectorStartM, 0, SECTOR_LENGTH_M);
        const secSamples = Math.max(0, this.dataCount - this.sectorSamplesStart);
        const secRelics = Math.max(0, this.relicCount - this.sectorRelicsStart);
        const sampleGoal = cfg.sampleGoal || 15;
        const relicGoal = cfg.relicGoal || 1;

        const d1 = secDist >= SECTOR_LENGTH_M;
        const d2 = secSamples >= sampleGoal;
        const d3 = secRelics >= relicGoal;
        const doneCount = (d1 ? 1 : 0) + (d2 ? 1 : 0) + (d3 ? 1 : 0);
        this.ui.mpObjCount.textContent = `${doneCount}/3`;

        this.ui.objTraverse.classList.toggle('done', d1);
        this.ui.objTraverseVal.textContent = `${Math.floor(secDist)} / ${SECTOR_LENGTH_M}m`;
        this.ui.objTraverseFill.style.width = `${clamp((secDist / SECTOR_LENGTH_M) * 100, 0, 100)}%`;

        this.ui.objSamples.classList.toggle('done', d2);
        const remSamples = Math.max(0, sampleGoal - secSamples);
        this.ui.objSamplesVal.textContent = d2
          ? `${sampleGoal} / ${sampleGoal} ✓`
          : `${secSamples} / ${sampleGoal} (${remSamples} left)`;
        this.ui.objSamplesFill.style.width = `${clamp((secSamples / sampleGoal) * 100, 0, 100)}%`;

        this.ui.objRelics.classList.toggle('done', d3);
        const remRelics = Math.max(0, relicGoal - secRelics);
        this.ui.objRelicsVal.textContent = d3
          ? `${relicGoal} / ${relicGoal} ✓`
          : `${secRelics} / ${relicGoal} (${remRelics} left)`;
        this.ui.objRelicsFill.style.width = `${clamp((secRelics / relicGoal) * 100, 0, 100)}%`;

        if (d2 && !this.objLogged.samples) {
          this.objLogged.samples = true;
          this.logComm('Objective complete: Sample quota met!', 'ok');
        }
        if (d3 && !this.objLogged.relics) {
          this.objLogged.relics = true;
          this.logComm('Objective complete: Relic secured!', 'ok');
        }

        // Rover Telemetry cells
        const pitchDeg = Math.round((-wrapAngle(r.angle) * 180) / Math.PI);
        const altM = Math.max(0, (this.terrain.getHeight(r.x) - 25 - r.y) / PPM);
        this.ui.telePitch.textContent = `${pitchDeg >= 0 ? '+' : ''}${pitchDeg}°`;
        this.ui.teleAlt.textContent = `${altM.toFixed(1)}m`;
        this.ui.teleWind.textContent = this.stormStrength > 0.6 ? 'HIGH' : this.stormStrength > 0.2 ? 'MOD' : 'LOW';
        this.ui.teleScan.textContent = this.scanCooldown > 0 ? `${this.scanCooldown.toFixed(1)}s` : 'READY';
        this.ui.teleScan.style.color = this.scanCooldown > 0 ? '#ffae42' : '#4de8f4';
        if (this.ui.teleSurface) {
          const sInfo = SURFACE_PROPS[r.surfaceType || 'sand'];
          this.ui.teleSurface.textContent = r.grounded ? sInfo.label : 'AIRBORNE';
          this.ui.teleSurface.style.color = r.grounded ? sInfo.color : '#4de8f4';
        }

        // Mini radar blip for nearest uncollected relic within 900px
        let nearest = null;
        let nearestDist = 900;
        for (const c of this.collectibles) {
          if (c.collected || c.kind !== 'relic') continue;
          const d = Math.hypot(c.x - r.x, c.y - r.y);
          if (d < nearestDist) {
            nearestDist = d;
            nearest = c;
          }
        }
        if (nearest) {
          const rx = clamp((nearest.x - r.x) / 900, -1, 1);
          const ry = clamp((nearest.y - r.y) / 900, -1, 1);
          this.ui.radarBlip.style.left = `${50 + rx * 38}%`;
          this.ui.radarBlip.style.top = `${50 + ry * 38}%`;
          this.ui.radarBlip.classList.remove('hidden');
        } else {
          this.ui.radarBlip.classList.add('hidden');
        }
      }
    }

    // -------------------------- Rendering Pipeline --------------------------
    render(ctx, engine) {
      const cfg = this.terrain.getSectorConfigForX(Math.max(0, this.rover.x));

      // 1. Sky, Celestials, Parallax Mountains & Atmospheric Haze (screen space)
      this.terrainRenderer.drawBackdrop(ctx, engine, {
        cfg,
        stars: this.stars,
        time: this.time,
        stormStrength: this.stormStrength,
        camera: this.camera,
      });

      // 2. Scaled World Space with exact frustum bounds for culling
      const bounds = engine.beginWorld(ctx, this.camera, this.shake);

      this.terrainRenderer.drawSunZones(ctx, bounds, this.sunZones, this.terrain);
      this.terrainRenderer.drawRelays(ctx, bounds, this.relays);
      this.terrainRenderer.drawSurface(ctx, bounds, cfg, this.terrain, this.bgPebbles);

      this.obstacleRenderer.drawHazards(
        ctx,
        bounds,
        this.obstacles,
        this.dustDevils,
        this.geysers,
        this.terrain,
        this.time,
        this.rollingRocks
      );

      this.collectibleRenderer.drawCollectibles(ctx, bounds, this.collectibles, this.time, this.rover);
      this.collectibleRenderer.drawCollectionAnims(ctx, this.collectionAnims);
      this.collectibleRenderer.drawScanWaves(ctx, this.scanWaves);

      this.roverRenderer.draw(ctx, this.rover, this.time, this.stormStrength);

      this.obstacleRenderer.drawMeteors(ctx, bounds, this.meteors, this.terrain, this.time);
      this.drawParticles(ctx);
      this.drawFloatingTexts(ctx);

      engine.endWorld(ctx);

      // 3. Screen-Space Wind, Dust Storm, Hazard Warnings & Damage Vignette
      this.drawDustAndStormOverlay(ctx, engine.width, engine.height);

      // Edge warning indicator for approaching rolling rocks
      for (const rr of this.rollingRocks) {
        if (rr.x > bounds.right - 20 && rr.x < bounds.right + 520) {
          const wy = clamp((rr.y - this.camera.y) * engine.viewScale, 110, engine.height - 60);
          const pulse = 0.55 + 0.45 * Math.sin(this.time * 18);
          ctx.save();
          ctx.globalAlpha = pulse;
          ctx.fillStyle = '#ff5238';
          ctx.beginPath();
          ctx.arc(engine.width - 28, wy, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff5ed';
          ctx.font = '900 15px Segoe UI, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', engine.width - 28, wy + 1);
          ctx.restore();
          break;
        }
      }

      if (this.hitFlash > 0) {
        const w = engine.width;
        const h = engine.height;
        const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
        vig.addColorStop(0, 'rgba(255,60,40,0)');
        vig.addColorStop(1, `rgba(255,65,45,${this.hitFlash * 0.65})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
      }

      if (this.state === 'playing' || this.state === 'paused') {
        this.renderMinimap();
      }
    }

    renderMinimap() {
      const mctx = this.minimapCtx;
      const canvas = this.ui.minimapCanvas;
      if (!mctx || !canvas) return;
      const mw = canvas.width;
      const mh = canvas.height;
      const r = this.rover;
      const minX = r.x - 850;
      const maxX = r.x + 1550;
      const span = maxX - minX;
      const toMX = (wx) => ((wx - minX) / span) * mw;
      const toMY = (wy) => clamp(((wy - 220) / 440) * mh, 4, mh - 4);

      mctx.clearRect(0, 0, mw, mh);

      // Subtle radar grid
      mctx.strokeStyle = 'rgba(255, 118, 56, 0.14)';
      mctx.lineWidth = 1;
      mctx.beginPath();
      mctx.moveTo(0, mh * 0.5);
      mctx.lineTo(mw, mh * 0.5);
      mctx.moveTo(mw * 0.35, 0);
      mctx.lineTo(mw * 0.35, mh);
      mctx.stroke();

      // Terrain silhouette
      mctx.beginPath();
      mctx.moveTo(0, mh);
      for (let px = 0; px <= mw; px += 6) {
        const wx = minX + (px / mw) * span;
        mctx.lineTo(px, toMY(this.terrain.getHeight(wx)));
      }
      mctx.lineTo(mw, mh);
      mctx.closePath();
      mctx.fillStyle = 'rgba(189, 76, 44, 0.38)';
      mctx.fill();
      mctx.strokeStyle = 'rgba(255, 168, 112, 0.65)';
      mctx.lineWidth = 1.2;
      mctx.stroke();

      // Map boundaries (left deployment wall & campaign end)
      if (60 >= minX && 60 <= maxX) {
        const bx = toMX(60);
        mctx.strokeStyle = '#ff5252';
        mctx.lineWidth = 2;
        mctx.beginPath();
        mctx.moveTo(bx, 0);
        mctx.lineTo(bx, mh);
        mctx.stroke();
      }
      if (this.mode === 'campaign') {
        const endX = SECTORS.length * SECTOR_LENGTH_PX;
        if (endX >= minX && endX <= maxX) {
          const ex = toMX(endX);
          mctx.strokeStyle = '#ffd166';
          mctx.lineWidth = 2;
          mctx.beginPath();
          mctx.moveTo(ex, 0);
          mctx.lineTo(ex, mh);
          mctx.stroke();
        }
      }

      // Extraction points & Comm Relays
      for (const rel of this.relays) {
        if (rel.x < minX || rel.x > maxX) continue;
        const rx = toMX(rel.x);
        const ry = toMY(rel.y);
        mctx.strokeStyle = rel.isSectorGate ? '#ffd166' : '#4bf0a0';
        mctx.lineWidth = rel.isSectorGate ? 2 : 1.4;
        mctx.beginPath();
        mctx.moveTo(rx, ry);
        mctx.lineTo(rx, Math.max(4, ry - (rel.isSectorGate ? 28 : 16)));
        mctx.stroke();
      }

      // Research samples (crystals, specimens, capsules, relics)
      for (const c of this.collectibles) {
        if (c.collected || c.x < minX || c.x > maxX) continue;
        if (c.kind === 'battery' || c.kind === 'repair') continue;
        mctx.fillStyle = c.kind === 'relic' ? '#ffd166' : '#4de8f4';
        mctx.fillRect(toMX(c.x) - 1.5, toMY(c.y) - 1.5, 3, 3);
      }

      // Static obstacles
      mctx.fillStyle = '#ff9f43';
      for (const o of this.obstacles) {
        if (o.x < minX || o.x > maxX) continue;
        mctx.fillRect(toMX(o.x) - 2, toMY(o.y) - 4, 4, 4);
      }

      // Dynamic hazards (rolling rocks, dust devils, geysers, meteors)
      mctx.fillStyle = '#ff4757';
      for (const rr of this.rollingRocks) {
        if (rr.x < minX || rr.x > maxX) continue;
        mctx.beginPath();
        mctx.arc(toMX(rr.x), toMY(rr.y), 2.5, 0, Math.PI * 2);
        mctx.fill();
      }
      for (const d of this.dustDevils) {
        if (d.x < minX || d.x > maxX) continue;
        mctx.fillRect(toMX(d.x) - 1.5, toMY(this.terrain.getHeight(d.x)) - 10, 3, 10);
      }
      for (const g of this.geysers) {
        if (g.x < minX || g.x > maxX) continue;
        mctx.fillRect(toMX(g.x) - 2, toMY(g.y) - 3, 4, 3);
      }
      for (const m of this.meteors) {
        if (m.x < minX || m.x > maxX) continue;
        mctx.beginPath();
        mctx.arc(toMX(m.x), toMY(m.y), 2.5, 0, Math.PI * 2);
        mctx.fill();
      }

      // Rover position marker
      const rmx = toMX(r.x);
      const rmy = toMY(r.y);
      mctx.fillStyle = '#ffffff';
      mctx.strokeStyle = '#ff6a2b';
      mctx.lineWidth = 1.6;
      mctx.beginPath();
      mctx.arc(rmx, rmy, 4, 0, Math.PI * 2);
      mctx.fill();
      mctx.stroke();
    }
    drawParticles(ctx) {
      for (const p of this.particles) {
        const a = clamp(p.life / p.maxLife, 0, 1);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.45 + 0.55 * a), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    drawFloatingTexts(ctx) {
      ctx.textAlign = 'center';
      for (const t of this.floatingTexts) {
        const a = clamp(t.life / t.maxLife, 0, 1);
        ctx.globalAlpha = a;
        ctx.font = `900 ${t.size}px Segoe UI, sans-serif`;
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(18, 8, 16, 0.8)';
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.globalAlpha = 1;
    }

    drawDustAndStormOverlay(ctx, w, h) {
      // Drifting ambient dust specks
      for (const d of this.ambientDust) {
        const alpha = d.alpha * (0.65 + this.stormStrength * 0.9);
        ctx.fillStyle = `rgba(245, 178, 130, ${alpha})`;
        ctx.beginPath();
        ctx.arc(d.x * w, d.y * h, d.r * (1 + this.stormStrength * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }

      // Storm fog, reduced visibility vignette & high-speed wind streaks
      const stormVis = this.stormStrength * (this.save.reducedStorms ? 0.45 : 1.0);
      if (stormVis > 0.04) {
        ctx.fillStyle = `rgba(176, 78, 42, ${stormVis * 0.28})`;
        ctx.fillRect(0, 0, w, h);

        // Reduced visibility radial fog during heavy storms
        if (stormVis > 0.2) {
          const visGrad = ctx.createRadialGradient(w * 0.42, h * 0.55, Math.min(w, h) * 0.18, w * 0.42, h * 0.55, Math.max(w, h) * 0.72);
          visGrad.addColorStop(0, 'rgba(28, 10, 8, 0)');
          visGrad.addColorStop(1, `rgba(28, 10, 8, ${stormVis * 0.58})`);
          ctx.fillStyle = visGrad;
          ctx.fillRect(0, 0, w, h);
        }

        ctx.strokeStyle = `rgba(255, 200, 152, ${stormVis * 0.26})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const streakCount = this.save.reducedStorms ? 8 : 16;
        for (let i = 0; i < streakCount; i++) {
          const sx = ((this.time * 920 + i * 197) % (w + 260)) - 130;
          const sy = (i * 93) % h;
          ctx.moveTo(w - sx, sy);
          ctx.lineTo(w - sx - 110, sy + 14);
        }
        ctx.stroke();
      }
    }
  }

  // Bootstrap once DOM is ready
  window.addEventListener('DOMContentLoaded', () => {
    window.marsRoverGame = new MarsRoverGame();
  });
})();
