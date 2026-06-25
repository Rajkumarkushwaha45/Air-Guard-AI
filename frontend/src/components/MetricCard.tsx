import { FloatingCard } from "./FloatingCard";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "../lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  unit: string;
  icon: React.ReactNode;
  trend: 'up' | 'down' | 'stable';
  status: 'good' | 'satisfactory' | 'moderate' | 'poor' | 'very_poor' | 'severe';
  delay?: number;
}

export function MetricCard({ title, value, unit, icon, trend, status, delay = 0 }: MetricCardProps) {
  
  const getStatusColor = (s: string) => {
    switch(s) {
      case 'good': return 'text-[#22c55e] dark:text-[#00ff66]';
      case 'satisfactory': return 'text-[#84cc16] dark:text-[#a3e635]';
      case 'moderate': return 'text-amber-550 dark:text-yellow-400';
      case 'poor': return 'text-orange-500 dark:text-orange-400';
      case 'very_poor': return 'text-rose-500 dark:text-rose-455';
      case 'severe': return 'text-red-600 dark:text-red-500';
      default: return 'text-text-secondary';
    }
  };

  const getStatusBg = (s: string) => {
    switch(s) {
      case 'good': return 'bg-emerald-500/10 border-emerald-500/20';
      case 'satisfactory': return 'bg-lime-500/10 border-lime-500/20';
      case 'moderate': return 'bg-amber-500/10 border-amber-500/20';
      case 'poor': return 'bg-orange-500/10 border-orange-500/20';
      case 'very_poor': return 'bg-rose-500/10 border-rose-500/20';
      case 'severe': return 'bg-red-500/10 border-red-500/20';
      default: return 'bg-inner-card border-inner-border';
    }
  };

  const statusColorClass = getStatusColor(status);

  return (
    <FloatingCard delay={delay} className="border border-glass-border hover:border-accent-blue hover:shadow-lg transition-all duration-500 bg-glass-bg">
      <div className="flex flex-col gap-3 mb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="p-2.5 bg-inner-card rounded-xl border border-inner-border shrink-0">
            {icon}
          </div>
          <div className={cn("px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-widest whitespace-nowrap overflow-hidden text-ellipsis max-w-[65%] text-center shrink", getStatusBg(status), statusColorClass)} title={status}>
            {status}
          </div>
        </div>
        <h3 className="text-text-secondary text-sm font-semibold tracking-wide leading-snug line-clamp-2">{title}</h3>
      </div>
      
      <div className="flex items-end justify-between mt-auto">
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-black text-text-primary tracking-tight transition-colors duration-300">{value}</span>
          <span className="text-sm text-text-secondary font-semibold">{unit}</span>
        </div>
        
        <div className="flex items-center gap-1 bg-inner-card border border-inner-border px-2 py-1 rounded-lg">
          {trend === 'up' && <TrendingUp size={14} className="text-red-500" />}
          {trend === 'down' && <TrendingDown size={14} className="text-emerald-500" />}
          {trend === 'stable' && <Minus size={14} className="text-text-secondary" />}
          <span className="text-xs text-text-secondary font-semibold">vs 1h</span>
        </div>
      </div>
    </FloatingCard>
  );
}
