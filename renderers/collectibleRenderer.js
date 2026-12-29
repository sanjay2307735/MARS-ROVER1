/* ==========================================================================
   ARES-7 // Collectibles & Scanner Pulse Rendering System
   Renders frustum-culled mineral crystals, solar battery cells, repair kits,
   buried/revealed ancient relics, and expanding scanner waves.
   ========================================================================== */

(function (global) {
  'use strict';

  class CollectibleRenderer {
    drawCollectibles(ctx, bounds, collectibles, time) {
      for (let i = 0; i < collectibles.length; i++) {
        const c = collectibles[i];
        if (c.collected || c.x < bounds.left - 65 || c.x > bounds.right + 65) continue;
        const bobOffset = c.kind === 'relic' && !c.revealed ? 0 : Math.sin(c.bob) * 6;

        ctx.save();
        ctx.translate(c.x, c.y + bobOffset);

        if (c.kind === 'crystal') {
          this.drawCrystal(ctx, c.tier);
        } else if (c.kind === 'battery') {
          this.drawBattery(ctx);
        } else if (c.kind === 'repair') {
          this.drawRepair(ctx);
        } else if (c.kind === 'relic') {
          this.drawRelic(ctx, c, time);
        }

        ctx.restore();
      }
    }

    drawCrystal(ctx, tier) {
      const color = tier === 3 ? '#d896ff' : tier === 2 ? '#ffd166' : '#7ef9ff';
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(9, -3);
      ctx.lineTo(5, 12);
      ctx.lineTo(-5, 12);
      ctx.lineTo(-9, -3);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(3, -2);
      ctx.lineTo(0, 10);
      ctx.lineTo(-3, -2);
      ctx.closePath();
      ctx.fill();
    }

    drawBattery(ctx) {
      ctx.fillStyle = 'rgba(255, 209, 102, 0.24)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#2c2214';
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.fillRect(-11, -8, 22, 16);
      ctx.strokeRect(-11, -8, 22, 16);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(11, -4, 3.5, 8);

      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.moveTo(1, -5);
      ctx.lineTo(-4, 1);
      ctx.lineTo(0, 1);
      ctx.lineTo(-1, 5.5);
      ctx.lineTo(4, -1);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fill();
    }

    drawRepair(ctx) {
      ctx.fillStyle = 'rgba(92, 230, 160, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#182b24';
      ctx.strokeStyle = '#5ce6a0';
      ctx.lineWidth = 2;
      ctx.fillRect(-11, -10, 22, 20);
      ctx.strokeRect(-11, -10, 22, 20);

      ctx.fillStyle = '#7affc2';
      ctx.fillRect(-2.5, -6.5, 5, 13);
      ctx.fillRect(-6.5, -2.5, 13, 5);
    }

    drawRelic(ctx, relic, time) {
      if (!relic.revealed) {
        ctx.fillStyle = '#9e4729';
        ctx.beginPath();
        ctx.ellipse(0, 8, 16, 7, 0, Math.PI, Math.PI * 2);
        ctx.fill();

        const pulse = 0.4 + 0.4 * Math.sin(time * 4.5 + relic.bob);
        ctx.fillStyle = `rgba(126, 249, 255, ${pulse})`;
        ctx.beginPath();
        ctx.arc(0, 3, 3.5, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      ctx.fillStyle = 'rgba(126, 249, 255, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(time * 1.4);
      ctx.strokeStyle = '#c8fcff';
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, -10, 20, 20);
      ctx.fillStyle = '#7ef9ff';
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-7, -7, 14, 14);
    }

    drawScanWaves(ctx, scanWaves) {
      for (let i = 0; i < scanWaves.length; i++) {
        const w = scanWaves[i];
        ctx.save();
        ctx.strokeStyle = `rgba(126, 249, 255, ${w.alpha * 0.85})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(200, 252, 255, ${w.alpha * 0.35})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r * 0.88, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  global.MarsRenderers = global.MarsRenderers || {};
  global.MarsRenderers.CollectibleRenderer = CollectibleRenderer;
})(window);
