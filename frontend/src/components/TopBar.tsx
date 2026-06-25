import { MapPin, Clock, Sun, Moon } from "lucide-react";

interface TopBarProps {
  theme: 'light' | 'dark';
  setTheme: (t: 'light' | 'dark') => void;
  selectedCity: string;
  setSelectedCity: (c: string) => void;
}

export function TopBar({ theme, setTheme, selectedCity, setSelectedCity }: TopBarProps) {
  return (
    <header className="h-20 border-b border-glass-border bg-glass-bg backdrop-blur-md flex items-center justify-between px-8 absolute top-0 right-0 left-64 z-40 transition-colors duration-300">
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[rgba(14,165,233,0.05)] border border-glass-border text-text-primary">
          <MapPin size={16} className="text-accent-blue" />
          <select 
            value={selectedCity} 
            onChange={(e) => setSelectedCity(e.target.value)}
            className="bg-transparent font-semibold text-sm outline-none cursor-pointer text-text-primary border-none pr-1 focus:ring-0 focus:outline-none"
          >
            <option value="Delhi" className="text-slate-800 bg-white">New Delhi, NCR</option>
            <option value="Mumbai" className="text-slate-800 bg-white">Mumbai, MH</option>
            <option value="Bengaluru" className="text-slate-800 bg-white">Bengaluru, KA</option>
            <option value="Chennai" className="text-slate-800 bg-white">Chennai, TN</option>
            <option value="Hyderabad" className="text-slate-800 bg-white">Hyderabad, TS</option>
            <option value="Kolkata" className="text-slate-800 bg-white">Kolkata, WB</option>
            <option value="Lucknow" className="text-slate-800 bg-white">Lucknow, UP</option>
            <option value="Jaipur" className="text-slate-800 bg-white">Jaipur, RJ</option>
            <option value="Ahmedabad" className="text-slate-800 bg-white">Ahmedabad, GJ</option>
            <option value="Ghaziabad" className="text-slate-800 bg-white">Ghaziabad, NCR</option>
          </select>
        </div>
        <div className="flex items-center gap-2 text-text-secondary">
          <Clock size={14} />
          <span className="text-xs font-mono">Last updated: Just now</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-xs text-text-secondary uppercase tracking-widest font-bold">API Link</span>
          <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-green shadow-[0_0_5px_rgba(34,197,94,0.6)] animate-pulse"></span>
            <span className="text-xs font-bold text-accent-green tracking-wide">HEALTHY</span>
          </div>
        </div>

        {/* Theme Toggle Button */}
        <button 
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="w-10 h-10 rounded-full flex items-center justify-center border border-glass-border hover:border-accent-blue bg-glass-bg shadow-sm cursor-pointer transition-all duration-300 text-text-primary"
          title="Toggle Theme"
        >
          {theme === 'dark' ? <Sun size={18} className="text-yellow-400" /> : <Moon size={18} className="text-slate-700" />}
        </button>
        
        <div className="w-10 h-10 rounded-full bg-inner-card border border-inner-border flex items-center justify-center shadow-md cursor-pointer hover:border-accent-blue transition-colors">
          <span className="text-sm font-bold text-text-secondary">AD</span>
        </div>
      </div>
    </header>
  );
}
