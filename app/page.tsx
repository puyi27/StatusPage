'use client';

import { useState, useEffect, useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Plus,
  Trash2,
  Activity,
  Server,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Zap,
  ShieldCheck,
  X,
  ArrowRight
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
  ChartOptions
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

interface Log {
  id: number;
  isUp: boolean;
  statusCode: number | null;
  errorMessage: string | null;
  requestData: any;
  responseData: any;
  checkedAt: string;
}

interface Service {
  id: number;
  name: string;
  url: string;
  isUp: boolean;
  logs: Log[];
}

const sparklineOptions: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip: { enabled: false } },
  scales: { x: { display: false }, y: { display: false, min: -0.1, max: 1.1 } },
  elements: { point: { radius: 0 }, line: { tension: 0.4, borderWidth: 1.5 } }
};

const expandedChartOptions: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      enabled: true,
      mode: 'index',
      intersect: false,
      backgroundColor: '#0A0A0B',
      titleColor: '#A1A1AA',
      bodyColor: '#EDEDED',
      borderColor: '#27272A',
      borderWidth: 1,
      padding: 12,
      titleFont: { family: 'monospace', size: 11 },
      bodyFont: { family: 'monospace', size: 11 }
    }
  },
  scales: {
    x: {
      display: true,
      grid: { color: 'rgba(255, 255, 255, 0.05)' },
      ticks: { color: '#A1A1AA', font: { family: 'monospace', size: 10 }, maxRotation: 45, minRotation: 45 }
    },
    y: {
      display: true,
      min: -0.1,
      max: 1.1,
      grid: { color: 'rgba(255, 255, 255, 0.05)' },
      ticks: {
        color: '#A1A1AA',
        font: { family: 'monospace', size: 10 },
        stepSize: 1,
        callback: (val) => val === 1 ? 'ONLINE' : val === 0 ? 'OFFLINE' : ''
      }
    }
  },
  elements: { point: { radius: 3, hitRadius: 10, hoverRadius: 6, backgroundColor: '#0A0A0B', borderWidth: 2 }, line: { tension: 0.4, borderWidth: 2 } }
};

