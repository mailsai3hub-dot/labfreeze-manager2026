import { createClient, RealtimeChannel } from '@supabase/supabase-js';
import { Sample, User, View, HoldCase, Evaluation, NotificationSettings, InventorySchedule, Fridge } from '../types';

// Use VITE_ prefix for Vite environment variables
const FALLBACK_URL = "https://placeholder.supabase.co";
const FALLBACK_KEY = "placeholder";

// Helper to safely get env vars without crashing
// Enhanced to support NEXT_PUBLIC_ prefixes common in Netlify deployments
const getEnv = (key: string) => {
  try {
    // 1. Try standard Vite Import
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta?.env?.[key]) {
      // @ts-ignore
      return import.meta.env[key];
    }
    
    // 2. Try Node Process (Netlify Functions / Server Side)
    // @ts-ignore
    if (typeof process !== 'undefined' && process?.env?.[key]) {
      // @ts-ignore
      return process.env[key];
    }

    // 3. Try Next.js / Netlify Generic Fallback (NEXT_PUBLIC_ instead of VITE_)
    const nextKey = key.replace('VITE_', 'NEXT_PUBLIC_');
    
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta?.env?.[nextKey]) {
      // @ts-ignore
      return import.meta.env[nextKey];
    }
    // @ts-ignore
    if (typeof process !== 'undefined' && process?.env?.[nextKey]) {
      // @ts-ignore
      return process.env[nextKey];
    }

  } catch (e) {
    console.warn('Env access error:', e);
  }
  return undefined;
};

// Access Environment Variables safely
const SUPABASE_URL = getEnv('VITE_SUPABASE_URL') || FALLBACK_URL;
const SUPABASE_ANON_KEY = getEnv('VITE_SUPABASE_ANON_KEY') || FALLBACK_KEY;

// Check if configured correctly
const isConfigured = SUPABASE_URL !== FALLBACK_URL && SUPABASE_ANON_KEY !== FALLBACK_KEY;

