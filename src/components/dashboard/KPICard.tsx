'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface KPICardProps {
  label: string;
  value: number;
  change: number;
  changeLabel: string;
  sparkline: number[];
  icon: string;
  color: 'blue' | 'green' | 'purple' | 'amber';
  prefix?: string;
  suffix?: string;
}

const colorClasses = {
  blue: {
    bg: 'bg-blue-50',
    text: 'text-blue-600',
    icon: 'bg-blue-100',
    sparkline: '#3b82f6',
    gradient: 'from-blue-500 to-blue-600',
  },
  green: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-600',
    icon: 'bg-emerald-100',
    sparkline: '#10b981',
    gradient: 'from-emerald-500 to-emerald-600',
  },
  purple: {
    bg: 'bg-purple-50',
    text: 'text-purple-600',
    icon: 'bg-purple-100',
    sparkline: '#8b5cf6',
    gradient: 'from-purple-500 to-purple-600',
  },
  amber: {
    bg: 'bg-amber-50',
    text: 'text-amber-600',
    icon: 'bg-amber-100',
    sparkline: '#f59e0b',
    gradient: 'from-amber-500 to-amber-600',
  },
};

export default function KPICard({
  label,
  value,
  change,
  changeLabel,
  sparkline,
  icon,
  color,
  prefix = '',
  suffix = '',
}: KPICardProps) {
  const [displayValue, setDisplayValue] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colors = colorClasses[color];

  // Animated counter effect
  useEffect(() => {
    const duration = 1200;
    const startTime = Date.now();
    const startValue = displayValue;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue + (value - startValue) * eased;

      setDisplayValue(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // Sparkline drawing effect
  useEffect(() => {
    if (!canvasRef.current || sparkline.length < 2) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const padding = 2;

    const max = Math.max(...sparkline);
    const min = Math.min(...sparkline);
    const range = max - min || 1;

    ctx.clearRect(0, 0, width, height);

    // Draw gradient fill
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, `${colors.sparkline}20`);
    gradient.addColorStop(1, `${colors.sparkline}05`);

    ctx.beginPath();
    sparkline.forEach((val, i) => {
      const x = padding + (i / (sparkline.length - 1)) * (width - padding * 2);
      const y = height - padding - ((val - min) / range) * (height - padding * 2);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(width - padding, height);
    ctx.lineTo(padding, height);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw line
    ctx.beginPath();
    sparkline.forEach((val, i) => {
      const x = padding + (i / (sparkline.length - 1)) * (width - padding * 2);
      const y = height - padding - ((val - min) / range) * (height - padding * 2);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = colors.sparkline;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Draw last point
    const lastX = width - padding;
    const lastY =
      height - padding - ((sparkline[sparkline.length - 1] - min) / range) * (height - padding * 2);
    ctx.beginPath();
    ctx.arc(lastX, lastY, 3, 0, Math.PI * 2);
    ctx.fillStyle = colors.sparkline;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }, [sparkline, colors.sparkline]);

  const formatValue = (val: number): string => {
    if (Math.abs(val) >= 1000000) {
      return `${prefix}${(val / 1000000).toFixed(1)}M${suffix}`;
    }
    if (Math.abs(val) >= 1000) {
      return `${prefix}${(val / 1000).toFixed(1)}K${suffix}`;
    }
    return `${prefix}${val.toFixed(val % 1 === 0 ? 0 : 2)}${suffix}`;
  };

  const isPositive = change >= 0;

  return (
    <motion.div
      className="card group cursor-default p-6"
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-lg text-lg ${colors.icon}`}
          >
            {icon}
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              {formatValue(displayValue)}
            </p>
          </div>
        </div>
      </div>

      {/* Sparkline */}
      <div className="mt-3 h-10 w-full">
        <canvas
          ref={canvasRef}
          className="h-full w-full"
          style={{ imageRendering: 'optimizeQuality' }}
        />
      </div>

      {/* Change indicator */}
      <div className="mt-3 flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
            isPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
          }`}
        >
          {isPositive ? (
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
            </svg>
          ) : (
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          )}
          {Math.abs(change).toFixed(1)}%
        </span>
        <span className="text-xs text-slate-400">{changeLabel}</span>
      </div>
    </motion.div>
  );
}
