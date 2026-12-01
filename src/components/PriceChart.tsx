import { useEffect, useMemo, useRef, useState } from 'react';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import type { StepData } from '../history';
import { formatDate, formatDateTime, formatPrice, formatTime } from '../format';
import { useColorScheme } from '../useColorScheme';
import styles from './PriceChart.module.css';

interface Props {
  data: StepData;
  /** CSS colour (may be a var()) per series, same order as data.series. */
  colors: string[];
  height?: number;
}

function resolveColor(el: Element, color: string): string {
  const m = color.match(/^var\((--[^)]+)\)$/);
  return m ? getComputedStyle(el).getPropertyValue(m[1]!).trim() : color;
}

/** Stepped shelf-price lines, one per store, with a readout that follows the cursor. */
export function PriceChart({ data, colors, height = 240 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const scheme = useColorScheme();
  const [cursor, setCursor] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);

  const aligned = useMemo<uPlot.AlignedData>(
    () => [data.xs, ...data.series.map((s) => s.values)],
    [data],
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const css = (name: string) => getComputedStyle(el).getPropertyValue(name).trim();
    const text = css('--text-muted');
    const grid = css('--border');
    const stepped = uPlot.paths.stepped!({ align: 1 });

    const chart = new uPlot(
      {
        width: el.clientWidth,
        height,
        legend: { show: false },
        cursor: { y: false, points: { size: 8 }, drag: { x: false, y: false } },
        scales: { x: { time: true } },
        axes: [
          {
            stroke: text,
            grid: { stroke: grid, width: 1 },
            ticks: { show: false },
            size: 36,
            values: (u, splits) => {
              // Under two days of data, dates alone would repeat: label with times instead.
              const short = (u.scales.x?.max ?? 0) - (u.scales.x?.min ?? 0) < 2 * 86_400;
              return splits.map((s) =>
                short ? formatTime(s * 1000) : formatDate(new Date(s * 1000).toISOString()),
              );
            },
          },
          {
            stroke: text,
            grid: { stroke: grid, width: 1 },
            ticks: { show: false },
            size: 64,
            values: (_, splits) => splits.map((v) => formatPrice(v)),
          },
        ],
        series: [
          {},
          ...data.series.map((s, i) => ({
            label: s.store.name,
            stroke: resolveColor(el, colors[i]!),
            width: focused === i ? 3 : 2,
            alpha: focused == null || focused === i ? 1 : 0.2,
            paths: stepped,
            spanGaps: false,
            points: { show: (u: uPlot, si: number) => u.data[si]!.length < 40, size: 6 },
          })),
        ],
        hooks: {
          setCursor: [(u) => setCursor(u.cursor.idx ?? null)],
        },
      },
      aligned,
      el,
    );

    const resize = new ResizeObserver(() => chart.setSize({ width: el.clientWidth, height }));
    resize.observe(el);
    return () => {
      resize.disconnect();
      chart.destroy();
    };
  }, [aligned, colors, data.series, height, scheme, focused]);

  const idx = cursor ?? data.xs.length - 1;
  const at = data.xs[idx];

  return (
    <figure className={styles.figure}>
      <div ref={ref} className={styles.plot} aria-hidden="true" />
      <figcaption className={styles.readout}>
        <span className={styles.when}>
          {cursor != null && at != null ? formatDateTime(new Date(at * 1000).toISOString()) : 'Now'}
        </span>
        <ul className={styles.legend}>
          {data.series.map((s, i) => {
            const value = s.values[idx];
            return (
              <li key={s.listingId}>
                <button
                  type="button"
                  className={styles.item}
                  aria-pressed={focused === i}
                  onClick={() => setFocused(focused === i ? null : i)}
                >
                  <span className={styles.key} style={{ background: colors[i] }} />
                  <strong>{value != null ? formatPrice(value) : '–'}</strong>
                  <span className={styles.label}>{s.store.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </figcaption>
    </figure>
  );
}
