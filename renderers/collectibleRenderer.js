/* ==========================================================================
   ARES-7 // Collectibles & Scanner Pulse Rendering System
   Renders frustum-culled mineral crystals, solar battery cells, repair kits,
   buried/revealed ancient relics, and expanding scanner waves.
   ========================================================================== */

(function (global) {
  'use strict';

  class CollectibleRenderer {
    drawCollectibles(ctx, bounds, collectibles, time, rover = null) {
      for (let i = 0; i < collectibles.length; i++) {
        const c = collectibles[i];
        if (c.collected || c.x < bounds.left - 65 || c.x > bounds.right + 65) continue;
        const bobOffset = c.kind === 'relic' && !c.revealed ? 0 : Math.sin(c.bob) * 6;

        ctx.save();
        ctx.translate(c.x, c.y + bobOffset);

        if (c.kind === 'crystal') {
          this.drawCrystal(ctx, c.tier);
        } else if (c.kind === 'specimen') {
          this.drawSpecimen(ctx, time);
        } else if (c.kind === 'capsule') {
          this.drawCapsule(ctx, time);
        } else if (c.kind === 'battery') {
          this.drawBattery(ctx);
        } else if (c.kind === 'repair') {
          this.drawRepair(ctx);
        } else if (c.kind === 'relic') {
          this.drawRelic(ctx, c, time);
        }

        ctx.restore();

        // Draw [E] COLLECT prompt when rover is near a research object
        if (rover && (c.kind === 'specimen' || c.kind === 'capsule' || c.kind === 'relic')) {
          const dist = Math.hypot(c.x - rover.x, c.y - rover.y);
          if (dist < 135) {
            ctx.save();
            ctx.translate(c.x, c.y + bobOffset - 30);
            ctx.fillStyle = 'rgba(14, 7, 10, 0.86)';
            ctx.strokeStyle = '#ffae42';
            ctx.lineWidth = 1.4;
            ctx.fillRect(-34, -10, 68, 17);
            ctx.strokeRect(-34, -10, 68, 17);
            ctx.fillStyle = '#fff2ea';
            ctx.font = 'bold 9.5px Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.fillText('[E] COLLECT', 0, 2);
            ctx.restore();
          }
        }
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

    drawSpecimen(ctx, time) {
      // Glowing Martian rock specimen with containment ring
      ctx.fillStyle = 'rgba(255, 146, 72, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 196, 128, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 7, Math.sin(time * 2) * 0.2, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#c85a32';
      ctx.strokeStyle = '#ffbe78';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-9, 6);
      ctx.lineTo(-10, -3);
      ctx.lineTo(-2, -10);
      ctx.lineTo(8, -6);
      ctx.lineTo(10, 5);
      ctx.lineTo(1, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mineral vein highlight
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(-2, -2, 2.2, 0, Math.PI * 2);
      ctx.arc(4, 2, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    drawCapsule(ctx, time) {
      // Scientific data capsule with blinking telemetry LED
      ctx.fillStyle = 'rgba(77, 232, 244, 0.24)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(-0.25 + Math.sin(time * 2.4) * 0.08);
      ctx.fillStyle = '#e4edf5';
      ctx.strokeStyle = '#4de8f4';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(-8, -12, 16, 24, 6);
      } else {
        ctx.rect(-8, -12, 16, 24);
      }
      ctx.fill();
      ctx.stroke();

      // Orange/cyan data band
      ctx.fillStyle = '#f27c42';
      ctx.fillRect(-7, -3, 14, 6);
      // Blinking telemetry LED
      ctx.fillStyle = Math.sin(time * 8) > 0 ? '#4de8f4' : '#185a68';
      ctx.beginPath();
      ctx.arc(0, -7.5, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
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

    drawCollectionAnims(ctx, anims) {
      for (let i = 0; i < anims.length; i++) {
        const a = anims[i];
        const t = 1 - a.life / a.maxLife;
        const alpha = 1 - t;
        const scale = 1 + t * 0.9;
        const ringR = 14 + t * 34;

        ctx.save();
        ctx.translate(a.x, a.y - t * 24);
        ctx.globalAlpha = alpha * 0.85;

        ctx.strokeStyle = a.color;
        ctx.lineWidth = 2.5 * (1 - t * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = a.color;
        ctx.globalAlpha = alpha * 0.35;
        ctx.beginPath();
        ctx.arc(0, 0, 12 * scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Draw [E] COLLECT prompt when rover is near a research object
        if (rover && (c.kind === 'specimen' || c.kind === 'capsule' || c.kind === 'relic')) {
          const dist = Math.hypot(c.x - rover.x, c.y - rover.y);
          if (dist < 135) {
            ctx.save();
            ctx.translate(c.x, c.y + bobOffset - 30);
            ctx.fillStyle = 'rgba(14, 7, 10, 0.86)';
            ctx.strokeStyle = '#ffae42';
            ctx.lineWidth = 1.4;
            ctx.fillRect(-34, -10, 68, 17);
            ctx.strokeRect(-34, -10, 68, 17);
            ctx.fillStyle = '#fff2ea';
            ctx.font = 'bold 9.5px Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.fillText('[E] COLLECT', 0, 2);
            ctx.restore();
          }
        }
      }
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

        // Draw [E] COLLECT prompt when rover is near a research object
        if (rover && (c.kind === 'specimen' || c.kind === 'capsule' || c.kind === 'relic')) {
          const dist = Math.hypot(c.x - rover.x, c.y - rover.y);
          if (dist < 135) {
            ctx.save();
            ctx.translate(c.x, c.y + bobOffset - 30);
            ctx.fillStyle = 'rgba(14, 7, 10, 0.86)';
            ctx.strokeStyle = '#ffae42';
            ctx.lineWidth = 1.4;
            ctx.fillRect(-34, -10, 68, 17);
            ctx.strokeRect(-34, -10, 68, 17);
            ctx.fillStyle = '#fff2ea';
            ctx.font = 'bold 9.5px Consolas, monospace';
            ctx.textAlign = 'center';
            ctx.fillText('[E] COLLECT', 0, 2);
            ctx.restore();
          }
        }
      }
    }
  }

  global.MarsRenderers = global.MarsRenderers || {};
  global.MarsRenderers.CollectibleRenderer = CollectibleRenderer;
})(window);
