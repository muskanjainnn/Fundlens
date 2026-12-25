import React, { useMemo, useState } from 'react';
import {
  AllocationSlice,
  ChartDisplayMode,
  ChartPeriod,
  RollingReturnPoint,
  SchemeAnalysis,
  SipYearlyRow,
} from '../types/fund';
import { subtractCalendarTime } from '../utils/financialMath';
import { formatDisplayDate, formatINR, formatNav, formatPercent } from '../utils/formatters';

export const CHART_COLORS = ['#0F766E', '#142636', '#1F7A52', '#C27A2C'];
export const BENCHMARK_COLOR = '#8A99A8';

export interface ChartSeriesInput {
  id: string;
  label: string;
  color: string;
  dashed?: boolean;
  analysis: SchemeAnalysis;
}

function getCutoffTimestamp(latestTimestamp: number, period: ChartPeriod): number {
  switch (period) {
    case '1M':
      return subtractCalendarTime(latestTimestamp, 'months', 1);
    case '3M':
      return subtractCalendarTime(latestTimestamp, 'months', 3);
    case '6M':
      return subtractCalendarTime(latestTimestamp, 'months', 6);
    case '1Y':
      return subtractCalendarTime(latestTimestamp, 'years', 1);
    case '3Y':
      return subtractCalendarTime(latestTimestamp, 'years', 3);
    case '5Y':
      return subtractCalendarTime(latestTimestamp, 'years', 5);
    case 'MAX':
      return 0;
  }
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const m = Number(parts[1]) - 1;
  return `${months[m] || ''} '${parts[0].slice(2)}`;
}

// ---------------- 1. Performance Line Chart ----------------

interface PerformanceChartProps {
  series: ChartSeriesInput[];
  period: ChartPeriod;
  mode: ChartDisplayMode;
  height?: number;
}

