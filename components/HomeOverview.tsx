import React, { useMemo } from 'react';
import { Sample, HoldCase, View, SampleStatus } from '../types';
import { ICONS, COLORS } from '../constants';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';

interface DashboardHomeProps {
  samples: Sample[];
  holdCases: HoldCase[];
  lang: 'ar' | 'en';
  setView: (view: View) => void;
  onAddSample?: () => void;
  onNavigate: (view: View, filter?: string) => void;
}

const DashboardHome: React.FC<DashboardHomeProps> = ({ 
  samples = [], 
  holdCases = [], 
  lang, 
  setView, 
  onAddSample, 
  onNavigate 
}) => {
  const isAr = lang === 'ar';

  // --- Helpers & Metrics ---
  const today = new Date();
  const isToday = (dateStr?: string) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return d.getDate() === today.getDate() &&
           d.getMonth() === today.getMonth() &&
           d.getFullYear() === today.getFullYear();
  };

  const totalInventory = samples.length;
  // Count active hold cases from the separate Hold Registry + Samples marked as Hold
  const onHoldCount = holdCases.filter(c => !c.is_finished).length + samples.filter(s => s.status === SampleStatus.HOLD).length;
  
  const movementsToday = 
    samples.filter(s => isToday(s.created_at)).length + 
    holdCases.filter(c => isToday(c.created_at)).length +
    samples.filter(s => s.finished_at && isToday(s.finished_at)).length;

  // Chart Data: Storage Distribution (by Tube Type) - Donut Chart Source
  const pieData = useMemo(() => {
    const counts: Record<string, number> = {};
    samples.forEach(s => {
      counts[s.tube_type] = (counts[s.tube_type] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [samples]);
  
  // Medical Blue Theme Palette for Donut Chart
  const COLORS_PIE = ['#0056b3', '#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#cbd5e1'];

  // Chart Data: Inventory Flow (Last 7 days)
  const barData = useMemo(() => {
    const days = [];
    for(let i=6; i>=0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const count = samples.filter(s => s.created_at.startsWith(dateStr)).length;
      days.push({
        name: d.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', { weekday: 'short' }),
        count
      });
    }
    return days;
  }, [samples, isAr]);

  // Recent Activity - STRICTLY SAMPLES TABLE ONLY
  const recentActivity = useMemo(() => {
    return samples
      .map(s => ({ 
        id: s.id, 
        type: 'sample', 
        name: s.patient_name, 
        status: s.status, 
        user: s.created_by, 
        time: s.created_at,
        displayId: s.patient_id
      }))
      .sort((a,b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 5);
  }, [samples]);

  // Active Hold Cases for the registry table
  const activeHoldCases = useMemo(() => {
    return holdCases
      .filter(c => !c.is_finished)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [holdCases]);

  // System Updates Data
  const systemUpdates = [
    { 
      id: 1, 
      title: isAr ? 'تصميم UI/UX جديد' : 'New UI/UX Design', 
      date: isAr ? 'الآن' : 'Just now', 
      desc: isAr ? 'تحديث شامل للخطوط (Cairo) والألوان لتحسين تجربة المستخدم.' : 'Comprehensive update to fonts (Cairo) and colors for better UX.', 
      type: 'design' 
    },
    { 
      id: 2, 
      title: isAr ? 'لوحة تحكم ذكية' : 'Smart Dashboard', 
      date: '2.9.5', 
      desc: isAr ? 'إضافة بطاقات KPI تفاعلية ورسوم بيانية محدثة.' : 'Added interactive KPI cards and updated charts.', 
      type: 'feature' 
    },
    { 
      id: 3, 
      title: isAr ? 'سجل Hold المنفصل' : 'Separate Hold Registry', 
      date: '2.9.0', 
      desc: isAr ? 'فصل حالات الـ Hold عن المخزون الرئيسي لتنظيم أفضل.' : 'Separated Hold cases from main inventory for better organization.', 
      type: 'system' 
    }
  ];

  return (
    <div className="p-4 md:p-6 min-h-screen font-['Cairo'] animate-in fade-in duration-500">
      
      {/* KPI Grid - Responsive: 2 columns on mobile (gap-3), 4 on large screens (gap-6) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 mb-8">
        
        {/* Card 1: Total Samples - BLUE (Info) */}
        <div onClick={() => onNavigate('inventory', 'All')} className="relative bg-white p-4 md:p-5 rounded-2xl shadow-sm border-l-4 border-blue-600 hover:shadow-md transition-all cursor-pointer group">
          
          {/* Tooltip */}
          <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-48 bg-slate-800 text-white text-[10px] p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-50 text-center font-bold shadow-xl">
             {isAr ? 'إجمالي عدد العينات المسجلة حالياً في مخزون النظام.' : 'Total number of samples currently recorded in the system inventory.'}
             <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-800 rotate-45"></div>
          </div>

          <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-2">
            <div>
              <p className="text-xs md:text-sm text-slate-500 font-bold">{isAr ? 'إجمالي العينات' : 'Total Samples'}</p>
              <h3 className="text-2xl md:text-3xl font-black text-slate-800 mt-1">{totalInventory}</h3>
            </div>
            <div className="bg-blue-50 p-2 md:p-3 rounded-xl text-blue-600 group-hover:scale-110 transition-transform self-end xl:self-auto">
              <ICONS.Database className="w-5 h-5 md:w-6 md:h-6" />
            </div>
          </div>
        </div>

        {/* Card 2: On-Hold - AMBER (Warning/Pending) */}
        <div onClick={() => setView('hold-cases')} className="relative bg-white p-4 md:p-5 rounded-2xl shadow-sm border-l-4 border-amber-500 hover:shadow-md transition-all cursor-pointer group">
          
          {/* Tooltip */}
          <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-48 bg-slate-800 text-white text-[10px] p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-50 text-center font-bold shadow-xl">
             {isAr ? 'يشمل العينات المعلقة في السجل المنفصل + عينات المخزون بحالة Hold.' : 'Includes pending cases in separate registry + Hold status inventory samples.'}
             <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-800 rotate-45"></div>
          </div>

          <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-2">
            <div>
              <p className="text-xs md:text-sm text-slate-500 font-bold">{isAr ? 'عينات معلقة' : 'On-Hold Samples'}</p>
              <h3 className="text-2xl md:text-3xl font-black text-slate-800 mt-1">{onHoldCount}</h3>
            </div>
            <div className="bg-amber-50 p-2 md:p-3 rounded-xl text-amber-600 group-hover:scale-110 transition-transform self-end xl:self-auto">
              <ICONS.Timer className="w-5 h-5 md:w-6 md:h-6" />
            </div>
          </div>
        </div>

        {/* Card 3: Storage Capacity - EMERALD (Good/Storage) */}
        <div className="relative bg-white p-4 md:p-5 rounded-2xl shadow-sm border-l-4 border-emerald-500 hover:shadow-md transition-all cursor-pointer group">
          
          {/* Tooltip */}
          <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-48 bg-slate-800 text-white text-[10px] p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-50 text-center font-bold shadow-xl">
             {isAr ? 'النسبة التقديرية للمساحة المشغولة في وحدات التخزين.' : 'Estimated percentage of occupied space in storage units.'}
             <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-800 rotate-45"></div>
          </div>

          <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-2">
            <div>
              <p className="text-xs md:text-sm text-slate-500 font-bold">{isAr ? 'السعة التخزينية' : 'Storage Capacity'}</p>
              <h3 className="text-2xl md:text-3xl font-black text-slate-800 mt-1">82%</h3>
            </div>
            <div className="bg-emerald-50 p-2 md:p-3 rounded-xl text-emerald-600 group-hover:scale-110 transition-transform self-end xl:self-auto">
              <ICONS.Archive className="w-5 h-5 md:w-6 md:h-6" />
            </div>
          </div>
        </div>

        {/* Card 4: Today's Activity - INDIGO (Action) */}
        <div onClick={() => onNavigate('dashboard')} className="relative bg-white p-4 md:p-5 rounded-2xl shadow-sm border-l-4 border-indigo-600 hover:shadow-md transition-all cursor-pointer group">
          
          {/* Tooltip */}
          <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-48 bg-slate-800 text-white text-[10px] p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-50 text-center font-bold shadow-xl">
             {isAr ? 'مجموع حركات الدخول والخروج والتحديثات التي تمت اليوم.' : 'Total sum of entry, exit, and update actions performed today.'}
             <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-800 rotate-45"></div>
          </div>

          <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-2">
            <div>
              <p className="text-xs md:text-sm text-slate-500 font-bold">{isAr ? 'نشاط اليوم' : "Today's Activity"}</p>
              <h3 className="text-2xl md:text-3xl font-black text-slate-800 mt-1">{movementsToday}</h3>
            </div>
            <div className="bg-indigo-50 p-2 md:p-3 rounded-xl text-indigo-600 group-hover:scale-110 transition-transform self-end xl:self-auto">
              <ICONS.Activity className="w-5 h-5 md:w-6 md:h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row - Stacks on mobile/tablet (grid-cols-1), 2 cols on lg+ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h4 className="text-slate-800 font-black mb-6 text-lg">{isAr ? 'تدفق المخزون (أسبوعي)' : 'Inventory Flow (Weekly)'}</h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  cursor={{ fill: '#f8fafc' }}
                />
                <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h4 className="text-slate-800 font-black mb-6 text-lg">{isAr ? 'توزيع أنواع العينات' : 'Sample Type Distribution'}</h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS_PIE[index % COLORS_PIE.length]} stroke="white" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Legend iconType="circle" layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* NEW SECTION: Detailed Pending Cases Registry (Replaces Recent Inventory Activity) */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 mb-8 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/30 flex justify-between items-center">
          <h4 className="text-slate-800 font-black text-lg flex items-center gap-2">
            <ICONS.Register className="w-5 h-5 text-blue-600" />
            {isAr ? 'سجل الحالات المعلقة التفصيلي' : 'Detailed Pending Cases Registry'}
          </h4>
          <span className="text-[10px] bg-amber-50 text-amber-600 px-3 py-1 rounded-full font-bold border border-amber-100">
            {activeHoldCases.length} {isAr ? 'حالات' : 'Cases'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className={`w-full ${isAr ? 'text-right' : 'text-left'} border-collapse min-w-[800px]`}>
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-black tracking-wider">
              <tr>
                <th className="px-6 py-4">{isAr ? 'اسم المريض' : 'Patient Name'}</th>
                <th className="px-6 py-4">{isAr ? 'الكود' : 'ID'}</th>
                <th className="px-6 py-4">{isAr ? 'التحليل' : 'Test'}</th>
                <th className="px-6 py-4">{isAr ? 'المركز' : 'Center'}</th>
                <th className="px-6 py-4">{isAr ? 'السبب' : 'Reason'}</th>
                <th className="px-6 py-4">{isAr ? 'التاريخ' : 'Date'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeHoldCases.length > 0 ? (
                activeHoldCases.slice(0, 10).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-black text-slate-800 text-sm">{item.patient_name}</td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-md">
                        {item.patient_id}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-bold text-slate-600">{item.test_type}</td>
                    <td className="px-6 py-4 text-xs font-bold text-slate-600">{item.center_name}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-600 border border-amber-100">
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs font-bold">
                      {new Date(item.created_at).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400 italic font-bold">
                    {isAr ? 'لا توجد حالات معلقة حالياً' : 'No pending cases found'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Section: Recent Activity + Updates */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Recent Activity Table (Takes 2/3 width on large screens, stacks on small) */}
        <div className="xl:col-span-2 bg-white rounded-2xl shadow-sm overflow-hidden border border-slate-100 flex flex-col">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <h4 className="text-slate-800 font-black text-lg">{isAr ? 'سجل عينات المرضى' : 'Patient Samples Log'}</h4>
            <button onClick={() => onNavigate('dashboard')} className="text-blue-600 text-sm font-black hover:underline">{isAr ? 'عرض الكل' : 'View All'}</button>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className={`w-full ${isAr ? 'text-right' : 'text-left'} border-collapse min-w-[600px]`}>
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-black tracking-wider">
                <tr>
                  <th className="px-6 py-4">{isAr ? 'الكود' : 'ID'}</th>
                  <th className="px-6 py-4">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="px-6 py-4">{isAr ? 'الموظف' : 'Staff'}</th>
                  <th className="px-6 py-4">{isAr ? 'الوقت' : 'Timestamp'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentActivity.map((item, idx) => (
                  <tr key={`${item.type}-${item.id}`} className="hover:bg-blue-50/50 transition-colors">
                    <td className="px-6 py-4 font-black text-slate-800">
                      <div className="flex flex-col">
                         <span>{item.name}</span>
                         <span className="text-[10px] text-slate-400 font-mono">{item.displayId}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                        (item.status as string) === SampleStatus.FINISHED ? 'bg-emerald-100 text-emerald-700' :
                        (item.status as string) === SampleStatus.HOLD ? 'bg-amber-100 text-amber-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-600">
                      {item.user}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-400">
                      {new Date(item.time).toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
                {recentActivity.length === 0 && (
                   <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-slate-400 italic font-bold">
                         {isAr ? 'لا توجد نشاطات حديثة' : 'No recent activity'}
                      </td>
                   </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* System Updates / Changelog (Takes 1/3 width on large screens, stacks on small) */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl shadow-lg border border-slate-700 p-6 flex flex-col h-full relative overflow-hidden">
           <div className="absolute top-0 right-0 w-40 h-40 bg-blue-500 rounded-full blur-[80px] opacity-20"></div>
           <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-500 rounded-full blur-[60px] opacity-20"></div>
           
           <div className="flex items-center justify-between mb-6 relative z-10">
             <h4 className="font-black text-lg flex items-center gap-2">
               <ICONS.Bell className="w-5 h-5 text-blue-400" />
               {isAr ? 'تحديثات النظام' : 'System Updates'}
             </h4>
             <span className="text-[10px] bg-white/10 text-white px-2 py-1 rounded-lg font-bold border border-white/10">Latest</span>
           </div>
           
           <div className="space-y-6 relative z-10 flex-1">
              {/* Vertical line */}
              <div className={`absolute top-2 bottom-2 w-0.5 bg-white/10 ${isAr ? 'right-2' : 'left-2'}`}></div>

              {systemUpdates.map(update => (
                <div key={update.id} className="relative flex gap-4 group">
                   {/* Dot */}
                   <div className={`w-4 h-4 rounded-full border-2 border-slate-800 shadow-sm flex-shrink-0 z-10 mt-1 transition-transform group-hover:scale-125 ${update.type === 'design' ? 'bg-purple-500' : update.type === 'feature' ? 'bg-blue-500' : 'bg-emerald-500'}`}></div>
                   
                   <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h5 className="text-sm font-black text-white group-hover:text-blue-300 transition-colors">{update.title}</h5>
                        <span className="text-[9px] text-slate-400 font-bold bg-white/5 px-2 py-0.5 rounded-full">{update.date}</span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed font-medium">{update.desc}</p>
                   </div>
                </div>
              ))}
           </div>

           <div className="mt-6 pt-4 border-t border-white/10 relative z-10">
              <button 
                onClick={() => setView('updates')}
                className="w-full py-2.5 text-center text-xs font-black text-blue-300 hover:bg-white/5 rounded-xl transition-colors flex items-center justify-center gap-2 group"
              >
                 <span>{isAr ? 'سجل التغييرات الكامل' : 'View Changelog'}</span>
                 <ICONS.ArrowRightLeft className={`w-3 h-3 transition-transform ${isAr ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1'}`} />
              </button>
           </div>
        </div>
      </div>

    </div>
  );
};

export default DashboardHome;