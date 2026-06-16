// Author: Habib Ismail Al Qadri
import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Home as HomeIcon, Plus, FileText, History as HistoryIcon,
  User, BarChart3, LogOut, Shield, Feather, Key, Gift, HelpCircle, Copy, X
} from 'lucide-react';
import Home from './components/Home';
import BottomNav from './components/BottomNav';
import CreateNews from './components/CreateNews';
import NewsList from './components/NewsList';
import HistoryList from './components/HistoryList';
import Profile from './components/Profile';
import Dashboard from './components/Dashboard';
import InstallPrompt from './components/InstallPrompt';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import AdminPanel from './components/AdminPanel';
import { AuthProvider, useAuth } from './lib/auth';

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia(query).matches;
    }
    return false;
  });

  useEffect(() => {
    const mql = window.matchMedia(query);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [query]);

  return matches;
}

function AppContent() {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const { user, loading, logout } = useAuth();
  const [currentTab, setCurrentTab] = useState(() => {
    const path = window.location.pathname.replace('/', '');
    return ['home', 'create', 'news', 'history', 'profile', 'dashboard', 'admin'].includes(path) ? path : 'home';
  });
  const [showAuthRegister, setShowAuthRegister] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('geminiApiKey') || '');

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.replace('/', '');
      if (['home', 'create', 'news', 'history', 'profile', 'dashboard', 'admin'].includes(path)) {
        setCurrentTab(path);
      } else {
        setCurrentTab('home');
        window.history.replaceState(null, '', '/home');
      }
    };
    const path = window.location.pathname.replace('/', '');
    if (!['home', 'create', 'news', 'history', 'profile', 'dashboard', 'admin'].includes(path)) {
      window.history.replaceState(null, '', '/home');
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleSaveApiKey = () => {
    localStorage.setItem('geminiApiKey', apiKey);
    setShowApiKeyModal(false);
  };

  const handleTabChange = (tab: string) => {
    window.history.pushState(null, '', `/${tab}`);
    setCurrentTab(tab);
    setSidebarOpen(false);
  };

  if (loading) {
    return (
      <div className="flex flex-col h-screen items-center justify-center bg-[#E5E7EB]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    if (showAuthRegister) {
      return <RegisterPage onSwitchToLogin={() => setShowAuthRegister(false)} />;
    }
    return <LoginPage onSwitchToRegister={() => setShowAuthRegister(true)} />;
  }

  // ========== DESKTOP LAYOUT ==========
  if (isDesktop) {
    const navItems = [
      { id: 'home', label: 'Beranda', icon: HomeIcon },
      { id: 'create', label: 'Buat Berita', icon: Plus },
      { id: 'news', label: 'Daftar Berita', icon: FileText },
      { id: 'history', label: 'Riwayat', icon: HistoryIcon },
      { id: 'profile', label: 'Profil', icon: User },
      { id: 'dashboard', label: 'Dasbor', icon: BarChart3 },
    ];
    if (user?.role === 'admin') {
      navItems.push({ id: 'admin', label: 'Admin Panel', icon: Shield });
    }

    return (
      <div className="flex h-screen bg-[#E5E7EB]">
        {/* Sidebar */}
        <aside className="w-[260px] bg-white border-r border-slate-200 flex flex-col flex-shrink-0">
          <div className="p-6 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-[#0056FF] to-blue-400 rounded-xl flex items-center justify-center shadow-md">
                <Feather size={20} className="text-white" />
              </div>
              <div>
                <h1 className="text-[16px] font-bold text-slate-900 leading-tight">Generator</h1>
                <p className="text-[11px] text-blue-600 font-bold">Berita AI</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] font-medium transition-all ${
                  currentTab === item.id
                    ? 'bg-[#0056FF] text-white shadow-md shadow-blue-500/20'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <item.icon size={20} strokeWidth={currentTab === item.id ? 2.5 : 2} />
                <span>{item.label}</span>
                {item.id === 'admin' && (
                  <span className="ml-auto bg-purple-100 text-purple-600 text-[9px] font-bold px-1.5 py-0.5 rounded">ADMIN</span>
                )}
              </button>
            ))}
            <div className="pt-3 mt-3 border-t border-slate-100">
              <p className="px-4 pb-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Lainnya</p>
              <button
                onClick={() => setShowApiKeyModal(true)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all"
              >
                <Key size={20} /> API Key AI Studio
              </button>
              <button
                onClick={() => { handleTabChange('home'); setTimeout(() => { const event = new CustomEvent('start-tutorial'); window.dispatchEvent(event); }, 100); }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all"
              >
                <HelpCircle size={20} /> Tutorial
              </button>
              <button
                onClick={() => setShowGiftModal(true)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all"
              >
                <Gift size={20} /> Gift
              </button>
            </div>
          </nav>

          <div className="p-4 border-t border-slate-100">
            <div className="flex items-center gap-3 px-3 py-3 mb-2 bg-slate-50 rounded-xl">
              <img
                src={user?.photoURL || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop"}
                alt=""
                className="w-8 h-8 rounded-full border border-white shadow-sm"
              />
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-bold text-slate-900 truncate">{user?.displayName || 'User'}</p>
                <p className="text-[10px] text-slate-500 truncate">{user?.email}</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-[13px] font-medium text-red-500 hover:bg-red-50 transition-colors"
            >
              <LogOut size={16} /> Keluar
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          {currentTab === 'home' && <Home onNavigate={handleTabChange} />}
          {currentTab === 'create' && <CreateNews onNavigate={handleTabChange} />}
          {currentTab === 'news' && <NewsList />}
          {currentTab === 'history' && <HistoryList onNavigate={handleTabChange} />}
          {currentTab === 'profile' && <Profile onNavigate={handleTabChange} />}
          {currentTab === 'dashboard' && <Dashboard onNavigate={handleTabChange} />}
          {currentTab === 'admin' && user?.role === 'admin' && <AdminPanel />}
        </main>

        {/* API Key Modal */}
        <AnimatePresence>
          {showApiKeyModal && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowApiKeyModal(false)} className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100]" />
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="fixed inset-0 z-[110] flex items-center justify-center p-4">
                <div className="bg-white rounded-[24px] p-6 w-full max-w-md shadow-2xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                        <Key size={20} />
                      </div>
                      <h3 className="text-[17px] font-bold text-slate-900">API Key AI Studio</h3>
                    </div>
                    <button onClick={() => setShowApiKeyModal(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
                      <X size={20} />
                    </button>
                  </div>
                  <p className="text-[13px] text-slate-500 mb-4 leading-relaxed">
                    Masukkan API Key dari Google AI Studio. Disimpan lokal di browser.
                  </p>
                  <input type="text" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="AIzaSyB..." className="w-full bg-slate-50 border border-slate-200 rounded-[16px] px-5 py-4 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 focus:border-[#0056FF] transition-all font-medium text-slate-800 mb-4" />
                  <button onClick={handleSaveApiKey} disabled={!apiKey.trim()} className="w-full bg-[#0056FF] hover:bg-blue-700 text-white font-bold py-4 rounded-[16px] text-[15px] transition-all disabled:opacity-50">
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
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowGiftModal(false)} className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100]" />
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="fixed inset-0 z-[110] flex items-center justify-center p-4">
                <div className="bg-white rounded-[24px] p-6 w-full max-w-md shadow-2xl">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center">
                        <Gift size={20} />
                      </div>
                      <h3 className="text-[17px] font-bold text-slate-900">Gift / Dukungan</h3>
                    </div>
                    <button onClick={() => setShowGiftModal(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
                      <X size={20} />
                    </button>
                  </div>
                  <p className="text-[14px] text-slate-600 mb-4 leading-relaxed">Dukung pengembangan aplikasi ini dengan berdonasi:</p>
                  <div className="bg-slate-50 border border-slate-200 rounded-[16px] p-5 mb-4">
                    <p className="text-[13px] text-slate-500 font-medium mb-1">Bank BSI</p>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[20px] font-bold text-slate-900 mb-0.5 tracking-wide">7335435332</p>
                        <p className="text-[14px] text-slate-700 font-medium">Habib Ismail Al Qadri</p>
                      </div>
                      <button onClick={() => navigator.clipboard.writeText('7335435332')} className="w-10 h-10 bg-white border border-slate-200 text-slate-500 rounded-xl flex items-center justify-center hover:bg-slate-100 hover:text-slate-800 transition-colors shadow-sm">
                        <Copy size={16} />
                      </button>
                    </div>
                  </div>
                  <button onClick={() => setShowGiftModal(false)} className="w-full bg-[#0056FF] hover:bg-blue-700 text-white font-bold py-4 rounded-[16px] text-[15px] transition-all">Tutup</button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // ========== MOBILE LAYOUT (PWA) ==========
  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden text-gray-900 sm:bg-[#E5E7EB] sm:p-4 bg-white">
      <div className="flex flex-col flex-1 w-full mx-auto relative overflow-hidden transform-gpu sm:max-w-[400px] lg:max-w-[430px] sm:shadow-2xl sm:rounded-[40px] sm:h-[844px] sm:max-h-[calc(100dvh-32px)] sm:border-[12px] sm:border-gray-900 sm:ring-1 sm:ring-gray-200 bg-white">
        <div className="flex-1 overflow-x-hidden overflow-y-auto scrollbar-hide relative bg-slate-50 pb-[100px]">
          <AnimatePresence mode="popLayout" initial={false}>
            {currentTab === 'home' && <Home key="home" onNavigate={handleTabChange} />}
            {currentTab === 'create' && <CreateNews key="create" onNavigate={handleTabChange} />}
            {currentTab === 'news' && <NewsList key="news" />}
            {currentTab === 'history' && <HistoryList key="history" onNavigate={handleTabChange} />}
            {currentTab === 'profile' && <Profile key="profile" onNavigate={handleTabChange} />}
            {currentTab === 'dashboard' && <Dashboard key="dashboard" onNavigate={handleTabChange} />}
            {currentTab === 'admin' && user?.role === 'admin' && <AdminPanel key="admin" />}
          </AnimatePresence>
        </div>
        <BottomNav
          currentTab={currentTab}
          onChange={handleTabChange}
          isAdmin={user?.role === 'admin'}
        />
        <InstallPrompt />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
