'use client';

import Image from "next/image";
import CellGrid from "@/components/CellGrid";
import SystemStats from "@/components/SystemStats";
import HistoryChart from "@/components/HistoryChart";
import RealTimeClock from "@/components/RealTimeClock";
import SettingsPanel from "@/components/SettingsPanel";
import { useBMSStore } from "@/store/bmsStore";

export default function Home() {
  const { theme, language } = useBMSStore();

  const translations = {
    vi: {
      title: 'Hệ Thống BMS',
      sub: 'Giám Sát Cân Bằng Chủ Động LTC3300-2',
      badge: 'Mạch 6-Cell Hoạt Động',
      voltagesMonitor: 'Giám Sát Điện Áp Cell Pin',
      voltageChart: 'Đồ Thị Điện Áp 6 Cell Pin (Realtime)',
      tempChart: 'Đồ Thị Nhiệt Độ Khối Pin (Realtime)',
      idle: 'Nghỉ',
      balancing: 'Cân bằng'
    },
    en: {
      title: 'BMS Dashboard',
      sub: 'LTC3300-2 Active Balancing Monitor',
      badge: '6-Cell Module Active',
      voltagesMonitor: 'Cell Voltages Monitor',
      voltageChart: '6-Cell Voltages Chart (Realtime)',
      tempChart: 'Pack Temperature Chart (Realtime)',
      idle: 'Idle',
      balancing: 'Balancing'
    }
  };

  const t = translations[language];

  return (
    <div className={`min-h-screen transition-colors duration-500 ${`theme-${theme}`} bg-background text-foreground`}>
      <main className="p-8 md:p-12 relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-[500px] bg-accent/5 blur-[150px] rounded-full pointer-events-none"></div>

        <div className="max-w-7xl mx-auto relative z-10">
          {/* Header */}
          <header className="flex flex-col md:flex-row md:items-center justify-between mb-12 space-y-6 md:space-y-0">
            <div className="flex items-center space-x-6">
              <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center p-3 shadow-[0_0_30px_rgba(255,255,255,0.1)]">
                <Image 
                  src="/logo.png" 
                  alt="University Logo" 
                  width={80} 
                  height={80} 
                  className="object-contain"
                />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-white tracking-tight">{t.title}</h1>
                <p className="text-slate-400 mt-2 text-lg">{t.sub}</p>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <RealTimeClock />
              <div className="glass-panel px-6 py-3 rounded-full border border-accent/30 text-accent font-medium shadow-[0_0_15px_rgba(14,165,233,0.2)]">
                {t.badge}
              </div>
            </div>
          </header>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: System Stats & Settings */}
            <div className="lg:col-span-4 space-y-8">
              <SystemStats />
              <SettingsPanel />
            </div>

            {/* Right Column: Cells Grid & Charts */}
            <div className="lg:col-span-8 space-y-8">
              {/* Voltages Grid */}
              <div className="glass-panel p-8 rounded-3xl border-t border-l border-white/5">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-xl font-semibold text-white tracking-wide">{t.voltagesMonitor}</h2>
                  <div className="flex items-center space-x-4 bg-slate-900/50 px-4 py-2 rounded-full border border-slate-800">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full bg-slate-600"></div>
                      <span className="text-sm text-slate-400 font-medium">{t.idle}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full bg-accent animate-pulse shadow-[0_0_10px_var(--accent)]"></div>
                      <span className="text-sm text-slate-400 font-medium">{t.balancing}</span>
                    </div>
                  </div>
                </div>
                <CellGrid />
              </div>

              {/* Chart 1: Voltages */}
              <div className="glass-panel p-8 rounded-3xl border-t border-l border-white/5">
                <h3 className="text-lg font-semibold text-white mb-6 tracking-wide">{t.voltageChart}</h3>
                <HistoryChart type="voltages" />
              </div>

              {/* Chart 2: Temperature */}
              <div className="glass-panel p-8 rounded-3xl border-t border-l border-white/5">
                <h3 className="text-lg font-semibold text-white mb-6 tracking-wide">{t.tempChart}</h3>
                <HistoryChart type="temperature" />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
