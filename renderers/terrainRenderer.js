/* ==========================================================================
   ARES-7 // Terrain & Atmosphere Rendering System
   Renders cached Martian sky gradients, celestials (Phobos, Deimos, Probe),
   parallax mesas with rim lighting, valley dust haze, sunlight beams,
   Comm Relays, textured red soil, geological strata, craterlets, and rocks.
   ========================================================================== */

(function (global) {
  'use strict';

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function hash1(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  class TerrainRenderer {
    constructor() {
      this.skyCache = { key: '', grad: null };
      this.hazeCache = { key: '', grad: null };
      this.soilPattern = null;
      this.initSoilPattern();
    }

    initSoilPattern() {
      if (typeof document === 'undefined') return;
      const tile = document.createElement('canvas');
      tile.width = 128;
      tile.height = 128;
      const tctx = tile.getContext('2d');
      if (!tctx) return;

      // Subtle mineral grit & iron-oxide speckles (tiled seamlessly)
      for (let i = 0; i < 420; i++) {
        const x = hash1(i * 3.1) * 128;
        const y = hash1(i * 7.3 + 19) * 128;
        const r = 0.6 + hash1(i * 11.7) * 1.8;
        const light = hash1(i * 5.9) > 0.5;
        tctx.fillStyle = light ? 'rgba(255, 198, 150, 0.08)' : 'rgba(28, 6, 4, 0.14)';
        tctx.beginPath();
        tctx.arc(x, y, r, 0, Math.PI * 2);
        tctx.fill();
      }
      this.soilPattern = tctx.createPattern(tile, 'repeat');
    }

    drawBackdrop(ctx, engine, state) {
      const w = engine.width;
      const h = engine.height;
      const { cfg, stars, time, stormStrength, camera } = state;

      // Cached sky gradient (rebuilt only on sector or height change)
      const skyKey = `${cfg.index}:${h}`;
      if (this.skyCache.key !== skyKey) {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, cfg.skyTop);
        g.addColorStop(0.5, cfg.skyMid);
        g.addColorStop(1, cfg.skyHorizon);
        this.skyCache = { key: skyKey, grad: g };
      }
      ctx.fillStyle = this.skyCache.grad;
      ctx.fillRect(0, 0, w, h);

      this.drawCelestials(ctx, w, h, stars, time, stormStrength);

      // 3-layer parallax Martian mountain silhouettes with sunlit rim highlights
      this.drawParallaxMountains(ctx, w, h, camera.x, 0.07, h * 0.60, 94, 0.0020, cfg.farMountain, 1.3, false);
      this.drawValleyMist(ctx, w, h * 0.58, 90, time, camera.x * 0.12, stormStrength, 0.12);
      this.drawParallaxMountains(ctx, w, h, camera.x, 0.17, h * 0.67, 68, 0.0033, cfg.midMountain, 3.8, true);
      this.drawValleyMist(ctx, w, h * 0.66, 80, time + 4, camera.x * 0.24, stormStrength, 0.16);
      this.drawParallaxMountains(ctx, w, h, camera.x, 0.31, h * 0.74, 50, 0.0048, cfg.nearMountain, 7.1, true);

      // Cached horizon atmospheric haze
      const hazeKey = `${cfg.index}:${h}`;
      if (this.hazeCache.key !== hazeKey) {
        const g = ctx.createLinearGradient(0, h * 0.45, 0, h);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, cfg.hazeColor);
        this.hazeCache = { key: hazeKey, grad: g };
      }
      ctx.fillStyle = this.hazeCache.grad;
      ctx.fillRect(0, h * 0.45, w, h * 0.55);
    }

    drawValleyMist(ctx, w, baseY, height, time, offsetX, stormStrength, baseAlpha) {
      const alpha = baseAlpha + stormStrength * 0.18;
      const grad = ctx.createLinearGradient(0, baseY - height * 0.5, 0, baseY + height * 0.6);
      grad.addColorStop(0, 'rgba(255, 162, 108, 0)');
      grad.addColorStop(0.5, `rgba(242, 142, 92, ${alpha})`);
      grad.addColorStop(1, 'rgba(214, 104, 62, 0)');
      ctx.fillStyle = grad;
      const drift = Math.sin(time * 0.35 + offsetX * 0.002) * 14;
      ctx.fillRect(0, baseY - height * 0.5 + drift, w, height);
    }

    drawCelestials(ctx, w, h, stars, time, stormStrength) {
      const starFade = 1 - stormStrength * 0.65;
      if (starFade > 0.05) {
        ctx.fillStyle = '#fff6eb';
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const tw = 0.65 + 0.35 * Math.sin(time * 2.1 + s.twinkle);
          ctx.globalAlpha = s.alpha * tw * starFade;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Pale blue Earth star
      const earthX = w * 0.74;
      const earthY = h * 0.16;
      ctx.fillStyle = 'rgba(135, 220, 255, 0.32)';
      ctx.beginPath();
      ctx.arc(earthX, earthY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9fe6ff';
      ctx.beginPath();
      ctx.arc(earthX, earthY, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Sun halo near Martian horizon
      const sunX = w * 0.8;
      const sunY = h * 0.38;
      const sunR = Math.max(120, Math.min(200, w * 0.15));
      const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, sunR);
      sunGrad.addColorStop(0, 'rgba(255, 240, 210, 0.92)');
      sunGrad.addColorStop(0.18, 'rgba(255, 198, 130, 0.52)');
      sunGrad.addColorStop(1, 'rgba(255, 140, 80, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();

      // Phobos moon
      const px = w * 0.22;
      const py = h * 0.21;
      ctx.save();
      ctx.globalAlpha = 0.82 * (1 - stormStrength * 0.5);
      ctx.fillStyle = '#d9bfa8';
      ctx.beginPath();
      ctx.ellipse(px, py, 24, 20, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a3806a';
      ctx.beginPath();
      ctx.arc(px - 6, py - 3, 5.5, 0, Math.PI * 2);
      ctx.arc(px + 9, py + 5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Deimos (smaller outer moon)
      const dx = w * 0.35;
      const dy = h * 0.13;
      ctx.save();
      ctx.globalAlpha = 0.72 * (1 - stormStrength * 0.55);
      ctx.fillStyle = '#e5cfc0';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 8, 6.5, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Distant orbital relay satellite
      const satX = ((time * 14) % (w + 160)) - 80;
      const satY = h * 0.11 + Math.sin(time * 0.6) * 8;
      ctx.save();
      ctx.globalAlpha = 0.55 * (1 - stormStrength * 0.7);
      ctx.fillStyle = '#cceeff';
      ctx.fillRect(satX - 2, satY - 1, 4, 2);
      ctx.fillStyle = '#ffae42';
      ctx.fillRect(satX - 6, satY - 0.5, 3, 1);
      ctx.fillRect(satX + 3, satY - 0.5, 3, 1);
      ctx.restore();
    }

    drawParallaxMountains(ctx, w, h, camX, parallax, baseY, amp, freq, color, phase, rimLight) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, h);
      const step = w > 1400 ? 32 : 26;
      const ridgePts = [];
      for (let sx = 0; sx <= w + step; sx += step) {
        const wx = sx + camX * parallax;
        const m1 = Math.sin(wx * freq + phase) * amp;
        const m2 = Math.cos(wx * freq * 2.25 + phase * 1.6) * amp * 0.42;
        const mesa = clamp(m1 + m2, -amp * 0.72, amp * 0.85);
        const py = baseY - mesa;
        ridgePts.push(sx, py);
        ctx.lineTo(sx, py);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      if (rimLight && ridgePts.length >= 4) {
        ctx.beginPath();
        for (let i = 0; i < ridgePts.length; i += 2) {
          if (i === 0) ctx.moveTo(ridgePts[i], ridgePts[i + 1]);
          else ctx.lineTo(ridgePts[i], ridgePts[i + 1]);
        }
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(255, 178, 122, 0.16)';
        ctx.stroke();
      }
    }

    drawSunZones(ctx, bounds, sunZones, terrain) {
      const topY = bounds.top - 40;
      for (let i = 0; i < sunZones.length; i++) {
        const s = sunZones[i];
        if (s.x + s.w < bounds.left - 120 || s.x > bounds.right + 120) continue;
        const endGround = terrain.getHeight(s.x + s.w);
        const startGround = terrain.getHeight(s.x);
        const grad = ctx.createLinearGradient(s.x, topY, s.x + s.w * 0.5, (startGround + endGround) * 0.5);
        grad.addColorStop(0, 'rgba(255, 224, 130, 0)');
        grad.addColorStop(0.55, 'rgba(255, 220, 120, 0.16)');
        grad.addColorStop(1, 'rgba(255, 232, 150, 0.04)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(s.x + 120, topY);
        ctx.lineTo(s.x + s.w + 120, topY);
        ctx.lineTo(s.x + s.w, endGround + 60);
        ctx.lineTo(s.x, startGround + 60);
        ctx.closePath();
        ctx.fill();
      }
    }

    drawRelays(ctx, bounds, relays) {
      for (let i = 0; i < relays.length; i++) {
        const rel = relays[i];
        if (rel.x < bounds.left - 160 || rel.x > bounds.right + 160) continue;
        const y = rel.y;
        const color = rel.activated ? '#5ce6a0' : rel.isSectorGate ? '#ffd166' : '#7ef9ff';

        if (rel.isSectorGate) {
          const beam = ctx.createLinearGradient(rel.x, y - 560, rel.x, y);
          beam.addColorStop(0, 'rgba(255, 209, 102, 0)');
          beam.addColorStop(1, 'rgba(255, 209, 102, 0.34)');
          ctx.fillStyle = beam;
          ctx.fillRect(rel.x - 28, y - 560, 56, 560);
        }

        // Base pad & mast
        ctx.fillStyle = '#2d3340';
        ctx.fillRect(rel.x - 26, y - 8, 52, 10);
        ctx.fillStyle = '#cfd8e3';
        ctx.fillRect(rel.x - 4, y - 92, 8, 86);

        // Solar wings
        ctx.fillStyle = '#1f4e78';
        ctx.fillRect(rel.x - 32, y - 62, 24, 9);
        ctx.fillRect(rel.x + 8, y - 62, 24, 9);
        ctx.strokeStyle = '#7ef9ff';
        ctx.lineWidth = 1;
        ctx.strokeRect(rel.x - 32, y - 62, 24, 9);
        ctx.strokeRect(rel.x + 8, y - 62, 24, 9);

        // Pulsing beacon dome
        const glowR = 11 + Math.sin(rel.pulse) * 4;
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(rel.x, y - 96, glowR + 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(rel.x, y - 96, 6.5, 0, Math.PI * 2);
        ctx.fill();

        // Label
        ctx.fillStyle = rel.isSectorGate ? '#ffe28a' : '#f9efe7';
        ctx.font = 'bold 10px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(rel.isSectorGate ? 'EXTRACTION ZONE' : `${rel.meter}m`, rel.x, y - 114);
      }
    }

    drawSurface(ctx, bounds, cfg, terrain, bgPebbles) {
      const step = 18;
      const startX = Math.floor((bounds.left - 60) / step) * step;
      const endX = bounds.right + 80;
      const bottomY = bounds.bottom + 180;

      // Single pass height sampling reused for fill, strata, and crust rim
      const pts = [];
      for (let x = startX; x <= endX; x += step) {
        pts.push(x, terrain.getHeight(x));
      }

      const grad = ctx.createLinearGradient(0, bounds.top + (bounds.bottom - bounds.top) * 0.42, 0, bottomY);
      grad.addColorStop(0, cfg.terrainTop);
      grad.addColorStop(0.32, cfg.terrainMid);
      grad.addColorStop(1, cfg.terrainDeep);

      ctx.beginPath();
      ctx.moveTo(startX, bottomY);
      for (let i = 0; i < pts.length; i += 2) {
        ctx.lineTo(pts[i], pts[i + 1]);
      }
      ctx.lineTo(pts[pts.length - 2], bottomY);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Cached procedural red-soil texture overlay
      if (this.soilPattern) {
        ctx.fillStyle = this.soilPattern;
        ctx.fill();
      }

      // Geological subsurface strata band
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 2) {
        const sy = pts[i + 1] + 42 + Math.sin(pts[i] * 0.008) * 6;
        if (i === 0) ctx.moveTo(pts[i], sy);
        else ctx.lineTo(pts[i], sy);
      }
      ctx.lineWidth = 10;
      ctx.strokeStyle = cfg.strata;
      ctx.stroke();

      // Sunlit top crust rim
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 2) {
        if (i === 0) ctx.moveTo(pts[i], pts[i + 1]);
        else ctx.lineTo(pts[i], pts[i + 1]);
      }
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(255, 196, 138, 0.42)';
      ctx.stroke();

      // Deterministic surface craterlets & small decorative rocks
      const cellSize = 260;
      const firstCell = Math.floor(startX / cellSize);
      const lastCell = Math.floor(endX / cellSize);
      for (let c = firstCell; c <= lastCell; c++) {
        const seed = hash1(c * 17.3 + terrain.seed);
        if (seed > 0.35) {
          const rx = c * cellSize + seed * 180;
          const ry = terrain.getHeight(rx);
          const rw = 8 + hash1(c * 5.1) * 10;
          const rh = rw * 0.55;
          // Cast shadow
          ctx.fillStyle = 'rgba(22, 6, 4, 0.32)';
          ctx.beginPath();
          ctx.ellipse(rx - 4, ry + 2, rw * 1.1, rh * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          // Rock body
          ctx.fillStyle = cfg.terrainMid;
          ctx.beginPath();
          ctx.ellipse(rx, ry - rh * 0.35, rw, rh, 0, 0, Math.PI * 2);
          ctx.fill();
          // Sunlit top edge
          ctx.fillStyle = 'rgba(255, 192, 138, 0.25)';
          ctx.beginPath();
          ctx.ellipse(rx + rw * 0.2, ry - rh * 0.6, rw * 0.55, rh * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle foreground craterlet depression
        const cSeed = hash1(c * 29.7 + 11);
        if (cSeed > 0.58) {
          const cx = c * cellSize + 90 + cSeed * 110;
          const cy = terrain.getHeight(cx) + 18;
          const cr = 18 + cSeed * 16;
          ctx.fillStyle = 'rgba(32, 9, 6, 0.24)';
          ctx.beginPath();
          ctx.ellipse(cx, cy, cr, cr * 0.28, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 184, 130, 0.14)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      // Culled subsurface strata pebbles
      ctx.fillStyle = cfg.strata;
      for (let i = 0; i < bgPebbles.length; i++) {
        const p = bgPebbles[i];
        if (p.x < startX - 40 || p.x > endX + 40) continue;
        const gy = terrain.getHeight(p.x);
        ctx.beginPath();
        ctx.ellipse(p.x, gy + p.depth, p.w, p.h, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  global.MarsRenderers = global.MarsRenderers || {};
  global.MarsRenderers.TerrainRenderer = TerrainRenderer;
})(window);
