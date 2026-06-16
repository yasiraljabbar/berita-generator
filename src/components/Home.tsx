// Author: Habib Ismail Al Qadri
import { useState, useEffect } from 'react';
import { Menu, Bell, Plus, Feather, Flame, Bookmark, Clock, ChevronRight, X, Home as HomeIcon, FileText, User, Key, Copy, Gift, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence, useDragControls } from 'motion/react';
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import ReactMarkdown from 'react-markdown';
import { marked } from 'marked';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import AlertModal from './AlertModal';

interface HomeProps {
  onNavigate: (tab: string) => void;
  onToggleSidebar?: () => void;
}

export default function Home({ onNavigate, onToggleSidebar }: HomeProps) {
  const { user } = useAuth();
  const dragControls = useDragControls();
  const [showSidebar, setShowSidebar] = useState(false);
  const [recentNews, setRecentNews] = useState<any[]>([]);
  const [popularNews, setPopularNews] = useState<any[]>([]);
  const [hasNewNotifications, setHasNewNotifications] = useState(false);
  const [selectedNews, setSelectedNews] = useState<any>(null);
  const [newsViewMode, setNewsViewMode] = useState<'visual' | 'raw'>('visual');
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);

  const [apiKey, setApiKey] = useState(() => localStorage.getItem('geminiApiKey') || '');
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [showTutorialModal, setShowTutorialModal] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [alertConfig, setAlertConfig] = useState<{isOpen: boolean, title: string, message: string, type: 'success'|'error'|'info'}>({ isOpen: false, title: '', message: '', type: 'info' });

  const tutorialSlides = [
    {
      id: 1,
      icon: <Plus size={32} />,
      title: "Buat Berita dengan AI",
      desc: "Gunakan AI cerdas untuk merangkum dan menulis artikel berita secara instan. Cukup masukkan kata kunci atau topik pada menu Buat.",
      color: "text-blue-500",
      bg: "bg-blue-50"
    },
    {
      id: 2,
      icon: <Bookmark size={32} />,
      title: "Simpan untuk Nanti",
      desc: "Menemukan berita menarik? Klik tombol bookmark pada berita untuk menyimpannya. Akses kembali kapan saja melalui menu Riwayat.",
      color: "text-purple-500",
      bg: "bg-purple-50"
    },
    {
      id: 3,
      icon: <Copy size={32} />,
      title: "Salin & Bagikan",
      desc: "Gunakan tombol salin untuk mengambil teks berita dengan rapi, siap untuk dibagikan ke tim Anda atau platform media sosial.",
      color: "text-emerald-500",
      bg: "bg-emerald-50"
    }
  ];

  const features = [
    { 
      id: 'auto', 
      icon: (props: any) => (
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
          <path d="M19.04 4.96c-1.17-1.17-3.07-1.17-4.24 0l-9.9 9.9c-.3.3-.5.66-.66 1.05l-1.18 4.74a1 1 0 001.21 1.21l4.74-1.18c.39-.16.75-.36 1.05-.66l9.9-9.9c1.17-1.17 1.17-3.07 0-4.24z" fill="#1D60E9"/>
          <path d="M14.5 9.5l3 3" stroke="#FFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      line1: 'Buat Berita', 
      line2: 'Otomatis', 
      shadow: 'drop-shadow-[0_4px_10px_rgba(29,96,233,0.3)]'
    },
    { 
      id: 'trend', 
      icon: (props: any) => (
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
          <polygon points="12.5 2 3.5 13 11 13 11 22 20.5 11 13 11 13 2" fill="#FE5F1D" stroke="#FE5F1D" strokeWidth="1.5" strokeLinejoin="round"/>
        </svg>
      ),
      line1: 'Topik', 
      line2: 'Populer', 
      shadow: 'drop-shadow-[0_4px_10px_rgba(254,95,29,0.3)]'
    },
    { 
      id: 'saved', 
      icon: (props: any) => (
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
          <path d="M17 3H7c-1.66 0-3 1.34-3 3v16l8-3.5 8 3.5V6c0-1.66-1.34-3-3-3z" fill="#06C265"/>
          <path d="M8 9h8M8 13h5" stroke="#FFF" strokeWidth="2.5" strokeLinecap="round"/>
        </svg>
      ),
      line1: 'Simpan', 
      line2: 'Berita', 
      shadow: 'drop-shadow-[0_4px_10px_rgba(6,194,101,0.3)]'
    },
    { 
      id: 'history', 
      icon: (props: any) => (
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
          <circle cx="12" cy="12" r="10" fill="#7B46F6"/>
          <path d="M12 7v5l3.5 3.5" stroke="#FFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
      line1: 'Riwayat', 
      line2: 'Berita', 
      shadow: 'drop-shadow-[0_4px_10px_rgba(123,70,246,0.3)]'
    },
  ];

  const handleSaveApiKey = () => {
    localStorage.setItem('geminiApiKey', apiKey);
    setShowApiKeyModal(false);
    setAlertConfig({ isOpen: true, title: 'Berhasil', message: 'API Key berhasil disimpan!', type: 'success' });
  };

  useEffect(() => {
    const handleStartTutorial = () => startTour();
    window.addEventListener('start-tutorial', handleStartTutorial);
    return () => window.removeEventListener('start-tutorial', handleStartTutorial);
  }, []);

  useEffect(() => {
    const fetchPublicNews = async () => {
      try {
        const res = await api.news.publicList();
        const items: any[] = [];
        let latestTime = 0;
        (res.data || []).forEach((item: any) => {
          let dateStr = '-';
          if (item.created_at) {
            const date = new Date(item.created_at);
            dateStr = date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
            if (date.getTime() > latestTime) latestTime = date.getTime();
          }

          let tags: string[] = [];
          try { tags = JSON.parse(item.tags || '[]'); } catch {}
          const category = tags[0] || 'Umum';

          items.push({
            id: String(item.id),
            category,
            title: item.title || 'Untitled News',
            content: item.content || '',
            summary: item.summary || '',
            time: dateStr,
            views: item.views_count || 0,
            image: `/logo.png`,
            authorId: item.author_uid || '',
            authorName: item.author_display_name || 'Pengguna',
          });
        });
        setRecentNews(items.slice(0, 5));
        setPopularNews([...items].sort((a, b) => b.views - a.views).slice(0, 5));

        const lastChecked = parseInt(localStorage.getItem('lastCheckedNewsTime') || '0', 10);
        if (latestTime > lastChecked && localStorage.getItem('notifications') !== 'false') {
          setHasNewNotifications(true);
        }
      } catch (e) {
        console.error('Error fetching public news:', e);
      }
    };
    fetchPublicNews();
  }, []);

  const handleViewNews = async (news: any) => {
    setSelectedNews(news);
    setNewsViewMode('visual');
    try {
      if (news.id) {
        const viewedNews = JSON.parse(localStorage.getItem('viewedNews') || '[]');
        if (!viewedNews.includes(news.id)) {
          await api.news.view(Number(news.id));
          viewedNews.push(news.id);
          localStorage.setItem('viewedNews', JSON.stringify(viewedNews));
          setRecentNews(prev => prev.map(n => n.id === news.id ? { ...n, views: n.views + 1 } : n));
          setPopularNews(prev => prev.map(n => n.id === news.id ? { ...n, views: n.views + 1 } : n));
        }
      }
    } catch (e) {
      console.error('Error incrementing views:', e);
    }
  };

  const handleOpenNotifications = () => {
    setHasNewNotifications(false);
    setShowNotificationsModal(true);
    localStorage.setItem('lastCheckedNewsTime', Date.now().toString());
  };

  const startTour = () => {
    const driverObj = driver({
      showProgress: true,
      nextBtnText: 'Selanjutnya',
      prevBtnText: 'Sebelumnya',
      doneBtnText: 'Selesai',
      steps: [
        { popover: { title: 'Selamat Datang!', description: 'Mari lihat fitur-fitur di aplikasi Generator Berita AI.' } },
        { element: '#tour-create-btn', popover: { title: 'Buat Berita', description: 'Gunakan tombol ini untuk mulai membuat berita pertama Anda dengan bantuan kecerdasan buatan (AI).', side: "bottom" } },
        { element: '#nav-home', popover: { title: 'Beranda', description: 'Area utama untuk menjelajahi berita-berita menarik yang dibuat dan dibagikan oleh pengguna lain (Eksplorasi Publik).', side: "top" } },
        { element: '#nav-create', popover: { title: 'Menu Buat', description: 'Anda juga bisa mengakses pembuatan berita melalui navigasi bawah ini kapan saja.', side: "top" } },
        { element: '#nav-news', popover: { title: 'Daftar Berita Anda', description: 'Lihat dan kelola semua berita yang telah Anda buat sendiri di sini.', side: "top" } },
        { element: '#nav-history', popover: { title: 'Riwayat & Bookmark', description: 'Berita yang Anda simpan sebagai bookmark akan tersimpan di menu ini.', side: "top" } },
        { element: '#tour-menu', popover: { title: 'Menu Utama', description: 'Akses pengaturan API Key, profil, pengaturan notifikasi, tutorial, dan fitur lainnya di sini.', side: "right" } },
        { element: '#tour-notifications', popover: { title: 'Pemberitahuan', description: 'Cek pembaruan berita sistem dan info terbaru.', side: "left" } }
      ]
    });
    driverObj.drive();
  };

  return (
    <>
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col min-h-full bg-slate-50 relative"
    >
      {/* Top App Bar */}
      <div className="flex items-center justify-between px-5 pt-6 pb-2 bg-slate-50 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button id="tour-menu" onClick={() => setShowSidebar(true)} className="text-slate-800 hover:text-slate-600 transition-colors p-1 -ml-1 lg:hidden">
            <Menu size={22} strokeWidth={2.5} />
          </button>
          <h1 className="text-[18px] font-bold text-slate-900 tracking-tight">Generator Berita</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={startTour} className="text-slate-800 hover:text-slate-600 transition-colors p-1" title="Mulai Tutorial">
            <HelpCircle size={22} strokeWidth={2} />
          </button>
          <button id="tour-notifications" onClick={handleOpenNotifications} className="text-slate-800 relative hover:text-slate-600 transition-colors p-1">
            <Bell size={22} strokeWidth={2} />
            {hasNewNotifications && (
              <span className="absolute top-[4px] right-[4px] w-2.5 h-2.5 bg-red-500 border-2 border-slate-50 rounded-full"></span>
            )}
          </button>
        </div>
      </div>

      <div className="px-6 pb-6 space-y-7 mt-6">
        {/* Banner */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="relative w-full rounded-[20px] overflow-hidden shadow-[0_8px_30px_rgba(2,17,51,0.15)] bg-slate-100 flex items-center justify-center min-h-[160px]"
        >
          <img 
            src="/slide.png" 
            alt="Buat Berita dengan AI - Cepat, mudah & profesional" 
            className="absolute inset-0 w-full h-full object-cover" 
          />
        </motion.div>

        {/* Create Button */}
        <motion.button
          id="tour-create-btn"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => onNavigate('create')}
          className="w-full bg-[#0056FF] hover:bg-blue-700 active:bg-blue-800 text-white font-semibold py-[18px] rounded-[16px] flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 transition-all text-[16px]"
        >
          <Plus size={22} strokeWidth={2.5}/> Buat Berita Baru
        </motion.button>

        {/* Fitur Unggulan */}
        <motion.div
           initial={{ y: 20, opacity: 0 }}
           animate={{ y: 0, opacity: 1 }}
           transition={{ duration: 0.4, delay: 0.3 }}
        >
          <h3 className="text-[17px] font-bold text-[#0B1527] mb-3 tracking-tight px-0.5">Fitur Unggulan</h3>
          <div className="grid grid-cols-4 gap-[12px]">
            {features.map((feature) => (
              <motion.button
                whileTap={{ scale: 0.95 }}
                key={feature.id}
                onClick={
                  () => {
                    if (feature.id === 'auto' || feature.id === 'trend') onNavigate('create');
                    else if (feature.id === 'history') onNavigate('history');
                    else if (feature.id === 'saved') onNavigate('news');
                  }
                }
                className="w-full bg-white rounded-[16px] px-1 py-[14px] flex flex-col items-center justify-center gap-2.5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] border border-slate-100 transition-all hover:shadow-[0_6px_20px_rgba(0,0,0,0.06)]"
              >
                <div className="flex items-center justify-center h-[32px]">
                  <feature.icon className={`w-[26px] h-[26px] ${feature.shadow}`} />
                </div>
                <span className="text-[11px] font-bold text-[#0B1527] leading-[1.25] text-center tracking-tight w-full">
                  {feature.line1}<br />
                  {feature.line2}
                </span>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Berita Publik Terbaru */}
        <motion.div
           initial={{ y: 20, opacity: 0 }}
           animate={{ y: 0, opacity: 1 }}
           transition={{ duration: 0.4, delay: 0.4 }}
        >
          <div className="flex justify-between items-center mb-3.5 px-1">
            <h3 className="text-[17px] font-bold text-slate-900 tracking-tight">Eksplorasi Publik</h3>
          </div>
          <div className="space-y-3.5">
            {recentNews.length === 0 ? (
              <div className="bg-white rounded-[20px] p-6 text-center text-slate-500 shadow-[0_2px_10px_rgba(0,0,0,0.03)] border border-slate-50">
                Belum ada berita publik terbaru.
              </div>
            ) : (
              recentNews.map((news) => (
                <motion.div
                  whileTap={{ scale: 0.98 }}
                  key={news.id}
                  onClick={() => handleViewNews(news)}
                  className="bg-white rounded-[20px] p-3 flex items-center gap-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] border border-slate-50 transition-all cursor-pointer hover:shadow-md"
                >
                  <img
                    src={news.image}
                    alt={news.title}
                    className="w-[85px] h-[85px] rounded-[14px] object-cover bg-slate-100 flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0 py-1 flex flex-col h-full">
                    <p className="text-[12px] font-semibold text-[#0056FF] mb-1 truncate">{news.category}</p>
                    <h4 className="text-[14px] font-bold text-slate-900 leading-[1.3] mb-2 line-clamp-2">
                      {news.title}
                    </h4>
                    <div className="mt-auto flex items-center gap-2 text-slate-400">
                      <p className="text-[11px] font-medium shrink-0">{news.time}</p>
                      <span className="w-1 h-1 rounded-full bg-slate-300 shrink-0"></span>
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 truncate min-w-0">
                        <User size={10} className="shrink-0" />
                        <span className="truncate">{news.authorId === user?.uid ? 'Saya' : (news.authorName || 'Pengguna')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="pr-2 text-slate-300">
                    <ChevronRight size={18} strokeWidth={2.5}/>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </motion.div>
        {/* Berita Publik Populer */}
        <motion.div
           initial={{ y: 20, opacity: 0 }}
           animate={{ y: 0, opacity: 1 }}
           transition={{ duration: 0.4, delay: 0.5 }}
           className="mt-6"
        >
          <div className="flex justify-between items-center mb-3.5 px-1">
            <h3 className="text-[17px] font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Flame size={18} className="text-[#FE5F1D]" /> Publik Terpopuler
            </h3>
          </div>
          <div className="flex overflow-x-auto gap-4 pb-4 -mx-6 px-6 scrollbar-hide">
            {popularNews.length === 0 ? (
              <div className="bg-white rounded-[20px] p-6 text-center text-slate-500 shadow-[0_2px_10px_rgba(0,0,0,0.03)] border border-slate-50 min-w-full">
                Belum ada berita terpopuler.
              </div>
            ) : (
              popularNews.map((news, idx) => (
                <motion.div
                  whileTap={{ scale: 0.96 }}
                  key={`pop-${news.id}-${idx}`}
                  onClick={() => handleViewNews(news)}
                  className="bg-white rounded-[20px] p-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.03)] border border-slate-50 transition-all cursor-pointer hover:shadow-md min-w-[240px] max-w-[280px] flex flex-col relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-10 h-10 bg-[#FE5F1D] rounded-bl-[20px] z-10 flex items-center justify-center pointer-events-none shadow-sm">
                    <span className="text-white font-black text-[14px]">#{idx + 1}</span>
                  </div>
                  <div className="absolute top-0 left-0 bg-gradient-to-r from-[#0056FF] to-[#00A3FF] text-white px-2 h-6 rounded-br-[14px] z-10 flex items-center gap-1.5 pointer-events-none max-w-[120px] shadow-sm">
                    <User size={9} className="shrink-0 text-white" />
                    <span className="text-[9px] font-bold truncate leading-none">{news.authorId === user?.uid ? 'Saya' : (news.authorName || 'Pengguna')}</span>
                  </div>
                  <div className="relative mt-2">
                    <img
                      src={news.image}
                      alt={news.title}
                      className="w-full h-[120px] rounded-[16px] object-cover bg-slate-100 mb-3"
                    />
                  </div>
                  <div className="flex-1 flex flex-col">
                    <p className="text-[12px] font-semibold text-[#0056FF] mb-1.5 truncate pr-8">{news.category}</p>
                    <h4 className="text-[14px] font-bold text-slate-900 leading-[1.35] mb-2 line-clamp-2">
                      {news.title}
                    </h4>
                    <div className="mt-auto flex items-center justify-between text-slate-400">
                      <p className="text-[11px] font-medium">{news.time}</p>
                      <p className="text-[11px] font-medium flex items-center gap-1">
                        <Flame size={12} className="text-[#FE5F1D]" /> {news.views}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </motion.div>
      </div>

      </motion.div>

      {/* Sidebar Drawer */}
      <div className="lg:hidden">
      <AnimatePresence>
        {showSidebar && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSidebar(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100]"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-3/4 max-w-[300px] bg-white z-[110] shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600 outline outline-2 outline-blue-600/30 rounded-xl flex items-center justify-center">
                    <Feather size={20} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-[16px] font-bold text-slate-900 leading-tight">Generator</h2>
                    <p className="text-[12px] text-blue-600 font-bold">Berita AI</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowSidebar(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-6 px-4 space-y-2">
                <button
                  onClick={() => { setShowSidebar(false); onNavigate('home'); }}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-slate-700 font-medium hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  <HomeIcon size={20} className="text-[#0056FF]" /> Beranda
                </button>
                <button
                  onClick={() => { setShowSidebar(false); onNavigate('create'); }}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-slate-700 font-medium hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  <Plus size={20} className="text-orange-500" /> Buat Berita Baru
                </button>
                <button
                  onClick={() => { setShowSidebar(false); onNavigate('news'); }}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-slate-700 font-medium hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  <FileText size={20} className="text-[#00C46A]" /> Daftar Berita
                </button>
                <button
                  onClick={() => { setShowSidebar(false); onNavigate('history'); }}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-slate-700 font-medium hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  <Clock size={20} className="text-[#7B3AFF]" /> Riwayat
                </button>
                <div className="pt-2 border-t border-slate-100 my-2"></div>
                <button
                  onClick={() => { setShowSidebar(false); setShowApiKeyModal(true); }}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-slate-700 font-medium hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  <Key size={20} className="text-pink-500" /> API Key AI Studio
                </button>
                <button
                  onClick={() => { setShowSidebar(false); startTour(); }}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-slate-700 font-medium hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  <HelpCircle size={20} className="text-emerald-500" /> Tutorial Penggunaan
                </button>
                <button
                  onClick={() => { setShowSidebar(false); setShowGiftModal(true); }}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-slate-700 font-medium hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  <Gift size={20} className="text-[#FFB800]" /> Gift
                </button>
                <button
                  onClick={() => { setShowSidebar(false); onNavigate('profile'); }}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-slate-700 font-medium hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  <User size={20} className="text-slate-500" /> Profil Saya
                </button>
              </div>
              
              <div className="p-6 border-t border-slate-100 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
                <div className="bg-slate-50 rounded-xl p-4 flex items-center gap-3 border border-slate-100">
                  <img src={user?.photoURL || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop"} alt="User" className="w-10 h-10 rounded-full border border-white shadow-sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-bold text-slate-900 truncate">{user?.displayName || 'User'}</p>
                    <p className="text-[11px] text-slate-500 font-medium truncate">{user?.email || 'user@example.com'}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      </div>
      {/* Notifications Modal */}
      <AnimatePresence>
        {showNotificationsModal && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowNotificationsModal(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100]"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={0.2}
              dragControls={dragControls}
              dragListener={false}
              onDragEnd={(e, info) => {
                if (info.offset.y > 100) {
                  setShowNotificationsModal(false);
                }
              }}
              className="fixed inset-x-0 bottom-0 bg-white z-[110] rounded-t-[32px] overflow-hidden flex flex-col max-h-[85dvh]"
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
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center">
                    <Bell size={20} />
                  </div>
                  <div>
                    <h3 className="text-[17px] font-bold text-slate-900">Notifikasi</h3>
                    <p className="text-[12px] text-slate-500">Pembaruan terkini</p>
                  </div>
                </div>
              </div>
              <div className="px-6 flex-1 overflow-y-auto space-y-4 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
                {recentNews.length > 0 ? recentNews.map((news) => (
                  <div key={news.id} className="bg-white rounded-[20px] p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 flex gap-4 text-left">
                    <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center flex-shrink-0 relative overflow-hidden">
                      <img src={news.image} className="absolute inset-0 w-full h-full object-cover" alt="" />
                    </div>
                    <div>
                      <h4 className="text-[14px] font-bold text-slate-900 mb-0.5 line-clamp-1">{news.title}</h4>
                      <p className="text-[12px] text-slate-500 font-medium line-clamp-2 mb-1.5">Berita baru berhasil dibuat dalam kategori {news.category}.</p>
                      <p className="text-[10px] text-slate-400 font-semibold">{news.time}</p>
                    </div>
                  </div>
                )) : (
                  <div className="text-center text-slate-500 py-10">Belum ada aktivitas berita.</div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      {/* API Key Modal */}
      <AnimatePresence>
        {showApiKeyModal && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowApiKeyModal(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={0.2}
              dragControls={dragControls}
              dragListener={false}
              onDragEnd={(e, info) => {
                if (info.offset.y > 100) {
                  setShowApiKeyModal(false);
                }
              }}
              className="fixed inset-x-0 bottom-0 bg-white z-[110] rounded-t-[32px] overflow-hidden flex flex-col max-h-[85dvh]"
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
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                    <Key size={20} />
                  </div>
                  <h3 className="text-[17px] font-bold text-slate-900">API Key AI Studio</h3>
                </div>
              </div>
              <div className="px-6 flex-1 overflow-y-auto pb-[max(2.5rem,env(safe-area-inset-bottom))]">
                <p className="text-[13px] text-slate-500 mb-6 leading-relaxed">
                  Silahkan masukkan API Key Anda dari Google AI Studio. Key disimpan secara lokal di browser Anda. <br/><br/>
                  <b>Tips Limit:</b> Gunakan dengan bijak agar key Anda (Limit gratis) dapat awet lebih lama.
                </p>
                <input 
                  type="text" 
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="AIzaSyB..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-[16px] px-5 py-4 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 focus:border-[#0056FF] transition-all font-medium text-slate-800 mb-6"
                />
                <button
                  onClick={handleSaveApiKey}
                  disabled={!apiKey.trim()}
                  className="w-full bg-[#0056FF] hover:bg-blue-700 text-white font-bold py-4 rounded-[16px] text-[15px] transition-all disabled:opacity-50 mt-auto"
                >
                  Simpan API Key
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Gift Modal */}
      <AnimatePresence>
        {showGiftModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowGiftModal(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100]"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={0.2}
              dragControls={dragControls}
              dragListener={false}
              onDragEnd={(e, info) => {
                if (info.offset.y > 100) {
                  setShowGiftModal(false);
                }
              }}
              className="fixed inset-x-0 bottom-0 bg-white z-[110] rounded-t-[32px] overflow-hidden flex flex-col max-h-[85dvh]"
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
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center">
                    <Gift size={20} />
                  </div>
                  <h3 className="text-[17px] font-bold text-slate-900">Gift / Dukungan</h3>
                </div>
              </div>
              <div className="px-6 flex-1 overflow-y-auto pb-[max(2.5rem,env(safe-area-inset-bottom))]">
                <p className="text-[14px] text-slate-600 mb-6 leading-relaxed">
                  Dukung pengembangan aplikasi ini dengan berdonasi melalui transfer bank di bawah ini:
                </p>
                <div className="bg-slate-50 border border-slate-200 rounded-[16px] p-5 mb-6">
                  <p className="text-[13px] text-slate-500 font-medium mb-1">Bank BSI</p>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[20px] font-bold text-slate-900 mb-0.5 tracking-wide">7335435332</p>
                      <p className="text-[14px] text-slate-700 font-medium">Habib Ismail Al Qadri</p>
                    </div>
                    <button 
                      onClick={() => navigator.clipboard.writeText('7335435332')}
                      className="w-10 h-10 bg-white border border-slate-200 text-slate-500 rounded-xl flex items-center justify-center hover:bg-slate-100 hover:text-slate-800 transition-colors shadow-sm"
                    >
                      <Copy size={16} />
                    </button>
                  </div>
                </div>
                <button
                  onClick={() => setShowGiftModal(false)}
                  className="w-full bg-[#0056FF] hover:bg-blue-700 text-white font-bold py-4 rounded-[16px] text-[15px] transition-all mt-auto"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Tutorial Modal */}
      <AnimatePresence>
        {showTutorialModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowTutorialModal(false);
                setTutorialStep(0);
              }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100]"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={0.2}
              dragControls={dragControls}
              dragListener={false}
              onDragEnd={(e, info) => {
                if (info.offset.y > 100) {
                  setShowTutorialModal(false);
                  setTutorialStep(0);
                }
              }}
              className="fixed inset-x-0 bottom-0 bg-white z-[110] rounded-t-[32px] overflow-hidden flex flex-col max-h-[85dvh]"
            >
              <div 
                className="absolute top-0 left-1/2 -translate-x-1/2 cursor-grab active:cursor-grabbing touch-none z-[120]"
                onPointerDown={(e) => dragControls.start(e)}
              >
                <svg width="140" height="32" viewBox="0 0 140 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-[0_4px_10px_rgba(16,185,129,0.3)]">
                  <path d="M0 0 H140 C110 0 100 28 73 31 C71 31.2 69 31.2 67 31 C40 28 30 0 0 0 Z" fill="url(#drag_gradient_tutorial)"/>
                  <path d="M62 10 L70 16 L78 10" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.9"/>
                  <path d="M64 16 L70 21 L76 16" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
                  <defs>
                    <linearGradient id="drag_gradient_tutorial" x1="0" y1="0" x2="140" y2="0" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#10b981" />
                      <stop offset="1" stopColor="#34d399" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <div className="p-6 pt-12 flex items-center justify-between sticky top-0 bg-white z-[115]">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 ${tutorialSlides[tutorialStep].bg} ${tutorialSlides[tutorialStep].color} rounded-xl flex items-center justify-center`}>
                    <HelpCircle size={20} />
                  </div>
                  <h3 className="text-[17px] font-bold text-slate-900">Tutorial Penggunaan</h3>
                </div>
                <div className="flex gap-1.5">
                  {tutorialSlides.map((_, i) => (
                    <div 
                      key={i} 
                      className={`h-2 rounded-full transition-all duration-300 ${i === tutorialStep ? 'w-6 bg-emerald-500' : 'w-2 bg-slate-200'}`}
                    />
                  ))}
                </div>
              </div>
              <div className="px-6 flex-1 overflow-y-auto pb-[max(2.5rem,env(safe-area-inset-bottom))] flex flex-col items-center justify-center min-h-[350px]">
                
                <AnimatePresence mode="wait">
                  <motion.div
                    key={tutorialStep}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col items-center w-full text-center"
                  >
                    <div className={`w-24 h-24 ${tutorialSlides[tutorialStep].bg} ${tutorialSlides[tutorialStep].color} rounded-[24px] flex items-center justify-center mb-6`}>
                      {tutorialSlides[tutorialStep].icon}
                    </div>
                    <h4 className="text-[20px] font-bold text-slate-900 mb-3">{tutorialSlides[tutorialStep].title}</h4>
                    <p className="text-[14px] text-slate-500 leading-relaxed max-w-[280px]">
                      {tutorialSlides[tutorialStep].desc}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="w-full mt-10 grid grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      if (tutorialStep > 0) setTutorialStep(prev => prev - 1);
                      else {
                        setShowTutorialModal(false);
                        setTutorialStep(0);
                      }
                    }}
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-4 rounded-[16px] text-[15px] transition-all"
                  >
                    {tutorialStep === 0 ? 'Lewati' : 'Sebelumnya'}
                  </button>
                  <button
                    onClick={() => {
                      if (tutorialStep < tutorialSlides.length - 1) setTutorialStep(prev => prev + 1);
                      else {
                        setShowTutorialModal(false);
                        setTutorialStep(0);
                      }
                    }}
                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-4 rounded-[16px] text-[15px] transition-all shadow-[0_4px_12px_rgba(16,185,129,0.3)]"
                  >
                    {tutorialStep === tutorialSlides.length - 1 ? 'Selesai' : 'Selanjutnya'}
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Public News detail Modal */}
      <AnimatePresence>
        {selectedNews && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/60 z-[100] backdrop-blur-sm"
              onClick={() => setSelectedNews(null)}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={0.2}
              dragControls={dragControls}
              dragListener={false}
              onDragEnd={(e, info) => {
                if (info.offset.y > 100) {
                  setSelectedNews(null);
                }
              }}
              className="fixed inset-x-0 bottom-0 bg-white rounded-t-[32px] z-[110] flex flex-col shadow-2xl pt-8 pb-0 px-6 h-[85dvh] overflow-hidden"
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
              
              <div className="flex-1 overflow-y-auto scrollbar-hide pb-[max(4rem,env(safe-area-inset-bottom)+2rem)]">
                <div className="flex justify-between items-start mb-4 gap-2 mt-6">
                  <span className="text-[12px] font-bold px-3 py-1.5 rounded-md whitespace-nowrap bg-blue-50 text-blue-600 shrink-0">
                    {selectedNews.category}
                  </span>
                  <button onClick={() => {
                    if (navigator.share) {
                      navigator.share({ title: selectedNews.title, text: `${selectedNews.title}\n\n${selectedNews.content}` }).catch(() => {});
                    } else {
                      setAlertConfig({ isOpen: true, title: 'Tidak Dukung', message: 'Fitur bagikan tidak didukung di browser ini.', type: 'info' });
                    }
                  }} className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg text-sm font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap">
                    <Feather size={16}/> Bagikan
                  </button>
                </div>

                <div className="flex border border-slate-100 mb-6 bg-slate-50/50 rounded-[12px] p-1 gap-1 relative z-0 mt-4">
                   <div className="absolute inset-y-1 w-[calc(50%-4px)] bg-white rounded-[10px] shadow-sm transition-transform duration-300 ease-in-out -z-10" style={{ transform: newsViewMode === 'visual' ? 'translateX(0)' : 'translateX(100%)', left: '4px' }}></div>
                   <button 
                     onClick={() => setNewsViewMode('visual')}
                     className={`flex-1 py-2.5 text-[13px] font-bold text-center rounded-[10px] transition-colors ${newsViewMode === 'visual' ? 'text-[#0056FF]' : 'text-slate-500'}`}
                   >Visual (Publikasi)</button>
                   <button 
                     onClick={() => setNewsViewMode('raw')}
                     className={`flex-1 py-2.5 text-[13px] font-bold text-center rounded-[10px] transition-colors ${newsViewMode === 'raw' ? 'text-[#0056FF]' : 'text-slate-500'}`}
                   >Mentahan (Teks)</button>
                </div>

                {newsViewMode === 'raw' ? (
                  <div className="bg-slate-900 border border-slate-800 rounded-[20px] mb-6 overflow-hidden relative">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950">
                      <span className="text-[12px] font-medium text-slate-400">Teks Mentahan Berita (HTML)</span>
                      <button onClick={() => {
                        try {
                          const rawText = `<h1>${selectedNews.title}</h1>\n\n${selectedNews.summary ? `<p><strong>Ringkasan:</strong> ${selectedNews.summary}</p>\n\n` : ''}${marked.parse(selectedNews.content || '')}`;
                          navigator.clipboard.writeText(rawText);
                          setAlertConfig({ isOpen: true, title: 'Disalin', message: 'Teks HTML berhasil disalin.', type: 'success' });
                        } catch(e){}
                      }} className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 text-[12px] font-medium bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg">
                        <Copy size={14}/> Salin Semua HTML
                      </button>
                    </div>
                    <textarea 
                      readOnly
                      value={`<h1>${selectedNews.title}</h1>\n\n${selectedNews.summary ? `<p><strong>Ringkasan:</strong> ${selectedNews.summary}</p>\n\n` : ''}${marked.parse(selectedNews.content || '')}`}
                      className="w-full bg-slate-900 text-slate-300 font-mono text-[13px] p-5 min-h-[400px] outline-none resize-y leading-relaxed"
                    />
                  </div>
                ) : (
                  <>
                    <div className="bg-slate-50 p-4 sm:p-5 rounded-[20px] mb-6">
                      <h2 className="text-[18px] sm:text-[22px] font-black text-slate-900 leading-[1.3] mb-3">
                        {selectedNews.title}
                      </h2>
                      {selectedNews.summary && (
                        <p className="text-[13px] sm:text-[14px] text-slate-600 leading-relaxed font-medium">
                          {selectedNews.summary}
                        </p>
                      )}
                    </div>

                    <div className={`text-[15.5px] text-slate-800 leading-[1.85] font-medium transition-all duration-300 [&>p]:mb-5 [&>h1]:font-bold [&>h1]:text-[24px] [&>h1]:text-slate-900 [&>h1]:mt-8 [&>h1]:mb-4 [&>h2]:font-bold [&>h2]:text-[20px] [&>h2]:text-slate-900 [&>h2]:mt-8 [&>h2]:mb-4 [&>h3]:font-bold [&>h3]:text-[18px] [&>h3]:text-slate-900 [&>h3]:mt-6 [&>h3]:mb-3 [&>ul]:list-disc [&>ul]:ml-6 [&>ul]:mb-5 [&>ul>li]:mb-2 [&>ul>li]:pl-1 [&>ol]:list-decimal [&>ol]:ml-6 [&>ol]:mb-5 [&>ol>li]:mb-2 [&>ol>li]:pl-1 [&>strong]:font-bold [&>strong]:text-slate-900 [&>blockquote]:border-l-4 [&>blockquote]:border-[#0056FF] [&>blockquote]:bg-[#0056FF]/5 [&>blockquote]:py-2 [&>blockquote]:pl-4 [&>blockquote]:pr-3 [&>blockquote]:mb-5 [&>blockquote]:italic [&>blockquote]:text-slate-700 [&>blockquote]:rounded-r-lg`}>
                      <ReactMarkdown>{selectedNews.content?.replace(/\n(?![\n])/g, '\n\n') || 'Konten belum tersedia.'}</ReactMarkdown>
                    </div>
                  </>
                )}
                
                {(selectedNews.metaTitle || selectedNews.socialCaption) && (
                  <div className="mt-8 space-y-4">
                    {selectedNews.metaTitle && (
                      <div className="bg-white border text-sm border-slate-200 p-4 rounded-2xl shadow-sm">
                        <h4 className="font-bold text-slate-900 mb-2">🔍 SEO Metadata</h4>
                        <div className="space-y-1">
                          <p className="text-slate-600"><span className="font-semibold text-slate-800">Title:</span> {selectedNews.metaTitle}</p>
                          <p className="text-slate-600"><span className="font-semibold text-slate-800">Deskripsi:</span> {selectedNews.metaDescription}</p>
                          <p className="text-slate-600"><span className="font-semibold text-slate-800">Keywords:</span> {selectedNews.keywords}</p>
                        </div>
                      </div>
                    )}
                    {selectedNews.socialCaption && (
                      <div className="bg-blue-50/50 border text-sm border-blue-100 p-4 rounded-2xl">
                        <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-2"><Feather size={14}/> Caption Sosial Media</h4>
                        <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{selectedNews.socialCaption}</p>
                      </div>
                    )}
                  </div>
                )}
                
                <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                      <User size={18} />
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400 font-semibold mb-0.5">Dibuat oleh</p>
                      <p className="text-[13px] font-bold text-slate-900">{selectedNews.authorId === user?.uid ? 'Saya' : (selectedNews.authorName || 'Pengguna')}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-400 font-semibold mb-0.5">Diterbitkan pada</p>
                    <p className="text-[12px] font-semibold text-slate-700">{selectedNews.time}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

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
