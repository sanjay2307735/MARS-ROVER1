/* ==========================================================================
   ARES-7 // Obstacles & Hazards Rendering System
   Renders frustum-culled Martian boulders, dust devils, thermal geysers,
   and incoming micrometeorites.
   ========================================================================== */

(function (global) {
  'use strict';

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  class ObstacleRenderer {
    drawHazards(ctx, bounds, obstacles, dustDevils, geysers, terrain, time, rollingRocks = []) {
      // Solid Obstacles: Large Boulders, Jagged Rocks & Abandoned Scientific Equipment
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (o.x < bounds.left - 90 || o.x > bounds.right + 90) continue;
        ctx.save();
        ctx.translate(o.x, o.y);

        if (o.kind === 'equipment') {
          // Abandoned Scientific Equipment (derelict lander / sensor rig)
          ctx.fillStyle = '#2c3542';
          ctx.strokeStyle = '#8fa3b8';
          ctx.lineWidth = 1.6;
          ctx.fillRect(-18, -22, 36, 22);
          ctx.strokeRect(-18, -22, 36, 22);
          // Caution stripe
          ctx.fillStyle = '#f27c42';
          ctx.fillRect(-17, -9, 34, 4);
          // Broken solar wing & bent antenna
          ctx.fillStyle = '#1b3552';
          ctx.fillRect(-26, -25, 16, 5);
          ctx.strokeStyle = '#cfd8e3';
          ctx.beginPath();
          ctx.moveTo(8, -22);
          ctx.lineTo(14, -36);
          ctx.stroke();
          ctx.fillStyle = Math.sin(time * 3 + o.x) > 0.6 ? '#ff6b6b' : '#4a1b18';
          ctx.beginPath();
          ctx.arc(14, -36, 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Large Boulder or Jagged Surface Rock
          ctx.fillStyle = o.kind === 'rock' ? '#6d3527' : '#5e291f';
          ctx.beginPath();
          ctx.moveTo(-o.r, 4);
          ctx.lineTo(-o.r * 0.78, -o.r * 0.65);
          ctx.lineTo(-o.r * 0.15, -o.r * 1.05);
          ctx.lineTo(o.r * 0.62, -o.r * 0.78);
          ctx.lineTo(o.r, 4);
          ctx.closePath();
          ctx.fill();

          // Sunlit top-right facet
          ctx.fillStyle = 'rgba(255, 168, 118, 0.24)';
          ctx.beginPath();
          ctx.moveTo(-o.r * 0.15, -o.r * 1.05);
          ctx.lineTo(o.r * 0.62, -o.r * 0.78);
          ctx.lineTo(o.r * 0.12, -o.r * 0.15);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Swirling Dust Devils
      for (let i = 0; i < dustDevils.length; i++) {
        const d = dustDevils[i];
        if (d.x < bounds.left - 110 || d.x > bounds.right + 110) continue;
        const gy = terrain.getHeight(d.x);
        ctx.save();
        for (let k = 0; k < 8; k++) {
          const frac = k / 7;
          const ry = gy - frac * d.h;
          const rw = lerp(d.w * 0.45, d.w * 1.35, frac);
          const sway = Math.sin(time * 7 + k * 0.9) * (6 + frac * 14);
          ctx.fillStyle = `rgba(222, 128, 82, ${0.26 - frac * 0.15})`;
          ctx.beginPath();
          ctx.ellipse(d.x + sway, ry, rw, 12 + frac * 8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Thermal Vent Geysers
      for (let i = 0; i < geysers.length; i++) {
        const g = geysers[i];
        if (g.x < bounds.left - 80 || g.x > bounds.right + 80) continue;
        const warning = g.timer > g.cycle - 1.9 && g.timer <= g.cycle - 1.1;
        const erupting = g.timer > g.cycle - 1.1;

        ctx.fillStyle = erupting ? '#ff7c3a' : warning ? '#ffae42' : '#4a1b18';
        ctx.beginPath();
        ctx.ellipse(g.x, g.y + 1, 22, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        if (warning) {
          ctx.fillStyle = `rgba(255, 190, 80, ${0.35 + Math.sin(time * 24) * 0.25})`;
          ctx.beginPath();
          ctx.ellipse(g.x, g.y - 4, 18, 20, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Rolling Rocks (rotating boulders with motion trail)
      for (let i = 0; i < rollingRocks.length; i++) {
        const rr = rollingRocks[i];
        if (rr.x < bounds.left - 80 || rr.x > bounds.right + 80) continue;
        ctx.save();
        ctx.translate(rr.x, rr.y);
        ctx.rotate(rr.rot);
        ctx.fillStyle = '#6b2a1c';
        ctx.strokeStyle = '#ff8c42';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, rr.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Craggy inner facets
        ctx.fillStyle = 'rgba(255, 168, 118, 0.26)';
        ctx.beginPath();
        ctx.moveTo(-rr.r * 0.4, -rr.r * 0.6);
        ctx.lineTo(rr.r * 0.5, -rr.r * 0.3);
        ctx.lineTo(rr.r * 0.1, rr.r * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    drawMeteors(ctx, bounds, meteors, terrain = null, time = 0) {
      for (let i = 0; i < meteors.length; i++) {
        const m = meteors[i];
        if (m.x < bounds.left - 120 || m.x > bounds.right + 120) continue;

        // Ground impact warning reticle
        if (terrain && m.vy > 0) {
          const impactX = m.x + m.vx * Math.max(0, (terrain.getHeight(m.x) - m.y) / m.vy);
          const impactY = terrain.getHeight(impactX);
          const pulse = 0.45 + 0.4 * Math.sin(time * 22);
          ctx.save();
          ctx.strokeStyle = `rgba(255, 82, 62, ${pulse})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(impactX, impactY, 22, 7, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(m.x, m.y);
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, m.r * 1.9);
        grad.addColorStop(0, '#fff2c2');
        grad.addColorStop(0.5, '#ff8533');
        grad.addColorStop(1, 'rgba(255, 80, 30, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, m.r * 1.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4a2016';
        ctx.beginPath();
        ctx.arc(0, 0, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  global.MarsRenderers = global.MarsRenderers || {};
  global.MarsRenderers.ObstacleRenderer = ObstacleRenderer;
})(window);
