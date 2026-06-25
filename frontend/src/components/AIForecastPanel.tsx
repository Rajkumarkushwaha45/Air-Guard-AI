import { FloatingCard } from "./FloatingCard";
import { BrainCircuit, Info } from "lucide-react";

export function AIForecastPanel() {
  return (
    <FloatingCard className="col-span-1 lg:col-span-1 border border-glass-border bg-gradient-to-b from-glass-bg to-accent-blue/5">
      <div className="flex items-center justify-between mb-6 border-b border-glass-border pb-4">
        <div className="flex items-center gap-3">
          <BrainCircuit className="text-accent-blue" size={24} />
          <h3 className="text-lg font-bold text-text-primary tracking-wide">AI Forecast Model</h3>
        </div>
        <div className="px-3 py-1 rounded-full bg-accent-blue/10 border border-accent-blue/20">
          <span className="text-[10px] font-bold text-accent-blue uppercase tracking-widest">Active</span>
        </div>
      </div>

      <div className="space-y-6 flex-1">
        {/* Prediction 1 - PM2.5 */}
        <div className="p-4 rounded-xl bg-inner-card border border-inner-border hover:bg-glass-bg transition-colors">
          <div className="flex items-start justify-between mb-2">
            <div>
              <p className="text-xs text-text-secondary uppercase tracking-wider font-semibold mb-1">XGBoost ML Bias Correction</p>
              <p className="text-xl font-bold text-text-primary">PM2.5 Adjustment</p>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-xs text-text-secondary mb-1">Status</span>
              <span className="text-sm font-bold text-emerald-500">Active</span>
            </div>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed mb-2 font-medium">
            Uses an XGBoost model trained on localized historical data to correct Open-Meteo PM2.5 baselines based on temperature inversion layers and wind speed.
          </p>
          <div className="flex gap-3 text-[10px] text-text-secondary font-semibold border-t border-inner-border pt-2">
            <span>Model: XGBRegressor</span>
            <span>Target: PM2.5 Bias Proxy</span>
          </div>
        </div>

        {/* Prediction 2 - Status */}
        <div className="p-4 rounded-xl bg-inner-card border border-inner-border hover:bg-glass-bg transition-colors">
          <div className="flex items-start justify-between mb-2">
            <div>
              <p className="text-xs text-text-secondary uppercase tracking-wider font-semibold mb-1">Physical Downscaling</p>
              <p className="text-xl font-bold text-amber-600">Meteorology</p>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-xs text-text-secondary mb-1">Pipeline</span>
              <span className="text-sm font-bold text-emerald-500">Online</span>
            </div>
          </div>
          <p className="text-xs text-text-secondary leading-relaxed mb-2 font-medium">
            Weather variables are dynamically scaled according to localized city profiles based on historical netCDF correlations.
          </p>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-inner-border">
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <Info size={14} className="text-accent-blue" />
          <span>Validated against regional ground-based measurements.</span>
        </div>
      </div>
    </FloatingCard>
  );
}
