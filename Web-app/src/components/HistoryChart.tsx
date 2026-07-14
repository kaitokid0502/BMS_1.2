'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useBMSStore, BMSData } from '@/store/bmsStore';
import { ZoomIn, ZoomOut, Maximize, Minimize } from 'lucide-react';

interface ChartProps {
  type: 'voltages' | 'temperature';
}

export default function HistoryChart({ type }: ChartProps) {
  const { history, language } = useBMSStore();
  
  // State cho tính năng Zoom
  const [zoomX, setZoomX] = useState(1);
  const [autoScaleY, setAutoScaleY] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Tự động cuộn sang phải (thời điểm hiện tại) khi có dữ liệu mới hoặc đổi zoom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [history.length, zoomX]);

  const baseWidth = 600;
  const width = baseWidth * zoomX;
  const height = 200;
  const padding = { top: 20, right: 20, bottom: 30, left: 45 };

  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // Nếu chưa có lịch sử, trả về giao diện trống
  if (!history || history.length < 2) {
    return (
      <div className="h-[200px] flex items-center justify-center text-slate-500 border border-dashed border-slate-800 rounded-2xl bg-slate-950/20">
        {language === 'vi' 
          ? 'Đang thu thập dữ liệu lịch sử để vẽ đồ thị...' 
          : 'Collecting historical data to draw chart...'}
      </div>
    );
  }

  // 1. Xác định Min/Max Y
  let minY = 3.0;
  let maxY = 4.2;

  if (type === 'voltages') {
    if (autoScaleY) {
      const allVoltages = history.flatMap((d) => d.voltages);
      const actualMin = Math.min(...allVoltages);
      const actualMax = Math.max(...allVoltages);
      const yPadding = 0.05; // 50mV padding
      minY = Math.max(2.0, actualMin - yPadding);
      maxY = Math.min(4.5, actualMax + yPadding);
      if (minY === maxY) {
        minY -= 0.1;
        maxY += 0.1;
      }
    }
  } else if (type === 'temperature') {
    const temps = history.map((d) => d.temp);
    const minTemp = Math.min(...temps);
    const maxTemp = Math.max(...temps);
    minY = Math.max(0, minTemp - 2);
    maxY = maxTemp + 2;
    if (minY === maxY) {
      minY -= 1;
      maxY += 1;
    }
  }

  // Hàm chuyển đổi giá trị sang tọa độ SVG
  const getX = (index: number) => {
    return padding.left + (index / (history.length - 1)) * chartWidth;
  };

  const getY = (value: number) => {
    const clampedVal = Math.max(minY, Math.min(maxY, value));
    const scale = (clampedVal - minY) / (maxY - minY);
    return padding.top + chartHeight - scale * chartHeight;
  };

  // 2. Tạo các đường Path
  const colors = [
    '#38BDF8', // Cell 1: Light Blue
    '#34D399', // Cell 2: Emerald
    '#FBBF24', // Cell 3: Amber
    '#F87171', // Cell 4: Red
    '#A78BFA', // Cell 5: Purple
    '#F472B6', // Cell 6: Pink
  ];

  const renderPaths = () => {
    if (type === 'voltages') {
      return Array.from({ length: 6 }).map((_, cellIdx) => {
        const points = history
          .map((d, index) => {
            const val = d.voltages[cellIdx] || 0;
            return `${getX(index)},${getY(val)}`;
          })
          .join(' ');

        return (
          <polyline
            key={cellIdx}
            fill="none"
            stroke={colors[cellIdx]}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
            className="transition-all duration-300"
          />
        );
      });
    } else {
      // Temperature
      const points = history
        .map((d, index) => `${getX(index)},${getY(d.temp)}`)
        .join(' ');

      return (
        <polyline
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
          className="transition-all duration-300"
        />
      );
    }
  };

  // Tạo các vạch chia trên trục Y (Grid lines & Labels)
  const ticksY = 4;
  const gridLines = Array.from({ length: ticksY }).map((_, i) => {
    const value = minY + (i / (ticksY - 1)) * (maxY - minY);
    const yCoord = getY(value);
    return (
      <g key={i}>
        <line
          x1={padding.left}
          y1={yCoord}
          x2={width - padding.right}
          y2={yCoord}
          stroke="rgba(255,255,255,0.05)"
          strokeDasharray="4 4"
        />
        <text
          x={padding.left - 10}
          y={yCoord + 4}
          fill="rgba(255,255,255,0.4)"
          fontSize="10"
          textAnchor="end"
        >
          {type === 'voltages' ? `${value.toFixed(2)}V` : `${value.toFixed(0)}°C`}
        </text>
      </g>
    );
  });

  return (
    <div className="w-full relative group">
      
      {/* Zoom Controls */}
      <div className="absolute top-0 right-0 z-10 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/80 p-1 rounded-bl-lg border-b border-l border-slate-700">
        {type === 'voltages' && (
          <button 
            onClick={() => setAutoScaleY(!autoScaleY)}
            className={`p-1.5 rounded transition-colors ${autoScaleY ? 'bg-emerald-500/20 text-emerald-400' : 'hover:bg-slate-700 text-slate-300'}`}
            title={language === 'vi' ? 'Tự động chỉnh trục Y' : 'Auto scale Y'}
          >
            {autoScaleY ? <Minimize size={14} /> : <Maximize size={14} />}
          </button>
        )}
        <button 
          onClick={() => setZoomX(prev => Math.max(1, prev - 0.5))}
          disabled={zoomX <= 1}
          className="p-1.5 rounded hover:bg-slate-700 text-slate-300 disabled:opacity-30"
          title={language === 'vi' ? 'Thu nhỏ đồ thị' : 'Zoom Out'}
        >
          <ZoomOut size={14} />
        </button>
        <button 
          onClick={() => setZoomX(prev => Math.min(5, prev + 0.5))}
          disabled={zoomX >= 5}
          className="p-1.5 rounded hover:bg-slate-700 text-slate-300 disabled:opacity-30"
          title={language === 'vi' ? 'Phóng to đồ thị' : 'Zoom In'}
        >
          <ZoomIn size={14} />
        </button>
      </div>

      {/* SVG Container có thể cuộn ngang khi phóng to */}
      <div 
        ref={scrollRef}
        className="w-full overflow-x-auto overflow-y-hidden scroll-smooth pb-2"
        style={{ scrollbarWidth: 'thin' }}
      >
        <div style={{ width: `${zoomX * 100}%`, minWidth: '100%' }}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            width="100%"
            height="100%"
            className="overflow-visible"
          >
            {/* Background Grid */}
            {gridLines}

            {/* Trục X và Y */}
            <line
              x1={padding.left}
              y1={height - padding.bottom}
              x2={width - padding.right}
              y2={height - padding.bottom}
              stroke="rgba(255,255,255,0.1)"
            />
            <line
              x1={padding.left}
              y1={padding.top}
              x2={padding.left}
              y2={height - padding.bottom}
              stroke="rgba(255,255,255,0.1)"
            />

            {/* Vẽ các đường đồ thị */}
            {renderPaths()}

            {/* Chú giải nhãn trục X */}
            <text
              x={padding.left}
              y={height - 8}
              fill="rgba(255,255,255,0.3)"
              fontSize="10"
            >
              {language === 'vi' ? 'Quá khứ' : 'Past'}
            </text>
            <text
              x={width - padding.right}
              y={height - 8}
              fill="rgba(255,255,255,0.3)"
              fontSize="10"
              textAnchor="end"
            >
              {language === 'vi' ? 'Hiện tại (realtime)' : 'Current (realtime)'}
            </text>
          </svg>
        </div>
      </div>

      {/* Chú giải màu sắc cho đồ thị Điện áp Cell */}
      {type === 'voltages' && (
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center space-x-1.5 text-xs text-slate-400">
              <span
                className="w-3 h-1.5 rounded-sm inline-block"
                style={{ backgroundColor: colors[i] }}
              ></span>
              <span>Cell {i + 1}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
