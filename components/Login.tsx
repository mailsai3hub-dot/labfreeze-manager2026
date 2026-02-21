import React, { useState } from 'react';
import { ICONS } from '../constants';
import Logo from './Logo';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
  lang: 'ar' | 'en';
  users: User[];
  onReset: () => void;
}

const Login: React.FC<LoginProps> = ({ onLogin, lang, onReset }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');
  const isAr = lang === 'ar';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsVerifying(true);

    const u = username.trim();
    const p = password.trim();

    // Static Login (No Supabase)
    if (u === 'admin' && p === '1234') {
      onLogin({
        id: '1',
        username: 'admin',
        name: 'Administrator',
        role: 'admin',
      } as User);
      return;
    }

    setError(isAr ? 'بيانات الدخول غير صحيحة' : 'Invalid credentials');
    setIsVerifying(false);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden font-['Cairo']">
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ 
          backgroundImage: 'url("https://images.unsplash.com/photo-1579165466511-70e21ad10431?q=80&w=2070&auto=format&fit=crop")',
          filter: 'brightness(0.5)'
        }}
      ></div>
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900/60 to-black/80"></div>

      <div className="relative z-10 w-full max-w-md px-6">
        <div className="bg-white/10 backdrop-blur-2xl border border-white/20 p-8 rounded-[3rem] shadow-2xl">
          
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-white rounded-[1.5rem] p-2 mx-auto mb-4 shadow-xl flex items-center justify-center">
              <Logo color="#0056b3" className="w-full h-full" />
            </div>
            <h1 className="text-2xl font-black text-white mb-1">LabFreeze Manager</h1>
            <p className="text-blue-100/60 text-[10px] font-black tracking-[0.3em] uppercase">
              {isAr ? 'نظام إدارة المعامل المتكامل' : 'Integrated Lab Management'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-rose-500/30 border border-rose-500/50 text-white px-4 py-3 rounded-2xl text-xs font-bold text-center">
                {error}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[10px] font-black text-white/50 uppercase tracking-widest mr-2 ml-2">
                {isAr ? 'اسم المستخدم' : 'Username'}
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 focus:ring-4 focus:ring-blue-500/20 focus:border-blue-400 focus:bg-white/10 outline-none transition-all text-white font-bold"
                  placeholder="admin"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-white/50 uppercase tracking-widest mr-2 ml-2">
                {isAr ? 'كلمة المرور' : 'Password'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 focus:ring-4 focus:ring-blue-500/20 focus:border-blue-400 focus:bg-white/10 outline-none transition-all text-white font-bold"
                  placeholder="1234"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-4 text-white/40"
                >
                  {showPassword ? <ICONS.EyeOff className="w-5 h-5" /> : <ICONS.Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-2xl font-black text-lg shadow-xl transition-all mt-4"
            >
              {isAr ? 'دخول النظام' : 'Access System'}
            </button>
          </form>

          <div className="mt-4 text-center text-xs text-white/50">
            Username: admin | Password: 1234
          </div>

          <div className="mt-6 text-center">
            <button 
              onClick={onReset}
              className="text-[10px] text-rose-400 hover:underline"
            >
              {isAr ? 'إعادة تعيين البيانات' : 'Emergency Reset'}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Login;