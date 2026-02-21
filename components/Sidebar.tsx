import React from 'react';
import { View, User, UserRole } from '../types';
import { ICONS } from '../constants';
import Logo from './Logo';

interface SidebarProps {
  currentView: View;
  setView: (view: View) => void;
  lang: 'ar' | 'en';
  enabledFeatures: View[];
  onLogout: () => void;
  currentUser: User; // Added currentUser to check permissions
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, setView, lang, enabledFeatures, onLogout, currentUser }) => {
  const isAr = lang === 'ar';
  
  // 1. Define Main (Fixed) Item - Updated Icon to LayoutDashboard for "Main Dashboard" concept
  const mainItem = { id: 'sample-registration' as View, icon: ICONS.LayoutDashboard, label: isAr ? 'لوحة التحكم الرئيسية' : 'Main Dashboard' };

  // 2. Define Scrollable Items
  const scrollableItems = [
    { id: 'home' as View, icon: ICONS.Plus, label: isAr ? 'تسجيل عينة جديدة' : 'New Sample Entry' }, // Changed Icon to Plus for Entry
    { id: 'dashboard' as View, icon: ICONS.BarChart, label: isAr ? 'التقارير والإحصائيات' : 'Reports & Stats' }, // Changed Icon to BarChart
    { id: 'inventory' as View, icon: ICONS.Filter, label: isAr ? 'سجل العينات' : 'Inventory' },
    { id: 'hold-cases' as View, icon: ICONS.FileText, label: isAr ? 'تسجيل Hold' : 'Hold Entry' },
    { id: 'register-pending-cases' as View, icon: ICONS.Register, label: isAr ? 'سجل الحالات المعلقة' : 'Pending Registry' },
    { id: 'hold-dashboard' as View, icon: ICONS.Activity, label: isAr ? 'إحصائيات Hold' : 'Hold Dashboard' },
    { id: 'staff-evaluation' as View, icon: ICONS.Star, label: isAr ? 'تقييم الموظفين' : 'Staff Evaluation' },
    { id: 'settings' as View, icon: ICONS.Settings, label: isAr ? 'إدارة النظام' : 'Settings' },
  ];

  // Helper to check permissions
  const hasAccess = (itemId: View) => 
    enabledFeatures.includes(itemId) && 
    (currentUser.role === UserRole.ADMIN || (currentUser.permissions && currentUser.permissions.includes(itemId)));

  // FORCE SHOW: Main Dashboard is always visible (Pinned)
  const showMain = true;
  const visibleItems = scrollableItems.filter(item => hasAccess(item.id));

  const renderMenuItem = (item: typeof mainItem, isFixed: boolean = false) => (
    <button
      key={item.id}
      onClick={() => setView(item.id)}
      className={`w-full flex items-center px-4 py-3.5 rounded-xl transition-all duration-300 group relative overflow-hidden
        ${currentView === item.id 
          ? 'bg-blue-600 text-white shadow-xl shadow-blue-200/50 scale-[1.02]' 
          : isFixed
            ? 'bg-slate-50 text-blue-800 font-black border border-blue-100 hover:bg-blue-50' // Distinct bold style for fixed main item
            : 'text-slate-500 hover:bg-slate-50 hover:text-blue-600'
        }`}
    >
      {currentView === item.id && (
        <div className="absolute right-0 top-0 bottom-0 w-1.5 bg-blue-300 rounded-l-full"></div>
      )}
      <item.icon className={`w-5 h-5 ${currentView === item.id ? 'text-white' : (isFixed ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600')} transition-colors duration-300`} />
      <span className={`mr-3 font-bold text-sm ${isAr ? 'text-right' : 'text-left'}`}>
        {item.label}
      </span>
    </button>
  );

  return (
    <aside className="w-64 bg-white border-l border-slate-200 flex flex-col h-screen sticky top-0 shadow-sm z-50 overflow-hidden">
      <div className="p-8 flex flex-col items-center justify-center border-b border-slate-50 gap-3 bg-white z-10">
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center p-2 shadow-lg shadow-blue-100">
          <Logo color="#FFFFFF" className="w-full h-full" />
        </div>
        <div className="text-center">
          <span className="text-lg font-black text-slate-800 tracking-tight block leading-tight">LabFreeze Portal</span>
          <span className="text-[10px] text-blue-500 uppercase tracking-widest font-black">Management System</span>
        </div>
      </div>

      {/* Fixed Main Section (Non-scrolling) */}
      {showMain && (
        <div className="px-4 mt-4 pb-2 border-b border-slate-100 bg-white z-20">
          <div className="mb-2 px-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">{isAr ? 'الوصول السريع' : 'Quick Access'}</div>
          {renderMenuItem(mainItem, true)}
        </div>
      )}

      {/* Scrollable Nav Section */}
      <nav className="flex-1 mt-2 px-4 space-y-1.5 overflow-y-auto custom-scrollbar pt-2 pb-4">
        {visibleItems.map(item => renderMenuItem(item))}
        
        {visibleItems.length === 0 && !showMain && (
          <div className="text-center p-4 text-slate-400 text-xs font-bold">
            {isAr ? 'لا توجد صلاحيات لعرض الصفحات' : 'No accessible pages'}
          </div>
        )}
      </nav>

      <div className="p-6 space-y-3 border-t border-slate-50 bg-slate-50/30">
        <button 
          type="button"
          onClick={onLogout}
          className="w-full flex items-center px-4 py-3 rounded-xl text-rose-500 hover:bg-rose-100 hover:text-rose-600 font-black transition-all group active:scale-95 cursor-pointer"
        >
          <ICONS.ToggleRight className="w-5 h-5 rotate-180 group-hover:-translate-x-1 transition-transform" />
          <span className="mr-3 text-sm">{isAr ? 'خروج من النظام' : 'Sign Out'}</span>
        </button>
        <div className="text-[9px] text-slate-300 text-center font-mono font-bold uppercase tracking-[0.3em] mt-2">
          Version 2.9.6 Build
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;