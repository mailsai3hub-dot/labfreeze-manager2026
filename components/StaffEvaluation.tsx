
import React, { useState, useMemo } from 'react';
import { User, Evaluation, UserRole, InventorySchedule, CommitmentGrade } from '../types';
import { ICONS, COLORS } from '../constants';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface StaffEvaluationProps {
  lang: 'ar' | 'en';
  users: User[];
  evaluations: Evaluation[];
  schedules: InventorySchedule[];
  onRate: (staffId: string, rating: number) => void;
  onAddSchedule: (schedule: Omit<InventorySchedule, 'id' | 'status'>) => void;
  onDeleteSchedule: (id: string) => void;
  onUpdateUser: (userId: string, data: Partial<User>) => void;
  onUpdateScheduleGrade: (scheduleId: string, grade: CommitmentGrade) => void;
  currentUser: User;
}

const StaffEvaluation: React.FC<StaffEvaluationProps> = ({ 
  lang, users, evaluations, schedules, onRate, onAddSchedule, onDeleteSchedule, onUpdateUser, onUpdateScheduleGrade, currentUser 
}) => {
  const isAr = lang === 'ar';
  const isAdmin = currentUser.role === UserRole.ADMIN;
  const [activeTab, setActiveTab] = useState<'rating' | 'scheduling' | 'review'>('rating');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [reminderType, setReminderType] = useState<'WhatsApp' | 'Email' | 'Both'>('Both');
  const [sendAdvance, setSendAdvance] = useState(true);
  const [sendSameDay, setSendSameDay] = useState(true);
  const [customMessage, setCustomMessage] = useState(isAr ? 'تذكير: يرجى البدء في جرد ثلاجة المختبر غداً في تمام الساعة التاسعة صباحاً.' : 'Reminder: Please start the lab fridge inventory tomorrow at 9:00 AM.');

  const currentSelectedStaffObj = useMemo(() => {
    return users.find(u => u.id === selectedStaff);
  }, [users, selectedStaff]);

  const staffMembers = useMemo(() => {
    return users.filter(u => u.id !== currentUser.id || u.role !== UserRole.ADMIN);
  }, [users, currentUser]);

  const leaderboardData = useMemo(() => {
    return staffMembers.map(staff => {
      const staffEvals = evaluations.filter(e => e.staffId === staff.id);
      const totalStars = staffEvals.reduce((acc, curr) => acc + curr.rating, 0);
      const avgRating = staffEvals.length > 0 ? (totalStars / staffEvals.length) : 0;

      // Fix: staff_id instead of staffId to match InventorySchedule interface
      const staffSchedules = schedules.filter(s => s.staff_id === staff.id && s.commitment_grade && s.commitment_grade !== 'Unrated');
      const commitmentPoints = staffSchedules.reduce((acc, curr) => {
        if (curr.commitment_grade === 'Good') return acc + 3;
        if (curr.commitment_grade === 'Average') return acc + 2;
        if (curr.commitment_grade === 'Poor') return acc + 1;
        return acc;
      }, 0);

      const finalScore = Number((avgRating + (commitmentPoints / (staffSchedules.length || 1))).toFixed(1));

      return { 
        name: staff.name, 
        score: finalScore,
        stars: Number(avgRating.toFixed(1)),
        commitment: commitmentPoints 
      };
    }).sort((a, b) => b.score - a.score);
  }, [staffMembers, evaluations, schedules]);

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaff || !selectedDate) return;
    const staff = users.find(u => u.id === selectedStaff);
    
    // Fix: Using snake_case properties to match InventorySchedule interface
    onAddSchedule({
      staff_id: selectedStaff,
      staff_name: staff?.name || '',
      staff_phone: staff?.phone || '',
      staff_email: staff?.email || '',
      date: selectedDate,
      time: '09:00',
      type: reminderType,
      message: customMessage,
      send_advance_reminder: sendAdvance,
      send_same_day_reminder: sendSameDay
    });
    
    alert(isAr ? 'تم حفظ جدول الجرد وتفعيل خيارات التنبيه بنجاح.' : 'Schedule saved and notification options activated.');
    setSelectedStaff('');
  };

  const getGradeColor = (grade?: CommitmentGrade) => {
    switch (grade) {
      case 'Good': return 'bg-emerald-500 text-white';
      case 'Average': return 'bg-amber-500 text-white';
      case 'Poor': return 'bg-rose-500 text-white';
      default: return 'bg-slate-100 text-slate-400';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20 font-['Cairo']">
      <div className="flex bg-white p-2 rounded-3xl border border-slate-100 shadow-sm max-w-fit mx-auto overflow-hidden">
        <button 
          onClick={() => setActiveTab('rating')}
          className={`px-6 py-3 rounded-2xl font-black text-xs transition-all flex items-center gap-2 ${activeTab === 'rating' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}
        >
          <ICONS.Star className="w-4 h-4" />
          {isAr ? 'تقييم الأداء' : 'Rating'}
        </button>
        <button 
          onClick={() => setActiveTab('scheduling')}
          className={`px-6 py-3 rounded-2xl font-black text-xs transition-all flex items-center gap-2 ${activeTab === 'scheduling' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}
        >
          <ICONS.Bell className="w-4 h-4" />
          {isAr ? 'جدولة التنبيهات' : 'Scheduling'}
        </button>
        <button 
          onClick={() => setActiveTab('review')}
          className={`px-6 py-3 rounded-2xl font-black text-xs transition-all flex items-center gap-2 ${activeTab === 'review' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}
        >
          <ICONS.CheckCircle className="w-4 h-4" />
          {isAr ? 'مراجعة الالتزام' : 'Review'}
        </button>
      </div>

      {activeTab === 'rating' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
             <div className="lg:col-span-2 bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100">
                <h3 className="text-xl font-black text-slate-800 mb-8">{isAr ? 'سجل الموظفين والتقييم الفوري' : 'Staff Directory & Rating'}</h3>
                <div className="space-y-4">
                  {staffMembers.length > 0 ? staffMembers.map(staff => {
                     const currentEval = evaluations.find(e => e.staffId === staff.id);
                     return (
                      <div key={staff.id} className="flex flex-col md:flex-row items-center justify-between p-6 bg-slate-50 rounded-[2rem] border border-slate-100 hover:bg-white transition-all group">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white font-black shadow-lg shadow-blue-100">
                            {staff.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-black text-slate-800">{staff.name}</p>
                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">@{staff.username} • {staff.role}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 mt-4 md:mt-0 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
                          {[1,2,3,4,5].map(s => (
                            <ICONS.Star 
                              key={s} 
                              onClick={() => isAdmin && onRate(staff.id, s)}
                              className={`w-6 h-6 cursor-pointer transition-transform hover:scale-125 ${ (currentEval?.rating || 0) >= s ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} 
                            />
                          ))}
                        </div>
                      </div>
                     );
                  }) : (
                    <div className="py-20 text-center text-slate-400 italic font-bold">
                       {isAr ? 'لم يتم العثور على موظفين مسجلين' : 'No registered staff found'}
                    </div>
                  )}
                </div>
             </div>
             <div className="bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100">
                <div className="mb-6">
                  <h3 className="text-xl font-black text-slate-800">{isAr ? 'أكثر الموظفين التزاماً' : 'Performance Leaderboard'}</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase mt-1 tracking-widest">{isAr ? 'بناءً على النجوم + الالتزام بالجدول' : 'Stars + Schedule Compliance'}</p>
                </div>
                <div className="h-64">
                   <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={leaderboardData} layout="vertical">
                         <XAxis type="number" hide />
                         <YAxis dataKey="name" type="category" width={80} tick={{fontSize: 10, fontWeight: 900}} />
                         <Bar dataKey="score" fill="#3b82f6" radius={[0,10,10,0]}>
                            {leaderboardData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#3b82f6'} />
                            ))}
                         </Bar>
                      </BarChart>
                   </ResponsiveContainer>
                </div>
             </div>
          </div>
        </div>
      )}

      {activeTab === 'scheduling' && (
        <div className="max-w-4xl mx-auto animate-in slide-in-from-bottom-4 duration-500">
          <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100">
             <div className="flex items-center gap-4 mb-10">
                <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-xl">
                  <ICONS.Bell className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800">{isAr ? 'جدولة تذكير جرد الثلاجة' : 'Fridge Inventory Reminders'}</h2>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Notification Engine & Timing Settings</p>
                </div>
             </div>

             <form onSubmit={handleScheduleSubmit} className="space-y-6">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase px-1">{isAr ? 'الموظف المسؤول' : 'Staff Name'}</label>
                     <select 
                       className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 outline-none font-black text-slate-700 appearance-none cursor-pointer focus:ring-4 focus:ring-blue-50 focus:bg-white transition-all"
                       value={selectedStaff}
                       onChange={(e) => setSelectedStaff(e.target.value)}
                       required
                     >
                       <option value="">{isAr ? 'اختر الموظف...' : 'Select staff member...'}</option>
                       {users.map(s => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
                     </select>
                  </div>

                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase px-1">{isAr ? 'تاريخ الجرد' : 'Inventory Date'}</label>
                     <input 
                       type="date" 
                       className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 outline-none font-black text-slate-700 focus:ring-4 focus:ring-blue-50 focus:bg-white transition-all"
                       value={selectedDate}
                       onChange={(e) => setSelectedDate(e.target.value)}
                       required
                     />
                  </div>
               </div>

               {/* إعدادات توقيت الإرسال */}
               <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                  <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4">{isAr ? 'إعدادات وقت الإرسال' : 'Timing Settings'}</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-100">
                        <span className="text-xs font-bold text-slate-700">{isAr ? 'تنبيه قبل 24 ساعة' : 'Reminder 24h Before'}</span>
                        <button 
                          type="button"
                          onClick={() => setSendAdvance(!sendAdvance)}
                          className={`w-12 h-6 rounded-full relative transition-colors ${sendAdvance ? 'bg-emerald-500' : 'bg-slate-300'}`}
                        >
                           <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${sendAdvance ? (isAr ? 'left-1' : 'right-1') : (isAr ? 'left-7' : 'right-7')}`} />
                        </button>
                     </div>
                     <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-100">
                        <span className="text-xs font-bold text-slate-700">{isAr ? 'تنبيه نفس اليوم (12:00 م)' : 'Same Day Reminder (12 PM)'}</span>
                        <button 
                          type="button"
                          onClick={() => setSendSameDay(!sendSameDay)}
                          className={`w-12 h-6 rounded-full relative transition-colors ${sendSameDay ? 'bg-emerald-500' : 'bg-slate-300'}`}
                        >
                           <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${sendSameDay ? (isAr ? 'left-1' : 'right-1') : (isAr ? 'left-7' : 'right-7')}`} />
                        </button>
                     </div>
                  </div>
               </div>

               <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase px-1">{isAr ? 'نص الرسالة' : 'Message Text'}</label>
                  <textarea 
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-6 outline-none font-black text-slate-700 text-sm min-h-[100px] focus:ring-4 focus:ring-blue-50 focus:bg-white transition-all"
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    required
                  />
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase px-1">{isAr ? 'طريقة التنبيه' : 'Method'}</label>
                     <div className="flex gap-2">
                        {['WhatsApp', 'Email', 'Both'].map(type => (
                          <button 
                            key={type}
                            type="button"
                            onClick={() => setReminderType(type as any)}
                            className={`flex-1 py-3 rounded-xl border-2 font-black text-[10px] transition-all ${reminderType === type ? 'border-blue-600 bg-blue-50 text-blue-600 shadow-sm' : 'border-slate-100 bg-slate-50 text-slate-400'}`}
                          >
                            {type}
                          </button>
                        ))}
                     </div>
                  </div>
                  <button 
                    type="submit"
                    className="w-full bg-[#0056b3] text-white py-4 rounded-[1.5rem] font-black hover:shadow-xl hover:bg-blue-700 transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <ICONS.Bell className="w-5 h-5" />
                    {isAr ? 'تثبيت الموعد وجدولة التنبيهات' : 'Fix Schedule & Automate'}
                  </button>
               </div>
             </form>
          </div>
        </div>
      )}

      {activeTab === 'review' && (
        <div className="space-y-8 animate-in fade-in duration-500">
           <div className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-xl font-black text-slate-800">{isAr ? 'مراجعة الالتزام بالمواعيد' : 'Commitment Review'}</h3>
                  <p className="text-sm text-slate-400 font-bold">{isAr ? 'قم بتقييم الموظفين بعد انتهاء ميعاد الجرد المحدد' : 'Rate staff performance after schedule completion'}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {schedules.map(item => (
                    <div key={item.id} className={`p-6 rounded-[2rem] border transition-all ${item.commitment_grade === 'Unrated' ? 'bg-slate-50 border-slate-200' : 'bg-white border-blue-100 shadow-sm'}`}>
                       <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                             {/* Fix: staff_name instead of staffName to match InventorySchedule interface */}
                             <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-black text-xs">
                                {item.staff_name.charAt(0)}
                             </div>
                             <div>
                                <p className="font-black text-slate-800 text-sm">{item.staff_name}</p>
                                <p className="text-[10px] text-slate-400 font-bold">{item.date}</p>
                             </div>
                          </div>
                          <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase shadow-sm ${getGradeColor(item.commitment_grade)}`}>
                             {item.commitment_grade || 'Unrated'}
                          </div>
                       </div>
                       
                       <div className="flex flex-wrap gap-2 mb-4">
                          {/* Fix: Using snake_case for reminder flags */}
                          {item.send_advance_reminder && <span className="text-[8px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-black">24h Alert ON</span>}
                          {item.send_same_day_reminder && <span className="text-[8px] bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full font-black">12PM Alert ON</span>}
                       </div>

                       {isAdmin && (
                         <div className="grid grid-cols-3 gap-2">
                            <button onClick={() => onUpdateScheduleGrade(item.id, 'Good')} className={`py-2 rounded-xl text-[10px] font-black border transition-all ${item.commitment_grade === 'Good' ? 'bg-emerald-500 text-white' : 'bg-white text-emerald-600 border-emerald-100'}`}>{isAr ? 'ممتاز' : 'Good'}</button>
                            <button onClick={() => onUpdateScheduleGrade(item.id, 'Average')} className={`py-2 rounded-xl text-[10px] font-black border transition-all ${item.commitment_grade === 'Average' ? 'bg-amber-500 text-white' : 'bg-white text-amber-600 border-amber-100'}`}>{isAr ? 'متوسط' : 'Average'}</button>
                            <button onClick={() => onUpdateScheduleGrade(item.id, 'Poor')} className={`py-2 rounded-xl text-[10px] font-black border transition-all ${item.commitment_grade === 'Poor' ? 'bg-rose-500 text-white' : 'bg-white text-rose-600 border-rose-100'}`}>{isAr ? 'ضعيف' : 'Poor'}</button>
                         </div>
                       )}
                       <button onClick={() => onDeleteSchedule(item.id)} className="mt-4 w-full py-2 text-[9px] font-black text-rose-400 hover:text-rose-600 uppercase transition-colors">{isAr ? 'حذف هذا الموعد' : 'Remove Schedule'}</button>
                    </div>
                 ))}
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default StaffEvaluation;
