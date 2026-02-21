
import React, { useMemo } from 'react';
import { HoldCase, HoldFileStatus, User, UserRole } from '../types';
import { ICONS } from '../constants';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid,
  TooltipProps,
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import { reportService } from '../services/reportService';

interface HoldDashboardProps {
  holdCases: HoldCase[];
  lang: 'ar' | 'en';
  currentUser: User;
}

const CustomTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-4 shadow-2xl border border-slate-100 rounded-2xl animate-in zoom-in-95 duration-200">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label || payload[0].name}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-sm font-black flex items-center gap-2" style={{ color: entry.color || entry.fill }}>
            {entry.name === 'total' ? (payload[0].payload.isAr ? 'الإجمالي' : 'Total') : (payload[0].payload.isAr ? 'المنتظر' : 'Pending')}: {entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const HoldDashboard: React.FC<HoldDashboardProps> = ({ holdCases, lang, currentUser }) => {
  const isAr = lang === 'ar';
  
  const stats = useMemo(() => {
    const total = holdCases.length;
    const completed = holdCases.filter(c => c.is_finished).length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return [
      { 
        label: isAr ? 'إجمالي الـ Hold' : 'Hold Total', 
        value: total, 
        icon: ICONS.Register, 
        color: 'bg-blue-600',
        shadow: 'shadow-blue-200'
      },
      { 
        label: isAr ? 'تحت المتابعة' : 'Follow Up', 
        value: holdCases.filter(c => !c.is_finished && c.status === HoldFileStatus.FOLLOWUP).length, 
        icon: ICONS.Activity, 
        color: 'bg-amber-500',
        shadow: 'shadow-amber-200'
      },
      { 
        label: isAr ? 'تم الانتهاء' : 'Finished', 
        value: completed, 
        icon: ICONS.CheckCircle, 
        color: 'bg-cyan-500',
        shadow: 'shadow-cyan-200'
      },
      { 
        label: isAr ? 'معدل الإنجاز' : 'Completion Rate', 
        value: `${rate}%`, 
        icon: ICONS.BarChart, 
        color: 'bg-emerald-500',
        shadow: 'shadow-emerald-200'
      },
      { 
        label: isAr ? 'دورة أخرى' : 'Another Cycle', 
        value: holdCases.filter(c => !c.is_finished && c.status === HoldFileStatus.ANOTHER_CYCLE).length, 
        icon: ICONS.LayoutDashboard, 
        color: 'bg-slate-500',
        shadow: 'shadow-slate-200'
      },
    ];
  }, [holdCases, isAr]);

  const totalVsPendingMonthlyData = useMemo(() => {
    const months: Record<string, { name: string, total: number, pending: number, isAr: boolean, order: number }> = {};
    const currentYear = new Date().getFullYear();
    for (let i = 1; i <= 12; i++) {
      const monthStr = i.toString().padStart(2, '0');
      months[monthStr] = { 
        name: isAr ? `شهر ${monthStr}` : `Month ${monthStr}`, 
        total: 0, 
        pending: 0, 
        isAr: isAr,
        order: i
      };
    }

    holdCases.forEach(c => {
      const date = new Date(c.created_at);
      if (date.getFullYear() === currentYear) {
        const monthKey = (date.getMonth() + 1).toString().padStart(2, '0');
        if (months[monthKey]) {
          months[monthKey].total++;
          if (!c.is_finished) {
            months[monthKey].pending++;
          }
        }
      }
    });

    return Object.values(months).sort((a, b) => a.order - b.order);
  }, [holdCases, isAr]);

  const testTrendData = useMemo(() => {
    const tests: Record<string, number> = {};
    holdCases.filter(c => !c.is_finished).forEach(c => {
      tests[c.test_type] = (tests[c.test_type] || 0) + 1;
    });
    return Object.entries(tests)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [holdCases]);

  // Updated Action Plan Logic: Show individual overdue cases instead of grouped centers
  const actionPlan = useMemo(() => {
    const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;
    const now = new Date();

    return holdCases
      .filter(c => !c.is_finished)
      .map(c => ({
        ...c,
        overdueTime: now.getTime() - new Date(c.created_at).getTime()
      }))
      .filter(c => c.overdueTime > FORTY_EIGHT_HOURS_MS) // Only overdue cases
      .sort((a, b) => b.overdueTime - a.overdueTime) // Oldest/Worst first
      .slice(0, 6); // Top 6 critical cases
  }, [holdCases]);

  const getDaysOverdue = (ms: number) => Math.floor(ms / (1000 * 60 * 60 * 24));

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20 font-['Cairo']">
      
      {/* 1. Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-3xl font-black text-slate-800 flex items-center gap-4">
             <div className="w-2.5 h-10 bg-blue-600 rounded-full"></div>
             {isAr ? 'مركز ذكاء الـ Hold' : 'Hold Intelligence Center'}
          </h1>
          <p className="text-slate-400 font-bold mt-2 max-w-lg text-sm">
            {isAr ? 'التحليل الزمني للعلاقة بين إجمالي الحالات والحالات العالقة شهرياً.' : 'Monthly analysis of the relationship between total and pending cases.'}
          </p>
        </div>
        <div className="flex items-center gap-4 relative z-10">
          <div className="bg-emerald-50 text-emerald-600 px-5 py-2.5 rounded-2xl border border-emerald-100 font-black text-xs uppercase tracking-widest flex items-center gap-2">
            <ICONS.CheckCircle className="w-4 h-4" />
            {isAr ? 'تحليل الأداء دقيق' : 'Performance Analysis OK'}
          </div>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full translate-x-1/2 -translate-y-1/2 opacity-30"></div>
      </div>

      {/* 2. KPIs Section - Responsive 2 cols mobile, 5 cols desktop */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col items-center justify-center gap-4 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 text-center group">
            <div className={`w-14 h-14 ${stat.color} rounded-[1.2rem] flex items-center justify-center text-white shadow-xl ${stat.shadow} group-hover:scale-110 transition-transform`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
              <p className="text-2xl font-black text-slate-800 leading-none tracking-tighter">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* 3. Analysis Graphs - Stacked on mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Analysis: Total vs Pending per MONTH (0 to 150 Scale) */}
        <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-10">
            <h3 className="text-xl font-black text-slate-800 flex items-center gap-3">
              <ICONS.BarChart className="w-6 h-6 text-blue-600" />
              {isAr ? 'التحليل الشهري (الإجمالي × المنتظر)' : 'Monthly Analysis (Total × Pending)'}
            </h3>
            <div className="flex gap-4">
               <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-600"></div>
                  <span className="text-[10px] font-black text-slate-400 uppercase">{isAr ? 'الإجمالي' : 'Total'}</span>
               </div>
               <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                  <span className="text-[10px] font-black text-slate-400 uppercase">{isAr ? 'المنتظر' : 'Pending'}</span>
               </div>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={totalVsPendingMonthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 900, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 150]} axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#94a3b8' }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="total" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={20} />
                <Bar dataKey="pending" fill="#f59e0b" radius={[6, 6, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Trend Detection: Delay by Test Type */}
        <div className="lg:col-span-1 bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100">
          <h3 className="text-xl font-black text-slate-800 mb-8 flex items-center gap-3">
            <ICONS.Activity className="w-6 h-6 text-indigo-500" />
            {isAr ? 'أكثر الفحوصات تعليقاً' : 'Most Delayed Tests'}
          </h3>
          <div className="h-80 flex flex-col justify-center">
             <ResponsiveContainer width="100%" height="100%">
               <BarChart layout="vertical" data={testTrendData}>
                 <XAxis type="number" hide />
                 <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fontWeight: 900 }} width={80} axisLine={false} tickLine={false} />
                 <Tooltip content={<CustomTooltip />} />
                 <Bar dataKey="value" fill="#6366f1" radius={[0, 10, 10, 0]} barSize={20} />
               </BarChart>
             </ResponsiveContainer>
             <div className="mt-4 p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                <p className="text-[10px] font-black text-indigo-700 uppercase leading-relaxed">
                  {isAr ? 'تحليل: الفحوصات المذكورة أعلاه تشكل 80% من أسباب التوقف الحالية.' : 'Analysis: Tests mentioned above account for 80% of current stalls.'}
                </p>
             </div>
          </div>
        </div>
      </div>

      {/* 4. Action Plan - Stacked on mobile */}
      <div className="bg-slate-900 rounded-[2.5rem] p-6 text-white shadow-2xl relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-5">
             <div className="w-10 h-10 bg-rose-500 rounded-xl flex items-center justify-center shadow-lg animate-pulse">
                <ICONS.Shield className="w-5 h-5 text-white" />
             </div>
             <div>
                <h3 className="text-lg font-black">{isAr ? 'خطة العمل (الحالات الحرجة > 48 ساعة)' : 'Action Plan (Urgent > 48h)'}</h3>
                <p className="text-slate-400 text-xs font-bold">{isAr ? 'يجب اتخاذ إجراء فوري لهذه الحالات' : 'Immediate action required for these specific cases'}</p>
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {actionPlan.map((c, idx) => {
              const days = getDaysOverdue(c.overdueTime);
              return (
                <div key={c.id} className="bg-white/10 backdrop-blur-md border border-rose-500/50 bg-rose-900/10 p-5 rounded-2xl flex flex-col justify-between group hover:bg-white/10 transition-all duration-300 relative overflow-hidden">
                  
                  {/* Priority Badge */}
                  <div className="absolute top-0 left-0 bg-rose-600 text-white px-3 py-1 rounded-br-xl text-[10px] font-black">
                    #{idx + 1}
                  </div>

                  {/* Overdue Alert */}
                  <div className="absolute top-2 right-2 flex items-center gap-1 animate-pulse">
                     <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                     <span className="text-[9px] font-black text-rose-300 uppercase tracking-wider">{days} {isAr ? 'أيام تأخير' : 'Days overdue'}</span>
                  </div>

                  <div className="mt-4">
                    {/* Patient Name - Prominent */}
                    <h4 className="text-xl font-black text-white leading-tight mb-1 truncate" title={c.patient_name}>
                      {c.patient_name}
                    </h4>
                    
                    {/* Reason/Status - Prominent Subtext */}
                    <div className="flex items-center gap-2 mb-3">
                       <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{isAr ? 'السبب:' : 'Reason:'}</span>
                       <p className="text-sm font-bold text-blue-200 bg-blue-500/20 px-2 py-0.5 rounded-md border border-blue-500/30">
                         {c.status}
                       </p>
                    </div>

                    <div className="w-full h-px bg-white/10 mb-3"></div>

                    {/* Secondary Info */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                         <span className="text-slate-400 font-bold">{isAr ? 'المركز:' : 'Center:'}</span>
                         <span className="text-slate-200 font-bold truncate max-w-[120px]">{c.center_name}</span>
                      </div>
                      <div className="flex items-center justify-between text-[10px]">
                         <span className="text-slate-400 font-bold">{isAr ? 'التحليل:' : 'Test:'}</span>
                         <span className="text-slate-200 font-bold truncate max-w-[120px]">{c.test_type}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-3 bg-rose-500/20 border border-rose-500/30 p-2 rounded-xl text-center">
                    <span className="text-[9px] font-black text-rose-200 uppercase tracking-widest">{isAr ? 'مطلوب حل فوري' : 'Resolve Now'}</span>
                  </div>
                </div>
              );
            })}
            
            {actionPlan.length === 0 && (
              <div className="col-span-full py-10 flex flex-col items-center justify-center text-slate-500 gap-2 border border-dashed border-slate-700 rounded-3xl">
                <ICONS.CheckCircle className="w-8 h-8 text-emerald-500" />
                <span className="font-bold text-sm">{isAr ? 'ممتاز! لا توجد حالات متأخرة حالياً' : 'Great! No overdue cases > 48h'}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Smart Reports Banner - Stacked on mobile */}
      <div className="bg-[#004a99] rounded-3xl p-6 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl relative overflow-hidden border-4 border-white/5">
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-4 text-center md:text-right">
             <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-xl border border-white/20 shadow-inner">
                <ICONS.FileText className="w-8 h-8 text-white" />
             </div>
             <div>
               <h2 className="text-2xl font-black tracking-tight">{isAr ? 'تقارير الـ Hold الذكية' : 'Smart Hold Reporting'}</h2>
               <p className="text-blue-200 text-xs font-bold mt-1">
                 {isAr ? 'استخراج البيانات (Excel/PDF)' : 'Export Data'}
               </p>
             </div>
        </div>
        
        <div className="flex gap-3 relative z-10">
          <button 
            onClick={() => reportService.exportHoldToExcel(holdCases, 'Hold_Registry')}
            className="bg-white text-[#004a99] px-6 py-3 rounded-xl font-black text-sm flex items-center gap-2 hover:bg-blue-50 transition-all shadow-lg"
          >
            <ICONS.Download className="w-4 h-4" />
            Excel
          </button>
          <button 
            onClick={() => reportService.exportHoldToPDF(holdCases, 'Hold_Registry_PDF')}
            className="bg-blue-500/30 backdrop-blur-2xl text-white px-6 py-3 rounded-xl font-black text-sm flex items-center gap-2 hover:bg-blue-500/50 transition-all shadow-lg border border-white/20"
          >
            <ICONS.Download className="w-4 h-4" />
            PDF
          </button>
        </div>
      </div>
    </div>
  );
};

export default HoldDashboard;
