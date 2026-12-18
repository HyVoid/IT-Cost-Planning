import React, {useState} from 'react';
import {
  formatCHF,
  formatCHFCompact,
  formatSignedCHF,
  formatSignedCHFCompact,
} from '../../engine/formatters';
import {Fc27MonthlyRow, WaterfallStep} from '../../engine/types';

export const WaterfallChart: React.FC<{
  steps: WaterfallStep[];
  title: string;
  subtitle: string;
}> = ({steps, title, subtitle}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxVal = Math.max(
    1,
    ...steps.map((s) => Math.max(s.base + s.height, s.cumulative)),
  );
  const yMax = maxVal * 1.16;

  const width = 620;
  const height = 270;
  const padLeft = 56;
  const padRight = 18;
  const padTop = 26;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const toY = (v: number) => padTop + plotH - (Math.max(0, v) / yMax) * plotH;
  const stepW = plotW / Math.max(1, steps.length);
  const barW = Math.min(54, stepW * 0.56);

  const gridTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * yMax);

  return (
    <div className="surface-card surface-card-hover p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <h3 className="section-title">{title}</h3>
          <p className="text-[12px] text-[var(--muted)] mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[var(--muted)] shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-[2px]"
              style={{backgroundColor: 'var(--brand)'}}
            />
            Total
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-[2px]"
              style={{backgroundColor: 'var(--accent)'}}
            />
            Increase
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-[2px]"
              style={{backgroundColor: 'var(--brand-40)'}}
            />
            Reduction
          </span>
        </div>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label={title}
        >
          {gridTicks.map((tick, idx) => {
            const y = toY(tick);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--muted)"
                  fontSize="10"
                >
                  {formatCHFCompact(tick).replace('CHF ', '')}
                </text>
              </g>
            );
          })}

          {/* Connector lines between cumulative levels */}
          {steps.slice(0, -1).map((step, i) => {
            const x1 = padLeft + i * stepW + stepW / 2 + barW / 2;
            const x2 = padLeft + (i + 1) * stepW + stepW / 2 - barW / 2;
            const y = toY(step.cumulative);
            return (
              <line
                key={`conn-${step.id}`}
                x1={x1}
                y1={y}
                x2={x2}
                y2={y}
                stroke="var(--brand-20)"
                strokeDasharray="3 3"
                strokeWidth={1}
              />
            );
          })}

          {/* Bars */}
          {steps.map((step, i) => {
            const cx = padLeft + i * stepW + stepW / 2;
            const x = cx - barW / 2;
            const yTop = toY(step.base + step.height);
            const yBot = toY(step.base);
            const h = Math.max(2, yBot - yTop);
            const fill =
              step.kind === 'total'
                ? 'var(--brand)'
                : step.value >= 0
                  ? 'var(--accent)'
                  : 'var(--brand-40)';
            const isHovered = hoveredIdx === i;

            return (
              <g
                key={step.id}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{cursor: 'pointer'}}
              >
                <rect
                  x={x}
                  y={yTop}
                  width={barW}
                  height={h}
                  rx={3}
                  fill={fill}
                  opacity={hoveredIdx === null || isHovered ? 1 : 0.6}
                />
                <text
                  x={cx}
                  y={Math.max(12, yTop - 6)}
                  textAnchor="middle"
                  fill="var(--brand)"
                  fontSize="10"
                  fontWeight={step.kind === 'total' || isHovered ? 600 : 500}
                >
                  {step.kind === 'total'
                    ? formatCHFCompact(step.value).replace('CHF ', '')
                    : formatSignedCHFCompact(step.value).replace('CHF ', '')}
                </text>
                <text
                  x={cx}
                  y={height - 14}
                  textAnchor="middle"
                  fill="var(--muted)"
                  fontSize="10.5"
                  fontWeight={step.kind === 'total' ? 600 : 400}
                >
                  {step.label}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && steps[hoveredIdx] && (
          <div className="mt-2 px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--brand-04)] flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[var(--brand)]">
              {steps[hoveredIdx].label}
            </span>
            <span className="tabular-nums text-[var(--brand)]">
              {steps[hoveredIdx].kind === 'total'
                ? formatCHF(steps[hoveredIdx].value)
                : `Impact: ${formatSignedCHF(steps[hoveredIdx].value)} · Cumulative: ${formatCHF(steps[hoveredIdx].cumulative)}`}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export const MonthlyTrendChart: React.FC<{
  monthly: Fc27MonthlyRow[];
  title: string;
  subtitle: string;
}> = ({monthly, title, subtitle}) => {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  const maxVal = Math.max(
    1,
    ...monthly.map((m) => Math.max(m.buCost, m.fcCost)),
  );
  const yMax = maxVal * 1.15;

  const width = 620;
  const height = 270;
  const padLeft = 56;
  const padRight = 18;
  const padTop = 24;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const toY = (v: number) => padTop + plotH - (Math.max(0, v) / yMax) * plotH;
  const stepW = plotW / 12;
  const barW = Math.min(28, stepW * 0.56);

  const gridTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * yMax);

  const buLinePoints = monthly
    .map((m, idx) => {
      const cx = padLeft + idx * stepW + stepW / 2;
      return `${cx},${toY(m.buCost)}`;
    })
    .join(' ');

  const hoveredRow =
    hoveredMonth !== null ? monthly[hoveredMonth] : null;

  return (
    <div className="surface-card surface-card-hover p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <h3 className="section-title">{title}</h3>
          <p className="text-[12px] text-[var(--muted)] mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[var(--muted)] shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-[2px]"
              style={{backgroundColor: 'var(--brand)'}}
            />
            Actual
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-[2px]"
              style={{backgroundColor: 'var(--accent-50)'}}
            />
            Forecast
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-3 h-[2px]"
              style={{backgroundColor: 'var(--accent)'}}
            />
            BU27
          </span>
        </div>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block"
          role="img"
          aria-label={title}
        >
          {gridTicks.map((tick, idx) => {
            const y = toY(tick);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--muted)"
                  fontSize="10"
                >
                  {formatCHFCompact(tick).replace('CHF ', '')}
                </text>
              </g>
            );
          })}

          {monthly.map((m, idx) => {
            const cx = padLeft + idx * stepW + stepW / 2;
            const x = cx - barW / 2;
            const yTop = toY(m.fcCost);
            const h = Math.max(2, padTop + plotH - yTop);
            const isForecast = m.status === 'Forecast';
            const isHovered = hoveredMonth === idx;
            return (
              <g
                key={m.monthNum}
                onMouseEnter={() => setHoveredMonth(idx)}
                onMouseLeave={() => setHoveredMonth(null)}
                style={{cursor: 'pointer'}}
              >
                <rect
                  x={x}
                  y={yTop}
                  width={barW}
                  height={h}
                  rx={3}
                  fill={isForecast ? 'var(--accent-25)' : 'var(--brand)'}
                  stroke={isForecast ? 'var(--accent)' : 'none'}
                  strokeDasharray={isForecast ? '3 2' : undefined}
                  strokeWidth={isForecast ? 1.2 : 0}
                  opacity={hoveredMonth === null || isHovered ? 1 : 0.6}
                />
                <text
                  x={cx}
                  y={height - 14}
                  textAnchor="middle"
                  fill={isForecast ? 'var(--accent)' : 'var(--muted)'}
                  fontSize="10.5"
                  fontWeight={isHovered ? 600 : 400}
                >
                  {m.monthName}
                </text>
              </g>
            );
          })}

          {/* BU27 Budget Line */}
          <polyline
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2}
            points={buLinePoints}
          />
          {monthly.map((m, idx) => {
            const cx = padLeft + idx * stepW + stepW / 2;
            return (
              <circle
                key={`dot-${m.monthNum}`}
                cx={cx}
                cy={toY(m.buCost)}
                r={hoveredMonth === idx ? 4 : 2.5}
                fill="var(--surface)"
                stroke="var(--accent)"
                strokeWidth={2}
              />
            );
          })}
        </svg>

        {hoveredRow && (
          <div className="mt-2 px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--brand-04)] flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[var(--brand)]">
              {hoveredRow.monthName} 2027 ({hoveredRow.status})
            </span>
            <span className="tabular-nums text-[var(--brand)]">
              BU27: {formatCHF(hoveredRow.buCost)} · {hoveredRow.status === 'Actual' ? 'AC27' : 'FC27'}:{' '}
              {formatCHF(hoveredRow.fcCost)} ({formatSignedCHF(hoveredRow.varianceCost)})
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export interface ThreeYearPoint {
  yearLabel: string;
  govCost: number;
  pnlExpensed: number;
  pnlCapex: number;
}

export const ThreeYearPlanChart: React.FC<{
  data: ThreeYearPoint[];
  title: string;
  subtitle: string;
}> = ({data, title, subtitle}) => {
  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.govCost, d.pnlExpensed + d.pnlCapex)),
  );
  const yMax = maxVal * 1.18;

  const width = 620;
  const height = 250;
  const padLeft = 56;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const toY = (v: number) => padTop + plotH - (Math.max(0, v) / yMax) * plotH;
  const groupW = plotW / Math.max(1, data.length);
  const barW = Math.min(44, groupW * 0.24);
  const gap = 10;

  const gridTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * yMax);

  return (
    <div className="surface-card surface-card-hover p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <h3 className="section-title">{title}</h3>
          <p className="text-[12px] text-[var(--muted)] mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[var(--muted)] shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-[2px]"
              style={{backgroundColor: 'var(--brand)'}}
            />
            Governance
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-[2px]"
              style={{backgroundColor: 'var(--accent)'}}
            />
            P&amp;L CAPEX
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-2.5 h-2.5 rounded-[2px]"
              style={{backgroundColor: 'var(--brand-40)'}}
            />
            P&amp;L Expensed
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block"
        role="img"
        aria-label={title}
      >
        {gridTicks.map((tick, idx) => {
          const y = toY(tick);
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="var(--border)"
                strokeWidth={1}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="var(--muted)"
                fontSize="10"
              >
                {formatCHFCompact(tick).replace('CHF ', '')}
              </text>
            </g>
          );
        })}

        {data.map((item, idx) => {
          const centerX = padLeft + idx * groupW + groupW / 2;
          const xGov = centerX - barW - gap / 2;
          const xPnl = centerX + gap / 2;

          const yGov = toY(item.govCost);
          const hGov = Math.max(2, padTop + plotH - yGov);

          const totalPnl = item.pnlExpensed + item.pnlCapex;
          const yExpTop = toY(item.pnlExpensed);
          const hExp = Math.max(1, padTop + plotH - yExpTop);
          const yCapTop = toY(totalPnl);
          const hCap = Math.max(1, yExpTop - yCapTop);

          return (
            <g key={item.yearLabel}>
              {/* Governance Bar */}
              <rect
                x={xGov}
                y={yGov}
                width={barW}
                height={hGov}
                rx={3}
                fill="var(--brand)"
              />
              <text
                x={xGov + barW / 2}
                y={yGov - 6}
                textAnchor="middle"
                fill="var(--brand)"
                fontSize="10"
                fontWeight={600}
              >
                {formatCHFCompact(item.govCost).replace('CHF ', '')}
              </text>

              {/* P&L Expensed (bottom stack) */}
              <rect
                x={xPnl}
                y={yExpTop}
                width={barW}
                height={hExp}
                rx={2}
                fill="var(--brand-40)"
              />
              {/* P&L CAPEX (top stack) */}
              <rect
                x={xPnl}
                y={yCapTop}
                width={barW}
                height={hCap}
                rx={2}
                fill="var(--accent)"
              />
              <text
                x={xPnl + barW / 2}
                y={yCapTop - 6}
                textAnchor="middle"
                fill="var(--brand)"
                fontSize="10"
                fontWeight={600}
              >
                {formatCHFCompact(totalPnl).replace('CHF ', '')}
              </text>

              <text
                x={centerX}
                y={height - 12}
                textAnchor="middle"
                fill="var(--brand)"
                fontSize="11.5"
                fontWeight={600}
              >
                {item.yearLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
