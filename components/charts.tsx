"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";

export const CHART_COLORS = ["#2555fb", "#ff08a7", "#00b370", "#ff8503", "#6c5ce7", "#0ea5e9", "#f59e0b", "#ef4444", "#14b8a6", "#a855f7", "#64748b"];

const tooltipStyle = { borderRadius: 12, border: "1px solid #e5e5e5", boxShadow: "0 8px 24px rgba(0,0,0,.08)", fontSize: 12 };

type Row = Record<string, string | number | null>;

export function TrendArea({ data, x, y, color = "#2555fb", height = 220, name }: { data: Row[]; x: string; y: string; color?: string; height?: number; name?: string }) {
  const id = `g-${y}-${color.replace("#", "")}`;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
        <XAxis dataKey={x} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Area type="monotone" dataKey={y} name={name ?? y} stroke={color} strokeWidth={2.5} fill={`url(#${id})`} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function SimpleLine({ data, x, lines, height = 220 }: { data: Row[]; x: string; lines: { key: string; color?: string; name?: string }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
        <XAxis dataKey={x} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
        <Tooltip contentStyle={tooltipStyle} />
        {lines.map((l, i) => (
          <Line key={l.key} type="monotone" dataKey={l.key} name={l.name ?? l.key} stroke={l.color ?? CHART_COLORS[i]} strokeWidth={2.5} dot={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function SimpleBar({ data, x, bars, height = 240, horizontal = false, stacked = false }: { data: Row[]; x: string; bars: { key: string; color?: string; name?: string }[]; height?: number; horizontal?: boolean; stacked?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 8, right: 8, left: horizontal ? 10 : -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={horizontal} horizontal={!horizontal} />
        {/* recharts only finds axes that are direct children (not inside fragments) */}
        {horizontal ? <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} /> : <XAxis dataKey={x} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval={data.length <= 12 ? 0 : "preserveStartEnd"} tickFormatter={(v: string) => (String(v).length > 16 ? String(v).slice(0, 15) + "…" : v)} />}
        {horizontal ? <YAxis type="category" dataKey={x} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={110} /> : <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />}
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(0,0,0,.04)" }} />
        {bars.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {bars.map((b, i) => (
          <Bar key={b.key} dataKey={b.key} name={b.name ?? b.key} fill={b.color ?? CHART_COLORS[i]} radius={stacked ? 0 : horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0]} stackId={stacked ? "s" : undefined} maxBarSize={42} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function Donut({ data, height = 220, colors = CHART_COLORS, inner = 55 }: { data: { name: string; value: number }[]; height?: number; colors?: string[]; inner?: number }) {
  const filtered = data.filter((d) => d.value > 0);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={filtered} dataKey="value" nameKey="name" innerRadius={inner} outerRadius={inner + 32} paddingAngle={2} stroke="none">
          {filtered.map((_, i) => (
            <Cell key={i} fill={colors[i % colors.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function SkillRadar({ data, height = 260, color = "#ff08a7" }: { data: { skill: string; value: number }[]; height?: number; color?: string }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="#ddd" />
        <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: "#333" }} />
        <Radar dataKey="value" stroke={color} fill={color} fillOpacity={0.3} strokeWidth={2} />
        <Tooltip contentStyle={tooltipStyle} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
