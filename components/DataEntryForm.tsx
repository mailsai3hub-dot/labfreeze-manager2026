import React, { useState } from 'react';
import { SampleStatus, TubeType } from '../types';
import { ICONS, COLORS } from '../constants';

interface DataEntryFormProps {
  lang: 'ar' | 'en';
  onSubmit: (sample: any) => void;
}

const DataEntryForm: React.FC<DataEntryFormProps> = ({ lang, onSubmit }) => {
  const [formData, setFormData] = useState({
    patientName: '',
    patientId: '',
    tubeType: TubeType.SERUM,
    count: 1,
    status: SampleStatus.HOLD,
    notes: ''
  });

  // Updated status list for Stepper visualization
  const statusSteps = [
    { id: SampleStatus.HOLD, label: lang === 'ar' ? 'Hold' : 'Hold', icon: ICONS.FileText },
    { id: SampleStatus.TAREK, label: 'Tarek', icon: ICONS.Users },
    { id: SampleStatus.CD, label: 'CD', icon: ICONS.Disc },
    { id: SampleStatus.PAYMENT, label: lang === 'ar' ? 'Payment' : 'Payment', icon: ICONS.CreditCard },
    { id: SampleStatus.SAVING, label: lang === 'ar' ? 'Saving' : 'Saving', icon: ICONS.Archive },
    { id: SampleStatus.SETUP, label: 'Setup', icon: ICONS.Settings },
  ];

  const handleSubmit = (e: React.FormEvent, stayOnPage: boolean) => {
    e.preventDefault();
    if (!formData.patientName || !formData.patientId) {
      alert(lang === 'ar' ? 'يرجى إكمال البيانات الأساسية' : 'Please complete basic info');
      return;
    }
    onSubmit(formData);
    
    // Reset Form
    setFormData({
      patientName: '',
      patientId: '',
      tubeType: TubeType.SERUM,
      count: 1,
      status: SampleStatus.HOLD,
      notes: ''
    });

    if (stayOnPage) {
      // Logic for "Add Another" - Toast could be added here
    } else {
      // Logic for "Finish"
    }
  };

  const isAr = lang === 'ar';

  return (
    <div className="bg-white rounded-[2.5rem] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 animate-in fade-in duration-500">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
             <ICONS.Plus className="w-6 h-6" />
          </div>
          {isAr ? 'تسجيل عينة جديدة' : 'New Sample Entry'}
        </h2>
        <span className="text-xs font-bold text-slate-400 bg-slate-50 px-3 py-1 rounded-lg border border-slate-100">Step 1 of 1</span>
      </div>

      <form className="space-y-8">
        {/* Row 1: Basic Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
              {isAr ? 'اسم الحالة' : 'Patient Name'}
            </label>
            <input
              type="text"
              required
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-blue-50 focus:border-blue-300 outline-none transition-all font-bold text-slate-700 placeholder:font-normal"
              placeholder={isAr ? 'مثال: محمد أحمد علي' : 'e.g. John Doe'}
              value={formData.patientName}
              onChange={e => setFormData({...formData, patientName: e.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
              {isAr ? 'كود المريض' : 'Patient ID'}
            </label>
            <input
              type="text"
              required
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-blue-50 focus:border-blue-300 outline-none transition-all font-bold text-slate-700 placeholder:font-normal"
              placeholder="e.g. PAT-9923"
              value={formData.patientId}
              onChange={e => setFormData({...formData, patientId: e.target.value})}
            />
          </div>
        </div>

        {/* Row 2: Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
              {isAr ? 'نوع الأنابيب' : 'Tube Type'}
            </label>
            <select
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-blue-50 focus:border-blue-300 outline-none transition-all font-bold text-slate-700 appearance-none cursor-pointer"
              value={formData.tubeType}
              onChange={e => setFormData({...formData, tubeType: e.target.value as TubeType})}
            >
              {Object.values(TubeType).map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
              {isAr ? 'عدد الأنابيب' : 'Count'}
            </label>
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden">
              <button 
                type="button"
                onClick={() => setFormData({...formData, count: Math.max(1, formData.count - 1)})}
                className="px-6 py-4 hover:bg-slate-100 transition-colors text-blue-600 font-black text-lg"
              >-</button>
              <input
                type="number"
                className="w-full bg-transparent text-center focus:outline-none font-black text-slate-700"
                value={formData.count}
                onChange={e => setFormData({...formData, count: parseInt(e.target.value) || 1})}
              />
              <button 
                type="button"
                onClick={() => setFormData({...formData, count: formData.count + 1})}
                className="px-6 py-4 hover:bg-slate-100 transition-colors text-blue-600 font-black text-lg"
              >+</button>
            </div>
          </div>
        </div>

        {/* Row 3: Status Stepper */}
        <div className="space-y-4">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
            {isAr ? 'مسار الحالة (Status)' : 'Workflow Status'}
          </label>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            {statusSteps.map((s, idx) => {
               const isActive = formData.status === s.id;
               return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setFormData({...formData, status: s.id})}
                  className={`flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border-2 transition-all duration-300 ${isActive ? 'border-blue-600 bg-blue-50 text-blue-600 shadow-md transform scale-105' : 'border-transparent bg-slate-50 text-slate-400 hover:bg-slate-100 hover:scale-105'}`}
                >
                  {/* @ts-ignore */}
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isActive ? 'bg-blue-600 text-white' : 'bg-white text-slate-300'}`}>
                     {/* <s.icon className="w-4 h-4" /> - Need to import icons or map them */}
                     <span className="font-black text-xs">{idx + 1}</span>
                  </div>
                  <span className="text-[10px] font-black uppercase">{s.label}</span>
                </button>
               );
            })}
          </div>
        </div>

        {/* Row 4: Notes */}
        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
            {isAr ? 'الملاحظات' : 'Notes'}
          </label>
          <textarea
            rows={3}
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 focus:ring-4 focus:ring-blue-50 focus:border-blue-300 outline-none transition-all resize-none font-bold text-slate-700"
            placeholder={isAr ? 'اكتب أي ملاحظات إضافية هنا...' : 'Write any additional details here...'}
            value={formData.notes}
            onChange={e => setFormData({...formData, notes: e.target.value})}
          />
        </div>

        {/* Control Buttons - Swapped & Styled as requested */}
        <div className="flex flex-col-reverse md:flex-row gap-4 pt-4">
          <button
            type="button"
            onClick={(e) => handleSubmit(e, true)}
            className="flex-1 bg-white border-2 border-slate-200 text-slate-500 py-4 rounded-2xl font-black hover:bg-slate-50 hover:border-slate-300 hover:text-slate-700 transition-all active:scale-[0.98] uppercase tracking-wider text-xs"
          >
            {isAr ? 'حفظ وإضافة عينة أخرى' : 'Save & Add Another'}
          </button>
          <button
            type="button"
            onClick={(e) => handleSubmit(e, false)}
            className="flex-[2] bg-[#0056b3] text-white py-4 rounded-2xl font-black hover:bg-blue-700 hover:shadow-xl hover:shadow-blue-200 transition-all active:scale-[0.98] uppercase tracking-wider text-xs flex items-center justify-center gap-2"
          >
            {isAr ? 'حفظ وإنهاء' : 'Save & Finish'}
            <ICONS.CheckCircle className="w-5 h-5" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default DataEntryForm;