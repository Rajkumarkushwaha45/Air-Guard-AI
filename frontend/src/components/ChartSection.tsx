import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { FloatingCard } from "./FloatingCard";

interface ChartSectionProps {
  forecastData: { time: string; o3: number; no2: number; co: number; hcho: number }[];
}

export function ChartSection({ forecastData }: ChartSectionProps) {
  // Take first 24 points to keep the daily chart clean
  const displayData = forecastData.slice(0, 12);

  return (
    <FloatingCard className="col-span-1 lg:col-span-2 border border-glass-border bg-glass-bg" delay={0.6}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold text-text-primary tracking-wide">12-Hour Precursor Forecast</h3>
        <div className="flex gap-4 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-accent-blue"></span>
            <span className="text-text-secondary">Ozone (O₃)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-accent-green"></span>
            <span className="text-text-secondary">Nitrogen Dioxide (NO₂)</span>
          </div>
        </div>
      </div>
      
      <div className="flex-1 w-full relative min-h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={displayData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorO3" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-accent-blue-val)" stopOpacity={0.4} />
                <stop offset="95%" stopColor="var(--color-accent-blue-val)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorNO2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-accent-green-val)" stopOpacity={0.4} />
                <stop offset="95%" stopColor="var(--color-accent-green-val)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="time" 
              stroke="var(--color-inner-border-val)" 
              tick={{ fill: "var(--color-text-secondary-val)", fontSize: 11, fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
              dy={10}
            />
            <YAxis 
              stroke="var(--color-inner-border-val)" 
              tick={{ fill: "var(--color-text-secondary-val)", fontSize: 11, fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
              dx={-10}
            />
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-inner-border-val)" vertical={false} />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: "var(--color-glass-bg-val)", 
                border: "1px solid var(--color-glass-border-val)",
                borderRadius: "12px",
                backdropFilter: "blur(10px)",
                boxShadow: "var(--color-glass-shadow-val)"
              }} 
              itemStyle={{ color: "var(--color-text-primary-val)", fontWeight: "bold" }}
              labelStyle={{ color: "var(--color-text-secondary-val)", fontWeight: "semibold" }}
            />
            <Area
              type="monotone"
              dataKey="o3"
              stroke="var(--color-accent-blue-val)"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorO3)"
              name="O3 (ppb)"
              activeDot={{ r: 6, fill: "var(--color-accent-blue-val)", stroke: "#fff", strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="no2"
              stroke="var(--color-accent-green-val)"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorNO2)"
              name="NO2 (ppb)"
              activeDot={{ r: 6, fill: "var(--color-accent-green-val)", stroke: "#fff", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </FloatingCard>
  );
}
