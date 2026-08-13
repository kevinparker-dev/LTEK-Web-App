'use client';

/**
 * Chart primitives for the Reports screen.
 *
 * Every chart lives inside a ResponsiveContainer so it reflows with the page,
 * and every money value passes through `money()` in the tooltip — the numbers
 * a shop owner reads off a chart have to match the numbers on the invoice.
 */

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { money, moneyCompact, number as formatNumber } from '@/lib/format';

/** LTEK teal ramp, plus slate for secondary series. */
export const LTEK_CHART_COLORS = ['#0a9b8e', '#2fb4a9', '#5cc9c0', '#087f74'];
export const SLATE_SERIES = '#94a3b8';
export const SLATE_AXIS = '#64748b';
export const GRID_STROKE = '#e2e8f0';

const TOOLTIP_STYLE: React.CSSProperties = {
  borderRadius: 10,
  border: '1px solid #e2e8f0',
  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
  fontSize: 12,
  padding: '8px 10px',
};

const LABEL_STYLE: React.CSSProperties = {
  color: '#0f172a',
  fontWeight: 600,
  marginBottom: 2,
};

const AXIS_TICK = { fill: SLATE_AXIS, fontSize: 12 };

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function paletteColor(index: number): string {
  return LTEK_CHART_COLORS[index % LTEK_CHART_COLORS.length]!;
}

/* ------------------------------------------------------------------ */
/* Revenue by month                                                    */
/* ------------------------------------------------------------------ */

export interface MonthPoint {
  month: string;
  revenue: number;
  jobs: number;
}

export function RevenueByMonthChart({ data }: { data: MonthPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid stroke={GRID_STROKE} vertical={false} />
        <XAxis
          dataKey="month"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={{ stroke: GRID_STROKE }}
        />
        <YAxis
          yAxisId="revenue"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={64}
          tickFormatter={(value: number) => moneyCompact(value)}
        />
        <YAxis
          yAxisId="jobs"
          orientation="right"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={36}
          allowDecimals={false}
        />
        <Tooltip
          cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
          contentStyle={TOOLTIP_STYLE}
          labelStyle={LABEL_STYLE}
          formatter={(value, name) =>
            name === 'Invoices'
              ? `${formatNumber(toNumber(value))}`
              : money(toNumber(value))
          }
        />
        <Legend
          iconType="circle"
          wrapperStyle={{ fontSize: 12, color: SLATE_AXIS, paddingTop: 8 }}
        />
        <Bar
          yAxisId="revenue"
          dataKey="revenue"
          name="Revenue"
          fill={LTEK_CHART_COLORS[0]}
          radius={[4, 4, 0, 0]}
          maxBarSize={44}
        />
        <Bar
          yAxisId="jobs"
          dataKey="jobs"
          name="Invoices"
          fill={SLATE_SERIES}
          radius={[4, 4, 0, 0]}
          maxBarSize={20}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------------ */
/* Job throughput by status                                            */
/* ------------------------------------------------------------------ */

export interface ThroughputPoint {
  label: string;
  short: string;
  count: number;
}

export function ThroughputChart({ data }: { data: ThroughputPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid stroke={GRID_STROKE} vertical={false} />
        <XAxis
          dataKey="short"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={{ stroke: GRID_STROKE }}
          interval={0}
        />
        <YAxis
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={32}
          allowDecimals={false}
        />
        <Tooltip
          cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
          contentStyle={TOOLTIP_STYLE}
          labelStyle={LABEL_STYLE}
          formatter={(value) => `${formatNumber(toNumber(value))} jobs`}
          labelFormatter={(_label, payload) =>
            payload?.[0]?.payload?.label ?? ''
          }
        />
        <Bar dataKey="count" name="Jobs" radius={[4, 4, 0, 0]} maxBarSize={48}>
          {data.map((point, index) => (
            <Cell key={point.label} fill={paletteColor(index)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------------ */
/* Revenue by service type — horizontal                                */
/* ------------------------------------------------------------------ */

export interface ServiceRevenuePoint {
  label: string;
  revenue: number;
  jobs: number;
}

export function ServiceRevenueChart({ data }: { data: ServiceRevenuePoint[] }) {
  const height = Math.max(220, data.length * 34 + 32);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 16, bottom: 0, left: 8 }}
      >
        <CartesianGrid stroke={GRID_STROKE} horizontal={false} />
        <XAxis
          type="number"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={{ stroke: GRID_STROKE }}
          tickFormatter={(value: number) => moneyCompact(value)}
        />
        <YAxis
          type="category"
          dataKey="label"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={124}
        />
        <Tooltip
          cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
          contentStyle={TOOLTIP_STYLE}
          labelStyle={LABEL_STYLE}
          formatter={(value) => money(toNumber(value))}
        />
        <Bar dataKey="revenue" name="Revenue" radius={[0, 4, 4, 0]} maxBarSize={22}>
          {data.map((point, index) => (
            <Cell key={point.label} fill={paletteColor(index)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------------ */
/* Meter — used where a full chart would be noise                      */
/* ------------------------------------------------------------------ */

export function MeterBar({
  value,
  max,
  tone = 'teal',
}: {
  value: number;
  max: number;
  tone?: 'teal' | 'amber' | 'red';
}) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.round((value / max) * 100));
  const fill =
    tone === 'red'
      ? 'bg-red-500'
      : tone === 'amber'
        ? 'bg-amber-500'
        : 'bg-ltek-500';

  return (
    <div className="h-2 w-full min-w-24 overflow-hidden rounded-full bg-slate-100">
      <div className={`h-full rounded-full ${fill}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
