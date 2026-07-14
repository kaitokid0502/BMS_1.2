'use client';

import React from 'react';
import { useBMSStore, Theme, Language } from '@/store/bmsStore';
import { Settings, Download, Globe, Palette, Trash2 } from 'lucide-react';

export default function SettingsPanel() {
  const { theme, setTheme, language, setLanguage, history, clearHistory } = useBMSStore();

  const handleExportCSV = () => {
    if (!history || history.length === 0) {
      alert(language === 'vi' ? 'Không có dữ liệu lịch sử để xuất!' : 'No historical data to export!');
      return;
    }

    // Tiêu đề cột
    const headers = [
      'Timestamp',
      'DateTime',
      'Temperature (C)',
      'Cell 1 (V)',
      'Cell 2 (V)',
      'Cell 3 (V)',
      'Cell 4 (V)',
      'Cell 5 (V)',
      'Cell 6 (V)',
      'Balancing Active',
      'Command'
    ];

    const csvRows = [headers.join(',')];

    history.forEach((d) => {
      const dateStr = new Date(d.timestamp * 1000).toISOString();
      const row = [
        d.timestamp,
        `"${dateStr}"`,
        d.temp.toFixed(1),
        ...(d.voltages.map(v => v.toFixed(3))),
        d.balancing,
        `"${d.balancecmd}"`
      ];
      csvRows.push(row.join(','));
    });

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `bms_telemetry_${Math.floor(Date.now() / 1000)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const translations = {
    vi: {
      settings: 'Cài Đặt Hệ Thống',
      theme: 'Giao Diện / Màu Sắc',
      lang: 'Ngôn Ngữ',
      export: 'Xuất Dữ Liệu',
      exportDesc: 'Tải xuống lịch sử đo đạc dạng file CSV.',
      clear: 'Xóa Lịch Sử',
      clearDesc: 'Xóa sạch bộ nhớ tạm vẽ đồ thị.',
      clearConfirm: 'Bạn có chắc chắn muốn xóa lịch sử đồ thị?',
      noData: 'Chưa có dữ liệu lưu trữ',
      records: 'bản ghi',
      deepBlue: 'Xanh Navy',
      darkGrey: 'Đen Xám',
      emerald: 'Lục Bảo'
    },
    en: {
      settings: 'System Settings',
      theme: 'Theme / Colors',
      lang: 'Language',
      export: 'Export Data',
      exportDesc: 'Download measured history as a CSV file.',
      clear: 'Clear History',
      clearDesc: 'Clear cache used to draw charts.',
      clearConfirm: 'Are you sure you want to clear chart history?',
      noData: 'No cached data',
      records: 'records',
      deepBlue: 'Deep Blue',
      darkGrey: 'Dark Grey',
      emerald: 'Emerald'
    }
  };

  const t = translations[language];

  return (
    <div className="glass-panel p-6 rounded-3xl border-t border-l border-white/5 space-y-6">
      <div className="flex items-center space-x-3 pb-3 border-b border-white/5">
        <Settings className="w-5 h-5 text-accent" />
        <h2 className="text-lg font-semibold text-white tracking-wide">{t.settings}</h2>
      </div>

      {/* Cấu hình Ngôn ngữ */}
      <div className="space-y-2">
        <div className="flex items-center space-x-2 text-sm text-slate-400 font-medium">
          <Globe className="w-4 h-4" />
          <span>{t.lang}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 bg-slate-950/40 p-1 rounded-xl border border-white/5">
          <button
            onClick={() => setLanguage('vi')}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
              language === 'vi' 
                ? 'bg-accent text-white shadow' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Tiếng Việt
          </button>
          <button
            onClick={() => setLanguage('en')}
            className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
              language === 'en' 
                ? 'bg-accent text-white shadow' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Cấu hình Theme */}
      <div className="space-y-2">
        <div className="flex items-center space-x-2 text-sm text-slate-400 font-medium">
          <Palette className="w-4 h-4" />
          <span>{t.theme}</span>
        </div>
        <div className="grid grid-cols-3 gap-2 bg-slate-950/40 p-1 rounded-xl border border-white/5">
          {(['deep-blue', 'dark-grey', 'emerald'] as Theme[]).map((tName) => {
            const label = tName === 'deep-blue' ? t.deepBlue : tName === 'dark-grey' ? t.darkGrey : t.emerald;
            return (
              <button
                key={tName}
                onClick={() => setTheme(tName)}
                className={`py-1.5 px-1 rounded-lg text-[10px] font-bold transition-all ${
                  theme === tName 
                    ? 'bg-accent text-white shadow' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Xuất dữ liệu CSV */}
      <div className="space-y-2 pt-3 border-t border-white/5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-white">{t.export}</span>
          <span className="text-xs text-slate-500 font-mono">
            {history.length > 0 ? `${history.length} ${t.records}` : t.noData}
          </span>
        </div>
        <p className="text-xs text-slate-400">{t.exportDesc}</p>
        <button
          onClick={handleExportCSV}
          disabled={history.length === 0}
          className="w-full mt-2 bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 text-xs font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download className="w-4 h-4 text-success" />
          <span>{language === 'vi' ? 'Tải xuống CSV' : 'Download CSV'}</span>
        </button>
      </div>

      {/* Xóa lịch sử cache */}
      <div className="space-y-2 pt-3 border-t border-white/5">
        <span className="text-sm font-semibold text-white">{t.clear}</span>
        <p className="text-xs text-slate-400">{t.clearDesc}</p>
        <button
          onClick={() => {
            if (confirm(t.clearConfirm)) {
              clearHistory();
            }
          }}
          disabled={history.length === 0}
          className="w-full mt-2 bg-rose-950/20 hover:bg-rose-950/40 text-rose-300 border border-rose-900/30 py-2 px-4 rounded-xl flex items-center justify-center space-x-2 text-xs font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Trash2 className="w-4 h-4" />
          <span>{language === 'vi' ? 'Xóa dữ liệu vẽ đồ thị' : 'Clear Chart Data'}</span>
        </button>
      </div>
    </div>
  );
}
