// Author: Habib Ismail Al Qadri
import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Users, Trash2, BarChart3, FileText, Shield, AlertTriangle } from 'lucide-react';
import { api } from '../lib/api';
import ConfirmModal from './ConfirmModal';
import AlertModal from './AlertModal';

interface UserData {
  id: number;
  uid: string;
  email: string;
  display_name: string;
  role: string;
  created_at: string;
}

export default function AdminPanel() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [adminStats, setAdminStats] = useState({ totalUsers: 0, totalNewsAll: 0, pubNews: 0, draftNews: 0 });
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const [alertConfig, setAlertConfig] = useState<{isOpen: boolean, title: string, message: string, type: 'success'|'error'|'info'}>({ isOpen: false, title: '', message: '', type: 'info' });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [usersRes, statsRes] = await Promise.all([
        api.admin.users(),
        api.admin.stats(),
      ]);
      setUsers(usersRes.data || []);
      setAdminStats(statsRes.data || {});
    } catch (e) {
      console.error('Admin fetch error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    try {
      await api.admin.deleteUser(deleteTarget);
      setUsers(prev => prev.filter(u => u.id !== deleteTarget));
      setDeleteTarget(null);
      setAlertConfig({ isOpen: true, title: 'Berhasil', message: 'Pengguna berhasil dihapus', type: 'success' });
    } catch (e: any) {
      setAlertConfig({ isOpen: true, title: 'Gagal', message: e.message || 'Gagal menghapus pengguna', type: 'error' });
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-[20px] font-bold text-slate-900 flex items-center gap-2">
          <Shield size={22} className="text-[#0056FF]" /> Panel Admin
        </h2>
        <p className="text-[13px] text-slate-500 mt-1">Manajemen pengguna dan statistik aplikasi</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-[20px] p-5 border border-slate-100 shadow-sm">
          <div className="w-10 h-10 bg-blue-50 text-[#0056FF] rounded-xl flex items-center justify-center mb-3">
            <Users size={20} />
          </div>
          <p className="text-[24px] font-bold text-slate-900">{adminStats.totalUsers}</p>
          <p className="text-[12px] font-medium text-slate-500">Total Pengguna</p>
        </div>
        <div className="bg-white rounded-[20px] p-5 border border-slate-100 shadow-sm">
          <div className="w-10 h-10 bg-emerald-50 text-emerald-500 rounded-xl flex items-center justify-center mb-3">
            <FileText size={20} />
          </div>
          <p className="text-[24px] font-bold text-slate-900">{adminStats.totalNewsAll}</p>
          <p className="text-[12px] font-medium text-slate-500">Total Berita</p>
        </div>
        <div className="bg-white rounded-[20px] p-5 border border-slate-100 shadow-sm">
          <div className="w-10 h-10 bg-green-50 text-green-500 rounded-xl flex items-center justify-center mb-3">
            <BarChart3 size={20} />
          </div>
          <p className="text-[24px] font-bold text-slate-900">{adminStats.pubNews}</p>
          <p className="text-[12px] font-medium text-slate-500">Terpublikasi</p>
        </div>
        <div className="bg-white rounded-[20px] p-5 border border-slate-100 shadow-sm">
          <div className="w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center mb-3">
            <FileText size={20} />
          </div>
          <p className="text-[24px] font-bold text-slate-900">{adminStats.draftNews}</p>
          <p className="text-[12px] font-medium text-slate-500">Draft</p>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-slate-900 flex items-center gap-2">
            <Users size={18} className="text-[#0056FF]" /> Daftar Pengguna
          </h3>
          <span className="text-[12px] text-slate-500 font-medium">{users.length} pengguna</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-[12px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="px-6 py-4">Nama</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Bergabung</th>
                <th className="px-6 py-4">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#0056FF]" />
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">Belum ada pengguna</td>
                </tr>
              ) : (
                users.map((u, i) => (
                  <tr key={u.id} className={`${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'} hover:bg-blue-50/30 transition-colors`}>
                    <td className="px-6 py-4">
                      <span className="text-[14px] font-bold text-slate-900">{u.display_name || '-'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-[13px] text-slate-600">{u.email}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        u.role === 'admin' ? 'bg-purple-50 text-purple-600' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {u.role === 'admin' && <Shield size={12} />}
                        {u.role || 'user'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-[13px] text-slate-500">
                        {u.created_at ? new Date(u.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {u.role !== 'admin' && (
                        <button
                          onClick={() => setDeleteTarget(u.id)}
                          className="p-2 bg-red-50 text-red-500 rounded-lg hover:bg-red-100 transition-colors"
                          title="Hapus pengguna"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        isOpen={deleteTarget !== null}
        title="Hapus Pengguna?"
        message="Semua berita pengguna ini juga akan dihapus. Tindakan ini tidak dapat dibatalkan."
        confirmText="Hapus"
        isDestructive={true}
        onConfirm={handleDeleteUser}
        onCancel={() => setDeleteTarget(null)}
      />

      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertConfig({ ...alertConfig, isOpen: false })}
      />
    </div>
  );
}
