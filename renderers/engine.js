/* ==========================================================================
   ARES-7 // Canvas Rendering Engine
   Handles requestAnimationFrame, delta time, DPR, responsive scaling,
   frustum culling bounds, and ordered rendering layers.
   ========================================================================== */

(function (global) {
  'use strict';

  class CanvasRenderEngine {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.maxDt = options.maxDt || 0.05;
      this.baseWidth = options.baseWidth || 1200;
      this.baseHeight = options.baseHeight || 675;

      // Physical CSS dimensions & DPR backing store
      this.width = 0;
      this.height = 0;
      this.dpr = 1;

      // Responsive virtual viewport scaling + user zoom
      this.viewScale = 1;
      this.userZoom = 1.0;
      this.baseViewScale = 1;
      this.viewWidth = this.baseWidth;
      this.viewHeight = this.baseHeight;

      // Loop & timing telemetry
      this.rafId = null;
      this.running = false;
      this.lastTimestamp = 0;
      this.fps = 60;
      this.frameCount = 0;
      this.fpsAccum = 0;

      // Reusable frustum bounds object (avoids per-frame allocation)
      this.bounds = { left: 0, right: 0, top: 0, bottom: 0 };

      this.onUpdate = null;
      this.onRender = null;
      this.onResize = null;

      this._resizeHandler = () => this.resize();
      this._tick = (ts) => this.tick(ts);
      this._resizeObserver = null;

      this.resize();
      window.addEventListener('resize', this._resizeHandler);
      if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
        this._resizeObserver = new ResizeObserver(() => this.resize());
        this._resizeObserver.observe(this.canvas.parentElement);
      }
    }

    resize() {
      const parent = this.canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
      const w = Math.max(1, Math.floor(rect.width || window.innerWidth));
      const h = Math.max(1, Math.floor(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (w === this.width && h === this.height && dpr === this.dpr) return;

      this.width = w;
      this.height = h;
      this.dpr = dpr;

      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Compute balanced responsive world zoom factor across mobile, laptop, and ultrawide
      const sx = w / this.baseWidth;
      const sy = h / this.baseHeight;
      this.baseViewScale = Math.max(0.68, Math.min(1.28, Math.min(sx, sy)));
      this.viewScale = this.baseViewScale * this.userZoom;
      this.viewWidth = w / this.viewScale;
      this.viewHeight = h / this.viewScale;

      if (typeof this.onResize === 'function') {
        this.onResize(this);
      }
    }

    setZoom(zoom) {
      this.userZoom = Math.max(0.75, Math.min(1.45, zoom));
      this.viewScale = this.baseViewScale * this.userZoom;
      this.viewWidth = this.width / this.viewScale;
      this.viewHeight = this.height / this.viewScale;
      if (typeof this.onResize === 'function') {
        this.onResize(this);
      }
    }

    adjustZoom(delta) {
      this.setZoom(this.userZoom + delta);
    }

    start(onUpdate, onRender) {
      this.onUpdate = onUpdate;
      this.onRender = onRender;
      if (this.running) return;
      this.running = true;
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this._tick);
    }

    stop() {
      this.running = false;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    resetClock() {
      this.lastTimestamp = performance.now();
    }

    tick(timestamp) {
      if (!this.running) return;

      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.max(0.001, Math.min(this.maxDt, rawDt));

      // Smoothed FPS readout updated every ~0.35s
      this.frameCount += 1;
      this.fpsAccum += rawDt > 0 ? rawDt : dt;
      if (this.fpsAccum >= 0.35) {
        this.fps = Math.round(this.frameCount / this.fpsAccum);
        this.frameCount = 0;
        this.fpsAccum = 0;
      }

      if (typeof this.onUpdate === 'function') {
        this.onUpdate(dt, timestamp);
      }
      if (typeof this.onRender === 'function') {
        this.onRender(this.ctx, this);
      }

      this.rafId = requestAnimationFrame(this._tick);
    }

    /**
     * Enters scaled world-space coordinates with camera pan and screen shake,
     * and computes exact visible world bounds for efficient frustum culling.
     */
    beginWorld(ctx, camera, shake = 0) {
      const sx = shake > 0 ? (Math.random() - 0.5) * shake * 1.4 : 0;
      const sy = shake > 0 ? (Math.random() - 0.5) * shake * 1.4 : 0;
      const scale = this.viewScale;

      ctx.save();
      ctx.scale(scale, scale);
      ctx.translate(-camera.x + sx, -camera.y + sy);

      this.bounds.left = camera.x;
      this.bounds.right = camera.x + this.viewWidth;
      this.bounds.top = camera.y;
      this.bounds.bottom = camera.y + this.viewHeight;
      return this.bounds;
    }

    endWorld(ctx) {
      ctx.restore();
    }

    isVisibleX(x, pad = 100) {
      return x >= this.bounds.left - pad && x <= this.bounds.right + pad;
    }

    destroy() {
      this.stop();
      window.removeEventListener('resize', this._resizeHandler);
      if (this._resizeObserver) {
        this._resizeObserver.disconnect();
      }
    }
  }

  global.MarsRenderers = global.MarsRenderers || {};
  global.MarsRenderers.CanvasRenderEngine = CanvasRenderEngine;
})(window);