export const PerformanceChart: React.FC<PerformanceChartProps> = ({
  series,
  period,
  mode,
  height = 310,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chartData = useMemo(() => {
    const validSeries = series.filter((s) => s.analysis.navHistory.length >= 2);
    if (validSeries.length === 0) return null;

    const latestTs = Math.max(
      ...validSeries.map((s) => s.analysis.navHistory[s.analysis.navHistory.length - 1].timestamp)
    );
    const cutoff = getCutoffTimestamp(latestTs, period);

    const sliced = validSeries
      .map((s) => {
        const pts = s.analysis.navHistory.filter((p) => p.timestamp >= cutoff);
        return { ...s, pts };
      })
      .filter((s) => s.pts.length >= 2);

    if (sliced.length === 0) return null;

    const allDates = Array.from(
      new Set(sliced.flatMap((s) => s.pts.map((p) => p.isoDate)))
    ).sort();

    const maxPoints = 130;
    const step = Math.max(1, Math.floor(allDates.length / maxPoints));
    const sampledDates: string[] = [];
    for (let i = 0; i < allDates.length; i += step) sampledDates.push(allDates[i]);
    if (sampledDates[sampledDates.length - 1] !== allDates[allDates.length - 1]) {
      sampledDates.push(allDates[allDates.length - 1]);
    }

    const lines = sliced.map((s) => {
      const lookup = new Map<string, number>();
      for (const p of s.pts) lookup.set(p.isoDate, p.nav);
      const baseNav = s.pts[0].nav;
      let lastKnown: number | null = null;

      const values: Array<number | null> = sampledDates.map((date) => {
        const exact = lookup.get(date);
        if (exact !== undefined) lastKnown = exact;
        if (lastKnown === null) return null;
        if (mode === 'nav') return lastKnown;
        if (mode === 'percent') return ((lastKnown - baseNav) / baseNav) * 100;
        return (lastKnown / baseNav) * 100;
      });

      const rawNavs: Array<number | null> = sampledDates.map((date) => lookup.get(date) ?? null);
      return { id: s.id, label: s.label, color: s.color, dashed: s.dashed, values, rawNavs };
    });

    const allVals = lines
      .flatMap((l) => l.values)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    if (allVals.length === 0) return null;

    const minRaw = Math.min(...allVals);
    const maxRaw = Math.max(...allVals);
    const pad = (maxRaw - minRaw) * 0.1 || 5;
    return { dates: sampledDates, lines, minY: minRaw - pad, maxY: maxRaw + pad };
  }, [series, period, mode]);

  if (!chartData) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-xl border border-dashed border-[#DCD7CC] bg-[#FAF9F6] text-[13px] text-[#5C6D7C]">
        Not enough historical NAV points to draw this time period.
      </div>
    );
  }

  const width = 820;
  const padL = 62;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const getX = (i: number) =>
    chartData.dates.length <= 1 ? padL : padL + (i / (chartData.dates.length - 1)) * plotW;
  const getY = (v: number) =>
    padT + (1 - (v - chartData.minY) / (chartData.maxY - chartData.minY || 1)) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(
    (t) => chartData.minY + (chartData.maxY - chartData.minY) * t
  );
  const xTickIndices = [0, 0.25, 0.5, 0.75, 1].map((t) =>
    Math.min(chartData.dates.length - 1, Math.round(t * (chartData.dates.length - 1)))
  );

  const baselineVal = mode === 'indexed' ? 100 : mode === 'percent' ? 0 : null;
  const hoveredDate = hoverIdx !== null ? chartData.dates[hoverIdx] : null;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * width;
          const clamped = Math.max(padL, Math.min(width - padR, x));
          const ratio = (clamped - padL) / plotW;
          setHoverIdx(Math.round(ratio * (chartData.dates.length - 1)));
        }}
      >
        {yTicks.map((tick, idx) => {
          const y = getY(tick);
          return (
            <g key={idx}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="#ECE8E0"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fill="#6B7A88"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                {mode === 'percent'
                  ? `${tick >= 0 ? '+' : ''}${tick.toFixed(0)}%`
                  : mode === 'indexed'
                  ? `₹${tick.toFixed(0)}`
                  : `₹${tick.toFixed(0)}`}
              </text>
            </g>
          );
        })}

        {baselineVal !== null && baselineVal >= chartData.minY && baselineVal <= chartData.maxY && (
          <line
            x1={padL}
            x2={width - padR}
            y1={getY(baselineVal)}
            y2={getY(baselineVal)}
            stroke="#C9C3B7"
            strokeDasharray="4 4"
            strokeWidth="1.1"
          />
        )}

        {xTickIndices.map((idx, i) => (
          <text
            key={i}
            x={getX(idx)}
            y={height - 10}
            textAnchor={i === 0 ? 'start' : i === xTickIndices.length - 1 ? 'end' : 'middle'}
            fill="#6B7A88"
            fontSize="11"
          >
            {formatShortDate(chartData.dates[idx])}
          </text>
        ))}

        {chartData.lines.map((line) => {
          const segments: string[] = [];
          let started = false;
          line.values.forEach((v, i) => {
            if (v === null) {
              started = false;
              return;
            }
            const x = getX(i).toFixed(1);
            const y = getY(v).toFixed(1);
            segments.push(`${started ? 'L' : 'M'}${x},${y}`);
            started = true;
          });
          return (
            <path
              key={line.id}
              d={segments.join(' ')}
              fill="none"
              stroke={line.color}
              strokeWidth={line.dashed ? 1.8 : 2.3}
              strokeDasharray={line.dashed ? '5 4' : undefined}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          );
        })}

        {hoverIdx !== null && (
          <g>
            <line
              x1={getX(hoverIdx)}
              x2={getX(hoverIdx)}
              y1={padT}
              y2={height - padB}
              stroke="#B5AFA2"
              strokeDasharray="3 3"
            />
            {chartData.lines.map((line) => {
              const v = line.values[hoverIdx];
              if (v === null) return null;
              return (
                <circle
                  key={line.id}
                  cx={getX(hoverIdx)}
                  cy={getY(v)}
                  r="4"
                  fill={line.color}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              );
            })}
          </g>
        )}
      </svg>

      {hoverIdx !== null && hoveredDate && (
        <div
          className="pointer-events-none absolute top-2 z-20 min-w-[210px] rounded-xl border border-[#DCD7CC] bg-white/95 p-3 text-[11.5px] shadow-lg shadow-[#142636]/10 backdrop-blur-sm"
          style={{
            left:
              hoverIdx > chartData.dates.length * 0.62
                ? '12px'
                : undefined,
            right:
              hoverIdx <= chartData.dates.length * 0.62
                ? '12px'
                : undefined,
          }}
        >
          <p className="mb-1.5 font-mono text-[10.5px] font-semibold text-[#5C6D7C]">
            {formatDisplayDate(hoveredDate.split('-').reverse().join('-'))}
          </p>
          <div className="space-y-1">
            {chartData.lines.map((line) => {
              const val = line.values[hoverIdx];
              const raw = line.rawNavs[hoverIdx];
              return (
                <div key={line.id} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: line.color }}
                    />
                    <span className="truncate text-[#334656]">{line.label}</span>
                  </span>
                  <span className="tabular-nums shrink-0 font-mono font-semibold text-[#142636]">
                    {val === null
                      ? '—'
                      : mode === 'percent'
                      ? formatPercent(val, { decimals: 2, showPlus: true })
                      : mode === 'indexed'
                      ? `₹${val.toFixed(1)}`
                      : formatNav(raw ?? val)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------- 2. Drawdown Chart ----------------

export const DrawdownChart: React.FC<{
  series: ChartSeriesInput[];
  period: ChartPeriod;
  height?: number;
}> = ({ series, period, height = 220 }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const ddData = useMemo(() => {
    const valid = series.filter((s) => s.analysis.navHistory.length >= 10);
    if (valid.length === 0) return null;
    const latestTs = Math.max(
      ...valid.map((s) => s.analysis.navHistory[s.analysis.navHistory.length - 1].timestamp)
    );
    const cutoff = getCutoffTimestamp(latestTs, period);

    const sliced = valid
      .map((s) => {
        const pts = s.analysis.navHistory.filter((p) => p.timestamp >= cutoff);
        let peak = 0;
        const ddPts = pts.map((p) => {
          if (p.nav > peak) peak = p.nav;
          return { isoDate: p.isoDate, dd: peak > 0 ? ((p.nav - peak) / peak) * 100 : 0 };
        });
        return { ...s, ddPts };
      })
      .filter((s) => s.ddPts.length >= 5);

    if (sliced.length === 0) return null;
    const allDates = Array.from(
      new Set(sliced.flatMap((s) => s.ddPts.map((p) => p.isoDate)))
    ).sort();
    const step = Math.max(1, Math.floor(allDates.length / 110));
    const dates: string[] = [];
    for (let i = 0; i < allDates.length; i += step) dates.push(allDates[i]);
    if (dates[dates.length - 1] !== allDates[allDates.length - 1]) {
      dates.push(allDates[allDates.length - 1]);
    }

    const lines = sliced.map((s) => {
      const map = new Map(s.ddPts.map((p) => [p.isoDate, p.dd]));
      let last: number | null = null;
      return {
        id: s.id,
        label: s.label,
        color: s.color,
        values: dates.map((d) => {
          const val = map.get(d);
          if (val !== undefined) last = val;
          return last;
        }),
      };
    });

    const allVals = lines.flatMap((l) => l.values).filter((v): v is number => v !== null);
    const minY = Math.min(-2, ...allVals) * 1.1;
    return { dates, lines, minY, maxY: 0 };
  }, [series, period]);

  if (!ddData) {
    return (
      <div className="flex h-[180px] items-center justify-center rounded-xl border border-dashed border-[#DCD7CC] bg-[#FAF9F6] text-[13px] text-[#5C6D7C]">
        Not enough history to chart peak-to-trough falls.
      </div>
    );
  }

  const width = 820;
  const padL = 56;
  const padR = 18;
  const padT = 16;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const getX = (i: number) =>
    ddData.dates.length <= 1 ? padL : padL + (i / (ddData.dates.length - 1)) * plotW;
  const getY = (v: number) => padT + ((0 - v) / (0 - ddData.minY || 1)) * plotH;
  const yTicks = [0, ddData.minY * 0.33, ddData.minY * 0.66, ddData.minY];

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * width;
          const clamped = Math.max(padL, Math.min(width - padR, x));
          setHoverIdx(Math.round(((clamped - padL) / plotW) * (ddData.dates.length - 1)));
        }}
      >
        {yTicks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={width - padR} y1={getY(t)} y2={getY(t)} stroke="#ECE8E0" />
            <text
              x={padL - 8}
              y={getY(t) + 4}
              textAnchor="end"
              fill="#6B7A88"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
            >
              {t.toFixed(0)}%
            </text>
          </g>
        ))}

        {[0, 0.5, 1].map((r, i) => {
          const idx = Math.round(r * (ddData.dates.length - 1));
          return (
            <text
              key={i}
              x={getX(idx)}
              y={height - 8}
              textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}
              fill="#6B7A88"
              fontSize="11"
            >
              {formatShortDate(ddData.dates[idx])}
            </text>
          );
        })}

        {ddData.lines.map((line) => {
          const pathPts: string[] = [];
          line.values.forEach((v, i) => {
            if (v === null) return;
            pathPts.push(`${pathPts.length === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(v).toFixed(1)}`);
          });
          return (
            <path
              key={line.id}
              d={pathPts.join(' ')}
              fill="none"
              stroke={line.color}
              strokeWidth="2"
            />
          );
        })}

        {hoverIdx !== null && (
          <line
            x1={getX(hoverIdx)}
            x2={getX(hoverIdx)}
            y1={padT}
            y2={height - padB}
            stroke="#B5AFA2"
            strokeDasharray="3 3"
          />
        )}
      </svg>

      {hoverIdx !== null && (
        <div className="pointer-events-none absolute right-3 top-2 rounded-lg border border-[#DCD7CC] bg-white/95 px-3 py-2 text-[11px] shadow-md">
          <p className="mb-1 font-mono text-[#5C6D7C]">
            {formatDisplayDate(ddData.dates[hoverIdx].split('-').reverse().join('-'))}
          </p>
          {ddData.lines.map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-3">
              <span className="text-[#334656] truncate max-w-[160px]">{l.label}</span>
              <span className="tabular-nums font-mono font-semibold text-[#B83227]">
                {l.values[hoverIdx] !== null ? `${l.values[hoverIdx]!.toFixed(1)}%` : '—'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ---------------- 3. Side-by-Side Return Comparison Bar Chart ----------------

export const ReturnComparisonBarChart: React.FC<{ schemes: SchemeAnalysis[] }> = ({ schemes }) => {
  const horizons: Array<{ label: string; getVal: (s: SchemeAnalysis) => number | null }> = [
    { label: '1 Year', getVal: (s) => s.returns.oneYear.value },
    { label: '3Y Avg / yr', getVal: (s) => s.returns.threeYear.value },
    { label: '5Y Avg / yr', getVal: (s) => s.returns.fiveYear.value },
    { label: 'Since Inception', getVal: (s) => s.returns.sinceInception.value },
  ];

  const allVals = schemes.flatMap((s) => horizons.map((h) => h.getVal(s))).filter((v): v is number => v !== null);
  if (schemes.length === 0 || allVals.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center rounded-xl border border-dashed border-[#DCD7CC] bg-[#FAF9F6] text-[13px] text-[#5C6D7C]">
        Select funds with historical NAV data to compare returns side by side.
      </div>
    );
  }

  const maxPos = Math.max(10, ...allVals, 0) * 1.15;
  const minNeg = Math.min(0, ...allVals) * 1.15;
  const range = maxPos - minNeg || 1;

  const width = 760;
  const height = 270;
  const padL = 50;
  const padR = 20;
  const padT = 22;
  const padB = 38;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const zeroY = padT + (maxPos / range) * plotH;
  const getY = (v: number) => padT + ((maxPos - v) / range) * plotH;

  const groupW = plotW / horizons.length;
  const barGap = 5;
  const barW = Math.min(34, (groupW * 0.72 - barGap * Math.max(0, schemes.length - 1)) / Math.max(1, schemes.length));

  const ticks = [minNeg, 0, maxPos * 0.5, maxPos].filter((v, idx, arr) =>
    idx === 0 ? v < -1 : Math.abs(v - arr[idx - 1]) > 2
  );

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
      {ticks.map((t, idx) => (
        <g key={idx}>
          <line x1={padL} x2={width - padR} y1={getY(t)} y2={getY(t)} stroke={t === 0 ? '#B5AFA2' : '#ECE8E0'} />
          <text
            x={padL - 8}
            y={getY(t) + 4}
            textAnchor="end"
            fill="#6B7A88"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            {t.toFixed(0)}%
          </text>
        </g>
      ))}

      {horizons.map((h, gi) => {
        const groupCenter = padL + gi * groupW + groupW / 2;
        const totalBarsW = schemes.length * barW + (schemes.length - 1) * barGap;
        const startX = groupCenter - totalBarsW / 2;

        return (
          <g key={h.label}>
            {schemes.map((s, si) => {
              const v = h.getVal(s);
              if (v === null) return null;
              const x = startX + si * (barW + barGap);
              const topY = v >= 0 ? getY(v) : zeroY;
              const hPx = Math.max(2, Math.abs(getY(v) - zeroY));
              return (
                <g key={s.schemeCode}>
                  <title>{`${s.schemeName} — ${h.label}: ${formatPercent(v, { decimals: 2, showPlus: true })}`}</title>
                  <rect
                    x={x}
                    y={topY}
                    width={barW}
                    height={hPx}
                    rx="4"
                    fill={CHART_COLORS[si % CHART_COLORS.length]}
                  />
                  <text
                    x={x + barW / 2}
                    y={v >= 0 ? topY - 5 : topY + hPx + 12}
                    textAnchor="middle"
                    fill="#334656"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                  >
                    {v.toFixed(1)}
                  </text>
                </g>
              );
            })}
            <text
              x={groupCenter}
              y={height - 12}
              textAnchor="middle"
              fill="#4A5D6E"
              fontSize="12"
              fontWeight="500"
            >
              {h.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

// ---------------- 4. Risk Comparison Chart (Fluctuation & Biggest Fall) ----------------

export const RiskComparisonChart: React.FC<{ schemes: SchemeAnalysis[] }> = ({ schemes }) => {
  const valid = schemes.filter(
    (s) => s.risk.standardDeviation !== null || s.risk.maxDrawdown !== null
  );
  if (valid.length === 0) {
    return (
      <div className="flex h-[180px] items-center justify-center rounded-xl border border-dashed border-[#DCD7CC] bg-[#FAF9F6] text-[13px] text-[#5C6D7C]">
        Risk statistics need at least 200 daily NAV observations.
      </div>
    );
  }

  const maxStd = Math.max(5, ...valid.map((s) => s.risk.standardDeviation ?? 0)) * 1.15;
  const maxFall = Math.max(5, ...valid.map((s) => Math.abs(s.risk.maxDrawdown ?? 0))) * 1.15;

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {/* Volatility / Fluctuation */}
      <div className="rounded-xl border border-[#EFECE4] bg-[#FAF9F6] p-4">
        <p className="text-[12.5px] font-semibold text-[#142636]">
          How much returns fluctuate
        </p>
        <p className="text-[11px] text-[#6B7A88]">Annualised Standard Deviation (lower = steadier)</p>
        <div className="mt-3 space-y-3">
          {valid.map((s, idx) => {
            const val = s.risk.standardDeviation;
            const pct = val !== null ? Math.min(100, (val / maxStd) * 100) : 0;
            return (
              <div key={s.schemeCode}>
                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="truncate text-[#334656]" title={s.schemeName}>
                    {s.schemeName}
                  </span>
                  <span className="tabular-nums shrink-0 font-mono font-semibold text-[#142636]">
                    {val !== null ? `${val.toFixed(1)}%` : 'N/A'}
                  </span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#E6E2DA]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Biggest Fall / Max Drawdown */}
      <div className="rounded-xl border border-[#EFECE4] bg-[#FAF9F6] p-4">
        <p className="text-[12.5px] font-semibold text-[#142636]">
          Biggest fall from a previous high
        </p>
        <p className="text-[11px] text-[#6B7A88]">Maximum Drawdown in measured window (smaller = gentler)</p>
        <div className="mt-3 space-y-3">
          {valid.map((s) => {
            const val = s.risk.maxDrawdown;
            const absVal = val !== null ? Math.abs(val) : 0;
            const pct = val !== null ? Math.min(100, (absVal / maxFall) * 100) : 0;
            return (
              <div key={s.schemeCode}>
                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="truncate text-[#334656]" title={s.schemeName}>
                    {s.schemeName}
                  </span>
                  <span className="tabular-nums shrink-0 font-mono font-semibold text-[#B83227]">
                    {val !== null ? `${val.toFixed(1)}%` : 'N/A'}
                  </span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#E6E2DA]">
                  <div
                    className="h-full rounded-full bg-[#C63D2F]/80 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ---------------- 5. Rolling 1-Year Returns Chart ----------------

export interface RollingSeriesInput {
  id: string;
  label: string;
  color: string;
  points: RollingReturnPoint[];
}

export const RollingReturnsChart: React.FC<{ series: RollingSeriesInput[]; height?: number }> = ({
  series,
  height = 240,
}) => {
  const valid = series.filter((s) => s.points.length >= 10);
  if (valid.length === 0) {
    return (
      <div className="flex h-[180px] items-center justify-center rounded-xl border border-dashed border-[#DCD7CC] bg-[#FAF9F6] px-4 text-center text-[13px] text-[#5C6D7C]">
        Rolling 1-year returns appear once a selected fund has roughly 2 or more years of real NAV history.
      </div>
    );
  }

  const allDates = Array.from(new Set(valid.flatMap((s) => s.points.map((p) => p.isoDate)))).sort();
  const allVals = valid.flatMap((s) => s.points.map((p) => p.value));
  const minRaw = Math.min(0, ...allVals);
  const maxRaw = Math.max(5, ...allVals);
  const pad = (maxRaw - minRaw) * 0.1 || 2;
  const minY = minRaw - pad;
  const maxY = maxRaw + pad;

  const width = 820;
  const padL = 56;
  const padR = 18;
  const padT = 16;
  const padB = 32;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const dateIdx = new Map(allDates.map((d, i) => [d, i]));
  const getX = (iso: string) => {
    const i = dateIdx.get(iso) ?? 0;
    return allDates.length <= 1 ? padL : padL + (i / (allDates.length - 1)) * plotW;
  };
  const getY = (v: number) => padT + (1 - (v - minY) / (maxY - minY || 1)) * plotH;

  const yTicks = [minY, 0, maxY * 0.5, maxY].filter(
    (v, idx, arr) => idx === 0 || Math.abs(v - arr[idx - 1]) > 2
  );

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
      {yTicks.map((t, i) => (
        <g key={i}>
          <line
            x1={padL}
            x2={width - padR}
            y1={getY(t)}
            y2={getY(t)}
            stroke={Math.abs(t) < 0.01 ? '#B5AFA2' : '#ECE8E0'}
            strokeDasharray={Math.abs(t) < 0.01 ? '4 4' : undefined}
          />
          <text
            x={padL - 8}
            y={getY(t) + 4}
            textAnchor="end"
            fill="#6B7A88"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            {t.toFixed(0)}%
          </text>
        </g>
      ))}
      {[0, 0.33, 0.66, 1].map((r, i) => {
        const idx = Math.round(r * (allDates.length - 1));
        return (
          <text
            key={i}
            x={getX(allDates[idx])}
            y={height - 10}
            textAnchor={i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}
            fill="#6B7A88"
            fontSize="11"
          >
            {formatShortDate(allDates[idx])}
          </text>
        );
      })}
      {valid.map((s) => {
        const d = s.points
          .map((p, i) => `${i === 0 ? 'M' : 'L'}${getX(p.isoDate).toFixed(1)},${getY(p.value).toFixed(1)}`)
          .join(' ');
        return (
          <path key={s.id} d={d} fill="none" stroke={s.color} strokeWidth="2.1" strokeLinejoin="round" />
        );
      })}
    </svg>
  );
};

// ---------------- 6. Risk vs Return Scatter Visualisation ----------------

export const RiskReturnScatterChart: React.FC<{ schemes: SchemeAnalysis[] }> = ({ schemes }) => {
  const points = schemes
    .map((s, idx) => {
      const ret = s.returns.threeYear.value ?? s.returns.oneYear.value ?? s.returns.sinceInception.value;
      const retLabel =
        s.returns.threeYear.value !== null
          ? '3Y CAGR'
          : s.returns.oneYear.value !== null
          ? '1Y Return'
          : 'Since Inception';
      const vol = s.risk.standardDeviation;
      if (ret === null || vol === null) return null;
      return {
        scheme: s,
        color: CHART_COLORS[idx % CHART_COLORS.length],
        ret,
        retLabel,
        vol,
      };
    })
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  if (points.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center rounded-xl border border-dashed border-[#DCD7CC] bg-[#FAF9F6] text-[13px] text-[#5C6D7C]">
        Requires at least 1 fund with sufficient NAV history to calculate fluctuation and annualised return.
      </div>
    );
  }

  const maxVol = Math.max(4, ...points.map((p) => p.vol)) * 1.25;
  const minRet = Math.min(0, ...points.map((p) => p.ret)) - 2;
  const maxRet = Math.max(10, ...points.map((p) => p.ret)) * 1.2;

  const width = 680;
  const height = 270;
  const padL = 56;
  const padR = 28;
  const padT = 22;
  const padB = 42;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const getX = (vol: number) => padL + (vol / maxVol) * plotW;
  const getY = (ret: number) => padT + (1 - (ret - minRet) / (maxRet - minRet || 1)) * plotH;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
      {/* Subtle quadrant guide */}
      <rect x={padL} y={padT} width={plotW / 2} height={plotH / 2} fill="#1F7A52" fillOpacity="0.045" />
      <text x={padL + 8} y={padT + 14} fill="#1F7A52" fontSize="10.5" fontWeight="600">
        Lower swings, higher return
      </text>

      {[0, 0.25, 0.5, 0.75, 1].map((r, i) => {
        const yVal = minRet + (maxRet - minRet) * r;
        const xVal = maxVol * r;
        return (
          <g key={i}>
            <line x1={padL} x2={width - padR} y1={getY(yVal)} y2={getY(yVal)} stroke="#ECE8E0" />
            <text
              x={padL - 8}
              y={getY(yVal) + 4}
              textAnchor="end"
              fill="#6B7A88"
              fontSize="10.5"
              fontFamily="JetBrains Mono, monospace"
            >
              {yVal.toFixed(0)}%
            </text>
            <line x1={getX(xVal)} x2={getX(xVal)} y1={padT} y2={height - padB} stroke="#F2EFE8" />
            <text
              x={getX(xVal)}
              y={height - 24}
              textAnchor="middle"
              fill="#6B7A88"
              fontSize="10.5"
              fontFamily="JetBrains Mono, monospace"
            >
              {xVal.toFixed(0)}%
            </text>
          </g>
        );
      })}

      {/* Axis labels */}
      <text x={padL + plotW / 2} y={height - 5} textAnchor="middle" fill="#4A5D6E" fontSize="11.5" fontWeight="500">
        Fluctuation (Annualised Std Dev → higher means bumpier)
      </text>

      {points.map((pt, i) => {
        const cx = getX(pt.vol);
        const cy = getY(pt.ret);
        const label = pt.scheme.schemeName.split('-')[0].trim().slice(0, 22);
        return (
          <g key={pt.scheme.schemeCode}>
            <title>
              {`${pt.scheme.schemeName}\n${pt.retLabel}: ${formatPercent(pt.ret, { decimals: 2, showPlus: true })}\nFluctuation (Std Dev): ${pt.vol.toFixed(2)}%`}
            </title>
            <circle cx={cx} cy={cy} r="8" fill={pt.color} fillOpacity="0.88" stroke="#FFFFFF" strokeWidth="2.5" />
            <text
              x={cx + (cx > width - 160 ? -12 : 12)}
              y={cy + 4 + (i % 2 === 0 ? -10 : 12)}
              textAnchor={cx > width - 160 ? 'end' : 'start'}
              fill="#142636"
              fontSize="10.5"
              fontWeight="600"
            >
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

// ---------------- 7. SIP Growth Stacked Bar Chart ----------------

export const SipGrowthChart: React.FC<{ rows: SipYearlyRow[]; height?: number }> = ({
  rows,
  height = 280,
}) => {
  const [hoverYear, setHoverYear] = useState<number | null>(null);
  if (rows.length === 0) return null;

  const maxVal = Math.max(...rows.map((r) => r.estimatedValue)) * 1.1 || 1;
  const width = 760;
  const padL = 72;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const slotW = plotW / rows.length;
  const barW = Math.max(4, Math.min(28, slotW * 0.68));
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxVal * t);
  const hovered = hoverYear !== null ? rows.find((r) => r.year === hoverYear) : null;

  return (
    <div className="relative w-full select-none">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" onMouseLeave={() => setHoverYear(null)}>
        {yTicks.map((t, idx) => {
          const y = padT + (1 - t / maxVal) * plotH;
          return (
            <g key={idx}>
              <line x1={padL} x2={width - padR} y1={y} y2={y} stroke="#ECE8E0" />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fill="#6B7A88"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                {t >= 10000000
                  ? `₹${(t / 10000000).toFixed(1)}Cr`
                  : t >= 100000
                  ? `₹${(t / 100000).toFixed(1)}L`
                  : `₹${(t / 1000).toFixed(0)}k`}
              </text>
            </g>
          );
        })}

        {rows.map((r, i) => {
          const xCenter = padL + i * slotW + slotW / 2;
          const x = xCenter - barW / 2;
          const investedH = (r.investedAmount / maxVal) * plotH;
          const gainH = Math.max(0, (r.estimatedGain / maxVal) * plotH);
          const investedY = padT + plotH - investedH;
          const gainY = investedY - gainH;
          const labelEvery = rows.length > 20 ? 5 : rows.length > 10 ? 2 : 1;

          return (
            <g key={r.year} onMouseEnter={() => setHoverYear(r.year)} className="cursor-pointer">
              <rect x={x - 3} y={padT} width={barW + 6} height={plotH} fill="transparent" />
              <rect
                x={x}
                y={investedY}
                width={barW}
                height={investedH}
                fill="#142636"
                rx="2"
                opacity={hovered && hovered.year !== r.year ? 0.5 : 0.9}
              />
              <rect
                x={x}
                y={gainY}
                width={barW}
                height={gainH}
                fill="#0F766E"
                rx="2"
                opacity={hovered && hovered.year !== r.year ? 0.5 : 0.95}
              />
              {(r.year === 1 || r.year === rows.length || r.year % labelEvery === 0) && (
                <text x={xCenter} y={height - 10} textAnchor="middle" fill="#6B7A88" fontSize="11">
                  Y{r.year}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div className="pointer-events-none absolute right-4 top-2 min-w-[205px] rounded-xl border border-[#DCD7CC] bg-white/95 p-3 text-[11.5px] shadow-lg shadow-[#142636]/10">
          <p className="mb-1.5 font-semibold text-[#142636]">Year {hovered.year} (Hypothetical)</p>
          <div className="space-y-1">
            <div className="flex justify-between gap-4">
              <span className="text-[#5C6D7C]">You put in</span>
              <span className="tabular-nums font-mono font-medium text-[#142636]">
                {formatINR(hovered.investedAmount)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#0F766E]">Est. gains</span>
              <span className="tabular-nums font-mono font-medium text-[#0F766E]">
                {formatINR(hovered.estimatedGain)}
              </span>
            </div>
            <div className="flex justify-between gap-4 border-t border-[#ECE8E0] pt-1">
              <span className="font-semibold text-[#142636]">Est. total</span>
              <span className="tabular-nums font-mono font-semibold text-[#142636]">
                {formatINR(hovered.estimatedValue)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------- 8. Educational Allocation Donut Chart ----------------

export const AllocationDonutChart: React.FC<{ slices: AllocationSlice[] }> = ({ slices }) => {
  const total = slices.reduce((acc, s) => acc + s.percent, 0) || 100;
  const radius = 64;
  const stroke = 20;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const arcs = slices.map((s) => {
    const frac = s.percent / total;
    const dash = frac * circumference;
    const arc = { ...s, dash, offset };
    offset += dash;
    return arc;
  });

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative h-44 w-44 shrink-0">
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
          {arcs.map((a) => (
            <circle
              key={a.label}
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke={a.color}
              strokeWidth={stroke}
              strokeDasharray={`${a.dash} ${circumference - a.dash}`}
              strokeDashoffset={-a.offset}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-medium text-[#6B7A88]">Illustrative</span>
          <span className="tabular-nums font-mono text-[20px] font-bold text-[#142636]">100%</span>
        </div>
      </div>

      <div className="flex-1 space-y-2.5 w-full">
        {slices.map((s) => (
          <div
            key={s.label}
            className="flex items-start justify-between gap-3 rounded-lg border border-[#EFECE4] bg-[#FAF9F6] px-3 py-2"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <span
                className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#142636]">{s.label}</p>
                <p className="text-[11.5px] text-[#5C6D7C]">{s.description}</p>
              </div>
            </div>
            <span className="tabular-nums shrink-0 font-mono text-[13.5px] font-bold text-[#142636]">
              {s.percent}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
