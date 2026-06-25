import { Home, Activity, Satellite, BrainCircuit, BarChart3, Lightbulb, Settings } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "../lib/utils";

const navItems = [
  { icon: Home, label: "Dashboard", path: "/" },
  { icon: Activity, label: "Live Forecast", path: "/forecast" },
  { icon: Satellite, label: "Satellite Data", path: "/satellite" },
  { icon: BrainCircuit, label: "Model Studio", path: "/studio" },
  { icon: BarChart3, label: "Analytics", path: "/analytics" },
  { icon: Lightbulb, label: "Insights", path: "/insights" },
  { icon: Settings, label: "Settings", path: "/settings" },
];

export function Sidebar() {
  return (
    <aside className="glass w-64 h-screen fixed left-0 top-0 z-50 border-r border-glass-border flex flex-col pt-6 pb-4 px-4 bg-glass-bg pointer-events-auto transition-colors duration-300">
      <div className="flex items-center gap-3 px-2 mb-10">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-accent-blue to-accent-green shadow-[0_0_20px_rgba(14,165,233,0.25)] flex items-center justify-center border border-[rgba(255,255,255,0.4)]">
          <Satellite size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-text-primary to-text-secondary">AIRGUARD</h1>
          <p className="text-[10px] text-accent-blue tracking-widest uppercase text-glow-blue font-semibold">AI ISRO Module</p>
        </div>
      </div>

      <nav className="flex-1 flex flex-col gap-1.5">
        {navItems.map((item, index) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={index}
              to={item.path}
              className={({ isActive }) => cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 text-left w-full group relative overflow-hidden cursor-pointer",
                isActive 
                  ? "text-accent-blue bg-gradient-to-r from-[rgba(14,165,233,0.06)] to-transparent border border-glass-border shadow-[inset_3px_0_0_var(--color-accent-blue-val)] font-bold" 
                  : "text-text-secondary hover:text-text-primary hover:bg-inner-card"
              )}
            >
              {({ isActive }) => (
                <>
                  <Icon size={18} className={cn("transition-colors duration-300", isActive ? "text-accent-blue" : "group-hover:text-accent-blue")} />
                  <span className="font-semibold text-sm tracking-wide z-10">{item.label}</span>
                  
                  {/* Hover glow effect background */}
                  {!isActive && (
                    <div className="absolute inset-0 bg-gradient-to-r from-accent-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* ISRO Insignia / Info block */}
      <div className="mt-auto px-4 py-4 rounded-xl bg-inner-card border border-inner-border relative overflow-hidden transition-colors duration-300">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-accent-blue to-transparent opacity-30" />
        <p className="text-xs text-text-secondary uppercase tracking-widest mb-2 font-bold">System Node</p>
        <div className="flex items-center gap-2 mb-2">
          <span className="w-2 h-2 rounded-full bg-accent-green shadow-[0_0_8px_var(--color-accent-green-val)] animate-pulse"></span>
          <span className="text-xs font-bold text-accent-green tracking-wide">ISRO Uplink Active</span>
        </div>
        <p className="text-[10px] text-text-secondary">Node: TROPOMI-S5P-IND</p>
      </div>
    </aside>
  );
}
