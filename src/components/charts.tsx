"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { tenge } from "@/lib/format";

// Палитра из dataviz-референса: слот 1 (синий) — основная серия, серый — базовая линия.
const SERIES_1 = "#2a78d6";
const BASELINE = "#8a8984";
const GRID = "#e8e7e3";
const TEXT_SECONDARY = "#52514e";

interface TooltipEntry {
  name?: string | number;
  value?: number | string;
  color?: string;
}

function ChartTooltip({
  active,
  payload,
  label,
  labelFormatter,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  labelFormatter?: (l: string | number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-white px-3 py-2 text-xs shadow-md">
      {label !== undefined && (
        <p className="mb-1 font-medium text-neutral-900">{labelFormatter ? labelFormatter(label) : label}</p>
      )}
      {payload.map((p) => (
        <p key={String(p.name)} className="flex items-center gap-2 text-neutral-600">
          <span className="inline-block size-2 rounded-full" style={{ background: p.color }} />
          {p.name}: <span className="font-semibold text-neutral-900 tabular-nums">{tenge(Number(p.value))}</span>
        </p>
      ))}
    </div>
  );
}

/** Горизонтальные столбцы «на что потрачено» — одна серия, подписи значений справа */
export function CategoryBars({ data }: { data: { name: string; value: number }[] }) {
  const height = Math.max(120, data.length * 40);
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 88, bottom: 0, left: 0 }} barCategoryGap={8}>
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis
            type="category"
            dataKey="name"
            width={96}
            tickLine={false}
            axisLine={false}
            tick={{ fill: TEXT_SECONDARY, fontSize: 13 }}
          />
          <Tooltip
            cursor={{ fill: "rgba(0,0,0,0.04)" }}
            content={({ active, payload }) => (
              <ChartTooltip
                active={active}
                payload={payload?.map((p) => ({ name: String(p.payload.name), value: Number(p.value), color: SERIES_1 }))}
              />
            )}
          />
          <Bar dataKey="value" name="Потрачено" fill={SERIES_1} radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
            <LabelList
              dataKey="value"
              position="right"
              formatter={(v) => tenge(Number(v))}
              style={{ fill: "#0b0b0b", fontSize: 12, fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const WEEK_LABELS: Record<number, string> = { 0: "сейчас", 13: "3 мес", 26: "6 мес", 39: "9 мес", 52: "12 мес" };

/** Прогноз копилки: с процентами против без процентов */
export function GoalProjection({
  data,
  target,
}: {
  data: { week: number; withInterest: number; without: number }[];
  target: number;
}) {
  return (
    <div className="h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey="week"
            type="number"
            domain={[0, 52]}
            ticks={[0, 13, 26, 39, 52]}
            tickFormatter={(w) => WEEK_LABELS[w] ?? ""}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            tick={{ fill: TEXT_SECONDARY, fontSize: 11 }}
          />
          <YAxis
            width={44}
            tickLine={false}
            axisLine={false}
            tick={{ fill: TEXT_SECONDARY, fontSize: 11 }}
            tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
            domain={[0, (max: number) => Math.max(max, target)]}
          />
          <Tooltip
            cursor={{ stroke: BASELINE, strokeDasharray: "3 3" }}
            content={({ active, payload, label }) => (
              <ChartTooltip
                active={active}
                label={label}
                labelFormatter={(w) => `Через ${w} нед.`}
                payload={payload?.map((p) => ({ name: String(p.name), value: Number(p.value), color: p.color }))}
              />
            )}
          />
          <Legend
            verticalAlign="top"
            align="left"
            height={28}
            iconType="plainline"
            wrapperStyle={{ fontSize: 12, color: TEXT_SECONDARY }}
          />
          <Line
            type="monotone"
            dataKey="withInterest"
            name="С процентами"
            stroke={SERIES_1}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, stroke: "#fff", strokeWidth: 2 }}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="without"
            name="Без процентов"
            stroke={BASELINE}
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
            activeDot={{ r: 4, stroke: "#fff", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
