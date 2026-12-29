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
    drawHazards(ctx, bounds, obstacles, dustDevils, geysers, terrain, time) {
      // Boulders
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (o.x < bounds.left - 80 || o.x > bounds.right + 80) continue;
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.fillStyle = o.hit ? '#542a22' : '#5e291f';
        ctx.beginPath();
        ctx.moveTo(-o.r, 4);
        ctx.lineTo(-o.r * 0.78, -o.r * 0.65);
        ctx.lineTo(-o.r * 0.15, -o.r * 1.05);
        ctx.lineTo(o.r * 0.62, -o.r * 0.78);
        ctx.lineTo(o.r, 4);
        ctx.closePath();
        ctx.fill();

        // Sunlit top-right facet
        ctx.fillStyle = 'rgba(255, 168, 118, 0.22)';
        ctx.beginPath();
        ctx.moveTo(-o.r * 0.15, -o.r * 1.05);
        ctx.lineTo(o.r * 0.62, -o.r * 0.78);
        ctx.lineTo(o.r * 0.12, -o.r * 0.15);
        ctx.closePath();
        ctx.fill();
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
    }

    drawMeteors(ctx, bounds, meteors) {
      for (let i = 0; i < meteors.length; i++) {
        const m = meteors[i];
        if (m.x < bounds.left - 120 || m.x > bounds.right + 120) continue;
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
