// Author: Habib Ismail Al Qadri
import { useState } from 'react';
import { motion } from 'motion/react';
import { Feather, Mail, Lock, LogIn, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../lib/auth';

interface LoginPageProps {
  onSwitchToRegister: () => void;
}

export default function LoginPage({ onSwitchToRegister }: LoginPageProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Login gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0A1A44] via-[#051C47] to-[#0A3D9E] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="bg-white/95 backdrop-blur-xl rounded-[32px] p-8 shadow-2xl border border-white/20">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-[#0056FF] to-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/30">
              <Feather size={28} className="text-white" />
            </div>
            <h1 className="text-[24px] font-bold text-slate-900">Generator Berita</h1>
            <p className="text-[14px] text-slate-500 mt-1">Masuk untuk melanjutkan</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 border border-red-200 text-red-600 text-[13px] font-medium px-4 py-3 rounded-[14px]"
              >
                {error}
              </motion.div>
            )}

            <div>
              <label className="block text-[12px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Email / Username</label>
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-[16px] pl-11 pr-4 py-3.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 focus:border-[#0056FF] transition-all text-slate-800 font-medium placeholder-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Password</label>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={1}
                  className="w-full bg-slate-50 border border-slate-200 rounded-[16px] pl-11 pr-11 py-3.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 focus:border-[#0056FF] transition-all text-slate-800 font-medium placeholder-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className="w-full bg-[#0056FF] hover:bg-blue-700 disabled:bg-[#0056FF]/50 text-white font-semibold py-4 rounded-[16px] flex items-center justify-center gap-2 transition-all text-[15px] shadow-lg shadow-blue-500/20"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <><LogIn size={20} /> Masuk</>
              )}
            </motion.button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-[13px] text-slate-500">
              Belum punya akun?{' '}
              <button onClick={onSwitchToRegister} className="text-[#0056FF] font-bold hover:underline">
                Daftar
              </button>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
