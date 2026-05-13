'use client';

import { useState, memo } from 'react';
import { motion } from 'framer-motion';
import { Activity, Globe, Zap, AlertCircle, CheckCircle2, ChevronRight, Settings, Pencil, Trash2, Download } from 'lucide-react';

import { LatencyChart } from './LatencyChart';
import toast from 'react-hot-toast';

interface ServiceCardProps {
  service: any;
  isLightMode: boolean;
  onRefresh: () => void;
  onEdit: (service: any) => void;
  onDelete: (service: any) => void;
  onViewLog: (log: any, serviceName: string) => void;
  onExport: (service: any) => void;
}

export const ServiceCard = memo(function ServiceCard({ service, isLightMode, onRefresh, onEdit, onDelete, onViewLog, onExport }: ServiceCardProps) {
  const [isPinging, setIsPinging] = useState(false);
  const lastLog = service.logs?.length ? service.logs[service.logs.length - 1] : null;
  const validLogs = (service.logs || []).filter((log: any) => typeof log.latencyMs === 'number');
  const avgLatency = validLogs.length 
    ? Math.round(validLogs.reduce((acc: number, log: any) => acc + log.latencyMs, 0) / validLogs.length) 
    : 0;

  const handleForcePing = async () => {
    setIsPinging(true);
    const toastId = toast.loading(`Pinging ${service.name}...`);
    try {
      const res = await fetch(`/api/services/${service.id}/ping`, { method: 'POST' });
      const result = await res.json();
      
      if (result.isUp) {
        toast.success(`${service.name} is UP (${result.latencyMs}ms)`, { id: toastId });
      } else {
        toast.error(`${service.name} validation failed`, { id: toastId });
      }
      onRefresh();
    } catch (error) {
      toast.error('Failed to execute manual ping', { id: toastId });
    } finally {
      setIsPinging(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`group relative overflow-hidden rounded-3xl border transition-all duration-500 ${
        isLightMode 
          ? 'bg-white border-zinc-200 shadow-xl shadow-zinc-200/50' 
          : 'bg-zinc-900/40 border-white/5 shadow-2xl shadow-black/50 backdrop-blur-xl'
      }`}
    >
      <div className={`absolute -right-20 -top-20 h-64 w-64 rounded-full blur-[80px] transition-opacity duration-1000 ${
        service.isUp ? 'bg-emerald-500/10' : 'bg-rose-500/10'
      }`} />

      <div className="relative p-6">
        <div className="mb-6 flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition-all duration-500 ${
              service.isUp 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                : 'bg-rose-500/10 border-rose-500/20 text-rose-500'
            }`}>
              <Globe size={24} />
            </div>
            <div>
              <h3 className={`text-lg font-bold tracking-tight ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>
                {service.name}
              </h3>
              <div className="flex items-center gap-2">
                <p className="text-xs font-medium text-zinc-500 truncate max-w-[150px]">{service.url}</p>
                <span className="text-[10px] text-zinc-600">•</span>
                <p className="text-[10px] font-bold text-cyan-500/80 uppercase tracking-tighter">
                  Checked {service.lastChecked ? new Date(service.lastChecked).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '---'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onExport?.(service)}
              className={`p-2 rounded-xl transition-all active:scale-95 ${
                isLightMode ? 'hover:bg-zinc-100 text-zinc-500' : 'hover:bg-white/5 text-zinc-500 hover:text-white'
              }`}
              title="Export Telemetry Data"
            >
              <Download size={16} />
            </button>
            <button
              onClick={() => onEdit(service)}
              className={`p-2 rounded-xl transition-all active:scale-95 ${
                isLightMode ? 'hover:bg-zinc-100 text-zinc-500' : 'hover:bg-white/5 text-zinc-500 hover:text-white'
              }`}
              title="Edit Configuration"
            >
              <Pencil size={16} />
            </button>
            <button
              onClick={() => onDelete(service)}
              className={`p-2 rounded-xl transition-all active:scale-95 ${
                isLightMode ? 'hover:bg-rose-50 text-rose-500' : 'hover:bg-rose-500/10 text-rose-500'
              }`}
              title="Purge Service"
            >
              <Trash2 size={16} />
            </button>
            <div className={`h-6 w-px mx-1 ${isLightMode ? 'bg-zinc-200' : 'bg-white/5'}`} />
            <button
              onClick={handleForcePing}
              disabled={isPinging}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all active:scale-95 ${
                isLightMode 
                  ? 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200' 
                  : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white border border-white/5'
              } ${isPinging ? 'animate-pulse' : ''}`}
            >
              <Zap size={14} className={isPinging ? 'fill-current' : ''} />
              Ping
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className={`rounded-2xl border p-3 ${isLightMode ? 'bg-zinc-50 border-zinc-200' : 'bg-black/20 border-white/5'}`}>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Status</p>
            <div className="flex items-center gap-1.5">
              {service.isUp ? (
                <>
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                  <span className="text-xs font-black text-emerald-500 uppercase">Operational</span>
                </>
              ) : (
                <>
                  <div className="h-1.5 w-1.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
                  <span className="text-xs font-black text-rose-500 uppercase">Degraded</span>
                </>
              )}
            </div>
          </div>
          <div className={`rounded-2xl border p-3 ${isLightMode ? 'bg-zinc-50 border-zinc-200' : 'bg-black/20 border-white/5'}`}>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Latency</p>
            <div className="flex items-baseline gap-1">
              <span className={`text-sm font-black ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>
                {lastLog?.latencyMs || 0}
              </span>
              <span className="text-[10px] font-bold text-zinc-500">ms</span>
            </div>
          </div>
          <div className={`rounded-2xl border p-3 ${isLightMode ? 'bg-zinc-50 border-zinc-200' : 'bg-black/20 border-white/5'}`}>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Avg 24h</p>
            <div className="flex items-baseline gap-1">
              <span className={`text-sm font-black ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>
                {avgLatency}
              </span>
              <span className="text-[10px] font-bold text-zinc-500">ms</span>
            </div>
          </div>
        </div>

        <div className="h-20 w-full mb-4">
          <LatencyChart data={service.logs || []} isLightMode={isLightMode} />
        </div>

        <div className="pt-4 border-t border-white/5">
          <div className="flex items-center justify-between gap-[2px] w-full">
            {(service.logs || []).slice(-50).map((log: any, i: number) => (
              <div
                key={i}
                onClick={() => onViewLog(log, service.name)}
                title={`[${log.isUp ? 'UP' : 'DOWN'}] ${new Date(log.checkedAt).toLocaleTimeString()} - ${log.latencyMs}ms`}
                className={`h-4 flex-1 min-w-[3px] rounded-sm border border-black/10 cursor-pointer transition-all hover:scale-y-150 hover:z-10 ${
                  log.isUp ? 'bg-emerald-500/60 hover:bg-emerald-500' : 'bg-rose-500/60 hover:bg-rose-500'
                }`}
              />
            ))}
            {Array.from({ length: Math.max(0, 50 - (service.logs?.length || 0)) }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className={`h-4 flex-1 min-w-[3px] rounded-sm border border-black/5 ${isLightMode ? 'bg-zinc-100' : 'bg-white/5'}`}
              />
            ))}
          </div>
          <div className="flex justify-between mt-2 px-1">
            <span className="text-[8px] font-bold text-zinc-600 uppercase">90 Days History</span>
            <span className="text-[8px] font-bold text-zinc-600 uppercase">100% Uptime</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
});
