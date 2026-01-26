
import React, { useMemo, useState } from 'react';
import { Transaction, Category, Budget } from '../types';
import { MaterialCard } from '../components/MaterialCard';
import { BudgetProgressBar } from '../components/BudgetProgressBar';
import startOfWeek from 'date-fns/startOfWeek';
import startOfMonth from 'date-fns/startOfMonth';
// Fixed error: Added ShieldCheck to the lucide-react imports
import { Smartphone, PlusCircle, ChevronRight, AlertTriangle, TrendingDown, TrendingUp, Calendar, Clock, AlertCircle, Info, Loader2, Database, ShieldCheck } from 'lucide-react';
import { format } from 'date-fns';
import { BackgroundService } from '../services/androidSystem';

interface DashboardProps {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  onScanInbox: () => void;
  isScanning: boolean;
  onManualEntry: () => void;
  uncategorizedCount: number;
  onViewUncategorized: () => void;
  privacyMode: boolean;
  smsPermission: boolean;
}

const Dashboard: React.FC<DashboardProps> = ({ 
  transactions, categories, budgets, onScanInbox, isScanning, onManualEntry, uncategorizedCount, onViewUncategorized, privacyMode, smsPermission
}) => {
  const [budgetTab, setBudgetTab] = useState<'weekly' | 'monthly'>('weekly');
  
  const monthStart = startOfMonth(new Date());
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });

  const monthlyTxs = useMemo(() => transactions.filter(t => t.timestamp >= monthStart.getTime()), [transactions, monthStart]);
  const weeklyTxs = useMemo(() => transactions.filter(t => t.timestamp >= weekStart.getTime()), [transactions, weekStart]);

  const stats = useMemo(() => ({
    income: monthlyTxs.filter(t => t.type === 'Credit').reduce((s, t) => s + t.amount, 0),
    expense: monthlyTxs.filter(t => t.type === 'Debit').reduce((s, t) => s + t.amount, 0),
  }), [monthlyTxs]);

  const displayedBudgets = useMemo(() => {
    const periodTxs = budgetTab === 'weekly' ? weeklyTxs : monthlyTxs;
    return budgets.map(b => {
      const cat = categories.find(c => c.id === b.categoryId);
      const spent = periodTxs.filter(t => t.categoryId === b.categoryId && t.type === 'Debit').reduce((s, t) => s + t.amount, 0);
      const limit = budgetTab === 'weekly' ? b.weeklyLimit : b.monthlyLimit;
      return { ...b, cat, spent, currentLimit: limit };
    }).filter(b => b.cat && b.currentLimit);
  }, [budgets, categories, weeklyTxs, monthlyTxs, budgetTab]);

  const mask = (val: number) => privacyMode ? '•••••' : `₹${val.toLocaleString('en-IN')}`;

  return (
    <div className="p-4 space-y-6">
      {/* Foreground Service Notification (System UI) */}
      <div className="bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 p-3 rounded-2xl flex items-center gap-3">
        <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-lg flex items-center justify-center shrink-0">
          <ShieldCheck size={16} />
        </div>
        <div className="flex-1 overflow-hidden">
          <p className="text-[10px] font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">{BackgroundService.getServiceName()}</p>
          <p className="text-[9px] text-slate-500 dark:text-slate-400 truncate">{BackgroundService.getNotificationText()}</p>
        </div>
        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-red-600 rounded-3xl border-none text-white p-5 shadow-lg relative overflow-hidden">
          <TrendingDown className="absolute top-2 right-2 text-white/20" size={40} />
          <p className="text-white/80 text-[10px] font-black uppercase tracking-widest mb-1 text-xs">Spend</p>
          <h2 className="text-2xl font-black">{mask(stats.expense)}</h2>
        </div>

        <div className="bg-emerald-600 rounded-3xl border-none text-white p-5 shadow-lg relative overflow-hidden">
          <TrendingUp className="absolute top-2 right-2 text-white/20" size={40} />
          <p className="text-white/80 text-[10px] font-black uppercase tracking-widest mb-1 text-xs">Income</p>
          <h2 className="text-2xl font-black">{mask(stats.income)}</h2>
        </div>
      </div>

      {/* Primary Discovery Controls */}
      <div className="grid grid-cols-2 gap-3">
        <button 
          onClick={onScanInbox} 
          disabled={isScanning}
          className="flex flex-col items-center gap-2 p-5 bg-blue-600 text-white rounded-3xl shadow-lg active:scale-95 transition-all disabled:opacity-50"
        >
          {isScanning ? <Loader2 size={24} className="animate-spin" /> : <Database size={24} />}
          <span className="text-[10px] uppercase tracking-widest font-black text-center leading-tight">Scan Device Inbox</span>
        </button>

        <button 
          onClick={onManualEntry} 
          className="flex flex-col items-center gap-2 p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-3xl shadow-sm active:scale-95 transition-all"
        >
          <PlusCircle size={24} />
          <span className="text-[10px] uppercase tracking-widest font-black text-center leading-tight">Add Manual Entry</span>
        </button>
      </div>

      {uncategorizedCount > 0 && (
        <MaterialCard onClick={onViewUncategorized} className="bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-900/30 flex items-center justify-between p-4 cursor-pointer">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center"><AlertTriangle size={24} /></div>
            <div>
              <p className="font-black text-amber-900 dark:text-amber-200 text-sm">{uncategorizedCount} Pending Review</p>
              <p className="text-amber-700 dark:text-amber-400 text-[10px] font-medium uppercase tracking-tight">Requires manual category selection</p>
            </div>
          </div>
          <ChevronRight className="text-amber-400" size={20} />
        </MaterialCard>
      )}

      {/* Budgets */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-black text-slate-800 dark:text-slate-200 text-lg tracking-tight uppercase text-[11px] tracking-[0.1em]">Spend Limits</h3>
          <div className="flex bg-slate-200/50 dark:bg-slate-800 p-1 rounded-xl">
            <button 
              onClick={() => setBudgetTab('weekly')}
              className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${budgetTab === 'weekly' ? 'bg-white dark:bg-slate-700 text-blue-600' : 'text-slate-500'}`}
            >
              Weekly
            </button>
            <button 
              onClick={() => setBudgetTab('monthly')}
              className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${budgetTab === 'monthly' ? 'bg-white dark:bg-slate-700 text-blue-600' : 'text-slate-500'}`}
            >
              Monthly
            </button>
          </div>
        </div>
        
        <div className="space-y-3">
          {displayedBudgets.length > 0 ? displayedBudgets.map(b => (
            <MaterialCard key={b.categoryId} className="space-y-3 border-none shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{b.cat?.icon}</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">{b.cat?.name}</span>
                </div>
              </div>
              <BudgetProgressBar 
                current={b.spent} 
                limit={b.currentLimit || 0} 
                label={privacyMode ? 'Limit' : `${budgetTab} usage`} 
                color={b.cat?.color || '#3b82f6'} 
              />
            </MaterialCard>
          )) : (
            <div className="text-center py-10 bg-slate-100 dark:bg-slate-900/50 rounded-3xl text-slate-400 text-[10px] font-bold uppercase tracking-widest border-2 border-dashed border-slate-200 dark:border-slate-800">
              No active {budgetTab} limits
            </div>
          )}
        </div>
      </section>

      {/* Discovery Summary */}
      <div className="p-5 bg-blue-50 dark:bg-blue-900/20 rounded-3xl border border-blue-100 dark:border-blue-800/50 flex gap-4">
        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center shrink-0">
          <Smartphone size={20} />
        </div>
        <div>
          <h4 className="font-bold text-blue-900 dark:text-blue-200 text-xs">Direct SMS Discovery</h4>
          <p className="text-blue-700 dark:text-blue-400 text-[10px] leading-relaxed mt-1">
            FinTrack scans your system's SMS database using Android ContentResolver. All parsing happens locally on your hardware.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