if (!isConfigured) {
  console.warn("Supabase credentials missing. App running in Offline/Local Mode.");
} else {
  console.log("Supabase Configuration Detected: Connecting to Cloud...");
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

export const storageService = {
  // --- REALTIME ---
  subscribeToChanges(
    onSampleChange: () => void, 
    onHoldChange: () => void
  ): RealtimeChannel | null {
    if (!isConfigured) return null;

    const channel = supabase.channel('db-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'samples' },
        (payload) => {
          console.log('Realtime sample update:', payload);
          onSampleChange();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hold_cases' },
        (payload) => {
          console.log('Realtime hold_case update:', payload);
          onHoldChange();
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('Successfully subscribed to realtime changes');
        }
        if (status === 'CHANNEL_ERROR') {
          console.error('Realtime channel error');
        }
      });

    return channel;
  },

  // --- AUTHENTICATION ---
  
  async login(email: string, password: string): Promise<{ user: User | null, error: any }> {
    if (!isConfigured) {
      // Local Fallback
      const users: User[] = JSON.parse(localStorage.getItem('labfridge_users') || '[]');
      const found = users.find(u => (u.email === email || u.username === email) && u.password === password);
      return { user: found || null, error: found ? null : 'Invalid credentials (Local)' };
    }

    // 1. Authenticate with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) return { user: null, error: authError.message };

    // 2. Fetch User Profile (Role/Permissions) from 'users' table
    const { data: profileData, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (profileError) {
      console.warn("Auth successful but profile missing in 'users' table.");
    }

    // Merge auth id with profile data
    const user = profileData ? { ...profileData, id: authData.user.id } : null;
    return { user, error: null };
  },

  async logout(): Promise<void> {
    if (isConfigured) {
      await supabase.auth.signOut();
    }
  },

  async getCurrentSessionUser(): Promise<User | null> {
    if (!isConfigured) return null;
    
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.email) return null;

    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('email', session.user.email)
      .single();
    
    return data ? { ...data, id: session.user.id } : null;
  },

  // --- DATA ---

  async resetAll(): Promise<void> {
    const tables = ['samples', 'hold_cases', 'users', 'evaluations', 'notification_settings', 'inventory_schedules', 'inventory_logs'];
    if (isConfigured) {
      for (const table of tables) {
         try {
           await supabase.from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000');
         } catch (e) { console.error(`Failed to reset table ${table}`, e); }
      }
    }
    localStorage.clear();
  },

  async getFridges(): Promise<Fridge[]> {
     if (!isConfigured) return [{id: '1', name: 'Main Fridge', capacity: 1000}];
     const { data, error } = await supabase.from('fridges').select('*');
     if (error) return [];
     return data || [];
  },

  async getSamples(): Promise<Sample[]> {
    if (!isConfigured) return JSON.parse(localStorage.getItem('labfridge_samples') || '[]');

    const { data, error } = await supabase
      .from('samples')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error("Supabase Error [getSamples]:", error);
      return JSON.parse(localStorage.getItem('labfridge_samples') || '[]');
    }
    return data || [];
  },

  async saveSamples(samples: Sample[]): Promise<boolean> {
    localStorage.setItem('labfridge_samples', JSON.stringify(samples));
    
    if (!isConfigured) return true;
    if (samples.length === 0) return true;

    // We rely on Realtime for updates, so mostly we just UPSERT new/changed ones.
    // However, the app logic passes the FULL array. 
    // Optimization: In a real large app, we'd only upsert the changed one.
    // For this dashboard, we upsert valid IDs.
    const validSamples = samples.filter(s => s.id && s.id.length > 10); 

    const { error } = await supabase.from('samples').upsert(validSamples, { onConflict: 'id' });
    if (error) console.error("Supabase Error [saveSamples]:", error);
    return !error;
  },

  // Log Inventory Movement
  async logInventoryAction(
    sampleId: string, 
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'FINISH', 
    details: string,
    user: string
  ) {
    if (!isConfigured) return;
    
    await supabase.from('inventory_logs').insert({
      sample_id: sampleId.length > 10 ? sampleId : null,
      action_type: action,
      details: details,
      performed_by: user,
      timestamp: new Date().toISOString()
    });
  },

  async getHoldCases(): Promise<HoldCase[]> {
    const localData = JSON.parse(localStorage.getItem('labfridge_hold_cases') || '[]');
    
    if (!isConfigured) return localData;

    const { data, error } = await supabase
      .from('hold_cases')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error("Supabase Error [getHoldCases]:", error);
      return localData;
    }

    return data || [];
  },

  async saveHoldCases(cases: HoldCase[]): Promise<void> {
    localStorage.setItem('labfridge_hold_cases', JSON.stringify(cases));
    if (!isConfigured) return;
    if (cases.length === 0) return;

    const validCases = cases.filter(c => c.id && c.id.length > 10);
    const { error } = await supabase.from('hold_cases').upsert(validCases, { onConflict: 'id' });
    if (error) console.error("Supabase Error [saveHoldCases]:", error);
  },

  async getEvaluations(): Promise<Evaluation[]> {
    if (!isConfigured) return JSON.parse(localStorage.getItem('labfridge_evaluations') || '[]');

    const { data, error } = await supabase
      .from('evaluations')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) return JSON.parse(localStorage.getItem('labfridge_evaluations') || '[]');
    return data || [];
  },

  async saveEvaluations(evals: Evaluation[]): Promise<void> {
    localStorage.setItem('labfridge_evaluations', JSON.stringify(evals));
    if (!isConfigured) return;
    if (evals.length === 0) return;

    const validEvals = evals.filter(e => e.id && e.id.length > 10);
    const { error } = await supabase.from('evaluations').upsert(validEvals, { onConflict: 'id' });
    if (error) console.error("Supabase Error [saveEvaluations]:", error);
  },

  async getSchedules(): Promise<InventorySchedule[]> {
    if (!isConfigured) return JSON.parse(localStorage.getItem('labfridge_schedules') || '[]');

    const { data, error } = await supabase
      .from('inventory_schedules')
      .select('*')
      .order('date', { ascending: false });
    
    if (error) {
      return JSON.parse(localStorage.getItem('labfridge_schedules') || '[]');
    }
    return data || [];
  },

  async saveSchedules(schedules: InventorySchedule[]): Promise<void> {
    localStorage.setItem('labfridge_schedules', JSON.stringify(schedules));
    if (!isConfigured) return;
    if (schedules.length === 0) return;
    
    const validSchedules = schedules.filter(s => s.id && s.id.length > 10);
    const { error } = await supabase.from('inventory_schedules').upsert(validSchedules, { onConflict: 'id' });
    if (error) console.error("Supabase Error [saveSchedules]:", error);
  },

  async getNotificationSettings(): Promise<NotificationSettings> {
    const local = localStorage.getItem('labfridge_notif_settings');
    const defaultSettings = { inventory_day: 25, whatsapp_enabled: true, email_enabled: true };

    if (!isConfigured) {
      return local ? JSON.parse(local) : defaultSettings;
    }

    const { data, error } = await supabase
      .from('notification_settings')
      .select('*')
      .limit(1)
      .single();
    
    if (error || !data) {
      return local ? JSON.parse(local) : defaultSettings;
    }
    return data;
  },

  async saveNotificationSettings(settings: NotificationSettings): Promise<void> {
    localStorage.setItem('labfridge_notif_settings', JSON.stringify(settings));
    if (!isConfigured) return;

    const { error } = await supabase.from('notification_settings').upsert(settings, { onConflict: 'id' });
    if (error) console.error("Supabase Error [saveNotificationSettings]:", error);
  },

  async getUsers(): Promise<User[]> {
    if (!isConfigured) return JSON.parse(localStorage.getItem('labfridge_users') || '[]');

    const { data, error } = await supabase.from('users').select('*');
    if (error) return JSON.parse(localStorage.getItem('labfridge_users') || '[]');
    return data || [];
  },

  async saveUsers(users: User[]): Promise<boolean> {
    localStorage.setItem('labfridge_users', JSON.stringify(users));
    if (!isConfigured) return true;
    if (users.length === 0) return true;

    // Note: This only saves the profile data. Supabase Auth users must be created via Admin API or Sign Up.
    const validUsers = users.filter(u => u.id && u.id.length > 10);
    const { error } = await supabase.from('users').upsert(validUsers, { onConflict: 'id' });
    if (error) console.error("Supabase Error [saveUsers]:", error);
    return !error;
  },

  async getEnabledFeatures(): Promise<View[]> {
    const local = localStorage.getItem('labfridge_features');
    const defaultFeatures: View[] = ['home', 'dashboard', 'inventory', 'hold-cases', 'register-pending-cases', 'hold-dashboard', 'staff-evaluation', 'settings'];

    if (!isConfigured) {
      return local ? JSON.parse(local) : defaultFeatures;
    }

    const { data, error } = await supabase
      .from('settings')
      .select('value')
      .eq('key', 'enabled_features')
      .single();
    
    if (error || !data) {
      return local ? JSON.parse(local) : defaultFeatures;
    }
    return data.value;
  },

  async saveEnabledFeatures(features: View[]): Promise<void> {
    localStorage.setItem('labfridge_features', JSON.stringify(features));
    if (!isConfigured) return;

    const { error } = await supabase.from('settings').upsert({
      key: 'enabled_features',
      value: features
    }, { onConflict: 'key' });
    
    if (error) console.error("Supabase Error [saveEnabledFeatures]:", error);
  }
};