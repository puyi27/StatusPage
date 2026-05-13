'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast, { Toaster } from 'react-hot-toast';
import { 
  Activity, 
  Cpu, 
  Search, 
  Plus, 
  Moon, 
  Sun, 
  RefreshCw, 
  Server, 
  ShieldCheck, 
  Clock, 
  BarChart3,
  Download
} from 'lucide-react';

import { ServiceCard } from '@/components/ServiceCard';
import { AddServiceModal } from '@/components/AddServiceModal';
import { EditServiceModal } from '@/components/EditServiceModal';
import { ExportServiceModal } from '@/components/ExportServiceModal';
import { DeleteConfirmModal } from '@/components/DeleteConfirmModal';
import { LogDetailModal } from '@/components/LogDetailModal';
import { FaeLogo } from '@/components/FaeLogo';

export default function Dashboard() {
  const [services, setServices] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLightMode, setIsLightMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [serviceToEdit, setServiceToEdit] = useState<any>(null);
  const [serviceToExport, setServiceToExport] = useState<any>(null);
  const [serviceToDelete, setServiceToDelete] = useState<any>(null);
  const [selectedLog, setSelectedLog] = useState<{ log: any; name: string } | null>(null);




  const fetchServices = useCallback(async () => {
    try {
      const res = await fetch('/api/services', { cache: 'no-store' });
      const data = await res.json();
      
      if (Array.isArray(data)) {
        setServices(data);
      } else {
        console.error('API Error:', data.error);
        toast.error(data.error || 'Unexpected data format');
      }
    } catch (error) {
      toast.error('Failed to sync with telemetry node');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const openDeleteModal = useCallback((service: any) => {
    setServiceToDelete(service);
    setIsDeleteModalOpen(true);
  }, []);

  const confirmDelete = async () => {
    if (!serviceToDelete) return;
    
    const toastId = toast.loading('Purging node...');
    try {
      const res = await fetch(`/api/services?id=${serviceToDelete.id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Node purged successfully', { id: toastId });
        fetchServices();
      } else {
        throw new Error('Failed to delete');
      }
    } catch (err) {
      toast.error('Failed to delete node', { id: toastId });
    }
  };


  const openEditModal = useCallback((service: any) => {
    setServiceToEdit(service);
    setIsEditModalOpen(true);
  }, []);

  const handleExportClick = useCallback((service: any) => {
    setServiceToExport(service);
    setIsExportModalOpen(true);
  }, []);

  const handleViewLog = useCallback((log: any, name: string) => {

    setSelectedLog({ log, name });
    setIsLogModalOpen(true);
  }, []);




  useEffect(() => {
    const sync = async () => {
      // Trigger cron in background (don't await to avoid lag)
      fetch('/api/cron').catch(console.error);
      
      // Wait a bit for DB to update before fetching
      setTimeout(fetchServices, 2000);
    };

    sync();
    const interval = setInterval(sync, 30000);
    return () => clearInterval(interval);
  }, [fetchServices]);



  const filteredServices = useMemo(() => {
    return services.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [services, searchQuery]);

  const stats = useMemo(() => {
    const up = services.filter(s => s.isUp).length;
    const total = services.length;
    const avgLat = services.length ? Math.round(services.reduce((acc, s) => {
      const lastLat = s.logs?.[s.logs.length - 1]?.latencyMs || 0;
      return acc + lastLat;
    }, 0) / services.length) : 0;

    return { up, total, avgLat };
  }, [services]);

  return (
    <div className={`min-h-screen transition-colors duration-500 ${isLightMode ? 'bg-zinc-50 text-zinc-900' : 'bg-[#050505] text-white'}`}>
      <Toaster position="bottom-right" />
      
      {/* Background Orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute -top-24 -left-24 w-96 h-96 rounded-full blur-[120px] transition-colors duration-1000 ${isLightMode ? 'bg-violet-100' : 'bg-violet-600/10'}`} />
        <div className={`absolute top-1/2 -right-24 w-96 h-96 rounded-full blur-[120px] transition-colors duration-1000 ${isLightMode ? 'bg-cyan-100' : 'bg-cyan-600/10'}`} />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <header className="flex flex-col md:flex-row items-center justify-between gap-6 mb-12">
          <div className="flex flex-col gap-1">
            <FaeLogo className={`h-12 w-auto transition-colors duration-500 ${isLightMode ? 'text-zinc-900' : 'text-white'}`} />
            <p className="text-[9px] font-black tracking-[0.4em] text-zinc-500 uppercase ml-1">Global Telemetry Hub</p>
          </div>


          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-80 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-cyan-500 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Filter services..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full pl-12 pr-4 py-3 rounded-2xl border outline-none transition-all ${
                  isLightMode 
                    ? 'bg-white border-zinc-200 focus:border-cyan-500 focus:ring-4 ring-cyan-500/10' 
                    : 'bg-zinc-900/50 border-white/5 focus:border-cyan-500/50 focus:bg-zinc-900 focus:ring-4 ring-cyan-500/5'
                }`}
              />
            </div>
            <button 
              onClick={() => setIsLightMode(!isLightMode)}
              className={`p-3.5 rounded-2xl border transition-all ${isLightMode ? 'bg-white border-zinc-200 hover:bg-zinc-100' : 'bg-zinc-900/50 border-white/5 hover:bg-zinc-900'}`}
            >
              {isLightMode ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            <button 
              onClick={() => {
                const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(services, null, 2));
                const downloadAnchorNode = document.createElement('a');
                downloadAnchorNode.setAttribute("href",     dataStr);
                downloadAnchorNode.setAttribute("download", `fae_telemetry_export_${new Date().toISOString().split('T')[0]}.json`);
                document.body.appendChild(downloadAnchorNode);
                downloadAnchorNode.click();
                downloadAnchorNode.remove();
                toast.success('Telemetry data exported');
              }}
              className={`p-3.5 rounded-2xl border transition-all ${isLightMode ? 'bg-white border-zinc-200 hover:bg-zinc-100' : 'bg-zinc-900/50 border-white/5 hover:bg-zinc-900'}`}
              title="Export JSON Data"
            >
              <Download size={20} />
            </button>
            <button 
              onClick={async () => {

                const tid = toast.loading('Synchronizing all nodes...');
                await fetch('/api/cron');
                await fetchServices();
                toast.success('All nodes updated', { id: tid });
              }}
              className={`flex items-center gap-2 px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 border ${
                isLightMode ? 'bg-zinc-100 border-zinc-200 text-zinc-600 hover:bg-zinc-200' : 'bg-zinc-900/50 border-white/5 text-zinc-400 hover:bg-zinc-900 hover:text-white'
              }`}
            >
              <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} /> Sync All
            </button>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 bg-white text-black px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all active:scale-95 shadow-xl shadow-white/10"
            >
              <Plus size={18} /> New API
            </button>

          </div>
        </header>


        {/* Global Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-6 rounded-[2.5rem] border ${isLightMode ? 'bg-white border-zinc-200' : 'bg-zinc-900/40 border-white/5'}`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500">
                <ShieldCheck size={20} />
              </div>
              <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Global Status</span>
            </div>
            <p className="text-4xl font-black mb-1">{stats.up}<span className="text-zinc-500 text-lg">/{stats.total}</span></p>
            <p className="text-xs font-medium text-zinc-500">Nodes Operational</p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className={`p-6 rounded-[2.5rem] border ${isLightMode ? 'bg-white border-zinc-200' : 'bg-zinc-900/40 border-white/5'}`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-cyan-500/10 rounded-lg text-cyan-500">
                <Clock size={20} />
              </div>
              <span className="text-[10px] font-black text-cyan-500 uppercase tracking-widest">Avg Latency</span>
            </div>
            <p className="text-4xl font-black mb-1">{stats.avgLat}<span className="text-zinc-500 text-lg ml-1">ms</span></p>
            <p className="text-xs font-medium text-zinc-500">Across all clusters</p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className={`p-6 rounded-[2.5rem] border ${isLightMode ? 'bg-white border-zinc-200' : 'bg-zinc-900/40 border-white/5'}`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-violet-500/10 rounded-lg text-violet-500">
                <BarChart3 size={20} />
              </div>
              <span className="text-[10px] font-black text-violet-500 uppercase tracking-widest">Reliability</span>
            </div>
            <p className="text-4xl font-black mb-1">{stats.total > 0 ? Math.round((stats.up / stats.total) * 100) : 100}<span className="text-zinc-500 text-lg">%</span></p>
            <p className="text-xs font-medium text-zinc-500">System Uptime</p>
          </motion.div>
        </div>

        {/* Services Grid */}
        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <AnimatePresence mode="popLayout">
            {filteredServices.map((service) => (
              <ServiceCard 
                key={service.id} 
                service={service} 
                isLightMode={isLightMode}
                onRefresh={fetchServices}
                onEdit={openEditModal}
                onDelete={openDeleteModal}
                onViewLog={handleViewLog}

                onExport={handleExportClick}
              />

            ))}
          </AnimatePresence>


          {filteredServices.length === 0 && !isLoading && (
            <div className="col-span-full py-32 flex flex-col items-center justify-center border-2 border-dashed border-white/5 rounded-[3rem]">
              <Server size={48} className="text-zinc-700 mb-6" />
              <h3 className="text-xl font-bold mb-2">No active monitors</h3>
              <p className="text-zinc-500 text-sm">Synchronize or deploy a new node to see data.</p>
            </div>
          )}
        </main>

        <footer className="mt-20 flex items-center justify-between border-t border-white/5 pt-8">
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.4em]">© 2026 FAE TECHNOLOGY GLOBAL</p>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Live Cloud Data</span>
            </div>
            <RefreshCw 
              size={14} 
              className={`text-zinc-500 cursor-pointer hover:text-white transition-colors ${isLoading ? 'animate-spin' : ''}`}
              onClick={fetchServices}
            />
          </div>
        </footer>
      </div>

      <AddServiceModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchServices}
        isLightMode={isLightMode}
      />

      <EditServiceModal
        isOpen={isEditModalOpen}
        service={serviceToEdit}
        onClose={() => setIsEditModalOpen(false)}
        onSuccess={fetchServices}
        isLightMode={isLightMode}
      />

      <LogDetailModal
        isOpen={isLogModalOpen}
        log={selectedLog?.log}
        serviceName={selectedLog?.name || ''}
        onClose={() => setIsLogModalOpen(false)}
        isLightMode={isLightMode}
      />

      <ExportServiceModal
        isOpen={isExportModalOpen}
        service={serviceToExport}
        onClose={() => setIsExportModalOpen(false)}
        isLightMode={isLightMode}
      />

      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        serviceName={serviceToDelete?.name || ''}
        isLightMode={isLightMode}
      />
    </div>
  );
}