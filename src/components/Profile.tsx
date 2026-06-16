// Author: Habib Ismail Al Qadri
import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useDragControls } from 'motion/react';
import { User, Settings, Bell, Shield, LogOut, ChevronRight, CheckCircle2, SwitchCamera, Moon, X, Lock, Key, FileText, Tag as TagIcon, BarChart3, Info } from 'lucide-react';
import ConfirmModal from './ConfirmModal';
import AlertModal from './AlertModal';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';

export default function Profile({ onNavigate }: { onNavigate?: (tab: string) => void }) {
  const { user, logout, updateProfile: authUpdateProfile } = useAuth();
  const dragControls = useDragControls();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showAccountSettings, setShowAccountSettings] = useState(false);
  const [showPrivacySettings, setShowPrivacySettings] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{isOpen: boolean, title: string, message: string, type: 'info'|'success'|'error'}>({ isOpen: false, title: '', message: '', type: 'info' });
  
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  const [stats, setStats] = useState({
    totalThisMonth: 0,
    topTags: [] as { tag: string, count: number }[],
    totalNews: 0
  });

  useEffect(() => {
    const fetchStatsData = async () => {
      try {
        const res = await api.stats();
        const d = res.data;
        setStats({
          totalThisMonth: d.totalThisMonth || 0,
          topTags: d.topTags || [],
          totalNews: (d.draft || 0) + (d.scheduled || 0) + (d.published || 0),
        });
      } catch(e) {
        console.error('Error fetching stats:', e);
      }
    };
    fetchStatsData();
  }, []);

  const handleUpdateProfile = async () => {
    if (!displayName.trim()) return;
    try {
      setIsUpdatingProfile(true);
      await authUpdateProfile(displayName);
      setShowAccountSettings(false);
      setAlertConfig({ isOpen: true, title: 'Profil Tersimpan', message: 'Profil Anda berhasil diperbarui.', type: 'success' });
    } catch (error) {
      console.error('Error updating profile:', error);
      setAlertConfig({ isOpen: true, title: 'Gagal Memperbarui', message: 'Gagal memperbarui profil.', type: 'error' });
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const [notifications, setNotifications] = useState(() => localStorage.getItem('notifications') !== 'false');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') === 'true');

  useEffect(() => {
    localStorage.setItem('notifications', String(notifications));
  }, [notifications]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('darkMode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('darkMode', 'false');
    }
  }, [darkMode]);

  const [apis, setApis] = useState({
    twitter: true,
    facebook: false,
    linkedin: true,
    instagram: true,
  });

  const toggleApi = (platform: keyof typeof apis) => {
    setApis(prev => ({ ...prev, [platform]: !prev[platform] }));
  };

  const handleLogout = () => {
    setShowLogoutModal(false);
    logout();
  };

  return (
    <>
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col min-h-full bg-slate-50 pb-32"
    >
      <div className="px-6 pt-6 pb-4 bg-[#0A1A44] sticky top-0 z-10 flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#03102C] via-[#051C47] to-[#0A3D9E] opacity-100"></div>
        <h1 className="text-[18px] font-bold text-white tracking-tight relative z-10">Profil Saya</h1>
      </div>

      {/* Profile Header */}
      <div className="bg-white pt-6 pb-8 px-6 rounded-b-[32px] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border-b border-slate-100 flex flex-col items-center relative z-0">
         <div className="w-24 h-24 bg-gradient-to-tr from-[#0056FF] to-blue-400 rounded-full p-1 shadow-xl shadow-blue-500/20 mb-4">
           <div className="w-full h-full bg-white rounded-full border-2 border-white overflow-hidden flex items-center justify-center">
             <img src={user?.photoURL || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop"} alt="User" className="w-full h-full object-cover" />
           </div>
         </div>
         <h2 className="text-[22px] font-bold text-slate-900">{user?.displayName || 'User'}</h2>
         <p className="text-[14px] text-slate-500 font-medium">Jurnalis Pro • {user?.email || 'N/A'}</p>
      </div>

      <div className="px-6 py-6 space-y-6">
        
        {/* Analytics & Stats */}
        <section>
          <h3 className="text-[15px] font-bold text-slate-900 mb-3 px-1 flex items-center gap-2"><BarChart3 size={18}/> Analitik & Statistik</h3>
          <div className="grid grid-cols-2 gap-4">
             <div className="bg-white rounded-[24px] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 p-5 flex flex-col items-center justify-center text-center">
               <div className="w-12 h-12 bg-blue-50 text-[#0056FF] rounded-full flex items-center justify-center mb-3">
                 <FileText size={24}/>
               </div>
               <p className="text-[28px] font-bold text-slate-900 leading-none mb-1">{stats.totalThisMonth}</p>
               <p className="text-[12px] font-medium text-slate-500">Berita Bulan Ini</p>
             </div>
             <div className="bg-white rounded-[24px] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 p-5 flex flex-col items-center justify-center text-center">
               <div className="w-12 h-12 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-3">
                 <TagIcon size={24}/>
               </div>
               <p className="text-[28px] font-bold text-slate-900 leading-none mb-1">{stats.topTags[0]?.count || 0}</p>
               <p className="text-[12px] font-medium text-slate-500">Tag Teratas: {stats.topTags[0]?.tag ? `#${stats.topTags[0].tag}` : '-'}</p>
             </div>
          </div>
          {onNavigate && (
            <button 
              onClick={() => onNavigate('dashboard')}
              className="mt-4 w-full bg-[#0056FF]/5 hover:bg-[#0056FF]/10 text-[#0056FF] font-bold py-3.5 rounded-2xl text-[14px] transition-colors flex items-center justify-center gap-2"
            >
              Lihat Dasbor Lengkap <ChevronRight size={18} />
            </button>
          )}
        </section>

        {/* API Integrations */}
        <section>
          <h3 className="text-[15px] font-bold text-slate-900 mb-3 px-1">Integrasi Media Sosial</h3>
          <div className="bg-white rounded-[24px] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 overflow-hidden">
             {(Object.keys(apis) as Array<keyof typeof apis>).map((platform, idx) => (
               <div key={platform} className={`flex items-center justify-between p-4 ${idx !== Object.keys(apis).length - 1 ? 'border-b border-slate-50' : ''}`}>
                 <div className="flex items-center gap-3">
                   <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg capitalize shadow-sm ${
                     platform === 'twitter' ? 'bg-black' : 
                     platform === 'facebook' ? 'bg-[#1877F2]' : 
                     platform === 'linkedin' ? 'bg-[#0A66C2]' : 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500'
                   }`}>
                     {platform[0]}
                   </div>
                   <div>
                     <p className="text-[14px] font-bold text-slate-900 capitalize">{platform}</p>
                     <p className="text-[11px] text-slate-400 font-medium">{apis[platform] ? 'Terhubung' : 'Belum terhubung'}</p>
                   </div>
                 </div>
                 <button 
                   onClick={() => toggleApi(platform)}
                   className={`px-4 py-1.5 rounded-full text-[12px] font-bold transition-all ${apis[platform] ? 'bg-slate-100 text-slate-700' : 'bg-[#0056FF] text-white shadow-md shadow-blue-500/20'}`}
                 >
                   {apis[platform] ? 'Putuskan' : 'Hubungkan'}
                 </button>
               </div>
             ))}
          </div>
        </section>

        {/* Preferences */}
        <section>
          <h3 className="text-[15px] font-bold text-slate-900 mb-3 px-1">Preferensi</h3>
          <div className="bg-white rounded-[24px] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-50">
               <div className="flex items-center gap-3">
                 <div className="w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center">
                   <Bell size={20} />
                 </div>
                 <span className="text-[14px] font-bold text-slate-800">Notifikasi Publikasi</span>
               </div>
               <button 
                 onClick={() => setNotifications(!notifications)}
                 className={`w-12 h-6 rounded-full transition-colors relative ${notifications ? 'bg-[#0056FF]' : 'bg-slate-200'}`}
               >
                 <motion.div 
                   animate={{ x: notifications ? 24 : 2 }} 
                   className="w-5 h-5 bg-white rounded-full absolute top-[2px] shadow-sm" 
                 />
               </button>
            </div>
            <div className="flex items-center justify-between p-5">
               <div className="flex items-center gap-3">
                 <div className="w-10 h-10 bg-indigo-50 text-indigo-500 rounded-xl flex items-center justify-center">
                   <Moon size={20} />
                 </div>
                 <span className="text-[14px] font-bold text-slate-800">Mode Gelap</span>
               </div>
               <button 
                 onClick={() => setDarkMode(!darkMode)}
                 className={`w-12 h-6 rounded-full transition-colors relative ${darkMode ? 'bg-slate-800' : 'bg-slate-200'}`}
               >
                 <motion.div 
                   animate={{ x: darkMode ? 24 : 2 }} 
                   className="w-5 h-5 bg-white rounded-full absolute top-[2px] shadow-sm" 
                 />
               </button>
            </div>
          </div>
        </section>

        {/* Settings */}
        <section>
          <div className="bg-white rounded-[24px] shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 overflow-hidden">
            <button onClick={() => setShowAccountSettings(true)} className="w-full flex items-center justify-between p-5 border-b border-slate-50 hover:bg-slate-50 transition-colors">
               <div className="flex items-center gap-3">
                 <div className="w-10 h-10 bg-slate-50 text-slate-500 rounded-xl flex items-center justify-center">
                   <Settings size={20} />
                 </div>
                 <span className="text-[14px] font-bold text-slate-800">Pengaturan Akun</span>
               </div>
               <ChevronRight size={20} className="text-slate-400" />
            </button>
            <button onClick={() => setShowPrivacySettings(true)} className="w-full flex items-center justify-between p-5 border-b border-slate-50 hover:bg-slate-50 transition-colors">
               <div className="flex items-center gap-3">
                 <div className="w-10 h-10 bg-slate-50 text-slate-500 rounded-xl flex items-center justify-center">
                   <Shield size={20} />
                 </div>
                 <span className="text-[14px] font-bold text-slate-800">Privasi & Keamanan</span>
               </div>
               <ChevronRight size={20} className="text-slate-400" />
            </button>
            <button onClick={() => setShowAboutModal(true)} className="w-full flex items-center justify-between p-5 border-b border-slate-50 hover:bg-slate-50 transition-colors">
               <div className="flex items-center gap-3">
                 <div className="w-10 h-10 bg-slate-50 text-slate-500 rounded-xl flex items-center justify-center">
                   <Info size={20} />
                 </div>
                 <span className="text-[14px] font-bold text-slate-800">Tentang Aplikasi</span>
               </div>
               <ChevronRight size={20} className="text-slate-400" />
            </button>
            <button 
              onClick={() => setShowLogoutModal(true)}
              className="w-full flex items-center p-5 hover:bg-red-50 transition-colors group"
            >
               <div className="flex items-center gap-3 text-red-500">
                 <div className="w-10 h-10 bg-red-50 group-hover:bg-red-100 rounded-xl flex items-center justify-center transition-colors">
                   <LogOut size={20} />
                 </div>
                 <span className="text-[14px] font-bold">Keluar</span>
               </div>
            </button>
          </div>
        </section>
      </div>
    </motion.div>

      {/* Account Settings Drawer/Modal */}
      <AnimatePresence>
        {showAccountSettings && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowAccountSettings(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100]"
            />
            <motion.div 
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={0.2}
              dragControls={dragControls} dragListener={false}
              onDragEnd={(e, info) => { if (info.offset.y > 100) setShowAccountSettings(false); }}
              className="fixed inset-x-0 bottom-0 bg-white z-[110] flex flex-col max-h-[85dvh] shadow-2xl overflow-hidden rounded-t-[32px]"
            >
               <div 
                className="absolute top-0 left-1/2 -translate-x-1/2 cursor-grab active:cursor-grabbing touch-none z-[120]"
                onPointerDown={(e) => dragControls.start(e)}
              >
                <svg width="140" height="32" viewBox="0 0 140 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-[0_4px_10px_rgba(0,163,255,0.3)]">
                  <path d="M0 0 H140 C110 0 100 28 73 31 C71 31.2 69 31.2 67 31 C40 28 30 0 0 0 Z" fill="url(#drag_gradient)"/>
                  <path d="M62 10 L70 16 L78 10" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.9"/>
                  <path d="M64 16 L70 21 L76 16" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
                  <defs>
                    <linearGradient id="drag_gradient" x1="0" y1="0" x2="140" y2="0" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#0056FF" />
                      <stop offset="1" stopColor="#00A3FF" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <div className="p-6 pt-12 flex items-center justify-between sticky top-0 bg-white z-[115]">
                <h3 className="text-[18px] font-bold text-slate-900">Pengaturan Akun</h3>
              </div>
              <div className="px-6 flex-1 overflow-y-auto pb-[max(2.5rem,env(safe-area-inset-bottom))]">
                <div className="space-y-4">
                  <div>
                    <label className="block text-[13px] font-bold text-slate-700 mb-2">Nama Tampilan</label>
                    <input 
                      type="text" 
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-[16px] px-4 py-3.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 focus:border-[#0056FF] transition-all text-slate-800 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-bold text-slate-700 mb-2">Email</label>
                    <input 
                      type="text" 
                      value={user?.email || ''}
                      disabled
                      className="w-full bg-slate-100 border border-slate-200 rounded-[16px] px-4 py-3.5 text-[14px] text-slate-500 font-medium cursor-not-allowed"
                    />
                  </div>
                </div>
                <button 
                  onClick={handleUpdateProfile}
                  disabled={isUpdatingProfile || !displayName.trim()}
                  className="w-full mt-6 bg-[#0056FF] hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-[16px] rounded-[16px] flex items-center justify-center transition-all text-[15px]"
                >
                  {isUpdatingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Privacy Settings Drawer/Modal */}
      <AnimatePresence>
        {showPrivacySettings && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowPrivacySettings(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100]"
            />
            <motion.div 
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={0.2}
              dragControls={dragControls} dragListener={false}
              onDragEnd={(e, info) => { if (info.offset.y > 100) setShowPrivacySettings(false); }}
              className="fixed inset-x-0 bottom-0 bg-white z-[110] flex flex-col max-h-[85dvh] shadow-2xl overflow-hidden rounded-t-[32px]"
            >
               <div 
                className="absolute top-0 left-1/2 -translate-x-1/2 cursor-grab active:cursor-grabbing touch-none z-[120]"
                onPointerDown={(e) => dragControls.start(e)}
              >
                <svg width="140" height="32" viewBox="0 0 140 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-[0_4px_10px_rgba(0,163,255,0.3)]">
                  <path d="M0 0 H140 C110 0 100 28 73 31 C71 31.2 69 31.2 67 31 C40 28 30 0 0 0 Z" fill="url(#drag_gradient)"/>
                  <path d="M62 10 L70 16 L78 10" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.9"/>
                  <path d="M64 16 L70 21 L76 16" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
                  <defs>
                    <linearGradient id="drag_gradient" x1="0" y1="0" x2="140" y2="0" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#0056FF" />
                      <stop offset="1" stopColor="#00A3FF" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <div className="p-6 pt-12 flex items-center justify-between sticky top-0 bg-white z-[115]">
                <h3 className="text-[18px] font-bold text-slate-900">Privasi & Keamanan</h3>
              </div>
              <div className="px-6 flex-1 overflow-y-auto pb-[max(2.5rem,env(safe-area-inset-bottom))] space-y-4">
                <button 
                  onClick={() => setAlertConfig({ isOpen: true, title: 'Ubah Kata Sandi', message: 'Fitur ubah kata sandi akan tersedia melalui email reset.', type: 'info' })}
                  className="w-full bg-white rounded-[20px] p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 transition-all cursor-pointer hover:shadow-md flex items-center gap-4 text-left"
                >
                  <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <Key size={24} />
                  </div>
                  <div>
                    <h4 className="text-[15px] font-bold text-slate-900 mb-0.5">Ubah Kata Sandi</h4>
                    <p className="text-[12px] text-slate-500 font-medium">Perbarui kata sandi akun Anda secara rutin.</p>
                  </div>
                </button>
                <div className="bg-white rounded-[20px] p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 flex items-center gap-4 text-left">
                  <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <Lock size={24} />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-[15px] font-bold text-slate-900 mb-0.5">Autentikasi 2 Langkah</h4>
                    <p className="text-[12px] text-slate-500 font-medium">Tambahkan lapisan keamanan ekstra.</p>
                  </div>
                  <CheckCircle2 size={24} className="text-emerald-500" />
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* About Modal */}
      <AnimatePresence>
        {showAboutModal && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowAboutModal(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100]"
            />
            <motion.div 
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={0.2}
              dragControls={dragControls} dragListener={false}
              onDragEnd={(e, info) => { if (info.offset.y > 100) setShowAboutModal(false); }}
              className="fixed inset-x-0 bottom-0 bg-white z-[110] flex flex-col max-h-[85dvh] shadow-2xl overflow-hidden rounded-t-[32px]"
            >
               <div 
                className="absolute top-0 left-1/2 -translate-x-1/2 cursor-grab active:cursor-grabbing touch-none z-[120]"
                onPointerDown={(e) => dragControls.start(e)}
              >
                <svg width="140" height="32" viewBox="0 0 140 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-[0_4px_10px_rgba(0,163,255,0.3)]">
                  <path d="M0 0 H140 C110 0 100 28 73 31 C71 31.2 69 31.2 67 31 C40 28 30 0 0 0 Z" fill="url(#drag_gradient)"/>
                  <path d="M62 10 L70 16 L78 10" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.9"/>
                  <path d="M64 16 L70 21 L76 16" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
                  <defs>
                    <linearGradient id="drag_gradient" x1="0" y1="0" x2="140" y2="0" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#0056FF" />
                      <stop offset="1" stopColor="#00A3FF" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              <div className="p-6 pt-12 flex items-center justify-between sticky top-0 bg-white z-[115]">
                <h3 className="text-[18px] font-bold text-slate-900">Tentang Aplikasi</h3>
                <div className="w-10 h-10 bg-indigo-50 text-indigo-500 rounded-xl flex items-center justify-center">
                  <Info size={20} />
                </div>
              </div>
              <div className="px-6 flex-1 overflow-y-auto pb-[max(2.5rem,env(safe-area-inset-bottom))]">
                <p className="text-[13px] text-slate-500 font-medium mb-6">Informasi versi dan developer aplikasi ini.</p>
              
              <div className="space-y-4 mb-6">
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex items-start gap-4">
                  <div className="w-10 h-10 bg-white shadow-sm rounded-[10px] flex items-center justify-center shrink-0">
                    <img src="/logo.png" alt="Logo" className="w-6 h-6 object-contain" onError={(e) => { e.currentTarget.src = 'https://ui-avatars.com/api/?name=News&background=random'; }} />
                  </div>
                  <div>
                    <h4 className="text-[15px] font-bold text-slate-900 mb-0.5">News Hub AI</h4>
                    <p className="text-[13px] text-slate-500 font-medium mb-2">Versi 1.0.0 (Beta)</p>
                    <p className="text-[12px] text-slate-400">Aplikasi berita cerdas berbasis AI untuk generasi modern.</p>
                  </div>
                </div>
                
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
                  <h4 className="text-[13px] font-bold text-slate-500 mb-3 uppercase tracking-wider">Pengembang / Developer</h4>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                       HI
                    </div>
                    <div>
                      <p className="text-[15px] font-bold text-slate-900">Habib Ismail Al Qadri</p>
                      <p className="text-[13px] text-slate-500 font-medium">Software Engineer</p>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowAboutModal(false)}
                className="w-full mt-4 bg-slate-900 hover:bg-slate-800 text-white font-bold py-3.5 rounded-xl text-[15px] transition-all"
              >
                Tutup
              </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={showLogoutModal}
        title="Keluar Akun?"
        message="Anda harus masuk kembali untuk membuat atau mengunggah berita baru."
        confirmText="Ya, Keluar"
        isDestructive={true}
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutModal(false)}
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
