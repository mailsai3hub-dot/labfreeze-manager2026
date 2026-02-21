import React from 'react';
import { ICONS } from '../constants';
import { User } from '../types';

interface HeaderProps {
  lang: 'ar' | 'en';
  setLang: (lang: 'ar' | 'en') => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  currentUser: User;
  isSyncing?: boolean;
}

const Header: React.FC<HeaderProps> = ({ lang, setLang, searchQuery, setSearchQuery, currentUser, isSyncing }) => {
  const isAr = lang === 'ar';
  
  return (
    <header className="h-28 bg-white border-b border-slate-200 px-12 flex items-center justify-between sticky top-0 z-30 shadow-sm backdrop-blur-md bg-white/90">
      <div className="flex items-center gap-10">
        <div className="flex flex-col">
          <h1 className="text-2xl font-black text-slate-800 tracking-tighter uppercase mb-0.5">Generations Genetics Labs</h1>
          <div className="flex items-center gap-3">
             <span className="text-[10px] font-black text-blue-600 uppercase tracking-[0.4em]">A Better Chance at Life</span>
             <div className={`flex items-center gap-2 bg-slate-50 px-3 py-1 rounded-full border border-slate-100 shadow-sm transition-all duration-300 ${isSyncing ? 'border-blue-200 bg-blue-50' : ''}`}>
                <div className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-blue-500 animate-ping' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'}`}></div>
                <span className={`text-[9px] font-black uppercase tracking-widest ${isSyncing ? 'text-blue-500' : 'text-slate-500'}`}>
                  {isSyncing ? (isAr ? 'جاري المزامنة...' : 'Syncing Cloud...') : (isAr ? 'متصل بالسحابة' : 'Cloud Connected')}
                </span>
             </div>
          </div>
        </div>

        {/* Global Search Bar */}
        <div className="hidden xl:flex relative group ml-4">
          <div className={`absolute inset-y-0 ${isAr ? 'right-4' : 'left-4'} flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors`}>
            <ICONS.Search className="w-4 h-4" />
          </div>
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAr ? 'بحث عالمي في السجل...' : 'Global inventory search...'}
            className={`bg-slate-50 border border-slate-100 rounded-2xl py-2.5 ${isAr ? 'pr-11 pl-6' : 'pl-11 pr-6'} w-64 focus:w-80 focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-300 outline-none transition-all text-xs font-bold`}
          />
        </div>
      </div>

      <div className="flex items-center gap-8">
        <button
          onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
          className="flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 hover:border-blue-400 transition-all text-slate-600 text-xs font-black shadow-sm"
        >
          <ICONS.Languages className="w-4 h-4 text-blue-500" />
          <span>{lang === 'ar' ? 'English Interface' : 'الواجهة العربية'}</span>
        </button>

        <div className={`flex items-center gap-4 ${isAr ? 'border-r pr-8' : 'border-l pl-8'} border-slate-200`}>
          <div className={`text-sm ${isAr ? 'text-left' : 'text-right'} hidden lg:block leading-tight`}>
            <p className="font-black text-slate-800 text-base">{currentUser.name}</p>
            <p className="text-[10px] text-blue-500 font-black uppercase tracking-widest mt-1">{currentUser.role} Control Panel</p>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 p-0.5 shadow-xl shadow-blue-100 transform hover:scale-105 transition-all cursor-pointer">
             <div className="w-full h-full rounded-[14px] overflow-hidden border-2 border-white/20">
                <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name)}&background=0056b3&color=fff&bold=true`} alt="Profile" className="w-full h-full object-cover" />
             </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;