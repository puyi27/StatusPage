'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Database, History, Settings, ShieldCheck, FileJson, FileSpreadsheet, Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

interface ExportServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  service: any;
  isLightMode: boolean;
}

export function ExportServiceModal({ isOpen, onClose, service, isLightMode }: ExportServiceModalProps) {
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('json');
  const [options, setOptions] = useState({
    config: true,
    logs: true,
    rules: true,
    headers: true
  });

  const handleExport = () => {
    if (!service) return;

    const exportData: any = {
      service_id: service.id,
      name: service.name,
      url: service.url,
      exported_at: new Date().toISOString()
    };

    if (options.config) exportData.config = { name: service.name, url: service.url };
    if (options.headers) exportData.headers = service.headers;
    if (options.rules) exportData.validation_rules = service.validationRules;
    if (options.logs) exportData.telemetry_history = service.logs;

    if (exportFormat === 'json') {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
      triggerDownload(dataStr, `fae_${service.name.toLowerCase().replace(/\s+/g, '_')}_export.json`);
    } else {
      // Basic CSV export for logs
      let csv = "Timestamp,Status,Latency(ms),StatusCode,Error\n";
      (service.logs || []).forEach((l: any) => {
        csv += `${l.checkedAt},${l.isUp ? 'UP' : 'DOWN'},${l.latencyMs},${l.statusCode || ''},"${(l.errorMessage || '').replace(/"/g, '""')}"\n`;
      });
      const dataStr = "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
      triggerDownload(dataStr, `fae_${service.name.toLowerCase().replace(/\s+/g, '_')}_telemetry.csv`);
    }
    
    toast.success(`Exported ${exportFormat.toUpperCase()} for ${service.name}`);
    onClose();
  };

  const triggerDownload = (uri: string, name: string) => {
    const link = document.createElement('a');
    link.setAttribute("href", uri);
    link.setAttribute("download", name);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (!service) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 md:p-6">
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
            className={`relative w-full max-w-4xl rounded-[2.5rem] border overflow-hidden shadow-2xl flex flex-col md:flex-row ${
              isLightMode ? 'bg-white border-zinc-200' : 'bg-[#0a0a0c] border-white/5'
            }`}
          >
            {/* Sidebar: Date Context (Inspired by the referenced ExportModal) */}
            <div className={`w-full md:w-80 p-8 border-b md:border-b-0 md:border-r ${isLightMode ? 'bg-zinc-50 border-zinc-200' : 'bg-black/20 border-white/5'}`}>
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-500">
                  <Download size={20} />
                </div>
                <h3 className="text-xl font-black">Export Node</h3>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-4 block">Time Range</label>
                  <div className={`p-4 rounded-2xl border ${isLightMode ? 'bg-white border-zinc-200' : 'bg-black/40 border-white/5'}`}>
                    <div className="flex items-center justify-between mb-4">
                      <button className="p-1 hover:bg-white/5 rounded-lg text-zinc-500"><ChevronLeft size={16} /></button>
                      <span className="text-xs font-bold uppercase tracking-widest">May 2026</span>
                      <button className="p-1 hover:bg-white/5 rounded-lg text-zinc-500"><ChevronRight size={16} /></button>
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center">
                      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={`${d}-${i}`} className="text-[8px] font-black text-zinc-600">{d}</span>)}
                      {Array.from({ length: 31 }).map((_, i) => (
                        <span key={`day-${i}`} className={`text-[10px] p-1.5 rounded-lg font-bold cursor-pointer transition-colors ${i + 1 === 12 ? 'bg-emerald-500 text-white' : 'text-zinc-500 hover:bg-emerald-500/10'}`}>
                          {i + 1}
                        </span>
                      ))}
                    </div>

                  </div>
                </div>

                <div className="pt-4 border-t border-white/5">
                  <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2 text-center">Export Summary</p>
                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-500">Total Logs</span>
                      <span className="font-bold">{service.logs?.length || 0}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-500">Format</span>
                      <span className="font-bold text-emerald-500 uppercase">{exportFormat}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 p-8">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <p className="text-xs font-black text-emerald-500 uppercase tracking-widest mb-1">Select Datasets</p>
                  <h4 className="text-2xl font-black">{service.name}</h4>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <ExportOption 
                  label="Config & Metadata" 
                  sub="Endpoint, ID and Tags" 
                  icon={<Settings size={18} />}
                  active={options.config}
                  onClick={() => setOptions({...options, config: !options.config})}
                  isLightMode={isLightMode}
                />
                <ExportOption 
                  label="Security Headers" 
                  sub="Auth & Proxy Config" 
                  icon={<Database size={18} />}
                  active={options.headers}
                  onClick={() => setOptions({...options, headers: !options.headers})}
                  isLightMode={isLightMode}
                />
                <ExportOption 
                  label="Validation Logic" 
                  sub="Deep check schemas" 
                  icon={<ShieldCheck size={18} />}
                  active={options.rules}
                  onClick={() => setOptions({...options, rules: !options.rules})}
                  isLightMode={isLightMode}
                />
                <ExportOption 
                  label="Full Telemetry" 
                  sub="Raw logs & Response payloads" 
                  icon={<History size={18} />}
                  active={options.logs}
                  onClick={() => setOptions({...options, logs: !options.logs})}
                  isLightMode={isLightMode}
                />
              </div>

              <div className="space-y-4">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-1">Choose Format</p>
                <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={() => setExportFormat('json')}
                    className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                      exportFormat === 'json' 
                        ? 'border-violet-500 bg-violet-500/10 text-violet-500' 
                        : 'border-white/5 bg-white/5 text-zinc-500'
                    }`}
                  >
                    <FileJson size={24} />
                    <div className="text-left">
                      <p className="text-sm font-black uppercase">JSON</p>
                      <p className="text-[10px]">Data Objects</p>
                    </div>
                  </button>
                  <button 
                    onClick={() => setExportFormat('csv')}
                    className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                      exportFormat === 'csv' 
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500' 
                        : 'border-white/5 bg-white/5 text-zinc-500'
                    }`}
                  >
                    <FileSpreadsheet size={24} />
                    <div className="text-left">
                      <p className="text-sm font-black uppercase">CSV</p>
                      <p className="text-[10px]">Spreadsheet</p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="mt-8 flex justify-end gap-4 pt-8 border-t border-white/5">
                <button onClick={onClose} className="px-6 py-3 font-bold text-xs uppercase tracking-widest text-zinc-500 hover:text-white transition-colors">Cancel</button>
                <button
                  onClick={handleExport}
                  className="px-10 py-3 bg-white text-black rounded-xl font-black text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all active:scale-95 shadow-xl shadow-white/5"
                >
                  Generate Data Dump
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function ExportOption({ label, sub, icon, active, onClick, isLightMode }: any) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between p-4 rounded-3xl border transition-all ${
        active 
          ? (isLightMode ? 'bg-zinc-50 border-emerald-500/50 shadow-sm' : 'bg-white/5 border-emerald-500/30')
          : (isLightMode ? 'bg-white border-zinc-200 opacity-60' : 'bg-transparent border-white/5 opacity-40')
      }`}
    >
      <div className="flex items-center gap-4 text-left">
        <div className={active ? 'text-emerald-500' : 'text-zinc-600'}>
          {icon}
        </div>
        <div>
          <p className={`text-sm font-black ${active ? (isLightMode ? 'text-zinc-900' : 'text-white') : 'text-zinc-500'}`}>{label}</p>
          <p className="text-[10px] font-medium text-zinc-500 tracking-tight">{sub}</p>
        </div>
      </div>
      <div className={`h-6 w-6 rounded-full border-2 flex items-center justify-center transition-all ${
        active ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-zinc-300'
      }`}>
        {active && <ShieldCheck size={14} />}
      </div>
    </button>
  );
}

