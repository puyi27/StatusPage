'use client';

import { memo } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend
);

interface LatencyChartProps {
  data: { checkedAt: string; latencyMs: number }[];
  isLightMode: boolean;
}

export const LatencyChart = memo(function LatencyChart({ data, isLightMode }: LatencyChartProps) {
  const chartData = {
    labels: data.map((d) => new Date(d.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
    datasets: [
      {
        fill: true,
        label: 'Latency (ms)',
        data: data.map((d) => d.latencyMs),
        borderColor: '#06b6d4',
        backgroundColor: 'rgba(6, 182, 212, 0.1)',
        tension: 0.4,
        pointRadius: 0,
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 0 // Disable animation for performance
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        mode: 'index' as const,
        intersect: false,
        backgroundColor: isLightMode ? '#fff' : '#0a0a0c',
        titleColor: isLightMode ? '#18181b' : '#fff',
        bodyColor: isLightMode ? '#71717a' : '#a1a1aa',
        borderColor: 'rgba(255,255,255,0.1)',
        borderWidth: 1,
      },
    },
    scales: {
      x: { 
        display: true,
        grid: { display: false },
        ticks: {
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 5,
          font: { size: 9, weight: 'bold' as const },
          color: isLightMode ? '#71717a' : '#52525b',
        }
      },
      y: {
        display: false,
        beginAtZero: true,
      },
    },
  };

  return (
    <div className="h-full w-full">
      <Line data={chartData} options={options} />
    </div>
  );
});
