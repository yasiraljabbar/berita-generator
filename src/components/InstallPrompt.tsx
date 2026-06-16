// Author: Habib Ismail Al Qadri
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Share, PlusSquare, Download } from 'lucide-react';

export default function InstallPrompt() {
  const [showPrompt, setShowPrompt] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Check if already dismissed
    if (localStorage.getItem('pwaPromptDismissed') === 'true') {
      return;
    }

    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true) {
      return;
    }

    // Check if device is iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    if (isIOSDevice) {
      // Show for iOS after a slight delay
      setTimeout(() => setShowPrompt(true), 1500);
    } else {
      // Listen for Android/Chrome install prompt
      const handleBeforeInstallPrompt = (e: any) => {
        e.preventDefault();
        setDeferredPrompt(e);
        setTimeout(() => setShowPrompt(true), 1500);
      };

      window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

      return () => {
        window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      };
    }
  }, []);

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('pwaPromptDismissed', 'true');
  };

  const handleInstall = async () => {
    if (isIOS) {
      // iOS doesn't support programmatic install, the UI will guide them
      return;
    }

    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        console.log('User accepted the install prompt');
        setShowPrompt(false);
      } else {
        console.log('User dismissed the install prompt');
      }
      setDeferredPrompt(null);
    }
  };

  if (!showPrompt) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] bg-slate-900/60 backdrop-blur-sm flex items-end justify-center sm:items-center p-4"
        onClick={handleDismiss}
      >
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="bg-white rounded-[32px] w-full max-w-[400px] p-6 shadow-2xl overflow-hidden relative"
          onClick={(e) => e.stopPropagation()}
        >
          <button 
            onClick={handleDismiss}
            className="absolute top-4 right-4 p-2 bg-slate-100 rounded-full text-slate-500 hover:bg-slate-200 transition-colors"
          >
            <X size={20} />
          </button>
          
          <div className="flex flex-col items-center text-center space-y-4 mb-6 mt-4">
            <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center p-4 shadow-sm border border-blue-100">
               <img src="/logo.png" alt="Logo" className="w-full h-full object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement!.innerHTML = '<div class="w-10 h-10 bg-blue-600 rounded-xl"></div>'; }} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Install Aplikasi</h2>
              <p className="text-slate-500 mt-2 text-[14px] leading-relaxed">
                Tambahkan Generator Berita ke layar utama Anda untuk akses lebih cepat dan pengalaman aplikasi yang lebih baik.
              </p>
            </div>
          </div>

          {isIOS ? (
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-6">
              <p className="text-sm font-semibold text-slate-700 mb-3">Cara install di iOS:</p>
              <ol className="text-sm text-slate-600 space-y-3">
                <li className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-blue-600 flex-shrink-0">
                    <Share size={16} />
                  </div>
                  <span>Tekan tombol <strong>Bagikan (Share)</strong> di menu bawah Safari.</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-blue-600 flex-shrink-0">
                    <PlusSquare size={16} />
                  </div>
                  <span>Gulir ke bawah dan pilih <strong>"Tambah ke Layar Utama"</strong>.</span>
                </li>
              </ol>
            </div>
          ) : (
            <button 
              onClick={handleInstall}
              className="w-full bg-[#0056FF] text-white font-bold py-4 rounded-[16px] flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors shadow-[0_4px_20px_rgba(0,86,255,0.3)] mb-2"
            >
              <Download size={20} />
              Install Sekarang
            </button>
          )}
          
          <button 
            onClick={handleDismiss}
            className="w-full text-slate-500 font-bold py-3 text-sm hover:text-slate-700 transition-colors"
          >
            Lain Kali
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