export default function Home() {
  const [services, setServices] = useState<Service[]>([]);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLog, setSelectedLog] = useState<{ log: Log, serviceName: string } | null>(null);
  const [expandedChart, setExpandedChart] = useState<Service | null>(null);
  const [simServiceId, setSimServiceId] = useState<string>('');

  const fetchServices = async () => {
    try {
      const res = await fetch('/api/services');
      const data = await res.json();
      if (Array.isArray(data)) setServices(data);
    } catch (e) {}
  };

  useEffect(() => { fetchServices(); }, []);

  useEffect(() => {
    if (services.length > 0 && !simServiceId) {
      setSimServiceId(services[0].id.toString());
    }
  }, [services, simServiceId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, url }),
    });
    if (res.ok) {
      fetchServices();
      setName(''); setUrl('');
    }
  };

  const handleSimulate = async (type: 'success' | 'error') => {
    if (!simServiceId) return;
    const isSuccess = type === 'success';
    const payload = {
      serviceId: parseInt(simServiceId),
      isUp: isSuccess,
      statusCode: isSuccess ? 200 : 503,
      errorMessage: isSuccess ? null : "CRITICAL TIMEOUT: Provider API unreachable or out of stock.",
      requestData: {
        action: "purchase_order",
        items: ["Manzanas Golden", "Peras"],
        quantity: Math.floor(Math.random() * 100) + 10,
        timestamp: new Date().toISOString()
      },
      responseData: isSuccess ? {
        status: "DELIVERY_SCHEDULED",
        trackingId: `TRK-${Math.floor(Math.random() * 10000)}`,
        warehouse: "Madrid Central"
      } : null
    };

    const res = await fetch('/api/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) fetchServices();
  };

  const deleteService = async (id: number) => {
    const confirmed = window.confirm("Confirmar eliminación de nodo y registros históricos.");
    if (!confirmed) return;
    const res = await fetch(`/api/services?id=${id}`, { method: 'DELETE' });
    if (res.ok) setServices(prev => prev.filter(s => s.id !== id));
  };

  const filteredServices = useMemo(() =>
    services.filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase())),
    [services, searchTerm]
  );

  return (
    <div className="min-h-screen bg-[#050505] text-[#ededed] selection:bg-indigo-500/30 font-sans selection:text-white">
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-20 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-600/10 blur-[120px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-12">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-16 border-b border-white/5 pb-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 bg-indigo-500/10 rounded-md border border-indigo-500/20">
                <ShieldCheck size={16} className="text-indigo-400" />
              </div>
              <span className="text-[10px] font-bold tracking-[0.2em] text-indigo-400 uppercase">Enterprise Ops</span>
            </div>
            <h1 className="text-5xl font-black tracking-tighter text-white">Nerve <span className="text-white/40 italic font-light">Center</span></h1>
          </div>

          <div className="flex items-center gap-4 bg-white/[0.03] backdrop-blur-md border border-white/10 px-6 py-3 rounded-2xl shadow-2xl">
            <div className="flex flex-col items-end">
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mb-1 text-right">Cluster Status</span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-emerald-400 font-bold">ALL NODES OPERATIONAL</span>
                <div className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </div>
              </div>
            </div>
          </div>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
          <StatCard title="Active Nodes" value={services.length} icon={<Server size={20} />} color="indigo" />
          <StatCard title="Total Requests" value={services.reduce((acc, s) => acc + s.logs.length, 0)} icon={<Activity size={20} />} color="blue" />
          <StatCard title="Incidents" value={services.flatMap(s => s.logs).filter(l => !l.isUp).length} icon={<AlertCircle size={20} />} color="orange" />
          <StatCard title="Uptime Avg" value="99.9%" icon={<Zap size={20} />} color="emerald" />
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-[2rem] p-8 shadow-2xl">
              <h3 className="text-lg font-bold mb-8 flex items-center gap-3">
                <Plus size={20} className="text-indigo-400" /> Registrar Nodo
              </h3>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-gray-500 tracking-widest px-1">Endpoint Label</label>
                  <input type="text" placeholder="e.g. Manzanas API" value={name} onChange={(e) => setName(e.target.value)} required
                    className="w-full bg-black/40 border border-white/10 p-4 rounded-2xl text-sm focus:border-indigo-500 outline-none transition-all placeholder:text-white/10 shadow-inner" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-gray-500 tracking-widest px-1">Target URL</label>
                  <input type="url" placeholder="https://..." value={url} onChange={(e) => setUrl(e.target.value)} required
                    className="w-full bg-black/40 border border-white/10 p-4 rounded-2xl text-sm font-mono focus:border-indigo-500 outline-none transition-all placeholder:text-white/10 shadow-inner" />
                </div>
                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black p-4 rounded-2xl transition-all shadow-lg shadow-indigo-600/20 active:scale-[0.98] uppercase tracking-widest">
                  Deploy Monitor
                </button>
              </form>
            </div>

            <div className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-[2rem] p-8 shadow-2xl sticky top-10">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-3">
                <Activity size={20} className="text-emerald-400" /> Console Simulator
              </h3>
              <div className="space-y-4">
                <select
                  value={simServiceId}
                  onChange={(e) => setSimServiceId(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 p-4 rounded-2xl text-sm focus:border-emerald-500 outline-none transition-all text-white/70 appearance-none cursor-pointer"
                >
                  <option value="" disabled>Select Target Node...</option>
                  {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>

                <div className="flex gap-3">
                  <button
                    onClick={() => handleSimulate('success')}
                    className="flex-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 text-xs font-black p-4 rounded-2xl transition-all active:scale-[0.96] uppercase tracking-widest flex justify-center items-center gap-2"
                  >
                    <Zap size={14} /> 200 OK
                  </button>
                  <button
                    onClick={() => handleSimulate('error')}
                    className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-black p-4 rounded-2xl transition-all active:scale-[0.96] uppercase tracking-widest flex justify-center items-center gap-2"
                  >
                    <AlertCircle size={14} /> 503 ERR
                  </button>
                </div>
              </div>
            </div>
          </aside>

          <main className="lg:col-span-8 space-y-8">
            <div className="relative group">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-indigo-400 transition-colors" size={18} />
              <input type="text" placeholder="Filter nodes by identifier..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white/[0.03] border border-white/10 p-5 pl-14 rounded-3xl text-sm outline-none focus:border-indigo-500 transition-all shadow-2xl" />
            </div>

            <div className="space-y-6">
              <AnimatePresence mode="popLayout">
                {filteredServices.map((service) => (
                  <NodeCard
                    key={service.id}
                    service={service}
                    onDelete={() => deleteService(service.id)}
                    onLogClick={(log) => setSelectedLog({ log, serviceName: service.name })}
                    onChartClick={() => setExpandedChart(service)}
                  />
                ))}
              </AnimatePresence>
            </div>
          </main>
        </div>
      </div>

      <AnimatePresence>
        {selectedLog && (
          <LogDetailsPanel
            log={selectedLog.log}
            serviceName={selectedLog.serviceName}
            onClose={() => setSelectedLog(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {expandedChart && (
          <ChartModal
            service={expandedChart}
            onClose={() => setExpandedChart(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function NodeCard({ service, onDelete, onLogClick, onChartClick }: { service: Service, onDelete: () => void, onLogClick: (log: Log) => void, onChartClick: () => void }) {
  const chartData = {
    labels: service.logs?.map(l => l.checkedAt) || [],
    datasets: [{
      data: service.logs?.map(l => l.isUp ? 1 : 0) || [],
      borderColor: service.isUp ? '#10b981' : '#ef4444',
      backgroundColor: service.isUp ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.05)',
      fill: true,
    }]
  };

  return (
    <motion.div layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
      className="bg-white/[0.02] border border-white/10 rounded-[2.5rem] p-8 hover:bg-white/[0.04] transition-all group relative">
      <div className="flex justify-between items-center mb-10">
        <div className="flex items-center gap-5">
          <div className={`p-4 rounded-2xl shadow-2xl ${service.isUp ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
            {service.isUp ? <CheckCircle2 size={24} /> : <XCircle size={24} />}
          </div>
          <div>
            <h4 className="font-black text-2xl text-white tracking-tight leading-tight">{service.name}</h4>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
              <p className="text-xs font-mono text-white/30 truncate max-w-[200px]">{service.url}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div
            className="h-12 w-28 opacity-60 cursor-pointer hover:opacity-100 transition-opacity"
            onClick={onChartClick}
          >
            <Line options={sparklineOptions} data={chartData} />
          </div>
          <button onClick={onDelete} className="p-3 text-white/10 hover:text-red-400 hover:bg-red-400/10 rounded-xl transition-all border border-transparent hover:border-red-400/20">
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <div className="relative">
        <div className="flex items-end gap-[2px] h-10 w-full bg-black/40 p-1.5 rounded-xl border border-white/5 relative isolation-auto">
          {service.logs?.slice(-60).map((log) => (
            <div
              key={log.id}
              onClick={() => onLogClick(log)}
              className="relative group/log flex-1 h-full cursor-pointer hover:-translate-y-1 transition-transform duration-150 origin-bottom z-0 hover:z-10"
            >
              <div className={`w-full h-full rounded-sm transition-all duration-300 ${log.isUp ? 'bg-emerald-500/40 group-hover/log:bg-emerald-400' : 'bg-red-500 group-hover/log:bg-red-400'}`} />

              <div className="absolute bottom-[140%] left-1/2 -translate-x-1/2 hidden group-hover/log:flex flex-col items-center pointer-events-none z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="bg-[#0b0b0c] border border-white/10 text-white p-3 rounded-xl shadow-2xl shadow-black/50 backdrop-blur-sm min-w-[120px]">
                  <div className="flex items-center justify-between gap-3 mb-1.5 pb-1.5 border-b border-white/5">
                    <span className={`font-mono text-xs font-black ${log.isUp ? 'text-emerald-400' : 'text-red-400'}`}>
                      {log.statusCode || 'FAIL'}
                    </span>
                    <span className="text-gray-500 font-mono text-[9px]">
                      {new Date(log.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-indigo-300 text-[9px] font-medium tracking-tight">
                    <Zap size={10} className="animate-pulse" />
                    Click para traza
                  </div>
                </div>

                <div className="w-0 h-0 border-l-[5px] border-r-[5px] border-t-[5px] border-t-white/10 border-l-transparent border-r-transparent mt-[-1px]" />
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-4 px-1">
          <span className="text-[8px] font-black text-white/10 uppercase tracking-[0.3em]">Temporal Sequence / 60 Events</span>
          <div className="flex items-center gap-2">
            <span className="text-[8px] font-black text-emerald-500/50 uppercase tracking-[0.3em]">Live Feed</span>
            <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ChartModal({ service, onClose }: { service: Service, onClose: () => void }) {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const chartData = {
    labels: service.logs?.map(l => new Date(l.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })) || [],
    datasets: [{
      data: service.logs?.map(l => l.isUp ? 1 : 0) || [],
      borderColor: service.isUp ? '#10b981' : '#ef4444',
      backgroundColor: service.isUp ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
      fill: true,
      pointBorderColor: service.logs?.map(l => l.isUp ? '#10b981' : '#ef4444') || [],
    }]
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9998] cursor-pointer"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-5xl bg-[#0A0A0B] border border-white/10 z-[9999] shadow-2xl flex flex-col rounded-[2rem] overflow-hidden"
      >
        <div className="p-8 border-b border-white/5 bg-white/[0.01] flex items-center justify-between shrink-0">
          <div>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-1">Performance Graph</p>
            <h2 className="text-2xl font-black text-white">{service.name}</h2>
          </div>
          <button onClick={onClose} className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white">
            <X size={20} />
          </button>
        </div>
        <div className="p-8 h-[60vh] min-h-[400px]">
          <Line options={expandedChartOptions} data={chartData} />
        </div>
      </motion.div>
    </>
  );
}

function LogDetailsPanel({ log, serviceName, onClose }: { log: Log, serviceName: string, onClose: () => void }) {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998] cursor-pointer"
      />
      <motion.div
        initial={{ x: '100%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed top-0 right-0 h-full w-full max-w-lg bg-[#0A0A0B] border-l border-white/10 z-[9999] shadow-2xl flex flex-col"
      >
        <div className="p-6 border-b border-white/5 bg-white/[0.01] flex items-center justify-between shrink-0">
          <div>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-1">Execution Trace</p>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              {serviceName}
              <ArrowRight size={16} className="text-white/20" />
            </h2>
          </div>
          <button onClick={onClose} className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          <div className="flex items-center justify-between bg-black/40 border border-white/5 p-4 rounded-2xl">
            <div>
              <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mb-1">Timestamp</p>
              <p className="font-mono text-sm text-white/90">{new Date(log.checkedAt).toLocaleString()}</p>
            </div>
            <div className={`px-4 py-2 rounded-xl font-black font-mono text-sm border ${log.isUp ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
              Status: {log.statusCode || 'FAIL'}
            </div>
          </div>

          {log.responseData?.latency_ms !== undefined && (
            <div className="px-4 py-3 rounded-xl font-black font-mono text-sm border bg-blue-500/10 text-blue-400 border-blue-500/20">
              Latency: {log.responseData.latency_ms}ms
            </div>
          )}

          {!log.isUp && log.errorMessage && (
            <div className="p-5 bg-red-950/20 border border-red-500/20 rounded-2xl">
              <div className="flex items-center gap-2 mb-2 text-red-400/80">
                <AlertCircle size={14} />
                <span className="uppercase font-black text-[9px] tracking-widest">Diagnostic Report</span>
              </div>
              <p className="text-red-300 font-mono text-sm leading-relaxed">{log.errorMessage}</p>
            </div>
          )}

          {log.requestData && <JsonView title="Outgoing Payload (Request)" data={log.requestData} color="indigo" />}
          {log.responseData && <JsonView title="Incoming Buffer (Response)" data={log.responseData} color="emerald" />}

          {!log.requestData && !log.responseData && log.isUp && (
            <div className="text-center py-10 text-white/20 font-mono text-xs border border-dashed border-white/5 rounded-2xl">
              No payload data available for this execution.
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}

function JsonView({ title, data, color }: { title: string, data: any, color: string }) {
  const colors = { indigo: 'text-indigo-400', emerald: 'text-emerald-400' };
  return (
    <div className="space-y-2">
      <p className={`${colors[color as keyof typeof colors]} font-black uppercase text-[10px] tracking-widest flex items-center gap-2`}>
        <span className={`w-1.5 h-1.5 rounded-full bg-current opacity-50`} /> {title}
      </p>
      <pre className="bg-[#050505] p-5 rounded-2xl overflow-x-auto font-mono text-xs border border-white/5 text-gray-300 shadow-inner leading-relaxed">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string, value: any, icon: any, color: string }) {
  const colors = {
    indigo: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    blue: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    orange: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
  };
  return (
    <div className="bg-white/[0.02] border border-white/10 rounded-[2rem] p-6 hover:bg-white/[0.04] transition-all group shadow-xl">
      <div className={`w-10 h-10 rounded-xl border mb-4 flex items-center justify-center ${colors[color as keyof typeof colors]}`}>
        {icon}
      </div>
      <p className="text-[9px] text-gray-500 font-black uppercase tracking-[0.2em] mb-1">{title}</p>
      <p className="text-3xl font-black tracking-tighter text-white">{value}</p>
    </div>
  );
}