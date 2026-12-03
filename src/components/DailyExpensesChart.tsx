import { useState, useMemo, useEffect } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  ExpenseItem,
  formatCOP,
  formatCompactCOP,
  formatPercent,
} from '../data/budgetData';

interface DailyExpensesChartProps {
  expenses: ExpenseItem[];
  totalDays: number;
  elapsedDays: number;
  monthlyBudget: number;
  monthShortName: string;
}

type ChartMode = 'daily' | 'cumulative';

interface DayPoint {
  day: number;
  amount: number;
  cumulative: number;
  items: ExpenseItem[];
}

export function DailyExpensesChart({
  expenses: allMovements,
  totalDays,
  elapsedDays,
  monthlyBudget,
  monthShortName,
}: DailyExpensesChartProps) {
  const [mode, setMode] = useState<ChartMode>('daily');

  const expenses = useMemo(
    () => allMovements.filter((m) => m.type === 'expense'),
    [allMovements]
  );

  const dayPoints = useMemo<DayPoint[]>(() => {
    const byDay = new Map<number, ExpenseItem[]>();
    for (const exp of expenses) {
      const existing = byDay.get(exp.day) ?? [];
      existing.push(exp);
      byDay.set(exp.day, existing);
    }

    const points: DayPoint[] = [];
    let runningTotal = 0;

    for (let d = 1; d <= totalDays; d++) {
      const items = byDay.get(d) ?? [];
      const dayAmount = items.reduce((sum, item) => sum + item.amount, 0);
      runningTotal += dayAmount;
      points.push({
        day: d,
        amount: dayAmount,
        cumulative: runningTotal,
        items,
      });
    }

    return points;
  }, [expenses, totalDays]);

  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const peakDay = useMemo(() => {
    return dayPoints.reduce<DayPoint>(
      (max, curr) => (curr.amount > max.amount ? curr : max),
      dayPoints[0] ?? { day: 1, amount: 0, cumulative: 0, items: [] }
    );
  }, [dayPoints]);

  const [selectedDay, setSelectedDay] = useState<number>(peakDay.day);

  useEffect(() => {
    setSelectedDay(peakDay.day);
  }, [peakDay.day, expenses]);

  const activePoint = useMemo(() => {
    return dayPoints.find((p) => p.day === selectedDay) ?? peakDay;
  }, [selectedDay, dayPoints, peakDay]);

  const formattedTotalSpent = new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(totalSpent));

  // SVG layout dimensions matching mockup aspect ratio
  const width = 620;
  const height = 250;
  const padLeft = 48;
  const padRight = 14;
  const padTop = 64;
  const padBottom = 28;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const maxDailyValue = useMemo(() => {
    const maxAmt = Math.max(...dayPoints.map((d) => d.amount), 100_000);
    return Math.ceil(maxAmt / 50_000) * 50_000;
  }, [dayPoints]);

  const maxCumulativeValue = useMemo(() => {
    return Math.max(monthlyBudget, totalSpent);
  }, [monthlyBudget, totalSpent]);

  const yMax = mode === 'daily' ? maxDailyValue : maxCumulativeValue;

  const yTicks = useMemo(() => {
    const steps = 4;
    return Array.from({ length: steps + 1 }, (_, i) => (yMax / steps) * i);
  }, [yMax]);

  const barStep = plotWidth / totalDays;
  const barWidth = Math.max(Math.min(barStep * 0.56, 11), 6);

  const cumulativePoints = useMemo(() => {
    return dayPoints
      .filter((p) => p.day <= elapsedDays)
      .map((p) => {
        const x = padLeft + (p.day - 0.5) * barStep;
        const y = padTop + plotHeight - (p.cumulative / yMax) * plotHeight;
        return { ...p, x, y };
      });
  }, [dayPoints, elapsedDays, barStep, plotHeight, yMax]);

  const linePath = useMemo(() => {
    if (cumulativePoints.length === 0) return '';
    return cumulativePoints
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }, [cumulativePoints]);

  const areaPath = useMemo(() => {
    if (cumulativePoints.length === 0) return '';
    const first = cumulativePoints[0];
    const last = cumulativePoints[cumulativePoints.length - 1];
    const baselineY = padTop + plotHeight;
    return `${linePath} L ${last.x.toFixed(1)} ${baselineY} L ${first.x.toFixed(1)} ${baselineY} Z`;
  }, [cumulativePoints, linePath, plotHeight]);

  // Tooltip anchor position
  const activeCenterX = padLeft + (activePoint.day - 0.5) * barStep;
  const activeValue = mode === 'daily' ? activePoint.amount : activePoint.cumulative;
  const activeBarHeight =
    activeValue > 0 ? Math.max((activeValue / yMax) * plotHeight, 10) : 6;
  const activeTopY = padTop + plotHeight - activeBarHeight;
  const activeSharePct =
    totalSpent > 0 ? (activePoint.amount / totalSpent) * 100 : 0;

  // Clamp tooltip horizontally inside SVG
  const tooltipW = 196;
  const tooltipH = 50;
  const tooltipX = Math.min(
    Math.max(activeCenterX - tooltipW / 2, padLeft),
    width - padRight - tooltipW
  );
  const tooltipY = Math.max(activeTopY - tooltipH - 14, 4);

  return (
    <section
      aria-labelledby="grafico-gastos-titulo"
      className="mockup-card rounded-[24px] p-5 sm:p-7 flex flex-col justify-between"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="grafico-gastos-titulo" className="text-sm sm:text-base font-medium text-[#2A332F]">
            Gastos diarios
          </h2>
          <p className="mt-1 font-display text-3xl sm:text-[34px] font-semibold tracking-tight text-[#141917] tabular-nums leading-tight">
            ${formattedTotalSpent}
            <span className="text-xl sm:text-2xl font-normal text-[#9AA39E] ml-1.5">
              COP
            </span>
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-full bg-[#F3F2ED] border border-[#E6E4DC]"
          role="tablist"
          aria-label="Vista del gráfico"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'daily'}
            onClick={() => setMode('daily')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'daily'
                ? 'bg-white text-[#141917] shadow-xs'
                : 'text-[#66706B] hover:text-[#141917]'
            }`}
          >
            Diario
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'cumulative'}
            onClick={() => setMode('cumulative')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'cumulative'
                ? 'bg-white text-[#141917] shadow-xs'
                : 'text-[#66706B] hover:text-[#141917]'
            }`}
          >
            Acumulado
          </button>
        </div>
      </div>

      {/* Interactive SVG Pill-Bar Chart */}
      <div className="mt-2 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[440px] h-auto select-none"
          role="img"
          aria-label={
            mode === 'daily'
              ? 'Gráfico de gastos diarios del mes'
              : 'Gráfico de evolución acumulada del gasto'
          }
        >
          <defs>
            <linearGradient id="sageCumulativeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#085E43" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#085E43" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Y-Axis Labels */}
          {yTicks.map((tick) => {
            const y = padTop + plotHeight - (tick / yMax) * plotHeight;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#EFECE4"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-[#8E9893] text-[10px] font-mono"
                >
                  {formatCompactCOP(tick)}
                </text>
              </g>
            );
          })}

          {/* Vertical Pill Bars (Daily Mode) */}
          {mode === 'daily' &&
            dayPoints.map((pt) => {
              const centerX = padLeft + (pt.day - 0.5) * barStep;
              const isSelected = pt.day === activePoint.day;
              const isInHighlightCluster = Math.abs(pt.day - activePoint.day) <= 1 && pt.amount > 0;
              const barHeight =
                pt.amount > 0
                  ? Math.max((pt.amount / yMax) * plotHeight, 10)
                  : 12;
              const y = padTop + plotHeight - barHeight;

              return (
                <g
                  key={pt.day}
                  className="cursor-pointer"
                  onMouseEnter={() => setSelectedDay(pt.day)}
                  onClick={() => setSelectedDay(pt.day)}
                >
                  <rect
                    x={centerX - barStep / 2}
                    y={padTop}
                    width={barStep}
                    height={plotHeight}
                    fill="transparent"
                  />

                  <rect
                    x={centerX - barWidth / 2}
                    y={y}
                    width={barWidth}
                    height={barHeight}
                    rx={barWidth / 2}
                    fill={
                      isSelected
                        ? '#085E43'
                        : isInHighlightCluster
                          ? '#197D5B'
                          : pt.amount > 0
                            ? '#CBE0D6'
                            : '#E7EFEA'
                    }
                  />
                </g>
              );
            })}

          {/* Cumulative Line & Area */}
          {mode === 'cumulative' && cumulativePoints.length > 0 && (
            <g>
              <path d={areaPath} fill="url(#sageCumulativeFill)" />
              <path
                d={linePath}
                fill="none"
                stroke="#085E43"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {dayPoints.map((pt) => {
                const centerX = padLeft + (pt.day - 0.5) * barStep;
                const isVisible = pt.day <= elapsedDays;
                const isSelected = pt.day === activePoint.day;
                const cy = padTop + plotHeight - (pt.cumulative / yMax) * plotHeight;
                return (
                  <g
                    key={pt.day}
                    className={isVisible ? 'cursor-pointer' : undefined}
                    onMouseEnter={() => isVisible && setSelectedDay(pt.day)}
                    onClick={() => isVisible && setSelectedDay(pt.day)}
                  >
                    <rect
                      x={centerX - barStep / 2}
                      y={padTop}
                      width={barStep}
                      height={plotHeight}
                      fill="transparent"
                    />
                    {isVisible && (pt.amount > 0 || isSelected) && (
                      <circle
                        cx={centerX}
                        cy={cy}
                        r={isSelected ? 4.5 : 2.5}
                        fill={isSelected ? '#085E43' : '#197D5B'}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* Active Dot Marker & Signature Dark Floating Tooltip */}
          {(mode === 'daily' || activePoint.day <= elapsedDays) && (
            <g className="pointer-events-none">
              <circle
                cx={activeCenterX}
                cy={Math.max(activeTopY - 7, padTop - 4)}
                r="4"
                fill="#085E43"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <g transform={`translate(${tooltipX}, ${tooltipY})`}>
                <rect
                  width={tooltipW}
                  height={tooltipH}
                  rx="14"
                  fill="#141917"
                />
                <text
                  x="13"
                  y="21"
                  className="fill-white text-[12px] font-semibold font-mono"
                >
                  {mode === 'daily'
                    ? formatCOP(activePoint.amount)
                    : formatCOP(activePoint.cumulative)}
                </text>
                <text
                  x="13"
                  y="38"
                  className="fill-[#A7B1AC] text-[10px]"
                >
                  {activePoint.day} {monthShortName} ·{' '}
                  {activePoint.items[0]?.category ?? 'Sin gastos'}
                </text>
                {mode === 'daily' && activePoint.amount > 0 && (
                  <g transform={`translate(${tooltipW - 64}, 10)`}>
                    <rect
                      width="53"
                      height="18"
                      rx="9"
                      fill="#D1FAE5"
                    />
                    <text
                      x="26.5"
                      y="12.5"
                      textAnchor="middle"
                      className="fill-[#065F46] text-[9.5px] font-semibold font-mono"
                    >
                      {formatPercent(activeSharePct)}
                    </text>
                  </g>
                )}
              </g>
            </g>
          )}

          {/* X-Axis Day Numbers */}
          {dayPoints.map((pt) => {
            const showLabel =
              pt.day === 1 || pt.day % 5 === 0 || pt.day === totalDays;
            if (!showLabel) return null;
            const centerX = padLeft + (pt.day - 0.5) * barStep;
            const isSelected = pt.day === activePoint.day;
            return (
              <text
                key={`lbl-${pt.day}`}
                x={centerX}
                y={height - 8}
                textAnchor="middle"
                className={`text-[10px] font-mono ${
                  isSelected ? 'fill-[#141917] font-semibold' : 'fill-[#8E9893]'
                }`}
              >
                {pt.day}
              </text>
            );
          })}
        </svg>
      </div>

      {/* Subtle footer note inside chart card */}
      <div className="mt-2 pt-3 border-t border-[#EFECE4] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7570]">
        <span className="inline-flex items-center gap-1">
          <ArrowUpRight className="w-3.5 h-3.5 text-[#085E43]" aria-hidden="true" />
          Día con mayor gasto: <strong className="text-[#141917]">{peakDay.day} de {monthShortName}</strong> ({formatCOP(peakDay.amount)})
        </span>
        <span className="tabular-nums">
          {expenses.length} movimientos en el mes
        </span>
      </div>
    </section>
  );
}
