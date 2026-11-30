import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { count, money, moneyCompact } from "@/lib/sales";

export type ChartTone = "coral" | "ink" | "teal" | "ochre";
export type CountFormat = "number" | "money" | "compact" | "percent";

export const formatCount: Record<CountFormat, (value: number) => string> = {
  number: (value) => count.format(Math.round(value)),
  money,
  compact: moneyCompact,
  percent: (value) => `${value.toFixed(1)}%`,
};

export function Counter({ value, format = "number" }: { value: number; format?: CountFormat }) {
  const text = formatCount[format](value);
  return (
    <>
      <span data-gd-count={value} data-format={format} aria-hidden="true">{text}</span>
      <span className="gd-sr">{text}</span>
    </>
  );
}

export function Panel({
  title,
  subtitle,
  action,
  className = "",
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`gd-panel ${className}`} data-gd-enter>
      <header className="gd-panel-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function Metric({
  title,
  icon,
  value,
  format = "number",
  change,
  detail,
  tone,
}: {
  title: string;
  icon: ReactNode;
  value: number;
  format?: CountFormat;
  change?: number;
  detail?: string;
  tone?: "teal" | "coral";
}) {
  return (
    <article className="gd-metric" data-tone={tone} data-gd-enter>
      <div className="gd-metric-head">
        <span>{title}</span>
        <span className="gd-metric-icon" aria-hidden="true">{icon}</span>
      </div>
      <strong className="gd-metric-value"><Counter value={value} format={format} /></strong>
      <div className="gd-metric-caption">
        {change !== undefined && (
          <span className="gd-delta" data-attention={change < 0 || tone === "coral"}>
            {change < 0 ? <ArrowDownRight aria-hidden="true" /> : <ArrowUpRight aria-hidden="true" />}
            {Math.abs(change).toFixed(1)}%
          </span>
        )}
        {detail && <span>{detail}</span>}
      </div>
    </article>
  );
}

export type BadgeTone = "teal" | "coral" | "ink" | "ochre";

export function Badge({ label, tone = "ink" }: { label: string; tone?: BadgeTone }) {
  return (
    <span className="gd-status" data-state={tone}>
      <i aria-hidden="true" />
      {label}
    </span>
  );
}

function Legend({ entries }: { entries: { label: string; tone: ChartTone }[] }) {
  return (
    <div className="gd-legend">
      {entries.map(({ label, tone }) => (
        <span key={label}><i data-tone={tone} aria-hidden="true" />{label}</span>
      ))}
    </div>
  );
}

type Stack = { label: string; lower: number; upper: number };

export function StackChart({
  items,
  labels,
  tones,
  format,
  title,
}: {
  items: Stack[];
  labels: [string, string];
  tones: [ChartTone, ChartTone];
  format: (value: number) => string;
  title: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...items.map((item) => item.lower + item.upper)) * 1.11;
  const selected = active === null ? undefined : items[active];

  return (
    <figure className="gd-stack" aria-label={title}>
      <div className="gd-stack-meta">
        <Legend entries={labels.map((label, index) => ({ label, tone: tones[index] }))} />
        {selected && <span className="gd-chart-readout">{selected.label} · {format(selected.lower + selected.upper)}</span>}
      </div>
      <div
        className="gd-stack-plot"
        style={{ "--gd-series-count": items.length } as CSSProperties}
        onMouseLeave={() => setActive(null)}
      >
        {items.map((item, index) => (
          <button
            type="button"
            className="gd-stack-column"
            key={`${item.label}-${index}`}
            aria-label={`${item.label}: ${format(item.lower)} ${labels[0]}, ${format(item.upper)} ${labels[1]}`}
            aria-pressed={active === index}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(null)}
            onMouseEnter={() => setActive(index)}
            onClick={() => setActive(index)}
          >
            <span className="gd-stack-track" aria-hidden="true">
              <span className="gd-stack-bar" style={{ height: `${((item.lower + item.upper) / max) * 100}%` }}>
                <i data-tone={tones[1]} style={{ flexGrow: Math.max(0, item.upper) }} />
                <i data-tone={tones[0]} style={{ flexGrow: Math.max(0, item.lower) }} />
              </span>
            </span>
            <span className="gd-stack-label" aria-hidden="true">{item.label}</span>
          </button>
        ))}
      </div>
    </figure>
  );
}

type Point = [number, number];

function curve(points: Point[]) {
  return points.reduce((path, [x, y], index) => {
    if (index === 0) return `M ${x} ${y}`;
    const [previousX, previousY] = points[index - 1];
    const midpoint = (x + previousX) / 2;
    return `${path} C ${midpoint} ${previousY}, ${midpoint} ${y}, ${x} ${y}`;
  }, "");
}

function niceMax(value: number) {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(1, value)));
  const step = magnitude / 2;
  return Math.max(step, Math.ceil((value * 1.12) / step) * step);
}

