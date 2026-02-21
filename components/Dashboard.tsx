import React, { useMemo } from 'react';
import { Sample, SampleStatus, User, UserRole } from '../types';
import { ICONS, COLORS } from '../constants';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { reportService } from '../services/reportService';

interface DashboardProps {
  samples: Sample[];
  lang: 'ar' | 'en';
  currentUser: User;
  totalCapacity?: number; // Added Prop for dynamic capacity
}

const Dashboard: React.FC<DashboardProps> = ({ samples, lang, currentUser, totalCapacity = 5000 }) => {
  const isAr = lang === 'ar';
  const isAdmin = currentUser.role === UserRole.ADMIN;

  const currentUsage = samples.length;
  const usagePercentage = Math.round((currentUsage / totalCapacity) * 100);

  const stats = [
    { 
      label: isAr ? 'إجمالي العينات' : 'Total Samples', 
      value: currentUsage, 
      icon: ICONS.LayoutDashboard, 
      color: 'bg-blue-500' 
    },
    { 
      label: isAr ? 'قيد الانتظار' : 'Hold', 
      value: samples.filter(s => s.status === SampleStatus.HOLD).length, 
      icon: ICONS.Filter, 
      color: 'bg-amber-500' 
    },
    { 
      label: isAr ? 'بانتظار الدفع' : 'Payment', 
      value: samples.filter(s => s.status === SampleStatus.PAYMENT).length, 
      icon: ICONS.Plus, 
      color: 'bg-rose-500' 
    },
    { 
      label: isAr ? 'حالات منتهية' : 'Finished', 
      value: samples.filter(s => s.status === SampleStatus.FINISHED).length, 
      icon: ICONS.CheckCircle, 
      color: 'bg-cyan-500' 
    },
    { 
      label: isAr ? 'المساحة' : 'Space', 
      value: `${usagePercentage}%`, 
      icon: ICONS.Search, 
      color: 'bg-emerald-500' 
    },
  ];

  // Status Distribution (Existing)
  const chartData = Object.values(SampleStatus).map(status => ({
    name: status,
    value: samples.filter(s => s.status === status).length,
    color: COLORS.status[status.split(' ')[0] as keyof typeof COLORS.status] || '#ccc'
  })).filter(d => d.value > 0);

  // Tube Type Distribution (New Donut Chart)
  const typeChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    samples.forEach(s => {
      counts[s.tube_type] = (counts[s.tube_type] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [samples]);

  const COLORS_PIE = ['#0056b3', '#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#cbd5e1'];

  const handleExportExcel = () => {
    reportService.exportInventoryToExcel(samples, isAr ? 'تقرير_المعمل_الشامل' : 'Lab_Comprehensive_Report');
  };

  const handleExportPDF = () => {
    reportService.exportInventoryToPDF(samples, isAr ? 'سجل جرد العينات المجمدة' : 'Frozen Samples Inventory Report');
  };

  const handleFinishedReport = () => {
    const finished = samples.filter(s => s.status === SampleStatus.FINISHED);
    if (finished.length === 0) {
      alert(isAr ? 'لا توجد حالات منتهية لعمل تقرير' : 'No finished cases to generate report');
      return;
    }
    reportService.exportInventoryToPDF(finished, isAr ? 'تقرير الحالات المنتهية' : 'Finished Cases Report');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* KPI Grid - Responsive: 2 cols on mobile (gap-3), 5 on large screens */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center justify-center gap-3 hover:shadow-md transition-shadow text-center group">
            <div className={`w-10 h-10 ${stat.color} rounded-xl flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform`}>
              <stat.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mb-1">{stat.label}</p>
              <p className="text-xl font-black text-slate-800 leading-none">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Status Distribution Chart */}
        <div className="lg:col-span-1 bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
            <ICONS.LayoutDashboard className="w-5 h-5 text-blue-500" />
            {isAr ? 'حالات العينات' : 'Sample Status'}
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="white" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        {/* NEW: Tube Type Donut Chart */}
        <div className="lg:col-span-1 bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
            <ICONS.Disc className="w-5 h-5 text-blue-500" />
            {isAr ? 'توزيع أنواع العينات' : 'Sample Types'}
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={typeChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {typeChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS_PIE[index % COLORS_PIE.length]} stroke="white" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-1 bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-slate-800">
              {isAr ? 'آخر النشاطات' : 'Recent Activity'}
            </h3>
            <button className="text-sm text-blue-600 font-semibold hover:underline">
              {isAr ? 'عرض الكل' : 'View All'}
            </button>
          </div>
          <div className="space-y-4">
            {samples.slice(0, 4).map(sample => (
              <div key={sample.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-4">
                  <div className={`w-2 h-10 rounded-full ${COLORS.status[sample.status.split(' ')[0] as keyof typeof COLORS.status]}`}></div>
                  <div className="overflow-hidden">
                    <p className="font-bold text-slate-800 truncate w-32">{sample.patient_name}</p>
                    <p className="text-xs text-slate-400 truncate w-32">
                      {sample.patient_id}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-[9px] font-black px-2 py-1 bg-white rounded-full text-slate-600 shadow-sm border border-slate-100`}>
                    {sample.status}
                  </p>
                </div>
              </div>
            ))}
            {samples.length === 0 && (
              <div className="text-center py-12 text-slate-400 italic">
                {isAr ? 'لا توجد بيانات متاحة حالياً' : 'No activity records found'}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-[#0056b3] rounded-[2.5rem] p-8 text-white flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl relative overflow-hidden border-4 border-white/10">
        <div className="relative z-10 flex flex-col gap-2">
          <div className="flex items-center gap-3">
             <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
                <ICONS.FileText className="w-6 h-6 text-white" />
             </div>
             <h2 className="text-2xl font-black">{isAr ? 'التقارير الذكية' : 'Smart Reports'}</h2>
          </div>
          <p className="text-blue-100/70 text-sm max-w-md">{isAr ? 'يمكنك استخراج تقرير كامل بجميع العينات أو تصفية الحالات المنتهية فقط بضغطة زر' : 'Generate complete inventory audits or filter only finished cases with a single click'}</p>
        </div>
        
        <div className="flex flex-wrap gap-3 relative z-10 justify-center">
          <button 
            onClick={handleFinishedReport}
            className="bg-cyan-500 text-white px-6 py-3.5 rounded-2xl font-black flex items-center gap-2 hover:bg-cyan-600 transition-all border-b-4 border-cyan-700 shadow-lg active:border-b-0 active:translate-y-1"
          >
            <ICONS.CheckCircle className="w-5 h-5" />
            {isAr ? 'تقرير الحالات المنتهية' : 'Finished Cases Report'}
          </button>
          
          <div className="w-px h-12 bg-white/20 hidden md:block mx-2"></div>
          
          <button 
            onClick={handleExportExcel}
            className="bg-white text-blue-600 px-6 py-3.5 rounded-2xl font-black flex items-center gap-2 hover:bg-blue-50 transition-all shadow-lg active:translate-y-1"
          >
            <ICONS.Download className="w-5 h-5" />
            Excel
          </button>
          <button 
            onClick={handleExportPDF}
            className="bg-blue-800/50 backdrop-blur-md text-white px-6 py-3.5 rounded-2xl font-black flex items-center gap-2 hover:bg-blue-800 transition-all shadow-lg active:translate-y-1 border border-white/10"
          >
            <ICONS.Download className="w-5 h-5" />
            PDF
          </button>
        </div>
        
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-cyan-400/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl pointer-events-none"></div>
      </div>
    </div>
  );
};

export default Dashboard;