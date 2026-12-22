/** Lista que se ordena arrastrando la manija. Las demás filas se corren solas para hacer espacio. */
import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { buzz } from './motion';
import { cx, Icon } from './kit';

export function Sortable<T>({ items, keyOf, render, onMove, class: c }: { items: T[]; keyOf: (x: T, i: number) => string; render: (x: T, i: number, handle: ComponentChildren) => ComponentChildren; onMove: (from: number, to: number) => void; class?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const start = (e: PointerEvent, i: number) => {
    const list = root.current!, rows = [...list.children] as HTMLElement[], el = rows[i], box = rows.map(r => r.getBoundingClientRect()), gap = rows.length > 1 ? Math.max(0, box[1].top - box[0].bottom) : 0, h = box[i].height + gap, sc = list.closest<HTMLElement>('[data-scroll]'), s0 = sc?.scrollTop || 0; let to = i, y = e.clientY, raf = 0, end = false; const y0 = e.clientY, hd = e.currentTarget as HTMLElement;
    e.preventDefault(); hd.setPointerCapture(e.pointerId); buzz('drag'); list.classList.add('sorting'); el.classList.add('held');
    const place = () => { const d = y - y0 + ((sc?.scrollTop || 0) - s0), mid = box[i].top + box[i].height / 2 + d; let n = i; for (let k = 0; k < rows.length; k++) { const m = box[k].top + box[k].height / 2; if (k < i && mid < m + box[k].height * 0.1) { n = k; break; } if (k > i && mid > m - box[k].height * 0.1) n = k; } if (n !== to) { to = n; buzz('key'); } el.style.transform = `translate3d(0, ${d}px, 0) scale(1.02)`; rows.forEach((r, k) => { if (k !== i) r.style.transform = i < to && k > i && k <= to ? `translate3d(0, ${-h}px, 0)` : i > to && k >= to && k < i ? `translate3d(0, ${h}px, 0)` : ''; }); };
    const auto = () => { if (end) return; raf = requestAnimationFrame(auto); if (!sc) return; const b = sc.getBoundingClientRect(), v = y < b.top + 90 ? -(b.top + 90 - y) / 9 : y > b.bottom - 110 ? (y - b.bottom + 110) / 9 : 0; if (v) { sc.scrollTop += v; place(); } }; auto();
    const move = (q: PointerEvent) => { y = q.clientY; place(); }, stop = () => {
      end = true; cancelAnimationFrame(raf); hd.removeEventListener('pointermove', move); hd.removeEventListener('pointerup', stop); hd.removeEventListener('pointercancel', stop); const d = to === i ? 0 : to > i ? box[to].bottom - box[i].bottom : box[to].top - box[i].top; el.style.transition = 'transform 180ms cubic-bezier(.2,.8,.2,1)'; el.style.transform = `translate3d(0, ${d}px, 0)`;
      setTimeout(() => { list.classList.remove('sorting'); el.classList.remove('held'); rows.forEach(r => { r.style.transition = r.style.transform = ''; }); if (to !== i) onMove(i, to); }, 185);
    }; hd.addEventListener('pointermove', move); hd.addEventListener('pointerup', stop); hd.addEventListener('pointercancel', stop);
  };
  const key = (e: KeyboardEvent, i: number) => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (d && i + d >= 0 && i + d < items.length) { e.preventDefault(); onMove(i, i + d); } };
  return <div class={cx('sort', c)} ref={root}>{items.map((x, i) => <div class="so-r" key={keyOf(x, i)}>{render(x, i, <button type="button" class="ib so-h" data-nodrag aria-label="Mover (arrastra, o usa las flechas)" onPointerDown={e => start(e, i)} onKeyDown={e => key(e, i)}><Icon n="drag" s={22} /></button>)}</div>)}</div>;
}
