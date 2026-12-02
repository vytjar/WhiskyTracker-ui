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
  /** Legend label per series, same order as data.series. */
  labels: string[];
  height?: number;
}

function resolveColor(el: Element, color: string): string {
  const m = color.match(/^var\((--[^)]+)\)$/);
  return m ? getComputedStyle(el).getPropertyValue(m[1]!).trim() : color;
}

function focusStyle(i: number, focused: number | null) {
  return { width: focused === i ? 3 : 2, alpha: focused == null || focused === i ? 1 : 0.2 };
}

/** Stepped shelf-price lines, one per store, with a readout that follows the cursor. */
export function PriceChart({ data, colors, labels, height = 240 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const chartRef = useRef<uPlot | null>(null);
  const scheme = useColorScheme();
  // The cursor's x (unix seconds), not an index: an index would point elsewhere after a refetch.
  const [cursorX, setCursorX] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  // Read when the chart is (re)built, so a rebuild keeps the highlight without depending on it.
  const focusedRef = useRef<number | null>(null);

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
          ...data.series.map((_, i) => ({
            label: labels[i],
            stroke: resolveColor(el, colors[i]!),
            ...focusStyle(i, focusedRef.current),
            paths: stepped,
            spanGaps: false,
            points: { show: (u: uPlot, si: number) => u.data[si]!.length < 40, size: 6 },
          })),
        ],
        hooks: {
          setCursor: [
            (u) => setCursorX(u.cursor.idx != null ? (u.data[0][u.cursor.idx] ?? null) : null),
          ],
        },
      },
      aligned,
      el,
    );

    chartRef.current = chart;
    const resize = new ResizeObserver(() => chart.setSize({ width: el.clientWidth, height }));
    resize.observe(el);
    return () => {
      resize.disconnect();
      chart.destroy();
      chartRef.current = null;
    };
  }, [aligned, colors, labels, data.series, height, scheme]);

  // Highlighting a store restyles the existing chart instead of rebuilding it.
  useEffect(() => {
    focusedRef.current = focused;
    const chart = chartRef.current;
    if (!chart) return;
    chart.series.slice(1).forEach((s, i) => Object.assign(s, focusStyle(i, focused)));
    // Restyle only: redraw(true) would re-apply the x range, which is still unset right after
    // the chart is created, and pin the scale to null (no lines drawn).
    chart.redraw(false);
  }, [focused]);

  // After a refetch the rebuilt chart starts without a cursor, so the readout shows "Now"; an x
  // that is no longer in the data also falls back to "Now", never to another point's values.
  const cursorIdx = cursorX == null ? -1 : data.xs.indexOf(cursorX);
  const idx = cursorIdx >= 0 ? cursorIdx : data.xs.length - 1;
  const at = data.xs[idx];

  return (
    <figure className={styles.figure}>
      <div ref={ref} className={styles.plot} aria-hidden="true" />
      <figcaption className={styles.readout}>
        <span className={styles.when}>
          {cursorIdx >= 0 && at != null ? formatDateTime(new Date(at * 1000).toISOString()) : 'Now'}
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
                  <span className={styles.label}>{labels[i]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </figcaption>
    </figure>
  );
}
