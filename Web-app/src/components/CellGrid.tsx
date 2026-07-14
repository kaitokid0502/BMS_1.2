'use client';
import { useBMSStore } from '@/store/bmsStore';
import { motion } from 'framer-motion';

export default function CellGrid() {
  const { data, language } = useBMSStore();
  const voltages = data.voltages || [0,0,0,0,0,0];
  const isBalancingActive = data.balancing === 1;

  // Giả định: nếu balancing === 1, những cell có điện áp cao nhất đang được xả.
  const maxV = Math.max(...voltages);

  const t = {
    vi: {
      cell: 'CELL PIN',
      balancing: 'Cân bằng',
      idle: 'Nghỉ',
    },
    en: {
      cell: 'CELL',
      balancing: 'Balancing',
      idle: 'Idle',
    }
  }[language];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
      {voltages.map((v, i) => {
        const isBalancingCell = isBalancingActive && v >= maxV - 0.005 && v > 0;
        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`glass-panel p-6 rounded-2xl flex flex-col items-center justify-center relative overflow-hidden transition-all duration-300 ${
              isBalancingCell ? 'balancing-glow' : ''
            }`}
          >
            <div className="text-xs text-slate-400 mb-2 font-medium tracking-wider">{t.cell} {i + 1}</div>
            <div className="text-3xl font-bold text-white mb-1">
              {v.toFixed(3)} <span className="text-lg text-slate-500">V</span>
            </div>
            
            {/* Status indicator */}
            <div className="mt-4 flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${isBalancingCell ? 'bg-accent animate-pulse' : 'bg-slate-600'}`}></div>
              <span className="text-xs text-slate-400">
                {isBalancingCell ? t.balancing : t.idle}
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