export function SalesLineChart({
  points,
}: {
  points: { label: string; sold: number; collected: number }[];
}) {
  const fillId = `gd-fill-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [active, setActive] = useState<number | null>(null);
  const width = 600;
  const plotHeight = 204;
  const max = niceMax(Math.max(1, ...points.map((point) => Math.max(point.sold, point.collected))));
  const project = (values: number[]): Point[] =>
    values.map((value, index) => [
      (index * width) / Math.max(1, values.length - 1),
      plotHeight - (value / max) * plotHeight,
    ]);
  const soldPoints = project(points.map((point) => point.sold));
  const collectedPoints = project(points.map((point) => point.collected));
  const soldLine = curve(soldPoints);
  const last = ((soldPoints.length - 1) * width) / Math.max(1, soldPoints.length - 1);
  const ticks = [max, max * 0.75, max * 0.5, max * 0.25, 0];
  const soldPoint = active === null ? undefined : soldPoints[active];
  const collectedPoint = active === null ? undefined : collectedPoints[active];

  return (
    <figure className="gd-revenue-chart" aria-label="Ventas y cobros por periodo">
      <div className="gd-revenue-main">
        <div className="gd-chart-y" aria-hidden="true">
          {ticks.map((tick) => <span key={tick}>{moneyCompact(tick)}</span>)}
        </div>
        <div className="gd-line-plot" onMouseLeave={() => setActive(null)}>
          <svg viewBox={`0 0 ${width} ${plotHeight}`} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
                <stop offset="0" stopColor="var(--gd-coral)" stopOpacity=".30" />
                <stop offset="1" stopColor="var(--gd-coral)" stopOpacity=".025" />
              </linearGradient>
            </defs>
            {ticks.map((tick, index) => (
              <line
                className="gd-grid-line"
                key={tick}
                x1="0"
                x2={width}
                y1={(plotHeight * index) / 4}
                y2={(plotHeight * index) / 4}
              />
            ))}
            <g className="gd-line-reveal">
              <path d={`${soldLine} L ${last} ${plotHeight} H 0 Z`} fill={`url(#${fillId})`} />
              <path className="gd-chart-path" data-tone="coral" d={soldLine} />
              <path className="gd-chart-path" data-tone="ink" d={curve(collectedPoints)} />
            </g>
            {soldPoint && collectedPoint && (
              <g>
                <line className="gd-line-cursor" x1={soldPoint[0]} x2={soldPoint[0]} y1="0" y2={plotHeight} />
                <circle cx={soldPoint[0]} cy={soldPoint[1]} r="4" fill="var(--gd-coral)" />
                <circle cx={collectedPoint[0]} cy={collectedPoint[1]} r="4" fill="var(--gd-graph-ink)" />
              </g>
            )}
          </svg>
          <div className="gd-chart-zones">
            {points.map((point, index) => (
              <button
                type="button"
                key={`${point.label}-${index}`}
                aria-label={`${point.label}: ventas ${money(point.sold)}, cobros ${money(point.collected)}`}
                aria-pressed={active === index}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                onMouseEnter={() => setActive(index)}
                onClick={() => setActive(index)}
              />
            ))}
          </div>
          {active !== null && (
            <div className="gd-line-tooltip" style={{ "--gd-tooltip-x": `${(active / Math.max(1, points.length - 1)) * 100}%` } as CSSProperties}>
              <strong>{points[active].label}</strong>
              <span>Ventas <b>{money(points[active].sold)}</b></span>
              <span>Cobros <b>{money(points[active].collected)}</b></span>
            </div>
          )}
        </div>
      </div>
      <div className="gd-chart-axis" aria-hidden="true">
        {points.map((point, index) => <span key={`${point.label}-${index}`}>{point.label}</span>)}
      </div>
    </figure>
  );
}

export function MixDonut({
  slices,
  caption,
  centerValue,
}: {
  slices: { label: string; value: number; tone: ChartTone }[];
  caption: string;
  centerValue: number;
}) {
  const maskId = `gd-ring-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [active, setActive] = useState<number | null>(null);
  const total = slices.reduce((acc, slice) => acc + slice.value, 0);
  const mix = slices.map((slice) => (total > 0 ? (slice.value / total) * 100 : 0));

  return (
    <div className="gd-device" aria-label={caption}>
      <div className="gd-device-ring">
        <svg viewBox="0 0 124 124" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <circle
                className="gd-donut-draw"
                cx="62"
                cy="62"
                r="47"
                fill="none"
                stroke="white"
                strokeWidth="15"
                pathLength="100"
                strokeDasharray="100 0"
                transform="rotate(-90 62 62)"
              />
            </mask>
          </defs>
          <circle cx="62" cy="62" r="47" fill="none" stroke="var(--gd-track)" strokeWidth="14" />
          <g mask={`url(#${maskId})`} transform="rotate(-90 62 62)">
            {mix.map((ratio, index) => (
              <circle
                key={slices[index].label}
                cx="62"
                cy="62"
                r="47"
                pathLength="100"
                fill="none"
                strokeWidth="14"
                data-tone={slices[index].tone}
                className="gd-device-segment"
                data-muted={active !== null && index !== active}
                strokeDasharray={`${Math.max(0, ratio - 1.1)} 100`}
                strokeDashoffset={-mix.slice(0, index).reduce((acc, value) => acc + value, 0)}
              />
            ))}
          </g>
        </svg>
        <div className="gd-device-total">
          <strong>{active === null ? <Counter value={centerValue} format="compact" /> : `${mix[active].toFixed(1)}%`}</strong>
          <span>{active === null ? "Total" : slices[active].label}</span>
        </div>
      </div>
      <div className="gd-device-list">
        {slices.map((slice, index) => (
          <button
            type="button"
            key={slice.label}
            aria-pressed={active === index}
            aria-label={`${slice.label}, ${mix[index].toFixed(1)}% del total`}
            onClick={() => setActive(active === index ? null : index)}
          >
            <span><i data-tone={slice.tone} aria-hidden="true" />{slice.label}</span>
            <span className="gd-mix-track" aria-hidden="true">
              <i className="gd-fill" data-tone={slice.tone} style={{ width: `${mix[index]}%` }} />
            </span>
            <strong>{Math.round(mix[index])}%</strong>
          </button>
        ))}
      </div>
    </div>
  );
}
