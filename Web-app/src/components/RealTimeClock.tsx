'use client';

import React, { useState, useEffect } from 'react';
import { useBMSStore } from '@/store/bmsStore';
import { Clock } from 'lucide-react';

export default function RealTimeClock() {
  const { language } = useBMSStore();
  const [time, setTime] = useState<Date | null>(null);

  useEffect(() => {
    setTime(new Date());
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!time) return null;

  const formattedTime = time.toLocaleTimeString(language === 'vi' ? 'vi-VN' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const formattedDate = time.toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="flex items-center space-x-3 bg-slate-950/40 border border-white/5 py-2 px-4 rounded-2xl shadow-inner">
      <Clock className="w-4 h-4 text-accent animate-pulse" />
      <div className="text-right">
        <div className="text-sm font-semibold text-white font-mono">{formattedTime}</div>
        <div className="text-[10px] text-slate-400 capitalize">{formattedDate}</div>
      </div>
    </div>
  );
}
