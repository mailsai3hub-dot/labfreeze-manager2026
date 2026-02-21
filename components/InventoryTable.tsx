import React, { useState, useMemo, useEffect } from 'react';
import { Sample, SampleStatus, User, UserRole, TubeType } from '../types';
import { ICONS, COLORS } from '../constants';
import { reportService } from '../services/reportService';

interface InventoryTableProps {
  samples: Sample[];
  lang: 'ar' | 'en';
  onDelete: (id: string) => void;
  onMarkFinished: (id: string) => void;
  currentUser: User;
  filter: string;
  onFilterChange: (filter: string) => void;
}

const InventoryTable: React.FC<InventoryTableProps> = ({ 
  samples, 
  lang, 
  onDelete, 
  onMarkFinished, 
  currentUser,
  filter,
  onFilterChange
}) => {
  const isAr = lang === 'ar';
  const isAdmin = currentUser.role === UserRole.ADMIN;

  // --- Advanced Filter State ---
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const [selectedStatuses, setSelectedStatuses] = useState<SampleStatus[]>([]);
  const [selectedTube, setSelectedTube] = useState<string>('All');
  const [dateRange, setDateRange] = useState<{ start: string, end: string }>({ start: '', end: '' });

  // Sync with parent filter prop (Simple -> Complex)
  useEffect(() => {
    if (filter && filter !== 'All') {
      setSelectedStatuses([filter as SampleStatus]);
      setIsFilterExpanded(true);
    } else if (filter === 'All') {
      // Only clear if we explicitly want to reset via parent, 
      // but usually we want to keep local state unless cleared manually.
      // For now, we allow the parent to reset by passing 'All' if needed, 
      // but to preserve UX flow, we might handle this gently.
      // Let's assume if 'All' is passed, we might want to clear statuses only if it was single before?
      // To be safe and simple: We prioritize local interactions, but if parent forces 'All', we respect it only if distinct action.
    }
  }, [filter]);

  // --- Filtering Logic ---
  const filtered = useMemo(() => {
    return samples.filter(sample => {
      // 1. Status Filter (OR Logic)
      if (selectedStatuses.length > 0 && !selectedStatuses.includes(sample.status)) {
        return false;
      }

      // 2. Tube Type Filter
      if (selectedTube !== 'All' && sample.tube_type !== selectedTube) {
        return false;
      }

      // 3. Date Range Filter
      if (dateRange.start) {
        const start = new Date(dateRange.start);
        start.setHours(0, 0, 0, 0);
        if (new Date(sample.created_at) < start) return false;
      }
      if (dateRange.end) {
        const end = new Date(dateRange.end);
        end.setHours(23, 59, 59, 999);
        if (new Date(sample.created_at) > end) return false;
      }

      return true;
    });
  }, [samples, selectedStatuses, selectedTube, dateRange]);

  // --- Helpers ---
  const toggleStatus = (status: SampleStatus) => {
    setSelectedStatuses(prev => 
      prev.includes(status) 
        ? prev.filter(s => s !== status) 
        : [...prev, status]
    );
  };

  const clearFilters = () => {
    setSelectedStatuses([]);
    setSelectedTube('All');
    setDateRange({ start: '', end: '' });
    onFilterChange('All');
  };

  const activeFiltersCount = 
    selectedStatuses.length + 
    (selectedTube !== 'All' ? 1 : 0) + 
    (dateRange.start ? 1 : 0) + 
    (dateRange.end ? 1 : 0);

  // Translation Helpers
  const statusTranslations: Record<string, string> = {
    [SampleStatus.HOLD]: isAr ? 'انتظار (Hold)' : 'Hold',
    [SampleStatus.TAREK]: 'Tarek',
    [SampleStatus.CD]: 'CD',
    [SampleStatus.PAYMENT]: isAr ? 'دفع (Payment)' : 'Payment',
    [SampleStatus.SAVING]: isAr ? 'حفظ (Saving)' : 'Saving Sample',
    [SampleStatus.SETUP]: 'Setup',
    [SampleStatus.FINISHED]: isAr ? 'منتهية (Finished)' : 'Finished'
  };

  const headers = [
    isAr ? 'الاسم الكامل' : 'Full Name',
    isAr ? 'كود المريض' : 'Patient ID',
    isAr ? 'نوع العينة' : 'Tube Type',
    isAr ? 'العدد' : 'Count',
    isAr ? 'الحالة الحالية' : 'Current Status',
    isAr ? 'الملاحظات' : 'Notes',
    isAr ? 'تاريخ الإدخال' : 'Entry Date',
    isAr ? 'الحالة النهائية' : 'Final State',
    isAr ? 'العمليات' : 'Actions',
    ...(isAdmin ? [isAr ? 'الموظف المسئول' : 'Logged By'] : []),
  ];

  const handleExportExcel = () => {
    const fileName = selectedStatuses.length === 1 ? `Inventory_${selectedStatuses[0]}` : 'Inventory_Filtered';
    reportService.exportInventoryToExcel(filtered, fileName);
  };

  const handleExportPDF = () => {
    const title = isAr ? 'سجل جرد العينات' : 'Samples Inventory Report';
    reportService.exportInventoryToPDF(filtered, title);
  };

  return (
    <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden desktop-shadow font-['Cairo'] animate-in fade-in duration-500">
      
      {/* Header Section */}
      <div className="p-8 border-b border-slate-100 bg-white">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="font-black text-slate-800 text-xl flex items-center gap-3">
              <div className="bg-blue-50 p-2 rounded-xl text-blue-600">
                 <ICONS.Filter className="w-6 h-6" />
              </div>
              {isAr ? 'سجل جرد العينات' : 'Samples Inventory'}
            </h3>
            <p className="text-sm text-slate-400 mt-2 font-bold">
              {isAr ? 'عرض وإدارة كافة العينات المسجلة في النظام' : 'Manage and track all lab samples'}
            </p>
          </div>
          
          <div className="flex items-center gap-3 w-full md:w-auto">
            {/* Filter Toggle Button */}
            <button 
              onClick={() => setIsFilterExpanded(!isFilterExpanded)}
              className={`flex-1 md:flex-none px-6 py-3.5 rounded-2xl font-black text-xs flex items-center justify-center gap-2 transition-all border ${isFilterExpanded || activeFiltersCount > 0 ? 'bg-slate-800 text-white border-slate-800 shadow-lg' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
            >
              <ICONS.Filter className="w-4 h-4" />
              <span>{isAr ? 'تصفية متقدمة' : 'Filters'}</span>
              {activeFiltersCount > 0 && (
                <span className="bg-blue-500 text-white text-[9px] w-5 h-5 rounded-full flex items-center justify-center ml-1">
                  {activeFiltersCount}
                </span>
              )}
              {isFilterExpanded ? <ICONS.ChevronUp className="w-4 h-4" /> : <ICONS.ChevronDown className="w-4 h-4" />}
            </button>

            {/* Exports */}
            <div className="flex items-center gap-2">
              <button 
                onClick={handleExportExcel}
                className="bg-emerald-50 text-emerald-600 border border-emerald-100 p-3.5 rounded-2xl hover:bg-emerald-100 transition-all shadow-sm active:scale-95"
                title="Excel Export"
              >
                <ICONS.Download className="w-5 h-5" />
              </button>
              <button 
                onClick={handleExportPDF}
                className="bg-rose-50 text-rose-600 border border-rose-100 p-3.5 rounded-2xl hover:bg-rose-100 transition-all shadow-sm active:scale-95"
                title="PDF Export"
              >
                <ICONS.FileText className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Filter Panel */}
        <div className={`overflow-hidden transition-all duration-500 ease-in-out ${isFilterExpanded ? 'max-h-[500px] opacity-100 mt-6' : 'max-h-0 opacity-0'}`}>
           <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Status Multi-Select */}
              <div className="lg:col-span-12">
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">{isAr ? 'تصفية حسب الحالة (متعدد)' : 'Filter by Status (Multi-select)'}</label>
                 <div className="flex flex-wrap gap-2">
                    <button 
                      onClick={() => setSelectedStatuses([])}
                      className={`px-4 py-2 rounded-xl text-xs font-black border transition-all ${selectedStatuses.length === 0 ? 'bg-slate-800 text-white border-slate-800 shadow-md' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'}`}
                    >
                      {isAr ? 'الكل' : 'All'}
                    </button>
                    {Object.values(SampleStatus).map(status => (
                      <button
                        key={status}
                        onClick={() => toggleStatus(status)}
                        className={`px-4 py-2 rounded-xl text-xs font-black border flex items-center gap-2 transition-all ${selectedStatuses.includes(status) ? 'bg-blue-600 text-white border-blue-600 shadow-md transform scale-105' : 'bg-white text-slate-500 border-slate-200 hover:border-blue-300'}`}
                      >
                         {selectedStatuses.includes(status) && <ICONS.Check className="w-3 h-3" />}
                         {statusTranslations[status] || status}
                      </button>
                    ))}
                 </div>
              </div>

              {/* Tube Type */}
              <div className="lg:col-span-4">
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isAr ? 'نوع الأنبوب' : 'Tube Type'}</label>
                 <div className="relative">
                    <select 
                      value={selectedTube}
                      onChange={(e) => setSelectedTube(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100 appearance-none cursor-pointer shadow-sm"
                    >
                      <option value="All">{isAr ? 'جميع الأنواع' : 'All Types'}</option>
                      {Object.values(TubeType).map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    <ICONS.ChevronDown className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                 </div>
              </div>

              {/* Date Range */}
              <div className="lg:col-span-6 grid grid-cols-2 gap-4">
                 <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isAr ? 'من تاريخ' : 'From Date'}</label>
                    <div className="relative">
                       <input 
                         type="date"
                         value={dateRange.start}
                         onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                         className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100 shadow-sm"
                       />
                       <ICONS.Calendar className={`absolute ${isAr ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none`} />
                    </div>
                 </div>
                 <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isAr ? 'إلى تاريخ' : 'To Date'}</label>
                    <div className="relative">
                       <input 
                         type="date"
                         value={dateRange.end}
                         onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                         className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100 shadow-sm"
                       />
                       <ICONS.Calendar className={`absolute ${isAr ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none`} />
                    </div>
                 </div>
              </div>

              {/* Actions */}
              <div className="lg:col-span-2 flex items-end">
                 <button 
                   onClick={clearFilters}
                   className="w-full py-3 rounded-xl bg-slate-200 text-slate-600 font-black text-xs hover:bg-slate-300 transition-colors flex items-center justify-center gap-2"
                 >
                    <ICONS.Refresh className="w-4 h-4" />
                    {isAr ? 'إعادة تعيين' : 'Reset'}
                 </button>
              </div>

           </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100">
              {headers.map((h, i) => (
                <th key={i} className="px-8 py-5 text-slate-400 font-black text-[11px] uppercase tracking-wider whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.map((sample, idx) => {
              const isFinished = sample.status === SampleStatus.FINISHED;
              return (
                <tr key={sample.id} className="hover:bg-blue-50/20 transition-colors group">
                  <td className="px-8 py-5 font-black text-slate-800 whitespace-nowrap">{sample.patient_name}</td>
                  <td className="px-8 py-5 text-slate-500 font-mono text-xs font-bold whitespace-nowrap">{sample.patient_id}</td>
                  <td className="px-8 py-5">
                     <span className="text-slate-600 font-bold text-sm whitespace-nowrap">{sample.tube_type}</span>
                  </td>
                  <td className="px-8 py-5">
                    <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg font-black text-xs border border-blue-100">
                      {sample.count}
                    </span>
                  </td>
                  <td className="px-8 py-5">
                    <span className={`text-[10px] uppercase font-black px-4 py-1.5 rounded-full shadow-sm border whitespace-nowrap ${COLORS.status[sample.status.split(' ')[0] as keyof typeof COLORS.status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                      {statusTranslations[sample.status] || sample.status}
                    </span>
                  </td>
                  <td className="px-8 py-5">
                    <p className="text-xs text-slate-500 font-medium max-w-[150px] truncate" title={sample.notes}>
                      {sample.notes || (isAr ? 'لا يوجد' : 'N/A')}
                    </p>
                  </td>
                  <td className="px-8 py-5 text-slate-400 text-xs font-bold whitespace-nowrap">
                    {new Date(sample.created_at).toLocaleDateString(isAr ? 'ar-EG' : 'en-US', { dateStyle: 'medium' })}
                  </td>
                  
                  <td className="px-8 py-5">
                    <div className="flex flex-col items-center justify-center gap-2 min-w-[100px]">
                      {isFinished ? (
                        <div className="flex flex-col items-center gap-1 animate-in zoom-in duration-700">
                           <ICONS.CheckCircle className="w-10 h-10 text-emerald-500 drop-shadow-lg" strokeWidth={3} />
                           <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 px-3 py-0.5 rounded-full border border-emerald-200 uppercase tracking-tighter whitespace-nowrap">
                             {isAr ? 'تم الإنجاز' : 'Finished'}
                           </span>
                           {sample.finished_at && (
                             <span className="text-[9px] text-emerald-500 font-bold whitespace-nowrap">
                               {new Date(sample.finished_at).toLocaleDateString('en-GB')}
                             </span>
                           )}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1 opacity-30">
                          <div className="w-10 h-10 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center">
                             <div className="w-2 h-2 bg-slate-300 rounded-full animate-pulse"></div>
                          </div>
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">
                            {isAr ? 'قيد المتابعة' : 'Pending'}
                          </span>
                        </div>
                      )}
                    </div>
                  </td>

                  <td className="px-8 py-5">
                    <div className="flex gap-4 justify-center items-center">
                      {!isFinished ? (
                        <button 
                          onClick={() => onMarkFinished(sample.id)}
                          className="group/finish relative bg-emerald-600 text-white p-5 rounded-2xl shadow-xl shadow-emerald-100 hover:bg-emerald-700 hover:scale-110 active:scale-95 transition-all flex flex-col items-center gap-1 border-b-4 border-emerald-800" 
                          title={isAr ? 'تأكيد إنجاز الحالة' : 'Confirm Case Finished'}
                        >
                          <ICONS.CheckCircle className="w-8 h-8 group-hover/finish:rotate-12 transition-transform" />
                          <span className="text-[10px] font-black uppercase tracking-widest whitespace-nowrap">{isAr ? 'إنجاز' : 'Done'}</span>
                        </button>
                      ) : (
                         <div className="p-4 bg-emerald-50 text-emerald-300 rounded-2xl border border-emerald-100 opacity-40">
                            <ICONS.CheckCircle className="w-7 h-7" />
                         </div>
                      )}
                      
                      <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors" title={isAr ? 'تعديل' : 'Edit'}>
                          <ICONS.Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => onDelete(sample.id)}
                          className="p-2 text-rose-600 hover:bg-rose-100 rounded-lg transition-colors"
                          title={isAr ? 'حذف' : 'Delete'}
                        >
                          <ICONS.Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </td>

                  {isAdmin && (
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-[10px] font-black text-white shadow-sm shadow-blue-200">
                          {sample.created_by.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-xs font-black text-slate-700 whitespace-nowrap">{sample.created_by}</span>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        
        {filtered.length === 0 && (
          <div className="text-center py-32 bg-slate-50/20">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
               <ICONS.Search className="w-8 h-8 text-slate-300" />
            </div>
            <p className="text-slate-400 font-bold italic">
              {isAr ? 'لا توجد سجلات مطابقة لهذا البحث' : 'No records found matching your criteria'}
            </p>
          </div>
        )}
      </div>

      <div className="p-6 border-t border-slate-100 bg-white flex items-center justify-between text-xs font-black text-slate-400 uppercase tracking-widest">
        <p>{isAr ? 'إجمالي السجلات:' : 'Total Records:'} {filtered.length} {isAr ? 'عينة' : 'Samples'}</p>
        <div className="flex gap-2">
          <button className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors">1</button>
          <button className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors">2</button>
        </div>
      </div>
    </div>
  );
};

export default InventoryTable;