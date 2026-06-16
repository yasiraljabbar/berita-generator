// Author: Habib Ismail Al Qadri
import { Home as HomeIcon, Edit3, FileText, History, User, Shield } from 'lucide-react';
import { motion } from 'motion/react';

interface BottomNavProps {
  currentTab: string;
  onChange: (tab: string) => void;
  isAdmin?: boolean;
}

export default function BottomNav({ currentTab, onChange, isAdmin }: BottomNavProps) {
  const tabs = [
    { id: 'home', label: 'Beranda', icon: HomeIcon },
    { id: 'create', label: 'Buat', icon: Edit3 },
    { id: 'news', label: 'Berita', icon: FileText },
    { id: 'history', label: 'Riwayat', icon: History },
    { id: 'profile', label: 'Profil', icon: User },
  ];

  const adminTab = { id: 'admin', label: 'Admin', icon: Shield };

  const displayTabs = isAdmin ? [...tabs.slice(0, 2), adminTab, ...tabs.slice(2)] : tabs;

  return (
    <div className="absolute bottom-0 w-full bg-white/90 backdrop-blur-md border-t border-slate-100 flex justify-between items-center px-2 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] z-[90]">
      {displayTabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = currentTab === tab.id;
        return (
          <motion.button
            key={tab.id}
            id={`nav-${tab.id}`}
            whileTap={{ scale: 0.9 }}
            onClick={() => onChange(tab.id)}
            className={`flex flex-col items-center justify-center gap-1 w-14 transition-colors duration-200 ${
              isActive ? 'text-[#0056FF]' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <motion.div
               animate={isActive ? { y: -2, scale: 1.1 } : { y: 0, scale: 1 }}
               transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
            </motion.div>
            <span className={`text-[9px] font-bold ${isActive ? 'text-[#0056FF]' : 'text-slate-500'}`}>
              {tab.label}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
