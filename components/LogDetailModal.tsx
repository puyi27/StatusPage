'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle, CheckCircle2, Clock, Globe, Code, ArrowRight } from 'lucide-react';

interface LogDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  log: any;
  serviceName: string;
  isLightMode: boolean;
}

export function LogDetailModal({ isOpen, onClose, log, serviceName, isLightMode }: LogDetailModalProps) {
  if (!log) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={`relative w-full max-w-2xl rounded-[3rem] border overflow-hidden shadow-2xl ${
              isLightMode ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-white/5'
            }`}
          >
            {/* Header Status Bar */}
            <div className={`h-2 w-full ${log.isUp ? 'bg-emerald-500' : 'bg-rose-500'}`} />
            
            <div className="p-8">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl ${log.isUp ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                    {log.isUp ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
                  </div>
                  <div>
                    <h3 className="text-xl font-black">{serviceName}</h3>
                    <p className="text-xs text-zinc-500 font-medium">{new Date(log.checkedAt).toLocaleString()}</p>
                  </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full transition-colors">
                  <X size={24} />
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
                <div className={`p-4 rounded-2xl border ${isLightMode ? 'bg-zinc-50 border-zinc-200' : 'bg-black/20 border-white/5'}`}>
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Status Code</p>
                  <p className={`text-xl font-black ${log.statusCode >= 200 && log.statusCode < 300 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {log.statusCode || '---'}
                  </p>
                </div>
                <div className={`p-4 rounded-2xl border ${isLightMode ? 'bg-zinc-50 border-zinc-200' : 'bg-black/20 border-white/5'}`}>
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Latency</p>
                  <div className="flex items-baseline gap-1">
                    <p className="text-xl font-black text-cyan-500">{log.latencyMs}</p>
                    <span className="text-xs font-bold text-zinc-500">ms</span>
                  </div>
                </div>
                <div className={`p-4 rounded-2xl border col-span-2 md:col-span-1 ${isLightMode ? 'bg-zinc-50 border-zinc-200' : 'bg-black/20 border-white/5'}`}>
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Method</p>
                  <p className="text-xl font-black text-zinc-400">GET</p>
                </div>
              </div>

              {log.errorMessage && (
                <div className="mb-8 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertCircle size={14} />
                    <span className="text-[10px] font-black uppercase tracking-widest">Error Detail</span>
                  </div>
                  <p className="text-sm font-bold">{log.errorMessage}</p>
                </div>
              )}

              <div className="space-y-4">
                <div className="flex items-center gap-2 px-1">
                  <Code size={16} className="text-zinc-500" />
                  <span className="text-xs font-black uppercase tracking-widest text-zinc-500">Response Payload</span>
                </div>
                <div className={`p-6 rounded-3xl border font-mono text-xs overflow-auto max-h-64 ${
                  isLightMode ? 'bg-zinc-50 border-zinc-200 text-zinc-800' : 'bg-black/40 border-white/5 text-zinc-300'
                }`}>
                  <pre>{log.responsePayload ? JSON.stringify(log.responsePayload, null, 2) : '// No payload data recorded'}</pre>
                </div>
              </div>
            </div>
            
            <div className={`p-6 flex justify-end border-t ${isLightMode ? 'bg-zinc-50 border-zinc-100' : 'bg-black/20 border-white/5'}`}>
              <button
                onClick={onClose}
                className="px-8 py-3 bg-white text-black rounded-xl font-black text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all active:scale-95 shadow-xl shadow-white/5"
              >
                Close Report
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
