/* ==========================================================================
   ARES-7 // Mars Rover Rendering System
   Renders the 6-wheel rocker-bogie rover, suspension bounce, RCS plume,
   solar wing, panning ChemCam mast, headlight cone, and rotating wheels.
   ========================================================================== */

(function (global) {
  'use strict';

  class RoverRenderer {
    draw(ctx, rover, time, stormStrength = 0) {
      const r = rover;
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.angle);

      // Brief blink during post-impact invulnerability
      if (r.invuln > 0 && Math.floor(time * 18) % 2 === 0) {
        ctx.globalAlpha = 0.58;
      }

      // Ground contact shadow
      if (r.grounded) {
        ctx.fillStyle = 'rgba(20, 6, 6, 0.38)';
        ctx.beginPath();
        ctx.ellipse(0, 25, 42, 7, 0, 0, Math.PI * 2);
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

      // Suspension rocker-bogie struts
      const wheelX = [-32, 0, 32];
      const wheelY = [
        14 + r.wheelBounce[0],
        14 + r.wheelBounce[1],
        14 + r.wheelBounce[2],
      ];

      ctx.strokeStyle = '#b4c5d6';
      ctx.lineWidth = 3.5;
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
      ctx.strokeStyle = '#75889c';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(wheelX[0], wheelY[0]);
      ctx.lineTo(wheelX[1] - 4, wheelY[1] - 4);
      ctx.lineTo(wheelX[2], wheelY[2]);
      ctx.stroke();

      // High-gain antenna & blinking telemetry beacon
      ctx.strokeStyle = '#dce6f2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-24, -8);
      ctx.lineTo(-29, -24);
      ctx.stroke();
      ctx.fillStyle = Math.sin(time * 6) > 0 ? '#7ef9ff' : '#256c78';
      ctx.beginPath();
      ctx.arc(-29, -24, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Panning ChemCam Mast
      ctx.save();
      ctx.translate(16, -8);
      ctx.fillStyle = '#e6edf5';
      ctx.fillRect(-3.5, -24, 7, 24);
      ctx.translate(0, -24);
      ctx.rotate(r.mastAngle);
      ctx.fillStyle = '#f2f7fc';
      ctx.fillRect(-8, -6, 20, 11);
      ctx.fillStyle = '#2bd9ff';
      ctx.beginPath();
      ctx.arc(8.5, -0.5, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(9.5, -1.6, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Main chassis deck (roundRect fallback safe for older browsers)
      ctx.fillStyle = '#e4ecf5';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(-30, -9, 58, 17, 5);
      } else {
        ctx.rect(-30, -9, 58, 17);
      }
      ctx.fill();

      // Solar wing top deck (shimmers gold when charging in sunlight)
      ctx.fillStyle = r.inSunlight ? '#2a6f9c' : '#1b3552';
      ctx.fillRect(-26, -12, 34, 4.5);
      ctx.strokeStyle = r.inSunlight ? '#ffe28a' : '#5ce1e6';
      ctx.lineWidth = 1;
      ctx.strokeRect(-26, -12, 34, 4.5);

      // Vermilion mission stripe
      ctx.fillStyle = '#f27c42';
      ctx.fillRect(-26, -3, 50, 4.5);

      // Side hull status LEDs
      ctx.fillStyle = r.battery < 22 ? '#ff6b6b' : '#ffd166';
      ctx.fillRect(-18, 3, 11, 2.5);
      ctx.fillStyle = '#5ce1e6';
      ctx.fillRect(0, 3, 16, 2.5);

      // Headlight beam cone (brightens slightly in dust storms)
      const beamAlpha = 0.3 + stormStrength * 0.2;
      const beamLen = 135 + stormStrength * 36;
      const beam = ctx.createLinearGradient(28, -2, beamLen, 16);
      beam.addColorStop(0, `rgba(200, 248, 255, ${beamAlpha})`);
      beam.addColorStop(1, 'rgba(200, 248, 255, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(27, -4);
      ctx.lineTo(beamLen, -18);
      ctx.lineTo(beamLen, 30);
      ctx.lineTo(27, 4);
      ctx.closePath();
      ctx.fill();

      // 3 visible grooved bogie wheels (6-wheel profile)
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(wheelX[i], wheelY[i]);
        ctx.rotate(r.wheelRot);
        ctx.fillStyle = '#1f252e';
        ctx.strokeStyle = '#d6e0ec';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Spokes
        ctx.strokeStyle = '#7c8fa6';
        ctx.lineWidth = 1.6;
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
          ctx.lineTo(Math.cos(a) * 9.5, Math.sin(a) * 9.5);
          ctx.stroke();
        }

        // Hubcap
        ctx.fillStyle = '#f27c42';
        ctx.beginPath();
        ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  global.MarsRenderers = global.MarsRenderers || {};
  global.MarsRenderers.RoverRenderer = RoverRenderer;
})(window);
