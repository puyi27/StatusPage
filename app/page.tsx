'use client';

import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast, { Toaster } from 'react-hot-toast';
import {
  Search,
  Plus,
  Trash2,
  Activity,
  Server,
  AlertCircle,
  CheckCircle2,
  XCircle,
  X,
  Cpu,
  ShieldAlert,
  ShieldCheck,
  Percent,
  AlertTriangle,
  Sun,
  Moon,
  FlaskConical,
  Pencil
} from 'lucide-react';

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
  headers: string;
}

export default function DashboardHome() {
  const [monitoredNodes, setMonitoredNodes] = useState<Service[]>([]);
  const [newNodeName, setNewNodeName] = useState('');
  const [newNodeUrl, setNewNodeUrl] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLogDetails, setSelectedLogDetails] = useState<{ log: Log, serviceName: string } | null>(null);
  const [metricsNodeFocus, setMetricsNodeFocus] = useState<Service | null>(null);
  const [isAddNodeModalOpen, setIsAddNodeModalOpen] = useState(false);
  const [nodeToDelete, setNodeToDelete] = useState<Service | null>(null);
  const [simulatorTargetNodeId, setSimulatorTargetNodeId] = useState<string>('ALL');
  const [isLightMode, setIsLightMode] = useState(false);
  const [headersInput, setHeadersInput] = useState('');

  const [isSandboxModalOpen, setIsSandboxModalOpen] = useState(false);
  const [sandboxNodeId, setSandboxNodeId] = useState<number | null>(null);
  const [sandboxUrl, setSandboxUrl] = useState('');
  const [sandboxMethod, setSandboxMethod] = useState('GET');
  const [sandboxHeaders, setSandboxHeaders] = useState('');
  const [sandboxQueryParams, setSandboxQueryParams] = useState('');
  const [sandboxBody, setSandboxBody] = useState('');

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingNodeId, setEditingNodeId] = useState<number | null>(null);
  const [editNodeName, setEditNodeName] = useState('');
  const [editNodeUrl, setEditNodeUrl] = useState('');
  const [editHeadersInput, setEditHeadersInput] = useState('');

  const fetchNodeData = useCallback(async () => {
    try {
      const response = await fetch('/api/services', { cache: 'no-store' });
      if (!response.ok) throw new Error('Network error');
      const data = await response.json();
      if (Array.isArray(data)) {
        setMonitoredNodes(data);
      }
    } catch (error) {
      toast.error('Connection error while loading telemetry', {
        style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(244,63,94,0.3)' }
      });
    }
  }, []);

  const triggerAutoPing = useCallback(async (node: Service) => {
    let isSuccess = false;
    let statusCode = 500;
    let errorMessage = null;
    let responseBody = null;
    let latency_ms = 0;

    try {
      const res = await fetch('/api/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: node.url,
          headers: node.headers ? (typeof node.headers === 'string' ? JSON.parse(node.headers) : node.headers) : {}
        })
      });

      const pingResult = await res.json();

      statusCode = pingResult.statusCode;
      isSuccess = pingResult.isUp;
      latency_ms = pingResult.latency_ms;
      responseBody = pingResult.data;

      if (isSuccess) {
        toast.success(`Active: ${node.name} (${statusCode})`, {
          id: `auto-ping-success-${node.id}`,
          style: { background: '#0a0a0c', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' },
          duration: 2000,
        });
      } else {
        errorMessage = pingResult.errorMessage || `HTTP Error: ${statusCode} ${pingResult.statusText || ''}`;
        toast.error(`Failing: ${node.name} (${statusCode})`, {
          id: `auto-ping-error-${node.id}`,
          style: { background: '#0a0a0c', color: '#f43f5e', border: '1px solid rgba(244,63,94,0.3)' },
          duration: 5000,
        });
      }
    } catch (error: any) {
      isSuccess = false;
      statusCode = 500;
      errorMessage = "Internal Proxy Error";

      toast.error(`Proxy Error: ${node.name}`, {
        id: `auto-ping-error-${node.id}`,
        style: { background: '#0a0a0c', color: '#f43f5e', border: '1px solid rgba(244,63,94,0.3)' },
        duration: 5000,
      });
    }

    const autoPingPayload = {
      serviceId: node.id,
      isUp: isSuccess,
      statusCode: statusCode,
      errorMessage: errorMessage,
      requestData: {
        action: "real_health_ping",
        trigger: "proxy_watchdog",
        target_url: node.url,
        timestamp: new Date().toISOString()
      },
      responseData: {
        status: isSuccess ? "ACK" : "ERR",
        latency_ms,
        payload: responseBody
      }
    };

    return fetch('/api/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(autoPingPayload)
    });
  }, []);

  useEffect(() => {
    fetchNodeData();
  }, [fetchNodeData]);

  useEffect(() => {
    if (monitoredNodes.length > 0 && !simulatorTargetNodeId) {
      setSimulatorTargetNodeId('ALL');
    }
  }, [monitoredNodes, simulatorTargetNodeId]);

  useEffect(() => {
    const POLL_INTERVAL_MS = 300000;
    let isPolling = false;

    const watchdogTimer = setInterval(async () => {
      if (isPolling) return;
      isPolling = true;
      try {
        const response = await fetch('/api/services', { cache: 'no-store' });
        const data = await response.json();

        if (Array.isArray(data) && data.length > 0) {
          const pingPromises = data.map(node => triggerAutoPing(node));
          await Promise.all(pingPromises);
          await fetchNodeData();
        }
      } catch (error) {
      } finally {
        isPolling = false;
      }
    }, POLL_INTERVAL_MS);

    return () => clearInterval(watchdogTimer);
  }, [fetchNodeData, triggerAutoPing]);

  const handleCreateNewNode = async (event: React.FormEvent) => {
    event.preventDefault();
    const loadingToast = toast.loading('Initializing new monitor...', {
      style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }
    });

    try {
      let parsedHeaders = {};
      if (headersInput) {
        parsedHeaders = JSON.parse(headersInput);
      }

      const response = await fetch('/api/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newNodeName,
          url: newNodeUrl,
          headers: parsedHeaders
        }),
      });

      if (response.ok) {
        await fetchNodeData();
        setNewNodeName('');
        setNewNodeUrl('');
        setHeadersInput('');
        setIsAddNodeModalOpen(false);
        toast.success('Node deployed successfully', { id: loadingToast, style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(16,185,129,0.3)' } });
      } else {
        throw new Error('Failed to create');
      }
    } catch (error) {
      toast.error('Failed to register hardware or invalid JSON in headers', { id: loadingToast, style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(244,63,94,0.3)' } });
    }
  };

  const handleUpdateNode = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingNodeId) return;

    const loadingToast = toast.loading('Updating node configuration...', {
      style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }
    });

    try {
      let parsedHeaders = {};
      if (editHeadersInput) {
        parsedHeaders = JSON.parse(editHeadersInput);
      }

      const response = await fetch('/api/services', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingNodeId,
          name: editNodeName,
          url: editNodeUrl,
          headers: parsedHeaders
        }),
      });

      if (response.ok) {
        await fetchNodeData();
        setIsEditModalOpen(false);
        toast.success('Node configuration updated', { id: loadingToast, style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(16,185,129,0.3)' } });
      } else {
        throw new Error('Failed to update');
      }
    } catch (error) {
      toast.error('Failed to update hardware or invalid JSON in headers', { id: loadingToast, style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(244,63,94,0.3)' } });
    }
  };

  const handleSandboxTest = async (event: React.FormEvent) => {
    event.preventDefault();
    const loadingToast = toast.loading('Executing sandbox request...', {
      style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }
    });

    try {
      let parsedHeaders = {};
      if (sandboxHeaders) parsedHeaders = JSON.parse(sandboxHeaders);

      let finalUrl = sandboxUrl;
      if (sandboxQueryParams) {
        const parsedParams = JSON.parse(sandboxQueryParams);
        const urlObj = new URL(finalUrl);
        Object.keys(parsedParams).forEach(key => {
          urlObj.searchParams.append(key, parsedParams[key]);
        });
        finalUrl = urlObj.toString();
      }

      let parsedBody = null;
      if (sandboxBody && ['POST', 'PUT', 'PATCH'].includes(sandboxMethod)) {
        parsedBody = JSON.parse(sandboxBody);
      }

      const requestPayload = {
        url: finalUrl,
        method: sandboxMethod,
        headers: parsedHeaders,
        payload: parsedBody
      };

      const res = await fetch('/api/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload)
      });

      const pingResult = await res.json();

      toast.dismiss(loadingToast);
      setIsSandboxModalOpen(false);

      const requestData = {
        action: sandboxNodeId ? "manual_sandbox_ping" : "sandbox_test_ping",
        method: sandboxMethod,
        target_url: finalUrl,
        headers: parsedHeaders,
        body: parsedBody,
        timestamp: new Date().toISOString()
      };

      const responseData = {
        status: pingResult.isUp ? "ACK" : "ERR",
        latency_ms: pingResult.latency_ms,
        payload: pingResult.data
      };

      const fakeLog: Log = {
        id: Date.now(),
        isUp: pingResult.isUp,
        statusCode: pingResult.statusCode,
        errorMessage: pingResult.errorMessage || null,
        requestData,
        responseData,
        checkedAt: new Date().toISOString()
      };

      let serviceName = 'Sandbox Execution';

      if (sandboxNodeId) {
        const savePayload = {
          serviceId: sandboxNodeId,
          isUp: pingResult.isUp,
          statusCode: pingResult.statusCode,
          errorMessage: pingResult.errorMessage || null,
          requestData,
          responseData
        };

        await fetch('/api/logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(savePayload)
        });

        await fetchNodeData();

        const targetNode = monitoredNodes.find(n => n.id === sandboxNodeId);
        if (targetNode) {
          serviceName = targetNode.name;
        }
      }

      setSelectedLogDetails({ log: fakeLog, serviceName });

    } catch (error: any) {
      toast.error('Invalid JSON format or malformed URL', { id: loadingToast, style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(244,63,94,0.3)' } });
    }
  };

  const handleForceCheck = async () => {
    if (!simulatorTargetNodeId) return;

    const loadingToast = toast.loading('Executing manual health check...', {
      style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }
    });

    try {
      if (simulatorTargetNodeId === 'ALL') {
        const pingPromises = monitoredNodes.map(node => triggerAutoPing(node));
        await Promise.all(pingPromises);
      } else {
        const targetNode = monitoredNodes.find(n => n.id === parseInt(simulatorTargetNodeId));
        if (targetNode) {
          await triggerAutoPing(targetNode);
        }
      }

      await fetchNodeData();
      toast.dismiss(loadingToast);

    } catch (error) {
      toast.error('Failed to execute health check', { id: loadingToast, style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(244,63,94,0.3)' } });
    }
  };

  const confirmDeleteNode = async () => {
    if (!nodeToDelete) return;

    const loadingToast = toast.loading('Deleting node...', {
      style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }
    });

    try {
      const response = await fetch(`/api/services?id=${nodeToDelete.id}`, { method: 'DELETE' });
      if (response.ok) {
        setMonitoredNodes(prev => prev.filter(node => node.id !== nodeToDelete.id));
        toast.success('Node removed from system', { id: loadingToast, style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(16,185,129,0.3)' } });
      } else {
        throw new Error('Failed to delete');
      }
    } catch (error) {
      toast.error('Error purging node', { id: loadingToast, style: { background: '#0a0a0c', color: '#fff', border: '1px solid rgba(244,63,94,0.3)' } });
    } finally {
      setNodeToDelete(null);
    }
  };

  const handleOpenLogDetails = useCallback((log: Log, serviceName: string) => {
    setSelectedLogDetails({ log, serviceName });
  }, []);

  const handleOpenMetrics = useCallback((node: Service) => {
    setMetricsNodeFocus(node);
  }, []);

  const handleRequestDelete = useCallback((node: Service) => {
    setNodeToDelete(node);
  }, []);

  const handleOpenSandboxWithNode = useCallback((node: Service) => {
    setSandboxNodeId(node.id);
    setSandboxUrl(node.url);
    setSandboxMethod('GET');
    setSandboxHeaders(node.headers ? (typeof node.headers === 'string' ? node.headers : JSON.stringify(node.headers, null, 2)) : '');
    setSandboxQueryParams('');
    setSandboxBody('');
    setIsSandboxModalOpen(true);
  }, []);

  const handleOpenEditNode = useCallback((node: Service) => {
    setEditingNodeId(node.id);
    setEditNodeName(node.name);
    setEditNodeUrl(node.url);
    setEditHeadersInput(node.headers ? (typeof node.headers === 'string' ? node.headers : JSON.stringify(node.headers, null, 2)) : '');
    setIsEditModalOpen(true);
  }, []);

  const filteredNodes = useMemo(() => {
    return monitoredNodes
      .filter(node => node.name.toLowerCase().includes(searchQuery.toLowerCase()))
      .sort((a, b) => a.id - b.id);
  }, [monitoredNodes, searchQuery]);

  const globalErrorCount = useMemo(() => {
    return monitoredNodes.flatMap(node => node.logs).filter(log => !log.isUp).length;
  }, [monitoredNodes]);

  const globalRequestCount = useMemo(() => {
    return monitoredNodes.reduce((total, node) => total + node.logs.length, 0);
  }, [monitoredNodes]);

  return (
    <div className={`min-h-screen ${isLightMode ? 'bg-zinc-50 text-zinc-900' : 'bg-[#050505] text-zinc-300'} selection:bg-cyan-500/30 selection:text-white font-sans pb-20 relative transition-colors duration-500`}>
      <Toaster position="bottom-right" reverseOrder={false} />

      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className={`absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:24px_24px] ${isLightMode ? 'opacity-50' : 'opacity-100'}`} />
        <div className="absolute top-0 left-1/4 w-[50%] h-[30%] bg-violet-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-0 right-1/4 w-[40%] h-[40%] bg-cyan-600/10 blur-[150px] rounded-full" />
        <div className={`absolute inset-0 bg-gradient-to-b from-transparent ${isLightMode ? 'via-zinc-50/50 to-zinc-50' : 'via-[#050505]/50 to-[#050505]'}`} />
      </div>

      <div className="relative z-10 max-w-[1400px] mx-auto px-6 py-12">
        <header className="relative z-40 mb-12">
          <div className={`flex flex-col xl:flex-row justify-between items-center gap-6 backdrop-blur-2xl border p-4 pr-6 rounded-[2rem] shadow-2xl transition-colors duration-500 ${isLightMode ? 'bg-white/60 border-zinc-200 shadow-zinc-200/50' : 'bg-zinc-900/60 border-white/5 shadow-black/50'}`}>

            <div className="flex items-center gap-4 pl-4 w-full xl:w-auto shrink-0">
              <div className="p-2.5 bg-gradient-to-br from-violet-500 to-cyan-500 rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.3)]">
                <Cpu size={24} className="text-white" />
              </div>
              <div>
                <h1 className={`text-2xl font-black tracking-tighter ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>
                  FAE <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-cyan-400 font-light italic">TECHNOLOGY</span>
                </h1>
                <p className="text-[10px] font-bold tracking-[0.3em] text-zinc-500 uppercase mt-0.5">Global Telemetry</p>
              </div>
            </div>

            <div className="relative w-full xl:max-w-[320px] group flex-1">
              <Search className={`absolute left-5 top-1/2 -translate-y-1/2 transition-colors z-10 ${isLightMode ? 'text-zinc-400 group-focus-within:text-cyan-500' : 'text-zinc-400 group-focus-within:text-cyan-400'}`} size={18} />
              <input
                type="text"
                placeholder="Search node identifier..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full backdrop-blur-xl py-3.5 pl-14 pr-6 rounded-2xl text-sm font-medium outline-none focus:ring-4 transition-all duration-300 relative ${isLightMode ? 'bg-zinc-100/50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:border-cyan-500/50 focus:bg-white focus:ring-cyan-500/15' : 'bg-black/40 border-white/10 text-white placeholder:text-zinc-500 focus:border-cyan-500/50 focus:bg-black/60 focus:ring-cyan-500/15 focus:shadow-[0_0_30px_rgba(6,182,212,0.15)]'}`}
              />
            </div>

            <div className="flex flex-wrap xl:flex-nowrap items-center justify-end gap-3 w-full xl:w-auto shrink-0">

              <div className={`flex items-center border rounded-2xl p-1.5 shadow-inner transition-colors ${isLightMode ? 'bg-zinc-100 border-zinc-200' : 'bg-black/40 border-white/10'}`}>
                <select
                  value={simulatorTargetNodeId}
                  onChange={(e) => setSimulatorTargetNodeId(e.target.value)}
                  className={`bg-transparent text-xs font-bold pl-3 pr-2 py-2 outline-none cursor-pointer w-[130px] truncate border-r ${isLightMode ? 'text-zinc-700 border-zinc-300' : 'text-zinc-300 border-white/10'}`}
                >
                  <option value="ALL" className={isLightMode ? 'bg-white' : 'bg-zinc-900'}>ALL NODES</option>
                  <option value="" disabled className={isLightMode ? 'bg-white' : 'bg-zinc-900'}>---</option>
                  {monitoredNodes.map(node => <option key={node.id} value={node.id} className={isLightMode ? 'bg-white' : 'bg-zinc-900'}>{node.name}</option>)}
                </select>
                <div className="flex items-center px-2">
                  <button
                    onClick={handleForceCheck}
                    className="px-4 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-500 transition-all active:scale-95 flex items-center gap-2 border border-cyan-500/20 whitespace-nowrap"
                    title="Force immediate health check"
                  >
                    <Activity size={14} /> <span className="text-[11px] font-black tracking-wider uppercase">Force Ping</span>
                  </button>
                </div>
              </div>

              <button
                onClick={() => setIsLightMode(!isLightMode)}
                className={`p-3.5 rounded-2xl transition-all flex items-center justify-center shrink-0 ${isLightMode ? 'bg-zinc-200 text-zinc-600 hover:bg-zinc-300' : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'}`}
              >
                {isLightMode ? <Moon size={18} /> : <Sun size={18} />}
              </button>

              <button
                onClick={() => {
                  setSandboxNodeId(null);
                  setSandboxUrl('');
                  setSandboxMethod('GET');
                  setSandboxHeaders('');
                  setSandboxQueryParams('');
                  setSandboxBody('');
                  setIsSandboxModalOpen(true);
                }}
                className={`flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl text-xs font-black tracking-widest transition-all active:scale-95 whitespace-nowrap ${isLightMode ? 'bg-violet-100 text-violet-700 hover:bg-violet-200' : 'bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 hover:text-violet-300'}`}
              >
                <FlaskConical size={18} /> SANDBOX
              </button>

              <button
                onClick={() => {
                  setNewNodeName('');
                  setNewNodeUrl('');
                  setHeadersInput('');
                  setIsAddNodeModalOpen(true);
                }}
                className={`flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl text-xs font-black tracking-widest transition-all active:scale-95 whitespace-nowrap ${isLightMode ? 'bg-zinc-900 text-white hover:bg-zinc-800 shadow-[0_0_20px_rgba(0,0,0,0.1)]' : 'bg-white text-black hover:bg-zinc-200 shadow-[0_0_20px_rgba(255,255,255,0.15)]'}`}
              >
                <Plus size={18} /> DEPLOY
              </button>
            </div>
          </div>
        </header>

        <div className="flex flex-wrap gap-4 mb-8 w-full">
          <div className={`group flex-1 min-w-[240px] backdrop-blur-xl border rounded-[2rem] px-6 py-5 flex items-center gap-5 transition-all duration-300 hover:shadow-[0_0_40px_rgba(139,92,246,0.15)] ${isLightMode ? 'bg-white border-violet-500/20 hover:border-violet-500/40 shadow-sm' : 'bg-zinc-800/40 border-violet-500/30 hover:bg-zinc-800/60 hover:border-violet-500/50'}`}>
            <div className="w-3 h-3 rounded-full bg-violet-500 animate-pulse shadow-[0_0_15px_rgba(139,92,246,0.8)]" />
            <div>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Active Nodes</p>
              <p className={`text-3xl font-black leading-none mt-1 ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>{monitoredNodes.length}</p>
            </div>
          </div>

          <div className={`group flex-1 min-w-[240px] backdrop-blur-xl border rounded-[2rem] px-6 py-5 flex items-center gap-5 transition-all duration-300 hover:shadow-[0_0_40px_rgba(244,63,94,0.15)] ${isLightMode ? 'bg-white border-rose-500/20 hover:border-rose-500/40 shadow-sm' : 'bg-zinc-800/40 border-rose-500/30 hover:bg-zinc-800/60 hover:border-rose-500/50'}`}>
            <div className="w-3 h-3 rounded-full bg-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.8)]" />
            <div>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Total Failures</p>
              <p className={`text-3xl font-black leading-none mt-1 ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>{globalErrorCount}</p>
            </div>
          </div>

          <div className={`group flex-1 min-w-[240px] backdrop-blur-xl border rounded-[2rem] px-6 py-5 flex items-center gap-5 transition-all duration-300 hover:shadow-[0_0_40px_rgba(6,182,212,0.15)] ${isLightMode ? 'bg-white border-cyan-500/20 hover:border-cyan-500/40 shadow-sm' : 'bg-zinc-800/40 border-cyan-500/30 hover:bg-zinc-800/60 hover:border-cyan-500/50'}`}>
            <div className="w-3 h-3 rounded-full bg-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.8)]" />
            <div>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Processed Telemetry</p>
              <p className={`text-3xl font-black leading-none mt-1 ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>{globalRequestCount}</p>
            </div>
          </div>
        </div>

        <main>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AnimatePresence mode="popLayout">
              {filteredNodes.map((node) => (
                <NodeCard
                  key={node.id}
                  node={node}
                  isLightMode={isLightMode}
                  onDelete={handleRequestDelete}
                  onLogClick={handleOpenLogDetails}
                  onMetricsClick={handleOpenMetrics}
                  onSandboxClick={handleOpenSandboxWithNode}
                  onEditClick={handleOpenEditNode}
                />
              ))}
            </AnimatePresence>

            {filteredNodes.length === 0 && (
              <div className={`col-span-full flex flex-col items-center justify-center py-32 border border-dashed rounded-[2rem] backdrop-blur-sm ${isLightMode ? 'bg-white border-zinc-200' : 'bg-white/[0.01] border-white/5'}`}>
                <div className={`p-6 rounded-full mb-6 ${isLightMode ? 'bg-zinc-100' : 'bg-white/[0.02]'}`}>
                  <Server size={48} className="text-zinc-500" />
                </div>
                <h3 className={`text-xl font-bold mb-2 ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>No Active Hardware Nodes</h3>
                <p className="text-sm text-zinc-500 mb-6">Deploy a new monitor to start tracking telemetry.</p>
                <button
                  onClick={() => {
                    setNewNodeName('');
                    setNewNodeUrl('');
                    setHeadersInput('');
                    setIsAddNodeModalOpen(true);
                  }}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all ${isLightMode ? 'bg-zinc-900 text-white hover:bg-zinc-800' : 'bg-white/10 text-white hover:bg-white/15'}`}
                >
                  Deploy First Node
                </button>
              </div>
            )}
          </div>
        </main>
      </div>

      <AnimatePresence>
        {isSandboxModalOpen && (
          <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4">
            <motion.div
              key="sandbox-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSandboxModalOpen(false)}
              className={`absolute inset-0 backdrop-blur-xl ${isLightMode ? 'bg-white/80' : 'bg-black/80'}`}
            />
            <motion.div key="sandbox-modal" initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className={`relative w-full max-w-lg border p-8 rounded-[2.5rem] shadow-2xl ${isLightMode ? 'bg-white border-zinc-200' : 'bg-[#0a0a0c] border-white/10'}`}>
              <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-violet-500 to-transparent opacity-50" />
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className={`text-2xl font-black flex items-center gap-2 ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>
                    <FlaskConical size={24} className="text-violet-500" /> API Sandbox
                  </h3>
                  <p className="text-xs text-zinc-500 font-medium mt-1">
                    {sandboxNodeId ? 'Executing direct test on active node.' : 'Execute one-off isolated requests.'}
                  </p>
                </div>
                <button
                  onClick={() => setIsSandboxModalOpen(false)}
                  className={`p-3 rounded-full transition-colors ${isLightMode ? 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900' : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'}`}
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleSandboxTest} className="space-y-4">
                <div className="flex gap-3">
                  <div className="w-1/3 space-y-2">
                    <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest pl-1">Method</label>
                    <select
                      value={sandboxMethod}
                      onChange={(e) => setSandboxMethod(e.target.value)}
                      className={`w-full border p-4 rounded-2xl text-sm font-bold focus:border-violet-500/50 outline-none transition-all ${isLightMode ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-black/50 border-white/5 text-white'}`}
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                      <option value="DELETE">DELETE</option>
                    </select>
                  </div>
                  <div className="w-2/3 space-y-2">
                    <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest pl-1">Target URL</label>
                    <input type="url" placeholder="https://..." value={sandboxUrl} onChange={(e) => setSandboxUrl(e.target.value)} required className={`w-full border p-4 rounded-2xl text-sm font-mono focus:border-violet-500/50 outline-none transition-all ${isLightMode ? 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-500' : 'bg-black/50 border-white/5 text-white placeholder:text-zinc-500'}`} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest pl-1">Params (JSON)</label>
                    <textarea
                      className={`w-full p-4 rounded-2xl text-sm font-mono focus:border-violet-500/50 outline-none transition-all border ${isLightMode ? 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-500' : 'bg-black/50 border-white/5 text-white placeholder:text-zinc-500'}`}
                      placeholder='{"q": "sevilla"}'
                      value={sandboxQueryParams}
                      onChange={(e) => setSandboxQueryParams(e.target.value)}
                      rows={2}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest pl-1">Headers (JSON)</label>
                    <textarea
                      className={`w-full p-4 rounded-2xl text-sm font-mono focus:border-violet-500/50 outline-none transition-all border ${isLightMode ? 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-500' : 'bg-black/50 border-white/5 text-white placeholder:text-zinc-500'}`}
                      placeholder='{"Token": "123"}'
                      value={sandboxHeaders}
                      onChange={(e) => setSandboxHeaders(e.target.value)}
                      rows={2}
                    />
                  </div>
                </div>

                {['POST', 'PUT', 'PATCH'].includes(sandboxMethod) && (
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest pl-1">Payload Body (JSON)</label>
                    <textarea
                      className={`w-full p-4 rounded-2xl text-sm font-mono focus:border-violet-500/50 outline-none transition-all border ${isLightMode ? 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-500' : 'bg-black/50 border-white/5 text-white placeholder:text-zinc-500'}`}
                      placeholder='{"email": "user@example.com", "name": "John"}'
                      value={sandboxBody}
                      onChange={(e) => setSandboxBody(e.target.value)}
                      rows={4}
                    />
                  </div>
                )}
                <button type="submit" className={`w-full text-xs font-black p-4 rounded-2xl transition-all shadow-md active:scale-[0.98] uppercase tracking-widest mt-6 bg-violet-500 hover:bg-violet-600 text-white shadow-[0_0_20px_rgba(139,92,246,0.2)]`}>
                  {sandboxNodeId ? 'Execute & Save to History' : 'Execute Test Ping'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isAddNodeModalOpen && (
          <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4">
            <motion.div
              key="backdrop-add"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsAddNodeModalOpen(false);
                setNewNodeName('');
                setNewNodeUrl('');
                setHeadersInput('');
              }}
              className={`absolute inset-0 backdrop-blur-xl ${isLightMode ? 'bg-white/80' : 'bg-black/80'}`}
            />
            <motion.div key="modal-add" initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className={`relative w-full max-w-md border p-8 rounded-[2.5rem] shadow-2xl ${isLightMode ? 'bg-white border-zinc-200' : 'bg-[#0a0a0c] border-white/10'}`}>
              <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-50" />
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className={`text-2xl font-black ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>Deploy Node</h3>
                  <p className="text-xs text-zinc-500 font-medium mt-1">Register new hardware endpoint.</p>
                </div>
                <button
                  onClick={() => {
                    setIsAddNodeModalOpen(false);
                    setNewNodeName('');
                    setNewNodeUrl('');
                    setHeadersInput('');
                  }}
                  className={`p-3 rounded-full transition-colors ${isLightMode ? 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900' : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'}`}
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleCreateNewNode} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest pl-1">Hardware Label</label>
                  <input type="text" placeholder="e.g. PLC-Alpha-Sector-7" value={newNodeName} onChange={(e) => setNewNodeName(e.target.value)} required className={`w-full border p-4 rounded-2xl text-sm focus:border-cyan-500/50 outline-none transition-all ${isLightMode ? 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-500' : 'bg-black/50 border-white/5 text-white placeholder:text-zinc-500'}`} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest pl-1">Endpoint URL</label>
                  <input type="url" placeholder="https://api.internal.net/v1/..." value={newNodeUrl} onChange={(e) => setNewNodeUrl(e.target.value)} required className={`w-full border p-4 rounded-2xl text-sm font-mono focus:border-cyan-500/50 outline-none transition-all ${isLightMode ? 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-500' : 'bg-black/50 border-white/5 text-white placeholder:text-zinc-500'}`} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest pl-1">Headers (JSON)</label>
                  <textarea
                    className={`w-full p-4 rounded-2xl text-sm font-mono focus:border-cyan-500/50 outline-none transition-all border ${isLightMode ? 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-500' : 'bg-black/50 border-white/5 text-white placeholder:text-zinc-500'}`}
                    placeholder='{"x-api-key": "your_key"}'
                    value={headersInput}
                    onChange={(e) => setHeadersInput(e.target.value)}
                    rows={3}
                  />
                </div>
                <button type="submit" className={`w-full text-xs font-black p-4 rounded-2xl transition-all shadow-md active:scale-[0.98] uppercase tracking-widest mt-6 ${isLightMode ? 'bg-zinc-900 text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200'}`}>
                  Initialize Monitor
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isEditModalOpen && (
          <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4">
            <motion.div
              key="backdrop-edit"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsEditModalOpen(false);
                setEditingNodeId(null);
                setEditNodeName('');
                setEditNodeUrl('');
                setEditHeadersInput('');
              }}
              className={`absolute inset-0 backdrop-blur-xl ${isLightMode ? 'bg-white/80' : 'bg-black/80'}`}
            />
            <motion.div key="modal-edit" initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className={`relative w-full max-w-md border p-8 rounded-[2.5rem] shadow-2xl ${isLightMode ? 'bg-white border-zinc-200' : 'bg-[#0a0a0c] border-white/10'}`}>
              <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-50" />
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className={`text-2xl font-black ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>Edit Node</h3>
                  <p className="text-xs text-zinc-500 font-medium mt-1">Update hardware endpoint configuration.</p>
                </div>
                <button
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingNodeId(null);
                    setEditNodeName('');
                    setEditNodeUrl('');
                    setEditHeadersInput('');
                  }}
                  className={`p-3 rounded-full transition-colors ${isLightMode ? 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900' : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'}`}
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleUpdateNode} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest pl-1">Hardware Label</label>
                  <input type="text" value={editNodeName} onChange={(e) => setEditNodeName(e.target.value)} required className={`w-full border p-4 rounded-2xl text-sm focus:border-cyan-500/50 outline-none transition-all ${isLightMode ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-black/50 border-white/5 text-white'}`} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest pl-1">Endpoint URL</label>
                  <input type="url" value={editNodeUrl} onChange={(e) => setEditNodeUrl(e.target.value)} required className={`w-full border p-4 rounded-2xl text-sm font-mono focus:border-cyan-500/50 outline-none transition-all ${isLightMode ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-black/50 border-white/5 text-white'}`} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest pl-1">Headers (JSON)</label>
                  <textarea
                    className={`w-full p-4 rounded-2xl text-sm font-mono focus:border-cyan-500/50 outline-none transition-all border ${isLightMode ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-black/50 border-white/5 text-white'}`}
                    value={editHeadersInput}
                    onChange={(e) => setEditHeadersInput(e.target.value)}
                    rows={3}
                  />
                </div>
                <button type="submit" className={`w-full text-xs font-black p-4 rounded-2xl transition-all shadow-md active:scale-[0.98] uppercase tracking-widest mt-6 ${isLightMode ? 'bg-zinc-900 text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200'}`}>
                  Save Changes
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {nodeToDelete && (
          <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4">
            <motion.div key="delete-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setNodeToDelete(null)} className={`absolute inset-0 backdrop-blur-xl ${isLightMode ? 'bg-white/80' : 'bg-black/80'}`} />
            <motion.div key="delete-modal" initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className={`relative w-full max-w-sm border p-8 rounded-[2.5rem] shadow-2xl ${isLightMode ? 'bg-white border-rose-500/20' : 'bg-[#0a0a0c] border-rose-500/20'}`}>
              <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-rose-500 to-transparent opacity-50" />
              <div className="flex flex-col items-center text-center mb-8 mt-2">
                <div className="p-4 bg-rose-500/10 rounded-full mb-4">
                  <AlertTriangle size={32} className="text-rose-500" />
                </div>
                <h3 className={`text-xl font-black ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>Delete Node?</h3>
                <p className="text-sm text-zinc-500 mt-2">
                  This will permanently delete <span className={`font-bold ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>{nodeToDelete.name}</span> and erase all its historical telemetry data.
                </p>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setNodeToDelete(null)} className={`flex-1 text-xs font-bold p-4 rounded-2xl transition-all ${isLightMode ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700' : 'bg-white/5 hover:bg-white/10 text-white'}`}>
                  Cancel
                </button>
                <button onClick={confirmDeleteNode} className="flex-1 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold p-4 rounded-2xl transition-all shadow-[0_0_20px_rgba(244,63,94,0.2)]">
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedLogDetails && (
          <LogDetailsPanel log={selectedLogDetails.log} serviceName={selectedLogDetails.serviceName} isLightMode={isLightMode} onClose={() => setSelectedLogDetails(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {metricsNodeFocus && (
          <MetricsModal node={metricsNodeFocus} isLightMode={isLightMode} onClose={() => setMetricsNodeFocus(null)} onLogClick={(log) => setSelectedLogDetails({ log, serviceName: metricsNodeFocus.name })} />
        )}
      </AnimatePresence>
    </div>
  );
}

const NodeCard = memo(({ node, isLightMode, onDelete, onLogClick, onMetricsClick, onSandboxClick, onEditClick }: { node: Service, isLightMode: boolean, onDelete: (node: Service) => void, onLogClick: (log: Log, serviceName: string) => void, onMetricsClick: (node: Service) => void, onSandboxClick: (node: Service) => void, onEditClick: (node: Service) => void }) => {
  const sortedLogs = useMemo(() => {
    return [...(node.logs || [])]
      .filter(l => l.checkedAt && !isNaN(new Date(l.checkedAt).getTime()))
      .sort((a, b) => new Date(a.checkedAt).getTime() - new Date(b.checkedAt).getTime());
  }, [node.logs]);

  const recentLogs = sortedLogs.slice(-60);
  const upCount = sortedLogs.filter(l => l.isUp).length;
  const uptimePercentage = sortedLogs.length > 0 ? ((upCount / sortedLogs.length) * 100).toFixed(2) : '0.00';

  const isUp = node.isUp;

  return (
    <motion.div
      layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
      className={`group relative flex flex-col backdrop-blur-xl border rounded-[2rem] p-6 transition-all duration-300
        ${isLightMode
          ? (isUp ? 'bg-white border-emerald-500/20 hover:border-emerald-500/40 shadow-sm hover:shadow-md' : 'bg-white border-rose-500/30 hover:border-rose-500/50 shadow-sm hover:shadow-md')
          : (isUp ? 'bg-zinc-800/40 border-emerald-500/30 hover:bg-zinc-800/60 hover:border-emerald-500/50 hover:shadow-[0_0_40px_rgba(16,185,129,0.1)]' : 'bg-zinc-800/40 border-rose-500/40 hover:bg-zinc-800/60 hover:border-rose-500/60 hover:shadow-[0_0_40px_rgba(244,63,94,0.2)]')
        }
      `}
    >
      <div className="flex justify-between items-start mb-6 gap-4">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <div className={`relative shrink-0 p-3.5 rounded-2xl border ${isUp ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/30'}`}>
            {isUp ? <CheckCircle2 size={22} strokeWidth={2.5} /> : <XCircle size={22} strokeWidth={2.5} />}
            <div className={`absolute inset-0 rounded-2xl blur-md -z-10 ${isUp ? 'bg-emerald-500/20' : 'bg-rose-500/30'}`} />
          </div>
          <div className="flex-1 min-w-0 cursor-pointer" onClick={() => onMetricsClick(node)}>
            <h4 className={`font-bold text-lg truncate tracking-tight hover:text-cyan-500 transition-colors ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>{node.name}</h4>
            <div className="flex items-center gap-2 mt-1">
              <span className={`shrink-0 w-1.5 h-1.5 rounded-full ${isUp ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)] animate-pulse'}`} />
              <p className="text-[11px] font-mono text-zinc-500 truncate">{node.url}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
          <button onClick={(e) => { e.stopPropagation(); onEditClick(node); }} className={`p-2.5 rounded-xl transition-all border border-transparent ${isLightMode ? 'text-zinc-400 hover:text-cyan-500 hover:bg-cyan-50 hover:border-cyan-200' : 'text-zinc-400 hover:text-cyan-500 hover:bg-cyan-500/10 hover:border-cyan-500/20'}`} title="Edit Node">
            <Pencil size={18} />
          </button>
          <button onClick={(e) => { e.stopPropagation(); onSandboxClick(node); }} className={`p-2.5 rounded-xl transition-all border border-transparent ${isLightMode ? 'text-zinc-400 hover:text-violet-500 hover:bg-violet-50 hover:border-violet-200' : 'text-zinc-400 hover:text-violet-500 hover:bg-violet-500/10 hover:border-violet-500/20'}`} title="Test in Sandbox">
            <FlaskConical size={18} />
          </button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(node); }} className={`p-2.5 rounded-xl transition-all border border-transparent ${isLightMode ? 'text-zinc-400 hover:text-rose-500 hover:bg-rose-50 hover:border-rose-200' : 'text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 hover:border-rose-500/20'}`} title="Delete Node">
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <div className="flex justify-between items-end mb-4 px-1" onClick={() => onMetricsClick(node)}>
        <div className="cursor-pointer">
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Global Uptime</p>
          <div className="flex items-baseline gap-1">
            <span className={`text-3xl font-black ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>{uptimePercentage}</span>
            <Percent size={14} className="text-zinc-500" />
          </div>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Status</p>
          <span className={`text-xs font-black uppercase tracking-widest ${isUp ? 'text-emerald-500' : 'text-rose-500'}`}>
            {isUp ? 'Operational' : 'Failing'}
          </span>
        </div>
      </div>

      <div className="mt-auto">
        <div className="flex justify-between items-end mb-2 px-1">
          <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.2em]">Live Trace ({recentLogs.length} Events)</span>
        </div>

        <div className={`flex items-end gap-[2px] h-12 w-full p-1.5 rounded-xl border relative isolation-auto ${isLightMode ? 'bg-zinc-50 border-zinc-200' : 'bg-black/40 border-white/5'}`}>
          {recentLogs.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-[10px] font-mono text-zinc-500">No telemetry yet</div>
          ) : (
            recentLogs.map((log) => {
              const isAutoPing = log.requestData?.action === "system_health_ping" || log.requestData?.action === "real_health_ping";

              const baseColor = log.isUp
                ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]"
                : "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]";

              const shapeClass = isAutoPing
                ? "h-[35%] w-full rounded-[2px] opacity-40 group-hover/log:opacity-100 group-hover/log:h-[50%]"
                : "h-[85%] w-full rounded-t-[2px] rounded-b-[1px] opacity-100 border-t border-white/40 group-hover/log:h-full";

              const statusLabelColor = log.isUp ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500';
              const statusLabelText = isAutoPing ? (log.isUp ? 'AUTO OK' : 'AUTO ERR') : (log.statusCode || 'ERR');

              const tooltipIcon = isAutoPing
                ? (log.isUp ? <ShieldCheck size={12} className="text-emerald-500" /> : <ShieldAlert size={12} className="text-rose-500" />)
                : (log.isUp ? <Activity size={12} className="text-emerald-500" /> : <AlertCircle size={12} className="text-rose-500" />);

              return (
                <div
                  key={log.id}
                  onClick={(e) => { e.stopPropagation(); onLogClick(log, node.name); }}
                  className="relative group/log flex-1 h-full min-w-[3px] cursor-pointer z-0 hover:z-50 flex items-end"
                >
                  <div className={`transition-all duration-200 ${shapeClass} ${baseColor}`} />

                  <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/log:flex flex-col items-center pointer-events-none animate-in fade-in zoom-in-95 duration-150 w-max z-[100]">
                    <div className={`p-3 rounded-xl shadow-2xl min-w-[130px] backdrop-blur-xl border ${isLightMode ? 'bg-white/95 border-zinc-200 text-zinc-900 shadow-zinc-300/50' : 'bg-[#0a0a0c]/95 border-white/10 text-white shadow-black/80'}`}>
                      <div className={`flex items-center justify-between gap-4 mb-2 pb-2 border-b ${isLightMode ? 'border-zinc-200' : 'border-white/5'}`}>
                        <span className={`font-mono text-xs font-black px-2 py-0.5 rounded-md ${statusLabelColor}`}>
                          {statusLabelText}
                        </span>
                        <span className="text-zinc-500 font-mono text-[10px]">
                          {new Date(log.checkedAt).toLocaleTimeString('en-US', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-zinc-500 text-[10px] font-bold tracking-tight">
                        {tooltipIcon}
                        {isAutoPing ? 'Watchdog Ping' : 'Inspect Payload'}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </motion.div>
  );
}, (prevProps, nextProps) => {
  return JSON.stringify(prevProps.node) === JSON.stringify(nextProps.node) && prevProps.isLightMode === nextProps.isLightMode;
});

NodeCard.displayName = 'NodeCard';

function MetricsModal({ node, isLightMode, onClose, onLogClick }: { node: Service, isLightMode: boolean, onClose: () => void, onLogClick: (log: Log, serviceName: string) => void }) {
  const [logSearchQuery, setLogSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SUCCESS' | 'ERROR'>('ALL');

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const sortedLogs = useMemo(() => {
    return [...(node.logs || [])]
      .filter(l => l.checkedAt && !isNaN(new Date(l.checkedAt).getTime()))
      .sort((a, b) => new Date(a.checkedAt).getTime() - new Date(b.checkedAt).getTime());
  }, [node.logs]);

  const filteredLogs = useMemo(() => {
    let baseLogs = sortedLogs;

    if (statusFilter === 'SUCCESS') {
      baseLogs = baseLogs.filter(log => log.isUp);
    } else if (statusFilter === 'ERROR') {
      baseLogs = baseLogs.filter(log => !log.isUp);
    }

    if (!logSearchQuery.trim()) return baseLogs;

    const query = logSearchQuery.toLowerCase();
    return baseLogs.filter(log => {
      const statusCodeStr = log.statusCode?.toString() || '';
      const errorStr = log.errorMessage?.toLowerCase() || '';
      const timeStr = new Date(log.checkedAt).toLocaleTimeString('en-US', { timeZone: 'UTC' }).toLowerCase();

      return statusCodeStr.includes(query) || errorStr.includes(query) || timeStr.includes(query);
    });
  }, [sortedLogs, logSearchQuery, statusFilter]);

  const logsByTimeBlock = useMemo(() => {
    const groups: Record<string, Log[]> = {};
    filteredLogs.forEach(log => {
      const date = new Date(log.checkedAt);
      const monthDay = date.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });
      const hour = date.getUTCHours().toString().padStart(2, '0');
      const label = `${monthDay} · ${hour}:00`;

      if (!groups[label]) groups[label] = [];
      groups[label].push(log);
    });
    return groups;
  }, [filteredLogs]);

  const totalChecks = sortedLogs.length;
  const successfulChecks = sortedLogs.filter(l => l.isUp).length;
  const failedChecks = totalChecks - successfulChecks;
  const uptimePercentage = totalChecks > 0 ? ((successfulChecks / totalChecks) * 100).toFixed(2) : '0.00';

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4">
      <motion.div key="metrics-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className={`absolute inset-0 backdrop-blur-xl cursor-pointer ${isLightMode ? 'bg-white/80' : 'bg-black/90'}`} />
      <motion.div key="metrics-modal" initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }} className={`relative w-full max-w-5xl max-h-[90vh] flex flex-col border shadow-2xl rounded-[2.5rem] overflow-hidden ${isLightMode ? 'bg-white border-zinc-200' : 'bg-[#0a0a0c] border-white/10'}`}>
        <div className={`p-8 border-b flex items-center justify-between shrink-0 ${isLightMode ? 'bg-zinc-50 border-zinc-200' : 'bg-white/[0.01] border-white/5'}`}>
          <div>
            <p className="text-[10px] font-bold text-cyan-500 uppercase tracking-[0.2em] mb-1">Hardware Metrics</p>
            <h2 className={`text-3xl font-black tracking-tight ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>{node.name}</h2>
          </div>
          <button onClick={onClose} className={`p-3 rounded-full transition-colors ${isLightMode ? 'bg-zinc-200 text-zinc-500 hover:bg-zinc-300 hover:text-zinc-900' : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'}`}>
            <X size={24} />
          </button>
        </div>

        <div className="overflow-y-auto p-8 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <div
              onClick={() => setStatusFilter('ALL')}
              className={`rounded-3xl p-6 cursor-pointer transition-all duration-300
                ${isLightMode
                  ? (statusFilter === 'ALL' ? 'bg-zinc-100 border-2 border-zinc-300 shadow-sm' : 'bg-zinc-50 border border-zinc-200 hover:bg-zinc-100')
                  : (statusFilter === 'ALL' ? 'bg-zinc-800/60 border-2 border-white/20 shadow-[0_0_20px_rgba(255,255,255,0.05)]' : 'bg-zinc-800/40 border border-white/5 hover:bg-zinc-800/60')
                }
              `}
            >
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Historical Uptime</p>
              <div className="flex items-baseline gap-1">
                <span className={`text-4xl font-black ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>{uptimePercentage}</span>
                <Percent size={18} className="text-zinc-500" />
              </div>
            </div>

            <div
              onClick={() => setStatusFilter(prev => prev === 'SUCCESS' ? 'ALL' : 'SUCCESS')}
              className={`rounded-3xl p-6 cursor-pointer transition-all duration-300
                ${isLightMode
                  ? (statusFilter === 'SUCCESS' ? 'bg-emerald-50 border-2 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.1)]' : 'bg-zinc-50 border border-emerald-500/20 hover:bg-emerald-50/50')
                  : (statusFilter === 'SUCCESS' ? 'bg-zinc-800/60 border-2 border-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.15)]' : 'bg-zinc-800/40 border border-emerald-500/10 hover:bg-zinc-800/60')
                }
              `}
            >
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Successful Pings</p>
              <span className="text-4xl font-black text-emerald-500">{successfulChecks}</span>
            </div>

            <div
              onClick={() => setStatusFilter(prev => prev === 'ERROR' ? 'ALL' : 'ERROR')}
              className={`rounded-3xl p-6 cursor-pointer transition-all duration-300
                ${isLightMode
                  ? (statusFilter === 'ERROR' ? 'bg-rose-50 border-2 border-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.1)]' : 'bg-zinc-50 border border-rose-500/20 hover:bg-rose-50/50')
                  : (statusFilter === 'ERROR' ? 'bg-zinc-800/60 border-2 border-rose-500/50 shadow-[0_0_20px_rgba(244,63,94,0.15)]' : 'bg-zinc-800/40 border border-rose-500/10 hover:bg-zinc-800/60')
                }
              `}
            >
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Total Failures</p>
              <span className="text-4xl font-black text-rose-500">{failedChecks}</span>
            </div>
          </div>

          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                Timeline Breakdown
                {statusFilter !== 'ALL' && (
                  <span className={`ml-2 px-2 py-0.5 rounded-full text-[8px] ${statusFilter === 'SUCCESS' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-rose-500/20 text-rose-500'}`}>
                    FILTER ACTIVE
                  </span>
                )}
              </p>

              <div className="relative w-full sm:w-[280px] group">
                <Search className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors z-10 ${isLightMode ? 'text-zinc-400 group-focus-within:text-cyan-500' : 'text-zinc-500 group-focus-within:text-cyan-400'}`} size={14} />
                <input
                  type="text"
                  placeholder="Filter by code (e.g. 503) or time..."
                  value={logSearchQuery}
                  onChange={(e) => setLogSearchQuery(e.target.value)}
                  className={`w-full py-2.5 pl-10 pr-4 rounded-xl text-xs font-medium outline-none focus:ring-2 transition-all duration-300 border ${isLightMode ? 'bg-white border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:border-cyan-500/50 focus:ring-cyan-500/15' : 'bg-zinc-900/50 border-white/10 text-white placeholder:text-zinc-600 focus:border-cyan-500/50 focus:bg-zinc-800/70 focus:ring-cyan-500/15'}`}
                />
              </div>
            </div>

            <div className="space-y-6">
              {Object.keys(logsByTimeBlock).length === 0 ? (
                <div className={`text-sm font-mono py-12 w-full text-center border border-dashed rounded-3xl ${isLightMode ? 'text-zinc-500 border-zinc-300 bg-zinc-50' : 'text-zinc-600 border-white/5'}`}>
                  {logSearchQuery || statusFilter !== 'ALL' ? 'No telemetry events match your active filters.' : 'No telemetry data available yet.'}
                </div>
              ) : (
                Object.entries(logsByTimeBlock).reverse().map(([timeLabel, logs]) => (
                  <div key={timeLabel} className={`border rounded-2xl p-6 transition-all duration-300 ${isLightMode ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900/50 border-white/5'}`}>
                    <div className={`flex justify-between items-center mb-4 border-b pb-3 ${isLightMode ? 'border-zinc-200' : 'border-white/5'}`}>
                      <span className={`text-xs font-mono font-bold ${isLightMode ? 'text-zinc-700' : 'text-zinc-300'}`}>{timeLabel}</span>
                      <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">{logs.length} Events</span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {logs.map((log) => (
                        <div
                          key={log.id}
                          onClick={() => { onClose(); onLogClick(log, node.name); }}
                          className={`w-3 h-8 rounded-[3px] cursor-pointer hover:scale-125 transition-all duration-200 z-0 hover:z-10 ${log.isUp ? 'bg-emerald-500/80 hover:bg-emerald-500' : 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.6)] hover:bg-rose-400'}`}
                          title={`${new Date(log.checkedAt).toLocaleTimeString('en-US', { timeZone: 'UTC' })} - Status: ${log.statusCode}`}
                        />
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function LogDetailsPanel({ log, serviceName, isLightMode, onClose }: { log: Log, serviceName: string, isLightMode: boolean, onClose: () => void }) {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const isAutoPing = log.requestData?.action === "system_health_ping" || log.requestData?.action === "real_health_ping";

  const autoPingColorClass = log.isUp ? 'text-emerald-500' : 'text-rose-500';
  const autoPingBgClass = log.isUp ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-rose-500/10 border-rose-500/30';
  const autoPingShadowClass = log.isUp ? 'shadow-[0_0_20px_rgba(16,185,129,0.1)]' : 'shadow-[0_0_20px_rgba(244,63,94,0.1)]';

  const payloadData = log.responseData?.payload;

  return (
    <div className="fixed inset-0 z-[9999] flex justify-end">
      <motion.div key="panel-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className={`absolute inset-0 backdrop-blur-md cursor-pointer ${isLightMode ? 'bg-white/60' : 'bg-black/60'}`} />
      <motion.div key="panel-content" initial={{ x: '100%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: '100%', opacity: 0 }} transition={{ type: 'spring', damping: 25, stiffness: 200 }} className={`relative h-full w-full max-w-xl border-l shadow-2xl flex flex-col ${isLightMode ? 'bg-white border-zinc-200 shadow-zinc-400' : 'bg-[#0a0a0c] border-white/10 shadow-black'}`}>

        <div className={`p-8 border-b flex items-center justify-between shrink-0 ${isLightMode ? 'bg-zinc-50 border-zinc-200' : 'bg-white/[0.01] border-white/5'}`}>
          <div>
            <p className="text-[10px] font-bold text-cyan-500 uppercase tracking-[0.2em] mb-2">Payload Inspector</p>
            <h2 className={`text-xl font-black flex items-center gap-3 ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>
              {serviceName}
            </h2>
          </div>
          <button onClick={onClose} className={`p-3 rounded-full transition-colors ${isLightMode ? 'bg-zinc-200 text-zinc-500 hover:bg-zinc-300 hover:text-zinc-900' : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'}`}>
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">

          <div className={`flex items-center justify-between border p-5 rounded-2xl ${isLightMode ? 'bg-zinc-50 border-zinc-200' : 'bg-white/[0.02] border-white/5'}`}>
            <div>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Timestamp (UTC)</p>
              <p className={`font-mono text-sm ${isLightMode ? 'text-zinc-700' : 'text-zinc-300'}`}>{new Date(log.checkedAt).toLocaleString('en-US', { timeZone: 'UTC' })}</p>
            </div>
            
            <div className={`px-5 py-2.5 rounded-xl font-black font-mono text-sm border ${log.isUp
                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
              }`}>
              CODE: {log.statusCode || 'N/A'}
            </div>
          </div>

          {!log.isUp && log.errorMessage && (
            <div className={`p-6 border rounded-2xl bg-rose-500/10 border-rose-500/20`}>
              <div className={`flex items-center gap-2 mb-3 text-rose-500`}>
                <AlertCircle size={18} />
                <span className="uppercase font-black text-[11px] tracking-widest">Diagnostic Report</span>
              </div>
              <p className={`font-mono text-sm leading-relaxed ${isLightMode ? 'text-rose-700' : 'text-rose-200'}`}>
                {log.errorMessage}
              </p>
            </div>
          )}

          {payloadData && typeof payloadData === 'object' && (payloadData.hint || payloadData.next_steps || payloadData.message || payloadData.error) && (
            <div className={`p-6 border rounded-2xl ${isLightMode ? 'bg-violet-50/50 border-violet-200' : 'bg-violet-500/5 border-violet-500/20'}`}>
              <div className="flex items-center gap-2 mb-5 text-violet-500">
                <Activity size={18} />
                <span className="uppercase font-black text-[11px] tracking-widest">Smart API Analysis</span>
              </div>

              <div className="space-y-4">
                {(payloadData.error || payloadData.message) && (
                  <div>
                    <p className={`text-xs font-bold mb-1 uppercase tracking-widest ${isLightMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Server Message</p>
                    <p className={`text-sm font-mono ${isLightMode ? 'text-zinc-900' : 'text-white'}`}>{payloadData.message || payloadData.error}</p>
                  </div>
                )}

                {payloadData.hint && (
                  <div className={`p-4 rounded-xl border ${isLightMode ? 'bg-cyan-50 border-cyan-200' : 'bg-cyan-500/10 border-cyan-500/30'}`}>
                    <p className="text-[10px] uppercase tracking-widest font-black text-cyan-600 mb-1">Developer Hint</p>
                    <p className={`text-sm ${isLightMode ? 'text-cyan-800' : 'text-cyan-100'}`}>{payloadData.hint}</p>
                  </div>
                )}

                {payloadData.next_steps && Array.isArray(payloadData.next_steps) && (
                  <div className={`p-4 rounded-xl border ${isLightMode ? 'bg-emerald-50 border-emerald-200' : 'bg-emerald-500/10 border-emerald-500/30'}`}>
                    <p className="text-[10px] uppercase tracking-widest font-black text-emerald-600 mb-3">Next Steps</p>
                    <ul className="space-y-2.5">
                      {payloadData.next_steps.map((step: string, i: number) => (
                        <li key={i} className={`flex items-start gap-3 text-sm ${isLightMode ? 'text-emerald-800' : 'text-emerald-100'}`}>
                          <span className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center text-[10px] shrink-0 font-black mt-0.5">{i + 1}</span>
                          <span className="leading-snug pt-0.5">{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {log.requestData && <JsonView title="Outgoing Payload" data={log.requestData} isUp={log.isUp} isLightMode={isLightMode} />}
          {log.responseData && <JsonView title="Raw Server Response" data={log.responseData} isUp={log.isUp} isLightMode={isLightMode} />}

        </div>
      </motion.div>
    </div>
  );
}

function JsonView({ title, data, isUp, isLightMode }: { title: string, data: any, isUp?: boolean, isLightMode: boolean }) {
  let colorClass = 'text-zinc-500';
  let dotClass = 'bg-zinc-500';

  if (isUp === true) {
    colorClass = 'text-emerald-500';
    dotClass = 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]';
  } else if (isUp === false) {
    colorClass = 'text-rose-500';
    dotClass = 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]';
  }

  return (
    <div className="space-y-3">
      <p className={`font-bold uppercase text-[10px] tracking-[0.2em] flex items-center gap-2 ${colorClass}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} /> {title}
      </p>
      <pre className={`p-6 rounded-2xl overflow-x-auto font-mono text-[13px] border leading-relaxed ${isLightMode ? 'bg-zinc-50 border-zinc-200 text-zinc-800' : 'bg-black/50 border-white/5 text-zinc-300'}`}>
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}