'use client';
import { useBMSStore } from '@/store/bmsStore';
import { Activity, Thermometer, Zap } from 'lucide-react';

export default function SystemStats() {
  const { data, connected, language } = useBMSStore();
  const totalVoltage = data.voltages.reduce((a, b) => a + b, 0);

  const translations = {
    vi: {
      mqttStatus: 'TRẠNG THÁI MQTT',
      totalVoltage: 'TỔNG ĐIỆN ÁP',
      temp: 'NHIỆT ĐỘ KHỐI PIN',
      connected: 'Đã kết nối',
      disconnected: 'Mất kết nối',
    },
    en: {
      mqttStatus: 'MQTT STATUS',
      totalVoltage: 'TOTAL VOLTAGE',
      temp: 'PACK TEMPERATURE',
      connected: 'Connected',
      disconnected: 'Disconnected',
    }
  };

  const t = translations[language];

  return (
    <div className="flex flex-col space-y-6">
      {/* Connection Status */}
      <div className="glass-panel p-6 rounded-2xl flex items-center justify-between">
        <div>
          <h3 className="text-slate-400 text-sm tracking-wider mb-1">{t.mqttStatus}</h3>
          <div className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded-full ${connected ? 'bg-success shadow-[0_0_10px_#10B981]' : 'bg-danger'}`}></div>
            <span className="text-white font-medium">{connected ? t.connected : t.disconnected}</span>
          </div>
        </div>
        <Activity className={`w-8 h-8 ${connected ? 'text-success' : 'text-danger'}`} />
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 gap-6">
        <div className="glass-panel p-6 rounded-2xl">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-slate-400 text-sm tracking-wider">{t.totalVoltage}</h3>
            <Zap className="w-5 h-5 text-accent" />
          </div>
          <div className="text-4xl font-bold text-white">
            {totalVoltage.toFixed(2)}
            <span className="text-xl text-slate-500 ml-1">V</span>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-slate-400 text-sm tracking-wider">{t.temp}</h3>
            <Thermometer className="w-5 h-5 text-warning" />
          </div>
          <div className="text-4xl font-bold text-white">
            {data.temp > -100 ? data.temp.toFixed(1) : '--'}
            <span className="text-xl text-slate-500 ml-1">°C</span>
          </div>
        </div>
      </div>
    </div>
  );
}
