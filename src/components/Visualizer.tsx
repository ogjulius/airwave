import { useEffect, useRef } from 'react';
import { usePlayer } from '../state/PlayerContext';

/**
 * Live spectrum pulled off the Web Audio analyser. Audius' CDN sends
 * `Access-Control-Allow-Origin: *`, so the decoded stream is readable here —
 * no fake animation.
 */
export function Visualizer() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const { getAnalyser, playing } = usePlayer();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const BARS = 13;
    const GAP = 2;
    const smooth = new Float32Array(BARS);

    let raf = 0;
    let w = 0;
    let h = 0;
    let barW = 0;

    // Bar colors come from the CSS tokens, so they have to be re-read when the
    // theme changes — reading them once at mount leaves ember-on-paper stale.
    let accent = '#f0a14b';
    let idle = '#333';
    const readTokens = () => {
      const s = getComputedStyle(document.documentElement);
      accent = s.getPropertyValue('--accent').trim() || accent;
      idle = s.getPropertyValue('--bg-raise-2').trim() || idle;
    };
    readTokens();
    const themeWatch = new MutationObserver(readTokens);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    /** The canvas is hidden on narrow viewports, so size can legitimately be 0. */
    const measure = () => {
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (cw === w && ch === h) return w > 0 && h > 0;
      w = cw;
      h = ch;
      if (w <= 0 || h <= 0) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      barW = Math.max(1, (w - GAP * (BARS - 1)) / BARS);
      return true;
    };

    const draw = () => {
      if (measure()) {
        const analyser = getAnalyser();
        ctx.clearRect(0, 0, w, h);

        let data: Uint8Array<ArrayBuffer> | null = null;
        if (analyser && playing) {
          data = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
          analyser.getByteFrequencyData(data);
        }

        for (let i = 0; i < BARS; i++) {
          let target = 0;
          if (data) {
            // log-ish bucketing so bass doesn't swamp the display
            const lo = Math.floor((i / BARS) ** 1.7 * data.length);
            const hi = Math.max(lo + 1, Math.floor(((i + 1) / BARS) ** 1.7 * data.length));
            let sum = 0;
            for (let j = lo; j < hi; j++) sum += data[j];
            target = sum / (hi - lo) / 255;
          }
          smooth[i] += (target - smooth[i]) * (reduce ? 1 : 0.3);
          const barH = Math.max(2, Math.min(h, smooth[i] * h));
          ctx.fillStyle = data ? accent : idle;
          ctx.globalAlpha = data ? 0.55 + smooth[i] * 0.45 : 0.6;
          ctx.beginPath();
          ctx.roundRect(i * (barW + GAP), (h - barH) / 2, barW, barH, Math.max(0, barW / 2));
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      if (!reduce) raf = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(raf);
      themeWatch.disconnect();
    };
  }, [getAnalyser, playing]);

  return <canvas ref={ref} className="viz" aria-hidden />;
}
