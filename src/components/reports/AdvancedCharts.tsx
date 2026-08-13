'use client';

/**
 * Richer chart types for the Reports screen — composed bar/line, donut, radial
 * gauge, stacked outcomes and a gradient area trend.
 *
 * Kept separate from `Charts.tsx` so the simple primitives stay easy to read.
 * All money in tooltips goes through `money()` so a figure read off a chart
 * matches the figure on the invoice.
 */

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  GRID_STROKE,
  LTEK_CHART_COLORS,
  SLATE_AXIS,
  SLATE_SERIES,
  paletteColor,
} from '@/components/reports/Charts';
import { money, moneyCompact, number as formatNumber } from '@/lib/format';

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

/* ------------------------------------------------------------------ */
/* Revenue against throughput                                          */
/* ------------------------------------------------------------------ */

export interface RevenueThroughputPoint {
  month: string;
  revenue: number;
  jobs: number;
}

/** Bars carry revenue, the line carries job count on its own axis. */
export function RevenueThroughputChart({
  data,
}: {
  data: RevenueThroughputPoint[];
}) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <ComposedChart
        data={data}
        margin={{ top: 8, right: 8, bottom: 0, left: -8 }}
      >
        <defs>
          <linearGradient id="rt-bar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0a9b8e" stopOpacity={0.95} />
            <stop offset="100%" stopColor="#5cc9c0" stopOpacity={0.75} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID_STROKE} vertical={false} />
        <XAxis dataKey="month" tick={AXIS_TICK} tickLine={false} axisLine={false} />
        <YAxis
          yAxisId="money"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => moneyCompact(toNumber(value))}
          width={72}
        />
        <YAxis
          yAxisId="count"
          orientation="right"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={36}
        />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={LABEL_STYLE}
          formatter={(value, name) =>
            name === 'Revenue'
              ? [money(toNumber(value)), 'Revenue']
              : [formatNumber(toNumber(value)), 'Jobs']
          }
        />
        <Legend
          verticalAlign="top"
          height={28}
          iconType="circle"
          wrapperStyle={{ fontSize: 12 }}
        />
        <Bar
          yAxisId="money"
          dataKey="revenue"
          name="Revenue"
          fill="url(#rt-bar)"
          radius={[6, 6, 0, 0]}
          maxBarSize={44}
        />
        <Line
          yAxisId="count"
          type="monotone"
          dataKey="jobs"
          name="Jobs"
          stroke="#0f172a"
          strokeWidth={2}
          dot={{ r: 3, fill: '#0f172a' }}
          activeDot={{ r: 5 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------------ */
/* Service mix donut                                                   */
/* ------------------------------------------------------------------ */

export interface ServiceMixSlice {
  name: string;
  value: number;
}

export function ServiceMixDonut({
  data,
  total,
}: {
  data: ServiceMixSlice[];
  total: number;
}) {
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="58%"
            outerRadius="82%"
            paddingAngle={2}
            stroke="#fff"
            strokeWidth={2}
          >
            {data.map((slice, index) => (
              <Cell key={slice.name} fill={paletteColorFor(index)} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={LABEL_STYLE}
            formatter={(value, name) => [money(toNumber(value)), String(name)]}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            iconType="circle"
            wrapperStyle={{ fontSize: 12 }}
          />
        </PieChart>
      </ResponsiveContainer>

      {/* Centre label sits over the donut hole. */}
      <div className="pointer-events-none absolute inset-x-0 top-[38%] -translate-y-1/2 text-center">
        <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Total
        </p>
        <p className="tabular text-xl font-semibold text-slate-900">
          {moneyCompact(total)}
        </p>
      </div>
    </div>
  );
}

/** Wider ramp than the four-colour default, for donuts with many slices. */
const DONUT_RAMP = [
  '#0a9b8e',
  '#2fb4a9',
  '#5cc9c0',
  '#087f74',
  '#8fdbd4',
  '#06635b',
  '#c2ece8',
  '#044a44',
];

function paletteColorFor(index: number): string {
  return DONUT_RAMP[index % DONUT_RAMP.length]!;
}

/* ------------------------------------------------------------------ */
/* SLA gauge                                                           */
/* ------------------------------------------------------------------ */

/** Radial gauge for a single percentage, e.g. diagnostics inside 60 minutes. */
export function SLAGauge({
  percentValue,
  caption,
  target = 90,
}: {
  percentValue: number;
  caption: string;
  target?: number;
}) {
  const hitting = percentValue >= target;
  const data = [{ name: 'value', value: Math.max(0, Math.min(100, percentValue)) }];

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={220}>
        <RadialBarChart
          data={data}
          startAngle={210}
          endAngle={-30}
          innerRadius="68%"
          outerRadius="100%"
        >
          <PolarAngleAxis
            type="number"
            domain={[0, 100]}
            angleAxisId={0}
            tick={false}
          />
          <RadialBar
            background={{ fill: '#e2e8f0' }}
            dataKey="value"
            cornerRadius={999}
            fill={hitting ? '#059669' : '#0a9b8e'}
          />
        </RadialBarChart>
      </ResponsiveContainer>

      <div className="pointer-events-none absolute inset-x-0 top-[58%] -translate-y-1/2 text-center">
        <p className="tabular text-3xl font-semibold text-slate-900">
          {Math.round(percentValue)}%
        </p>
        <p className="mt-0.5 text-xs text-slate-500">{caption}</p>
        <p
          className={`mt-1 text-[11px] font-semibold ${
            hitting ? 'text-emerald-600' : 'text-amber-600'
          }`}
        >
          {hitting ? `Above ${target}% target` : `Target ${target}%`}
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Approval outcomes                                                   */
/* ------------------------------------------------------------------ */

export interface ApprovalOutcomePoint {
  month: string;
  approved: number;
  declined: number;
}

/** Stacked value of what customers said yes and no to. */
export function ApprovalOutcomeChart({
  data,
}: {
  data: ApprovalOutcomePoint[];
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
        <CartesianGrid stroke={GRID_STROKE} vertical={false} />
        <XAxis dataKey="month" tick={AXIS_TICK} tickLine={false} axisLine={false} />
        <YAxis
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => moneyCompact(toNumber(value))}
          width={72}
        />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={LABEL_STYLE}
          formatter={(value, name) => [money(toNumber(value)), String(name)]}
        />
        <Legend
          verticalAlign="top"
          height={28}
          iconType="circle"
          wrapperStyle={{ fontSize: 12 }}
        />
        <Bar
          dataKey="approved"
          name="Approved"
          stackId="outcome"
          fill={LTEK_CHART_COLORS[0]}
          radius={[0, 0, 0, 0]}
          maxBarSize={44}
        />
        <Bar
          dataKey="declined"
          name="Declined"
          stackId="outcome"
          fill={SLATE_SERIES}
          radius={[6, 6, 0, 0]}
          maxBarSize={44}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------------------ */
/* Downtime trend                                                      */
/* ------------------------------------------------------------------ */

export interface DowntimePoint {
  label: string;
  hours: number;
}

/** Gradient area of average downtime, with the turnaround goal as context. */
export function DowntimeTrendChart({
  data,
  goalHours,
}: {
  data: DowntimePoint[];
  goalHours: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
        <defs>
          <linearGradient id="downtime-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0a9b8e" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#0a9b8e" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID_STROKE} vertical={false} />
        <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} />
        <YAxis
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          width={44}
          tickFormatter={(value) => `${Math.round(toNumber(value))}h`}
        />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={LABEL_STYLE}
          formatter={(value) => [
            `${toNumber(value).toFixed(1)} hrs`,
            'Avg downtime',
          ]}
        />
        <Area
          type="monotone"
          dataKey="hours"
          stroke="#0a9b8e"
          strokeWidth={2.5}
          fill="url(#downtime-fill)"
          dot={{ r: 3, fill: '#0a9b8e' }}
          activeDot={{ r: 5 }}
          name={`Avg downtime (goal ${goalHours}h)`}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export { paletteColor };
