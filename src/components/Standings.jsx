import { useEffect, useRef, useState } from 'react';
import { Trophy } from 'lucide-react';
import { normalizeName } from '../data.js';
import TeamLogo from './TeamLogo.jsx';
import { EmptyState } from './UiPrimitives.jsx';
import { STANDINGS_ROW_HEIGHT, STANDINGS_TOP_INSET, standingsScrollBounds, standingsWarpStrips, standingsMomentumStep } from './standingsWarpMath.js';
import './StandingsWarp.css';

const ROW_HEIGHT = STANDINGS_ROW_HEIGHT;
const RED = '#fc0001';
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const numberOrDash = value => value ?? '–';

function AccessibleTable({ rows, logos }) {
  return <div className="vh-table-scroll" role="region" aria-label="Tabela ligowa">
    <table className="vh-table">
      <thead><tr><th scope="col">#</th><th scope="col">Drużyna</th><th scope="col">Pkt</th><th scope="col">M</th><th scope="col">W</th><th scope="col">P</th><th scope="col">Sety</th></tr></thead>
      <tbody>{rows.map((row, index) => <tr key={row.team || index}>
        <td>{row.rank || index + 1}</td>
        <td><span className="vh-table-team"><TeamLogo name={row.team} logo={logos?.get(normalizeName(row.team))} />{row.team}</span></td>
        <td><strong>{numberOrDash(row.points)}</strong></td>
        <td>{numberOrDash(row.played)}</td>
        <td>{numberOrDash(row.wins)}</td>
        <td>{numberOrDash(row.losses)}</td>
        <td>{numberOrDash(row.sets_for)}:{numberOrDash(row.sets_against)}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}

// Paint each league row once. The onscreen renderer reprojects thin horizontal
// slices, so actual letterforms bend rather than entire rows merely scaling.
function drawRowSource(row, index, width) {
  const canvas = document.createElement('canvas');
  const quality = 2;
  canvas.width = Math.max(1, Math.round(width * quality));
  canvas.height = ROW_HEIGHT * quality;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  context.scale(quality, quality);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = RED;
  context.font = "900 38px Impact, 'Arial Narrow', 'Arial Black', sans-serif";
  const title = String(row.rank || index + 1).padStart(2, '0') + '  ' + String(row.team || '—').toLocaleUpperCase('pl-PL');
  context.fillText(title, width / 2, 25, width - 12);
  const stats = 'PKT ' + numberOrDash(row.points)
    + '     M ' + numberOrDash(row.played)
    + '     W ' + numberOrDash(row.wins)
    + '     P ' + numberOrDash(row.losses)
    + '     SETY ' + numberOrDash(row.sets_for) + ':' + numberOrDash(row.sets_against);
  context.font = "800 13px 'Arial Narrow', 'Helvetica Neue', sans-serif";
  context.fillText(stats, width / 2, 54, width - 18);
  return canvas;
}

function WarpTable({ rows, logos }) {
  const surfaceRef = useRef(null);
  const canvasRef = useRef(null);
  const scrollPosition = useRef(0);
  const rasterCache = useRef({ width: 0, entries: [] });
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true);

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return undefined;
    const update = () => setReducedMotion(query.matches);
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const host = surfaceRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return undefined;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) return undefined;

    let width = 0;
    let height = 0;
    let offset = 0;
    let hasMeasuredViewport = false;
    let speed = 0;
    let lastMomentumTime = 0;
    let paintedOffset = null;
    let drawingFrame = 0;
    let momentumFrame = 0;
    let sourceRows = [];
    let strips = [];
    let dragging = false;
    let pointerId = null;
    let previousY = 0;
    let previousTime = 0;

    // Allow the first and the last team to reach the visual center.
    // These limits intentionally include the blank space above/below the list.
    const bounds = () => standingsScrollBounds(rows.length, height);
    const setOffset = next => {
      const { min, max } = bounds();
      offset = clamp(next, min, max);
      scrollPosition.current = offset - min;
    };

    const render = () => {
      drawingFrame = 0;
      if (!width || !height || paintedOffset === offset) return;
      paintedOffset = offset;
      context.fillStyle = '#000';
      context.fillRect(0, 0, width, height);
      context.imageSmoothingEnabled = true;

      // Inverse-project each screen strip through a continuous 2D lens.
      // Unlike scaling source rows independently, this also compresses vertical
      // spacing at the edges and avoids discontinuities between team names.
      // Two-pixel destination strips keep the curved lettering smooth on iOS.
      const rasterScale = 2;
      const totalSourceHeight = rows.length * ROW_HEIGHT;
      context.imageSmoothingQuality = 'high';
      for (const strip of strips) {
        const { screenY, step, targetWidth, targetX } = strip;
        const sourceStart = strip.sourceStart + offset - STANDINGS_TOP_INSET;
        const sourceEnd = strip.sourceEnd + offset - STANDINGS_TOP_INSET;
        if (sourceEnd <= 0 || sourceStart >= totalSourceHeight) continue;

        const sourceSpan = sourceEnd - sourceStart;
        let cursor = Math.max(0, sourceStart);
        const visibleEnd = Math.min(totalSourceHeight, sourceEnd);

        // A strip occasionally crosses a row boundary. Split exactly there
        // so no data is lost, duplicated, or projected into the wrong row.
        while (cursor < visibleEnd - 0.0001) {
          const index = Math.floor(cursor / ROW_HEIGHT);
          const source = sourceRows[index];
          if (!source) break;
          const next = Math.min(visibleEnd, (index + 1) * ROW_HEIGHT);
          const relativeStart = cursor - index * ROW_HEIGHT;
          const relativeEnd = next - index * ROW_HEIGHT;
          const targetY = screenY + (cursor - sourceStart) / sourceSpan * step;
          const targetHeight = (next - cursor) / sourceSpan * step;
          context.drawImage(
            source, 0, relativeStart * rasterScale,
            source.width, (relativeEnd - relativeStart) * rasterScale,
            targetX, targetY, targetWidth, targetHeight + 0.14
          );
          cursor = next;
        }
      }
    };

    const queueRender = () => {
      if (!drawingFrame) drawingFrame = requestAnimationFrame(render);
    };
    const stopMomentum = () => {
      if (momentumFrame) cancelAnimationFrame(momentumFrame);
      momentumFrame = 0;
      lastMomentumTime = 0;
    };
    const momentum = time => {
      momentumFrame = 0;
      if (Math.abs(speed) < 0.18 || document.hidden) return;
      const elapsed = lastMomentumTime ? time - lastMomentumTime : 16;
      lastMomentumTime = time;
      const next = standingsMomentumStep(speed, elapsed);
      const oldOffset = offset;
      setOffset(offset + next.distance);
      speed = next.speed;
      if (offset !== oldOffset) {
        if (drawingFrame) cancelAnimationFrame(drawingFrame);
        render();
        momentumFrame = requestAnimationFrame(momentum);
      }
    };
    const resize = () => {
      const rect = host.getBoundingClientRect();
      const nextWidth = Math.round(rect.width);
      const nextHeight = Math.round(rect.height);
      if (nextWidth < 1 || nextHeight < 1) return;
      if (nextWidth === width && nextHeight === height) return;
      const oldHeight = height;
      const oldWidth = width;
      width = nextWidth;
      height = nextHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const pixelWidth = Math.round(width * dpr);
      const pixelHeight = Math.round(height * dpr);
      // Do not clear the visible canvas while a live standings update is being prepared.
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintedOffset = null;
      strips = standingsWarpStrips(width, height);
      if (!hasMeasuredViewport || oldWidth !== width) {
        const cache = rasterCache.current;
        const entries = rows.map((row, index) => {
          const previous = cache.width === width ? cache.entries[index] : null;
          return previous?.row === row ? previous : { row, canvas: drawRowSource(row, index, width) };
        });
        rasterCache.current = { width, entries };
        sourceRows = entries.map(entry => entry.canvas);
      }
      if (!hasMeasuredViewport) {
        // The first ranked team appears in the center from the first frame.
        setOffset(bounds().min + scrollPosition.current);
        hasMeasuredViewport = true;
      } else {
        // Preserve the same center position after rotation / viewport resize.
        setOffset(offset + (oldHeight - height) / 2);
      }
      queueRender();
    };

    const pointerDown = event => {
      if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
      stopMomentum();
      speed = 0;
      dragging = true;
      pointerId = event.pointerId;
      previousY = event.clientY;
      previousTime = performance.now();
      host.setPointerCapture?.(event.pointerId);
    };
    const pointerMove = event => {
      if (!dragging || event.pointerId !== pointerId) return;
      const now = performance.now();
      const delta = previousY - event.clientY;
      const elapsed = Math.max(4, now - previousTime);
      const oldOffset = offset;
      setOffset(offset + delta);
      speed = offset === oldOffset ? 0 : 0.45 * speed + 0.55 * delta * 16 / elapsed;
      previousY = event.clientY;
      previousTime = now;
      queueRender();
    };
    const pointerUp = event => {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      pointerId = null;
      if (host.hasPointerCapture?.(event.pointerId)) host.releasePointerCapture(event.pointerId);
      if (event.type === 'pointercancel') speed = 0;
      lastMomentumTime = performance.now();
      if (Math.abs(speed) > 0.18) momentumFrame = requestAnimationFrame(momentum);
    };
    const wheel = event => {
      event.preventDefault();
      stopMomentum();
      setOffset(offset + event.deltaY);
      queueRender();
    };
    const keyboard = event => {
      const increments = { ArrowDown: 56, ArrowUp: -56, PageDown: height * 0.7, PageUp: -height * 0.7 };
      if (!(event.key in increments) && event.key !== 'Home' && event.key !== 'End') return;
      event.preventDefault();
      stopMomentum();
      setOffset(event.key === 'Home' ? bounds().min : event.key === 'End' ? bounds().max : offset + increments[event.key]);
      queueRender();
    };

    const onVisibility = () => {
      if (document.hidden) {
        stopMomentum();
        dragging = false;
        if (pointerId !== null && host.hasPointerCapture?.(pointerId)) host.releasePointerCapture(pointerId);
        pointerId = null;
        speed = 0;
      } else queueRender();
    };
    document.addEventListener('visibilitychange', onVisibility);
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    host.addEventListener('pointerdown', pointerDown);
    host.addEventListener('pointermove', pointerMove);
    host.addEventListener('pointerup', pointerUp);
    host.addEventListener('pointercancel', pointerUp);
    host.addEventListener('wheel', wheel, { passive: false });
    host.addEventListener('keydown', keyboard);
    resize();

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      stopMomentum();
      if (drawingFrame) cancelAnimationFrame(drawingFrame);
      host.removeEventListener('pointerdown', pointerDown);
      host.removeEventListener('pointermove', pointerMove);
      host.removeEventListener('pointerup', pointerUp);
      host.removeEventListener('pointercancel', pointerUp);
      host.removeEventListener('wheel', wheel);
      host.removeEventListener('keydown', keyboard);
    };
  }, [rows, reducedMotion]);

  if (reducedMotion) return <AccessibleTable rows={rows} logos={logos} />;

  return <div className="vh-standings-warp" ref={surfaceRef} tabIndex={0} role="region"
    aria-label="Interaktywna tabela ligowa. Przesuń palcem w górę lub w dół, aby przeglądać drużyny. Możesz też użyć strzałek na klawiaturze.">
    <canvas ref={canvasRef} className="vh-standings-warp__canvas" aria-hidden="true" />
    <div className="vh-standings-warp__accessible"><AccessibleTable rows={rows} logos={logos} /></div>
  </div>;
}

export default function Standings({ rows = [], logos }) {
  if (!rows.length) return <EmptyState title="Tabela niedostępna" message="Oficjalne źródło nie udostępnia jeszcze tabeli dla tej grupy." icon={Trophy} />;
  return <WarpTable rows={rows} logos={logos} />;
}
