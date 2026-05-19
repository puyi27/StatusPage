'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Globe, Shield, Code } from 'lucide-react';
import toast from 'react-hot-toast';

interface AddServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  isLightMode: boolean;
}

export function AddServiceModal({ isOpen, onClose, onSuccess, isLightMode }: AddServiceModalProps) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [headers, setHeaders] = useState('{}');
  const [rules, setRules] = useState('[]');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    let parsedHeaders;
    let parsedRules;
    
    try {
      parsedHeaders = JSON.parse(headers);
    } catch {
      toast.error('Invalid JSON format in custom headers');
      return;
    }
    
    try {
      parsedRules = JSON.parse(rules);
    } catch {
      toast.error('Invalid JSON format in validation rules');
      return;
    }

    const toastId = toast.loading('Deploying telemetry node...');
    try {
      const res = await fetch('/api/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          url,
          headers: parsedHeaders,
          validationRules: parsedRules,
        }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok) {
        toast.success('Service deployed successfully', { id: toastId });
        onSuccess();
        onClose();
      } else {
        if (data?.error === "Validation Failed" && Array.isArray(data.details)) {
          const detailMsg = data.details.map((d: any) => d.message).join(", ");
          toast.error(`Validation: ${detailMsg}`, { id: toastId, duration: 5000 });
        } else {
          toast.error(data?.error || 'Failed to deploy service node', { id: toastId });
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to connect to cluster', { id: toastId });
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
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
            className={`relative w-full max-w-xl rounded-[2.5rem] border p-8 shadow-2xl ${isLightMode ? 'bg-white border-zinc-200' : 'bg-[#0a0a0c] border-white/5'
              }`}
          >
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-violet-500/10 rounded-xl text-violet-500">
                  <Plus size={20} />
                </div>
                <h3 className="text-xl font-black">Register New API</h3>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 pl-1">Identifier</label>
                <div className="relative">
                  <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={18} />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Payments Gateway"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`w-full pl-12 pr-4 py-4 rounded-2xl border outline-none transition-all ${isLightMode ? 'bg-zinc-50 border-zinc-200 focus:border-violet-500' : 'bg-black/40 border-white/5 focus:border-violet-500/50'
                      }`}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 pl-1">Endpoint URL</label>
                <input
                  type="url"
                  required
                  placeholder="https://api.acme.com/v1/health"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className={`w-full px-4 py-4 rounded-2xl border outline-none transition-all font-mono text-sm ${isLightMode ? 'bg-zinc-50 border-zinc-200 focus:border-violet-500' : 'bg-black/40 border-white/5 focus:border-violet-500/50'
                    }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 pl-1 flex items-center gap-1">
                    <Code size={10} /> Custom Headers (JSON)
                  </label>
                  <textarea
                    value={headers}
                    placeholder='{
                      "Accept": "application/json"
                    }'
                    onChange={(e) => setHeaders(e.target.value)}
                    className={`w-full p-4 rounded-2xl border outline-none transition-all font-mono text-xs h-32 resize-none ${isLightMode ? 'bg-zinc-50 border-zinc-200 focus:border-violet-500' : 'bg-black/40 border-white/5 focus:border-violet-500/50'
                      }`}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 pl-1 flex items-center gap-1">
                    <Shield size={10} /> Validation Rules (JSON)
                  </label>
                  <textarea
                    value={rules}
                    onChange={(e) => setRules(e.target.value)}
                    placeholder='[
                      {
                        "path": "",
                        "type": "json_not_empty"
                      }
                    ]'
                    className={`w-full p-4 rounded-2xl border outline-none transition-all font-mono text-xs h-32 resize-none ${isLightMode ? 'bg-zinc-50 border-zinc-200 focus:border-violet-500' : 'bg-black/40 border-white/5 focus:border-violet-500/50'
                      }`}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-white text-black rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-zinc-200 transition-all active:scale-95 shadow-xl shadow-white/5"
              >
                Initialize Telemetry
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
