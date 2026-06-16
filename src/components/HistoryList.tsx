// Author: Habib Ismail Al Qadri
import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { History as HistoryIcon, Edit3, Share2, Trash2, Clock, Sparkles } from 'lucide-react';
import ConfirmModal from './ConfirmModal';
import AlertModal from './AlertModal';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';

interface NewsItem {
  id: string;
  title: string;
  prompt: string;
  timeago: string;
}

export default function HistoryList({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const { user } = useAuth();
  const [deleteModal, setDeleteModal] = useState<string | null>(null);
  const [historyItems, setHistoryItems] = useState<NewsItem[]>([]);
  const [alertConfig, setAlertConfig] = useState<{isOpen: boolean, title: string, message: string, type: 'info'|'success'|'error'}>({ isOpen: false, title: '', message: '', type: 'info' });
  const [loading, setLoading] = useState(true);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await api.news.list();
      const items: NewsItem[] = [];
      (res.data || []).forEach((item: any) => {
        let promptSnippet = `${item.what || ''} ${item.who || ''} ${item.when || ''}`.trim();
        if (!promptSnippet) promptSnippet = 'Generated news...';
        
        let timeago = 'Baru saja';
        if (item.created_at) {
          const date = new Date(item.created_at);
          timeago = date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
        }
        
        items.push({
          id: String(item.id),
          title: item.title || 'Untitled News',
          prompt: promptSnippet,
          timeago: timeago,
        });
      });
      setHistoryItems(items);
    } catch (e) {
      console.error('Error fetching history:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleDelete = async () => {
    if (!deleteModal) return;
    try {
      await api.news.delete(Number(deleteModal));
      setHistoryItems(items => items.filter(item => item.id !== deleteModal));
      setDeleteModal(null);
    } catch (e) {
      console.error('Error deleting:', e);
    }
  };

  return (
    <>
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col min-h-full bg-slate-50 pb-32"
    >
      <div className="px-6 pt-6 pb-3 bg-white sticky top-0 z-10 border-b border-slate-100 flex items-center justify-between">
        <h1 className="text-[18px] font-bold text-slate-900 tracking-tight">Riwayat Generate</h1>
      </div>

      <div className="px-6 py-6 space-y-4">
        {loading ? (
          <div className="flex justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : historyItems.length === 0 ? (
          <div className="text-center text-slate-500 py-10">
            Belum ada riwayat.
          </div>
        ) : (
          historyItems.map((item) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={item.id}
              className="bg-white p-5 rounded-[20px] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 group"
            >
              <div className="flex justify-between items-start mb-3">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 bg-slate-50 px-2.5 py-1 rounded-md">
                  <Clock size={12} /> {item.timeago}
                </span>
                <button 
                  onClick={() => setDeleteModal(item.id)}
                  className="text-slate-400 hover:text-red-500 transition-colors p-1"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              
              <h3 className="text-[16px] font-bold text-slate-900 leading-[1.3] mb-2">{item.title}</h3>
              
              <div className="bg-[#0056FF]/5 rounded-xl p-3 mb-4">
                <p className="text-[12px] text-slate-600 line-clamp-2 leading-relaxed italic border-l-2 border-[#0056FF] pl-2">
                  "{item.prompt}"
                </p>
              </div>

              <div className="flex gap-2">
                 <button 
                   onClick={() => {
                     sessionStorage.setItem('reusePrompt', item.prompt);
                     onNavigate('create');
                   }}
                   className="flex-1 flex items-center justify-center gap-2 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold py-2.5 rounded-xl text-[12px] transition-colors"
                 >
                   <Edit3 size={14} /> Gunakan Ulang
                 </button>
                 <button 
                   onClick={() => {
                     if (navigator.share) {
                       navigator.share({ title: item.title, text: item.prompt }).catch(() => {});
                     } else {
                       setAlertConfig({ isOpen: true, title: 'Tidak Dukung', message: 'Fitur bagikan tidak didukung di browser ini.', type: 'info' });
                     }
                   }}
                   className="flex-1 flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-[12px] transition-colors"
                 >
                   <Share2 size={14} /> Bagikan
                 </button>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </motion.div>

      <ConfirmModal
        isOpen={deleteModal !== null}
        title="Hapus Riwayat?"
        message="Anda yakin ingin menghapus data riwayat ini? Data yang dihapus tidak dapat dikembalikan."
        confirmText="Hapus"
        isDestructive={true}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal(null)}
      />

      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertConfig({ ...alertConfig, isOpen: false })}
      />
    </>
  );
}
