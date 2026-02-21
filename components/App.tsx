import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  View, 
  Sample, 
  HoldCase, 
  User, 
  UserRole, 
  SampleStatus, 
  Evaluation, 
  NotificationSettings, 
  InventorySchedule, 
  CommitmentGrade 
} from '../types';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Login from './components/Login';
import DataEntryForm from './components/DataEntryForm';
import Dashboard from './components/Dashboard';
import HomeOverview from './components/HomeOverview';
import HoldDashboard from './components/HoldDashboard';
import InventoryTable from './components/InventoryTable';
import HoldCasesView from './components/HoldCasesView';
import PendingCasesRegistry from './components/PendingCasesRegistry';
import StaffEvaluation from './components/StaffEvaluation';
import SettingsView from './components/SettingsView';
import SystemUpdatesView from './components/SystemUpdatesView';
import Logo from './components/Logo';
import { AppSkeleton } from './components/Skeleton';
import { storageService } from './services/storageService';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loggedUserId, setLoggedUserId] = useState<string | null>(null);
  const [view, setView] = useState<View>('sample-registration');
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [searchQuery, setSearchQuery] = useState('');
  const [homeSearchQuery, setHomeSearchQuery] = useState('');
  const [inventoryFilter, setInventoryFilter] = useState('All');
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const isFirstLoad = useRef(true); 

  const [samples, setSamples] = useState<Sample[]>([]);
  const [holdCases, setHoldCases] = useState<HoldCase[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [schedules, setSchedules] = useState<InventorySchedule[]>([]);
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>({ 
    inventory_day: 25, 
    whatsapp_enabled: true, 
    email_enabled: true 
  });
  const [enabledFeatures, setEnabledFeatures] = useState<View[]>([]);
  
  // Realtime refresher function to fetch latest counts
  const refreshData = async () => {
    console.log("Realtime Update Triggered...");
    const [freshSamples, freshHoldCases] = await Promise.all([
      storageService.getSamples(),
      storageService.getHoldCases()
    ]);
    setSamples(freshSamples);
    setHoldCases(freshHoldCases);
  };

  const initApp = async () => {
    setIsLoading(true);
    try {
      // Check for existing session first
      const sessionUser = await storageService.getCurrentSessionUser();
      if (sessionUser) {
        setLoggedUserId(sessionUser.id);
        setIsAuthenticated(true);
      }

      const [
        cloudSamples, 
        cloudHoldCases, 
        cloudUsers, 
        cloudFeatures, 
        cloudEvals, 
        cloudNotif, 
        cloudSchedules
      ] = await Promise.all([
        storageService.getSamples(),
        storageService.getHoldCases(),
        storageService.getUsers(),
        storageService.getEnabledFeatures(),
        storageService.getEvaluations(),
        storageService.getNotificationSettings(),
        storageService.getSchedules()
      ]);

      setSamples(cloudSamples || []);
      setHoldCases(cloudHoldCases || []);
      setEvaluations(cloudEvals || []);
      setNotifSettings(cloudNotif);
      setSchedules(cloudSchedules || []);
      
      const defaultFeatures: View[] = [
        'sample-registration', 
        'home', 
        'dashboard', 
        'inventory', 
        'hold-cases', 
        'register-pending-cases', 
        'hold-dashboard', 
        'staff-evaluation', 
        'settings'
      ];

      if (cloudUsers && cloudUsers.length > 0) {
        setUsers(cloudUsers);
      } else {
        const defaultStaff: User[] = [
          { 
            id: 'admin-1', 
            name: 'د. أحمد خالد', 
            username: 'admin', 
            password: 'admin', 
            role: UserRole.ADMIN, 
            permissions: defaultFeatures, 
            createdAt: new Date().toISOString(),
            phone: '',
            email: 'admin@lab.com'
          }
        ];
        setUsers(defaultStaff);
      }
      
      setEnabledFeatures(cloudFeatures && cloudFeatures.length > 0 ? cloudFeatures : defaultFeatures);
      isFirstLoad.current = false;
    } catch (error) {
      console.error("Critical Cloud Fetch Error:", error);
      isFirstLoad.current = false;
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    initApp();
    
    // Subscribe to Realtime Changes from Supabase
    const subscription = storageService.subscribeToChanges(
      () => refreshData(), // On Sample Change
      () => refreshData()  // On Hold Case Change
    );
    
    return () => {
      if (subscription) subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (isLoading || isFirstLoad.current) return;

    const syncData = async () => {
      setIsSyncing(true);
      try {
        await Promise.all([
          storageService.saveSamples(samples),
          storageService.saveHoldCases(holdCases),
          storageService.saveUsers(users),
          storageService.saveEvaluations(evaluations),
          storageService.saveNotificationSettings(notifSettings),
          storageService.saveEnabledFeatures(enabledFeatures),
          storageService.saveSchedules(schedules)
        ]);
      } catch (err) {
        console.error("Sync Failure to Supabase:", err);
      } finally {
        setTimeout(() => setIsSyncing(false), 500);
      }
    };

    const timeout = setTimeout(syncData, 500);
    return () => clearTimeout(timeout);
  }, [samples, holdCases, users, evaluations, notifSettings, enabledFeatures, schedules, isLoading]);

  const currentUser: User = useMemo(() => {
    return users.find(u => u.id === loggedUserId) || users[0];
  }, [users, loggedUserId]);

  const handleUpdateUser = (userId: string, data: Partial<User>) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, ...data } : u));
  };

  const handleAddSchedule = (data: Omit<InventorySchedule, 'id' | 'status'>) => {
    const newSchedule: InventorySchedule = {
      ...data,
      id: Math.random().toString(36).substr(2, 9),
      status: 'pending',
      commitment_grade: 'Unrated'
    };
    setSchedules(prev => [newSchedule, ...prev]);
  };

  const handleDeleteSchedule = (id: string) => {
    setSchedules(prev => prev.filter(s => s.id !== id));
  };

  const handleUpdateScheduleGrade = (scheduleId: string, grade: CommitmentGrade) => {
    setSchedules(prev => prev.map(s => s.id === scheduleId ? { ...s, commitment_grade: grade } : s));
  };

  const handleMarkFinished = async (id: string) => {
    // 1. Optimistic Update
    setSamples(prev => prev.map(s => 
      s.id === id 
        ? { ...s, status: SampleStatus.FINISHED, finished_at: new Date().toISOString() } 
        : s
    ));
    
    // 2. Log Inventory Movement
    const sample = samples.find(s => s.id === id);
    if(sample) {
      await storageService.logInventoryAction(
        id, 
        'FINISH', 
        `Sample ${sample.patient_id} finished`, 
        currentUser.name
      );
    }
  };

  const handleRateStaff = (staffId: string, rating: number) => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const newEval: Evaluation = {
      id: Math.random().toString(36).substr(2, 9),
      staffId,
      staffName: users.find(u => u.id === staffId)?.name || '',
      rating,
      adminId: currentUser.id,
      month: currentMonth,
      createdAt: new Date().toISOString()
    };
    setEvaluations(prev => {
      const filtered = prev.filter(e => !(e.staffId === staffId && e.month === currentMonth));
      return [newEval, ...filtered];
    });
  };

  const handleLogout = async () => {
    const confirmMsg = lang === 'ar' ? 'هل تريد تسجيل الخروج من النظام؟' : 'Are you sure you want to sign out?';
    if (window.confirm(confirmMsg)) {
      await storageService.logout();
      setIsAuthenticated(false);
      setLoggedUserId(null);
      setView('sample-registration');
    }
  };

  const filteredSamples = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return samples.filter(s => 
      s.patient_name.toLowerCase().includes(query) || 
      s.patient_id.toLowerCase().includes(query)
    );
  }, [samples, searchQuery]);

  if (isLoading) return <AppSkeleton />;

  if (!isAuthenticated) {
    return (
      <Login 
        lang={lang} 
        onLogin={(user) => { setLoggedUserId(user.id); setIsAuthenticated(true); }} 
        users={users} 
        onReset={() => storageService.resetAll().then(() => window.location.reload())} 
      />
    );
  }

  return (
    <div className={`flex min-h-screen ${lang === 'ar' ? 'flex-row' : 'flex-row-reverse'} bg-white`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <Sidebar 
        currentView={view} 
        setView={setView} 
        lang={lang} 
        enabledFeatures={enabledFeatures} 
        onLogout={handleLogout} 
        currentUser={currentUser}
      />
      <div className="flex-1 flex flex-col min-w-0 relative">
        <Header lang={lang} setLang={setLang} searchQuery={searchQuery} setSearchQuery={setSearchQuery} currentUser={currentUser} isSyncing={isSyncing} />
        
        {/* Watermark Background - Centered in Main Content Area */}
        <div className="absolute inset-0 top-28 z-0 flex items-center justify-center pointer-events-none overflow-hidden select-none">
           <div className="opacity-[0.03] grayscale contrast-125 transform scale-110">
              <Logo className="w-[600px] h-[600px]" color="#0056b3" />
           </div>
        </div>

        <main className="flex-1 p-6 overflow-y-auto relative z-10">
          {view === 'sample-registration' && (
            <HomeOverview 
              samples={samples} 
              holdCases={holdCases} 
              lang={lang} 
              setView={setView}
              onAddSample={() => setView('home')} 
              onNavigate={(v, filter) => {
                if (filter) setInventoryFilter(filter);
                setView(v);
              }}
            />
          )}
          
          {view === 'home' && (
            <div className="max-w-4xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500 pb-20">
               <div className="flex items-center gap-4 mb-4 opacity-50">
                  <div className="h-px bg-slate-300 flex-1"></div>
                  <span className="text-xs font-black text-slate-400 uppercase tracking-widest">{lang === 'ar' ? 'منطقة إدخال البيانات' : 'Data Entry Zone'}</span>
                  <div className="h-px bg-slate-300 flex-1"></div>
               </div>
               
              <DataEntryForm lang={lang} onSubmit={async (s) => {
                const newSample = {
                  id: Math.random().toString(36).substr(2,9),
                  patient_name: s.patientName,
                  patient_id: s.patientId,
                  tube_type: s.tubeType,
                  count: s.count,
                  status: s.status,
                  notes: s.notes,
                  created_at: new Date().toISOString(),
                  created_by: currentUser.name
                };
                setSamples(p => [newSample, ...p]);
                await storageService.logInventoryAction(newSample.id, 'CREATE', `New sample ${newSample.patient_id} registered`, currentUser.name);
              }} />
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-6">
                <input 
                  type="text" 
                  placeholder={lang === 'ar' ? 'ابحث هنا لتغيير الحالة إلى Finished...' : 'Search here to mark as Finished...'} 
                  value={homeSearchQuery} 
                  onChange={(e) => setHomeSearchQuery(e.target.value)} 
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 outline-none font-bold shadow-inner" 
                />
              </div>
            </div>
          )}
          
          {view === 'dashboard' && <Dashboard samples={samples} lang={lang} currentUser={currentUser} />}

          {view === 'inventory' && (
            <InventoryTable 
              samples={filteredSamples} 
              lang={lang} 
              onDelete={(id) => setSamples(p => p.filter(s => s.id !== id))} 
              onMarkFinished={handleMarkFinished} 
              currentUser={currentUser} 
              filter={inventoryFilter}
              onFilterChange={setInventoryFilter}
            />
          )}

          {view === 'hold-cases' && (
            <HoldCasesView 
              lang={lang} 
              holdCases={holdCases} 
              onSubmit={(c) => setHoldCases(p => [{
                id: Math.random().toString(36).substr(2,9),
                patient_name: c.patientName,
                patient_id: c.patientId,
                test_type: c.testType,
                center_name: c.centerName,
                comment: c.comment,
                status: c.status,
                is_finished: false,
                created_at: new Date().toISOString(),
                created_by: currentUser.name
              }, ...p])} 
              onDelete={(id) => setHoldCases(p => p.filter(c => c.id !== id))} 
              onComplete={(id) => setHoldCases(p => p.map(c => c.id === id ? {...c, is_finished: true, finished_at: new Date().toISOString()} : c))} 
              currentUser={currentUser} 
            />
          )}

          {view === 'register-pending-cases' && (
            <PendingCasesRegistry 
              lang={lang} 
              holdCases={holdCases} 
              onDelete={(id) => setHoldCases(p => p.filter(c => c.id !== id))} 
              onComplete={(id) => setHoldCases(p => p.map(c => c.id === id ? {...c, is_finished: true, finished_at: new Date().toISOString()} : c))} 
              currentUser={currentUser} 
            />
          )}

          {view === 'hold-dashboard' && <HoldDashboard holdCases={holdCases} lang={lang} currentUser={currentUser} />}

          {view === 'staff-evaluation' && (
            <StaffEvaluation 
              lang={lang} 
              users={users} 
              evaluations={evaluations} 
              schedules={schedules}
              onRate={handleRateStaff} 
              onAddSchedule={handleAddSchedule} 
              onDeleteSchedule={handleDeleteSchedule}
              onUpdateUser={handleUpdateUser} 
              currentUser={currentUser} 
              onUpdateScheduleGrade={handleUpdateScheduleGrade}
            />
          )}

          {view === 'settings' && (
            <SettingsView 
              lang={lang} 
              users={users} 
              setUsers={setUsers} 
              enabledFeatures={enabledFeatures} 
              setEnabledFeatures={setEnabledFeatures} 
            />
          )}

          {view === 'updates' && (
            <SystemUpdatesView lang={lang} onBack={() => setView('sample-registration')} />
          )}
        </main>
      </div>
    </div>
  );
};

export default App;