import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Lock, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import toast, { Toaster } from 'react-hot-toast';

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useStore(state => state.login);
  const currentUser = useStore(state => state.currentUser);
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Redirect if already logged in
  React.useEffect(() => {
    if (currentUser) {
      if (currentUser.role === 'kadiv') navigate('/kadiv');
      else if (currentUser.role === 'minbi') navigate('/minbi');
      else navigate('/crew');
    }
  }, [currentUser, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const success = await login(username, password);
    if (success) {
      toast.success('Login berhasil!');
    } else {
      toast.error('Username atau password salah!');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-[#0B0E14]">
      <Toaster position="top-center" />
      {/* Background Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-600/30 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-cyan-600/30 rounded-full blur-[120px]" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card w-full max-w-md p-8 relative z-10 bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-2xl"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center font-bold text-3xl shadow-[0_0_30px_rgba(59,130,246,0.5)] mb-4 text-white">
            G
          </div>
          <h1 className="text-2xl font-bold text-white tracking-wide">GenBI UNG</h1>
          <p className="text-slate-400 text-sm">Content Planning System</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-300 ml-1">Username</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input 
                type="text" 
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Masukkan username..." 
                className="glass-input w-full pl-10 bg-black/20 border border-white/10 text-white rounded-xl p-3 focus:border-blue-500 focus:outline-none transition-colors"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-300 ml-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input 
                type="password" 
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Masukkan password..." 
                className="glass-input w-full pl-10 bg-black/20 border border-white/10 text-white rounded-xl p-3 focus:border-blue-500 focus:outline-none transition-colors"
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="w-full mt-4 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold py-3 px-4 rounded-xl shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all flex items-center justify-center gap-2 group"
          >
            Masuk
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </form>


      </motion.div>
    </div>
  );
}
