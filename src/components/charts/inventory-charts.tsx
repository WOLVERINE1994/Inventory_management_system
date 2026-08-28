"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const colors = ["#18181b", "#52525b", "#a1a1aa", "#d4d4d8", "#71717a", "#ef4444"];
const tooltipStyle = { borderRadius: 8, border: "1px solid #e4e4e7", fontSize: 12 };
export function SalesTrendChart({ data }: { data: { month: string; units: number; revenue: number }[] }) {
  return <ResponsiveContainer width="100%" height={280}><AreaChart data={data} margin={{ left: -20, right: 8 }}><defs><linearGradient id="sales" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#18181b" stopOpacity={0.25}/><stop offset="95%" stopColor="#18181b" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="month" tick={{fontSize: 11}}/><YAxis tick={{fontSize: 11}}/><Tooltip contentStyle={tooltipStyle}/><Area type="monotone" dataKey="units" stroke="#18181b" fill="url(#sales)" strokeWidth={2}/></AreaChart></ResponsiveContainer>;
}
export function StatusChart({ data }: { data: { name: string; value: number }[] }) {
  return <ResponsiveContainer width="100%" height={280}><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={62} outerRadius={94} paddingAngle={2}>{data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]}/>)}</Pie><Tooltip contentStyle={tooltipStyle}/></PieChart></ResponsiveContainer>;
}
export function CategoryChart({ data }: { data: { name: string; units: number }[] }) {
  return <ResponsiveContainer width="100%" height={280}><BarChart data={data} layout="vertical" margin={{ left: 12 }}><CartesianGrid strokeDasharray="3 3" horizontal={false}/><XAxis type="number" tick={{fontSize: 11}}/><YAxis type="category" dataKey="name" width={82} tick={{fontSize: 11}}/><Tooltip contentStyle={tooltipStyle}/><Bar dataKey="units" fill="#52525b" radius={[0,4,4,0]}/></BarChart></ResponsiveContainer>;
}
