'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, Trash2, AlertTriangle, ShieldAlert } from 'lucide-react';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  serviceName: string;
  isLightMode: boolean;
}

export function DeleteConfirmModal({ isOpen, onClose, onConfirm, serviceName, isLightMode }: DeleteConfirmModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-6">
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
            className={`relative w-full max-w-md rounded-[2.5rem] border overflow-hidden shadow-2xl ${
              isLightMode ? 'bg-white border-zinc-200' : 'bg-[#0a0a0c] border-rose-500/20'
            }`}
          >
            <div className="p-8 text-center">
              <div className="mx-auto w-20 h-20 bg-rose-500/10 rounded-3xl flex items-center justify-center text-rose-500 mb-6">
                <ShieldAlert size={40} />
              </div>
              
              <h3 className="text-2xl font-black mb-2">Purge Telemetry Node?</h3>
              <p className={`text-sm mb-8 ${isLightMode ? 'text-zinc-500' : 'text-zinc-400'}`}>
                You are about to permanently delete <span className="text-rose-500 font-bold">{serviceName}</span> and all its historical telemetry logs. This action cannot be undone.
              </p>

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={onClose}
                  className={`py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 ${
                    isLightMode ? 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200' : 'bg-white/5 text-zinc-400 hover:bg-white/10'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    onConfirm();
                    onClose();
                  }}
                  className="py-4 bg-rose-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-rose-600 transition-all active:scale-95 shadow-xl shadow-rose-500/20 flex items-center justify-center gap-2"
                >
                  <Trash2 size={16} /> Confirm Purge
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
