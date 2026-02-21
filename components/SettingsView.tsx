import React, { useState } from 'react';
import { User, UserRole, View } from '../types';
import { ICONS } from '../constants';

interface SettingsViewProps {
  lang: 'ar' | 'en';
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  enabledFeatures: View[];
  setEnabledFeatures: React.Dispatch<React.SetStateAction<View[]>>;
}

const SettingsView: React.FC<SettingsViewProps> = ({ 
  lang, users, setUsers, enabledFeatures, setEnabledFeatures 
}) => {
  const isAr = lang === 'ar';
  const [activeTab, setActiveTab] = useState<'users' | 'features'>('users');
  const [showForm, setShowForm] = useState<'add' | 'edit' | null>(null);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  
  // Updated formData to include permissions array
  const [formData, setFormData] = useState<{
    name: string;
    username: string;
    password: string;
    role: UserRole;
    phone: string;
    email: string;
    permissions: View[];
  }>({ 
    name: '', 
    username: '', 
    password: '', 
    role: UserRole.USER,
    phone: '',
    email: '',
    permissions: ['home'] // Default permission
  });

  const featureList: { id: View; labelAr: string; labelEn: string; icon: any }[] = [
    { id: 'sample-registration', labelAr: 'لوحة التحكم الرئيسية', labelEn: 'Main Dashboard', icon: ICONS.LayoutDashboard },
    { id: 'home', labelAr: 'تسجيل عينة جديدة', labelEn: 'New Sample Entry', icon: ICONS.Plus },
    { id: 'dashboard', labelAr: 'التقارير والإحصائيات', labelEn: 'Reports & Stats', icon: ICONS.BarChart },
    { id: 'inventory', labelAr: 'سجل العينات', labelEn: 'Inventory', icon: ICONS.Filter },
    { id: 'hold-cases', labelAr: 'تسجيل Hold', labelEn: 'Hold Entry', icon: ICONS.FileText },
    { id: 'register-pending-cases', labelAr: 'سجل الحالات المعلقة', labelEn: 'Pending Registry', icon: ICONS.Register },
    { id: 'hold-dashboard', labelAr: 'إحصائيات Hold', labelEn: 'Hold Dashboard', icon: ICONS.Activity },
    { id: 'staff-evaluation', labelAr: 'تقييم الموظفين', labelEn: 'Staff Evaluation', icon: ICONS.Star },
    { id: 'settings', labelAr: 'الإعدادات', labelEn: 'Settings', icon: ICONS.Settings },
  ];

  const handleToggleFeature = (featureId: View) => {
    if (featureId === 'settings' || featureId === 'sample-registration') return;
    setEnabledFeatures(prev => 
      prev.includes(featureId) 
        ? prev.filter(f => f !== featureId) 
        : [...prev, featureId]
    );
  };

  // Handle toggling permissions for a specific user in the form
  const handleToggleUserPermission = (featureId: View) => {
    setFormData(prev => {
      const currentPerms = prev.permissions || [];
      if (currentPerms.includes(featureId)) {
        return { ...prev, permissions: currentPerms.filter(p => p !== featureId) };
      } else {
        return { ...prev, permissions: [...currentPerms, featureId] };
      }
    });
  };

  const handleOpenEdit = (user: User) => {
    setFormData({ 
      name: user.name, 
      username: user.username, 
      password: '', 
      role: user.role,
      phone: user.phone || '',
      email: user.email || '',
      permissions: user.permissions || ['home']
    });
    setEditingUserId(user.id);
    setShowForm('edit');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const cleanName = formData.name.trim();
    const cleanUsername = formData.username.trim().toLowerCase();
    const cleanPassword = formData.password.trim();

    if (!cleanName || !cleanUsername) return;
    
    if (showForm === 'add') {
      if (!cleanPassword) {
        alert(isAr ? 'كلمة المرور مطلوبة للمستخدمين الجدد' : 'Password is required for new users');
        return;
      }
      const newUser: User = {
        id: Math.random().toString(36).substr(2, 9),
        name: cleanName,
        username: cleanUsername,
        password: cleanPassword,
        role: formData.role,
        phone: formData.phone,
        email: formData.email,
        permissions: formData.permissions, // Save selected permissions
        createdAt: new Date().toISOString()
      };
      setUsers(prev => [...prev, newUser]);
      alert(isAr ? 'تم إضافة المستخدم بنجاح' : 'User added successfully');
    } else if (showForm === 'edit' && editingUserId) {
      setUsers(prev => prev.map(u => 
        u.id === editingUserId 
          ? { 
              ...u, 
              name: cleanName, 
              username: cleanUsername, 
              role: formData.role, 
              phone: formData.phone,
              email: formData.email,
              password: cleanPassword || u.password,
              permissions: formData.permissions // Update permissions
            } 
          : u
      ));
      alert(isAr ? 'تم تحديث البيانات بنجاح' : 'Data updated successfully');
    }
    
    setShowForm(null);
    setEditingUserId(null);
    setFormData({ name: '', username: '', password: '', role: UserRole.USER, phone: '', email: '', permissions: ['home'] });
  };

  const handleDeleteUser = (userId: string) => {
    if (confirm(isAr ? 'هل أنت متأكد من حذف هذا المستخدم؟' : 'Are you sure you want to delete this user?')) {
      setUsers(prev => prev.filter(u => u.id !== userId));
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500 font-['Cairo']">
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="flex border-b border-slate-100">
          <button
            onClick={() => setActiveTab('users')}
            className={`flex-1 py-5 font-black flex items-center justify-center gap-3 transition-all
              ${activeTab === 'users' ? 'text-blue-600 bg-blue-50/50 border-b-2 border-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <ICONS.Users className="w-5 h-5" />
            {isAr ? 'إدارة الموظفين' : 'Staff Management'}
          </button>
          <button
            onClick={() => setActiveTab('features')}
            className={`flex-1 py-5 font-black flex items-center justify-center gap-3 transition-all
              ${activeTab === 'features' ? 'text-blue-600 bg-blue-50/50 border-b-2 border-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
          >
            <ICONS.Shield className="w-5 h-5" />
            {isAr ? 'صلاحيات البرنامج' : 'Program Permissions'}
          </button>
        </div>

        <div className="p-10">
          {activeTab === 'users' && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-black text-slate-800">{isAr ? 'قائمة الفريق' : 'Staff Directory'}</h3>
                  <p className="text-sm text-slate-400 font-bold">{isAr ? 'إدارة بيانات التواصل وصلاحيات الوصول' : 'Manage contact info and access levels'}</p>
                </div>
                <button 
                  onClick={() => {
                    setFormData({ name: '', username: '', password: '', role: UserRole.USER, phone: '', email: '', permissions: ['home'] });
                    setShowForm('add');
                  }}
                  className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-black flex items-center gap-3 hover:bg-blue-700 hover:shadow-xl transition-all shadow-blue-100 active:scale-95"
                >
                  <ICONS.Plus className="w-5 h-5" />
                  {isAr ? 'إضافة موظف جديد' : 'Add New Staff'}
                </button>
              </div>

              {showForm && (
                <form onSubmit={handleSubmit} className="bg-slate-50 p-8 rounded-[2rem] border border-slate-200 animate-in slide-in-from-top-4 duration-300">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest px-1">{isAr ? 'الاسم الكامل' : 'Full Name'}</label>
                      <input 
                        type="text" 
                        placeholder={isAr ? 'الاسم الكامل' : 'Full Name'}
                        className="w-full bg-white border border-slate-200 rounded-xl px-5 py-3 outline-none focus:ring-4 focus:ring-blue-50 focus:border-blue-300 font-bold"
                        value={formData.name}
                        onChange={e => setFormData({...formData, name: e.target.value})}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest px-1">{isAr ? 'رقم الهاتف' : 'Phone'}</label>
                      <input 
                        type="tel" 
                        placeholder="01xxxxxxxxx"
                        className="w-full bg-white border border-slate-200 rounded-xl px-5 py-3 outline-none focus:ring-4 focus:ring-blue-50 focus:border-blue-300 font-bold"
                        value={formData.phone}
                        onChange={e => setFormData({...formData, phone: e.target.value})}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest px-1">{isAr ? 'البريد الإلكتروني' : 'Email'}</label>
                      <input 
                        type="email" 
                        placeholder="example@mail.com"
                        className="w-full bg-white border border-slate-200 rounded-xl px-5 py-3 outline-none focus:ring-4 focus:ring-blue-50 focus:border-blue-300 font-bold"
                        value={formData.email}
                        onChange={e => setFormData({...formData, email: e.target.value})}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest px-1">{isAr ? 'اسم المستخدم' : 'Username'}</label>
                      <input 
                        type="text" 
                        placeholder={isAr ? 'اسم المستخدم' : 'Username'}
                        className="w-full bg-white border border-slate-200 rounded-xl px-5 py-3 outline-none focus:ring-4 focus:ring-blue-50 focus:border-blue-300 font-bold"
                        value={formData.username}
                        onChange={e => setFormData({...formData, username: e.target.value})}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest px-1">{isAr ? 'كلمة المرور' : 'Password'}</label>
                      <input 
                        type="password" 
                        placeholder={showForm === 'edit' ? (isAr ? 'اتركها فارغة' : 'Keep empty to keep same') : (isAr ? 'كلمة المرور' : 'Password')}
                        className="w-full bg-white border border-slate-200 rounded-xl px-5 py-3 outline-none focus:ring-4 focus:ring-blue-50 focus:border-blue-300 font-bold"
                        value={formData.password}
                        onChange={e => setFormData({...formData, password: e.target.value})}
                        required={showForm === 'add'}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest px-1">{isAr ? 'الصلاحية' : 'Role'}</label>
                      <select 
                        className="w-full bg-white border border-slate-200 rounded-xl px-5 py-3 outline-none font-bold appearance-none cursor-pointer"
                        value={formData.role}
                        onChange={e => setFormData({...formData, role: e.target.value as UserRole})}
                      >
                        <option value={UserRole.USER}>{isAr ? 'موظف' : 'Standard User'}</option>
                        <option value={UserRole.ADMIN}>{isAr ? 'مدير نظام' : 'Administrator'}</option>
                      </select>
                    </div>
                  </div>

                  {/* Permissions Section */}
                  <div className="mt-8">
                    <label className="text-[11px] font-black text-slate-800 uppercase tracking-widest mb-4 block flex items-center gap-2">
                       <ICONS.Shield className="w-4 h-4 text-blue-600" />
                       {isAr ? 'تحديد صلاحيات الوصول' : 'Access Permissions'}
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {featureList.map(feature => (
                        <label key={feature.id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${formData.permissions.includes(feature.id) ? 'bg-blue-600 border-blue-600 text-white shadow-md' : 'bg-white border-slate-200 text-slate-500 hover:border-blue-300'}`}>
                          <input 
                            type="checkbox" 
                            className="hidden"
                            checked={formData.permissions.includes(feature.id)}
                            onChange={() => handleToggleUserPermission(feature.id)}
                          />
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${formData.permissions.includes(feature.id) ? 'border-white bg-white' : 'border-slate-300'}`}>
                             {formData.permissions.includes(feature.id) && <div className="w-2.5 h-2.5 rounded-full bg-blue-600"></div>}
                          </div>
                          <span className="text-xs font-bold">{isAr ? feature.labelAr : feature.labelEn}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-4 mt-8 justify-end border-t border-slate-200 pt-6">
                    <button type="button" onClick={() => setShowForm(null)} className="px-8 py-3 text-slate-400 font-black hover:text-slate-600 transition-colors uppercase tracking-widest text-xs">{isAr ? 'إلغاء' : 'Cancel'}</button>
                    <button type="submit" className="bg-blue-600 text-white px-10 py-3 rounded-xl font-black shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all">
                      {showForm === 'add' ? (isAr ? 'حفظ الموظف' : 'Create User') : (isAr ? 'تحديث البيانات' : 'Update User')}
                    </button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto border border-slate-100 rounded-[2.5rem] shadow-sm">
                <table className="w-full text-right">
                  <thead className="bg-slate-50/50 text-slate-400 text-[10px] uppercase font-black tracking-widest border-b">
                    <tr>
                      <th className="px-10 py-6">{isAr ? 'الموظف' : 'Staff'}</th>
                      <th className="px-10 py-6">{isAr ? 'تواصل' : 'Contact'}</th>
                      <th className="px-10 py-6">{isAr ? 'مستخدم' : 'Username'}</th>
                      <th className="px-10 py-6">{isAr ? 'صلاحية' : 'Role'}</th>
                      <th className="px-10 py-6 text-center">{isAr ? 'عمليات' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {users.map(user => (
                      <tr key={user.id} className="hover:bg-blue-50/20 group transition-all">
                        <td className="px-10 py-6">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center text-blue-600 font-black text-lg border border-blue-200">
                              {user.name.charAt(0)}
                            </div>
                            <div>
                               <p className="font-black text-slate-800">{user.name}</p>
                               <p className="text-[10px] text-slate-400 font-bold mt-0.5">
                                 {user.permissions?.length || 0} {isAr ? 'صلاحيات' : 'Permissions'}
                               </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-10 py-6">
                          <div className="flex flex-col gap-1">
                             <span className="text-[11px] font-bold text-slate-600">{user.phone || 'N/A'}</span>
                             <span className="text-[11px] font-bold text-slate-600">{user.email || 'N/A'}</span>
                          </div>
                        </td>
                        <td className="px-10 py-6">
                          <span className="text-xs font-mono font-black text-slate-500 bg-white border border-slate-200 px-3 py-1 rounded-lg shadow-sm">@{user.username}</span>
                        </td>
                        <td className="px-10 py-6">
                          <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase border shadow-sm ${user.role === UserRole.ADMIN ? 'bg-indigo-50 border-indigo-100 text-indigo-700' : 'bg-blue-50 border-blue-100 text-blue-700'}`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-10 py-6">
                          <div className="flex gap-2 justify-center opacity-0 group-hover:opacity-100 transition-all">
                            <button onClick={() => handleOpenEdit(user)} className="p-2.5 text-blue-600 hover:bg-white hover:shadow-md rounded-xl transition-all">
                              <ICONS.Edit2 className="w-5 h-5" />
                            </button>
                            <button onClick={() => handleDeleteUser(user.id)} className="p-2.5 text-rose-500 hover:bg-white hover:shadow-md rounded-xl transition-all">
                              <ICONS.Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'features' && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <div>
                   <h3 className="text-2xl font-black text-slate-800">{isAr ? 'تخصيص الواجهة (عام)' : 'Global Feature Visibility'}</h3>
                   <p className="text-sm text-slate-400 font-bold">{isAr ? 'إخفاء الموديولات من القائمة الجانبية لكافة المستخدمين' : 'Toggle modules to show or hide them from the main sidebar globally'}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {featureList.map((feature) => (
                  <div key={feature.id} className={`p-8 rounded-[2.5rem] border-2 flex items-center justify-between transition-all duration-300 ${enabledFeatures.includes(feature.id) ? 'border-blue-500 bg-blue-50/20 shadow-xl shadow-blue-500/5' : 'border-slate-100 opacity-60 grayscale'}`}>
                    <div className="flex items-center gap-5">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-colors ${enabledFeatures.includes(feature.id) ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-400'}`}>
                        <feature.icon className="w-6 h-6" />
                      </div>
                      <div>
                         <p className="font-black text-slate-800 text-sm leading-tight">{isAr ? feature.labelAr : feature.labelEn}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleToggleFeature(feature.id)}
                      disabled={feature.id === 'settings' || feature.id === 'sample-registration'}
                      className={`w-14 h-7 rounded-full relative transition-all duration-300 ${enabledFeatures.includes(feature.id) ? 'bg-blue-600' : 'bg-slate-300'} ${feature.id === 'settings' || feature.id === 'sample-registration' ? 'opacity-30' : 'cursor-pointer hover:scale-105 active:scale-95'}`}
                    >
                      <div className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all duration-300 shadow-sm ${enabledFeatures.includes(feature.id) ? (isAr ? 'left-1' : 'right-1') : (isAr ? 'left-8' : 'right-8')}`} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsView;