/* ==========================================================================
   ARES-7 // Detailed Six-Wheel Mars Rover Rendering System
   Renders a 2.5D six-wheel rocker-bogie rover with far/near wheel pairs,
   suspension struts, solar panel arrays, gimballed dish antenna, panning
   ChemCam mast, volumetric headlights, RCS plume, and idle animations.
   ========================================================================== */

(function (global) {
  'use strict';

  class RoverRenderer {
    draw(ctx, rover, time, stormStrength = 0) {
      const r = rover;
      const isIdle = Math.abs(r.vx) < 18 && r.grounded;
      const idleBob = isIdle ? Math.sin(time * 2.4) * 0.9 : 0;

      ctx.save();
      ctx.translate(r.x, r.y + idleBob);
      ctx.rotate(r.angle);

      // Brief blink during post-impact invulnerability
      if (r.invuln > 0 && Math.floor(time * 18) % 2 === 0) {
        ctx.globalAlpha = 0.58;
      }

      // Ground contact shadow
      if (r.grounded) {
        ctx.fillStyle = 'rgba(20, 6, 6, 0.42)';
        ctx.beginPath();
        ctx.ellipse(0, 26 - idleBob, 46, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // RCS thruster flame cone
      if (r.thrusterPower > 0.08) {
        const fLen = 22 + r.thrusterPower * 24 + Math.random() * 10;
        const grad = ctx.createLinearGradient(0, 12, 0, 12 + fLen);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, '#7ef9ff');
        grad.addColorStop(1, 'rgba(255, 130, 60, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-10, 11);
        ctx.lineTo(10, 11);
        ctx.lineTo(0, 12 + fLen);
        ctx.closePath();
        ctx.fill();
      }

      const wheelX = [-34, 0, 34];
      const wheelY = [
        14 + r.wheelBounce[0],
        14 + r.wheelBounce[1],
        14 + r.wheelBounce[2],
      ];

      // 1. Far-side 3 wheels & struts (depth offset for 6-wheel silhouette)
      this.drawWheelSet(ctx, wheelX, wheelY, r.wheelRot, true);

      // 2. High-gain parabolic dish antenna (rear deck, gentle idle sweep)
      const dishSweep = Math.sin(time * 1.1) * 0.14;
      ctx.save();
      ctx.translate(-22, -9);
      ctx.strokeStyle = '#cfdbe8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-4, -14);
      ctx.stroke();

      ctx.translate(-4, -14);
      ctx.rotate(-0.35 + dishSweep);
      ctx.fillStyle = '#dce6f2';
      ctx.beginPath();
      ctx.arc(0, 0, 9, Math.PI * 0.75, Math.PI * 1.85);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8fa4ba';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Feed horn + blinking telemetry beacon
      ctx.strokeStyle = '#eef4fa';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(5, -5);
      ctx.stroke();
      ctx.fillStyle = Math.sin(time * 6) > 0 ? '#7ef9ff' : '#256c78';
      ctx.beginPath();
      ctx.arc(5, -5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 3. Whip telemetry antenna
      ctx.strokeStyle = '#b4c5d6';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-29, -8);
      ctx.lineTo(-33, -27 + Math.sin(time * 3.2) * 1.2);
      ctx.stroke();

      // 4. Panning ChemCam / MastCam Mast
      ctx.save();
      ctx.translate(17, -9);
      ctx.fillStyle = '#e6edf5';
      ctx.fillRect(-3.5, -24, 7, 24);
      ctx.fillStyle = '#9db0c4';
      ctx.fillRect(-1.5, -22, 3, 20);

      ctx.translate(0, -24);
      ctx.rotate(r.mastAngle + (isIdle ? Math.sin(time * 1.6) * 0.12 : 0));
      ctx.fillStyle = '#f2f7fc';
      ctx.fillRect(-8, -6, 21, 11);
      ctx.fillStyle = '#313d4f';
      ctx.fillRect(4, -4, 7, 7);
      // Primary glowing cyan ChemCam lens
      ctx.fillStyle = '#2bd9ff';
      ctx.beginPath();
      ctx.arc(9.5, -0.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(10.4, -1.5, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 5. Dual Solar Panel Wings (rear & top deck with cell grid)
      const panelColor = r.inSunlight ? '#2a6f9c' : '#1b3552';
      const panelBorder = r.inSunlight ? '#ffe28a' : '#5ce1e6';
      ctx.save();
      ctx.fillStyle = panelColor;
      ctx.strokeStyle = panelBorder;
      ctx.lineWidth = 1.1;
      // Main top solar deck
      ctx.fillRect(-26, -13, 36, 5);
      ctx.strokeRect(-26, -13, 36, 5);
      // Rear angled solar wing
      ctx.translate(-26, -10);
      ctx.rotate(-0.18 + (isIdle ? Math.sin(time * 1.2) * 0.03 : 0));
      ctx.fillRect(-16, -3, 16, 4.5);
      ctx.strokeRect(-16, -3, 16, 4.5);
      ctx.restore();

      // Solar cell grid lines
      ctx.strokeStyle = 'rgba(126, 249, 255, 0.35)';
      ctx.lineWidth = 0.8;
      for (let gx = -20; gx <= 4; gx += 6) {
        ctx.beginPath();
        ctx.moveTo(gx, -13);
        ctx.lineTo(gx, -8);
        ctx.stroke();
      }

      // 6. Main Chassis Deck
      ctx.fillStyle = '#e4ecf5';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(-31, -9, 60, 17, 5);
      } else {
        ctx.rect(-31, -9, 60, 17);
      }
      ctx.fill();

      // Vermilion mission stripe & side paneling
      ctx.fillStyle = '#f27c42';
      ctx.fillRect(-27, -3, 52, 4.5);

      // Side hull status LEDs
      ctx.fillStyle = r.battery < 22 ? '#ff6b6b' : '#ffd166';
      ctx.fillRect(-19, 3, 11, 2.5);
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(0, 3, 16, 2.5);

      // 7. Front Headlamp Housing & Volumetric Beam
      ctx.fillStyle = '#2d3748';
      ctx.fillRect(27, -5, 4, 8);
      ctx.fillStyle = '#d9fcff';
      ctx.fillRect(29, -4, 2.5, 6);

      const beamAlpha = 0.3 + stormStrength * 0.22;
      const beamLen = 140 + stormStrength * 40;
      const beam = ctx.createLinearGradient(30, -1, beamLen, 16);
      beam.addColorStop(0, `rgba(200, 248, 255, ${beamAlpha})`);
      beam.addColorStop(1, 'rgba(200, 248, 255, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(30, -4);
      ctx.lineTo(beamLen, -18);
      ctx.lineTo(beamLen, 32);
      ctx.lineTo(30, 3);
      ctx.closePath();
      ctx.fill();

      // 8. Near-side Rocker-Bogie Suspension & 3 Wheels
      this.drawWheelSet(ctx, wheelX, wheelY, r.wheelRot, false);

      ctx.restore();
    }

    drawWheelSet(ctx, wheelX, wheelY, wheelRot, isFarSide) {
      const ox = isFarSide ? -6 : 0;
      const oy = isFarSide ? -3.5 : 0;

      ctx.save();
      ctx.translate(ox, oy);
      if (isFarSide) {
        ctx.globalAlpha *= 0.72;
      }

      // Rocker-bogie struts
      ctx.strokeStyle = isFarSide ? '#6c7e91' : '#b4c5d6';
      ctx.lineWidth = isFarSide ? 2.6 : 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22, 6);
      ctx.lineTo(wheelX[0], wheelY[0]);
      ctx.moveTo(0, 6);
      ctx.lineTo(wheelX[1], wheelY[1]);
      ctx.moveTo(22, 6);
      ctx.lineTo(wheelX[2], wheelY[2]);
      ctx.stroke();

      // Linkage bar
      ctx.strokeStyle = isFarSide ? '#4e5d6e' : '#75889c';
      ctx.lineWidth = isFarSide ? 1.8 : 2.4;
      ctx.beginPath();
      ctx.moveTo(wheelX[0], wheelY[0]);
      ctx.lineTo(wheelX[1] - 4, wheelY[1] - 4);
      ctx.lineTo(wheelX[2], wheelY[2]);
      ctx.stroke();

      // 3 Wheels on this side (6 total)
      const radius = isFarSide ? 10 : 11;
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(wheelX[i], wheelY[i]);
        ctx.rotate(wheelRot);
        ctx.fillStyle = isFarSide ? '#141820' : '#1f252e';
        ctx.strokeStyle = isFarSide ? '#8c9eb2' : '#d6e0ec';
        ctx.lineWidth = isFarSide ? 2.0 : 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Spokes
        ctx.strokeStyle = isFarSide ? '#586778' : '#7c8fa6';
        ctx.lineWidth = 1.5;
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
          ctx.lineTo(Math.cos(a) * (radius - 1.5), Math.sin(a) * (radius - 1.5));
          ctx.stroke();
        }

        // Hubcap
        ctx.fillStyle = isFarSide ? '#a8532c' : '#f27c42';
        ctx.beginPath();
        ctx.arc(0, 0, isFarSide ? 2.6 : 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  global.MarsRenderers = global.MarsRenderers || {};
  global.MarsRenderers.RoverRenderer = RoverRenderer;
})(window);
