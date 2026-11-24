"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney } from "@/lib/pricing";
import type { SalesSeriesPoint } from "@/lib/admin";

interface TooltipPayloadItem {
  dataKey?: string | number;
  value?: number | string;
  color?: string;
  name?: string;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-ink-800/95 px-4 py-3 text-xs shadow-panel backdrop-blur">
      <p className="mb-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{label}</p>
      {payload.map((entry) => (
        <div key={String(entry.dataKey)} className="flex items-center justify-between gap-6 py-0.5">
          <span className="flex items-center gap-2 text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color }} />
            {entry.dataKey === "revenueCents" ? "Ingresos" : "Beneficio"}
          </span>
          <span className="font-semibold text-white">{formatMoney(Number(entry.value ?? 0))}</span>
        </div>
      ))}
    </div>
  );
}

export function AdminRevenueChart({ data }: { data: SalesSeriesPoint[] }) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -14, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C8FF3D" stopOpacity={0.34} />
              <stop offset="100%" stopColor="#C8FF3D" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6EA8FF" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#6EA8FF" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 6" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "#71717a", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            dy={8}
          />
          <YAxis
            tick={{ fill: "#71717a", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) => `${Math.round(value / 100)} €`}
            width={56}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: "rgba(255,255,255,0.18)", strokeDasharray: "4 4" }} />
          <Area
            type="monotone"
            dataKey="revenueCents"
            name="Ingresos"
            stroke="#C8FF3D"
            strokeWidth={2}
            fill="url(#revenueFill)"
            dot={false}
            activeDot={{ r: 4, fill: "#C8FF3D", stroke: "#070A0E", strokeWidth: 2 }}
          />
          <Area
            type="monotone"
            dataKey="profitCents"
            name="Beneficio"
            stroke="#6EA8FF"
            strokeWidth={1.6}
            strokeDasharray="5 4"
            fill="url(#profitFill)"
            dot={false}
            activeDot={{ r: 3.5, fill: "#6EA8FF", stroke: "#070A0E", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
