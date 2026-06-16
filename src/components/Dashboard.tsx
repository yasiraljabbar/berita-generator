// Author: Habib Ismail Al Qadri
import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, BarChart3, FileText, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

export default function Dashboard({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalDraft: 0,
    totalScheduled: 0,
    totalPublished: 0,
    totalNews: 0
  });

  const [monthlyData, setMonthlyData] = useState<{name: string, berita: number}[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStatsData = async () => {
      try {
        const res = await api.stats();
        const d = res.data;
        setStats({
          totalDraft: d.draft || 0,
          totalScheduled: d.scheduled || 0,
          totalPublished: d.published || 0,
          totalNews: (d.draft || 0) + (d.scheduled || 0) + (d.published || 0),
        });

        // Transform monthly from API format
        const chartData = (d.monthly || []).map((m: any) => ({
          name: m.month,
          berita: m.count,
        }));
        setMonthlyData(chartData);
      } catch(e) {
        console.error('Error fetching dashboard stats:', e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchStatsData();
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="flex flex-col min-h-full bg-slate-50 relative pb-32"
    >
      <div className="flex items-center gap-2 px-4 pt-6 pb-4 bg-white sticky top-0 z-10 border-b border-slate-100">
        <button onClick={() => onNavigate('profile')} className="p-2 rounded-full hover:bg-slate-100 text-slate-800 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-[18px] font-bold text-slate-900 tracking-tight flex items-center gap-2">Dasbor Analitik</h1>
      </div>

      <div className="px-6 py-6 space-y-6">
        {isLoading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#0056FF]"></div>
            </div>
        ) : (
            <>
                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white rounded-[24px] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 p-5 flex flex-col justify-center">
                        <div className="w-10 h-10 bg-blue-50 text-[#0056FF] rounded-full flex items-center justify-center mb-3">
                            <FileText size={20}/>
                        </div>
                        <p className="text-[28px] font-black text-slate-900 leading-none mb-1">{stats.totalNews}</p>
                        <p className="text-[12px] font-medium text-slate-500">Total Berita</p>
                    </div>
                    <div className="bg-white rounded-[24px] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 p-5 flex flex-col justify-center">
                        <div className="w-10 h-10 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-3">
                            <CheckCircle2 size={20}/>
                        </div>
                        <p className="text-[28px] font-black text-slate-900 leading-none mb-1">{stats.totalPublished}</p>
                        <p className="text-[12px] font-medium text-slate-500">Terpublikasi</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white rounded-[20px] shadow-[0_2px_10px_rgba(0,0,0,0.02)] border border-slate-100 p-4">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Draf Disimpan</p>
                        <p className="text-[20px] font-bold text-slate-800">{stats.totalDraft}</p>
                    </div>
                    <div className="bg-white rounded-[20px] shadow-[0_2px_10px_rgba(0,0,0,0.02)] border border-slate-100 p-4">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Terjadwal</p>
                        <p className="text-[20px] font-bold text-orange-600 flex items-center gap-1.5"><Clock size={16}/> {stats.totalScheduled}</p>
                    </div>
                </div>

                <div className="bg-white rounded-[24px] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 p-6">
                    <h3 className="text-[15px] font-bold text-slate-900 mb-6 flex items-center gap-2"><BarChart3 size={18}/> Produktivitas 6 Bulan</h3>
                    <div className="h-48 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={monthlyData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                                <Tooltip 
                                    cursor={{fill: '#F1F5F9'}}
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
                                    labelStyle={{ color: '#0F172A', fontWeight: 'bold', marginBottom: '4px' }}
                                />
                                <Bar dataKey="berita" fill="#0056FF" radius={[4, 4, 0, 0]} maxBarSize={40} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </>
        )}
      </div>
    </motion.div>
  );
}
