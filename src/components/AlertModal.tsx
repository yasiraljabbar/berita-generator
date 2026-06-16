// Author: Habib Ismail Al Qadri
import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

interface AlertModalProps {
  isOpen: boolean;
  title: string;
  message: React.ReactNode;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

export default function AlertModal({
  isOpen,
  title,
  message,
  type = 'info',
  onClose,
}: AlertModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 z-[200] backdrop-blur-sm"
            onClick={onClose}
          />
          <div className="fixed inset-0 z-[210] flex items-center justify-center p-6 pointer-events-none">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-white rounded-[24px] w-full max-w-sm overflow-hidden shadow-2xl pointer-events-auto"
            >
              <div className="p-6 text-center">
                <div className={`mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-4 ${
                  type === 'success' ? 'bg-emerald-50 text-emerald-500' :
                  type === 'error' ? 'bg-red-50 text-red-500' :
                  'bg-blue-50 text-[#0056FF]'
                }`}>
                  {type === 'success' && <CheckCircle2 size={32} strokeWidth={2} />}
                  {type === 'error' && <AlertCircle size={32} strokeWidth={2} />}
                  {type === 'info' && <Info size={32} strokeWidth={2} />}
                </div>
                <h3 className="text-[19px] font-bold text-slate-900 mb-2">{title}</h3>
                <div className="text-[14px] text-slate-500 leading-relaxed mb-6 whitespace-pre-wrap">
                  {message}
                </div>
                <button
                  onClick={onClose}
                  className={`w-full py-3.5 rounded-[16px] font-bold text-white transition-colors shadow-lg ${
                    type === 'success' ? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20' :
                    type === 'error' ? 'bg-red-500 hover:bg-red-600 shadow-red-500/20' :
                    'bg-[#0056FF] hover:bg-blue-700 shadow-blue-500/20'
                  }`}
                >
                  Oke, Mengerti
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
