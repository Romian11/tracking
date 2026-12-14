
import React, { useState, useMemo } from 'react';
import { Category, Budget, CategorizationRule, AppNotification, Transaction } from '../types';
import { MaterialCard } from '../components/MaterialCard';
import { Target, Shield, Trash2, Moon, Sun, Plus, X, LayoutGrid, Smartphone, Database, Bell, CheckCircle2, ShieldCheck, History, PiggyBank, EyeOff, Eye, Download } from 'lucide-react';
import { format, endOfMonth, differenceInCalendarWeeks } from 'date-fns';
import {startOfMonth} from 'date-fns/startOfMonth';
import { DEFAULT_CATEGORIES } from '../constants';
import { AndroidOS } from '../services/androidSystem';
import * as XLSX from 'xlsx';
import { Filesystem, Directory } from '@capacitor/filesystem';

type ManageTab = 'budgets' | 'alerts' | 'app' | 'categories';

interface ManageProps {
  categories: Category[];
  budgets: Budget[];
  onUpdateBudgets: (budgets: Budget[]) => void;
  onAddCategory: (cat: Category) => void;
  onDeleteCategory: (id: string) => void;
  rules: CategorizationRule[];
  onDeleteRule: (merchant: string) => void;
  privacyMode: boolean;
  onTogglePrivacy: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  smsPermission: boolean;
  onToggleSmsPermission: () => void;
  notifications: AppNotification[];
  onMarkRead: (id: string) => void;
  onDeepScan?: () => void;
  onGmailSync: () => void;
  onGmailDisconnect: () => void;
  gmailBusy: boolean;
  gmailMessage: string;
  includeSavings: boolean;
  onToggleIncludeSavings: () => void;
  activeTab?: ManageTab;
  onTabChange?: (tab: ManageTab) => void;
  transactions: Transaction[];
}

const Manage: React.FC<ManageProps> = ({
                                         categories, budgets, onUpdateBudgets, onAddCategory, onDeleteCategory, privacyMode, onTogglePrivacy, theme, onToggleTheme, smsPermission, onToggleSmsPermission, notifications, onMarkRead, onDeepScan, onGmailSync, onGmailDisconnect, gmailBusy, gmailMessage, includeSavings, onToggleIncludeSavings, transactions,
                                         activeTab = 'budgets', onTabChange
                                       }) => {
  const [showAddCatModal, setShowAddCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('📦');

  const ICON_OPTIONS = [
    // Money & Finance
    '💰', '💵', '💸', '💳', '🏦', '📈', '📉', '🪙', '💹', '🧾',

    // Shopping
    '🛍️', '🛒', '📦', '🏷️', '🎁',

    // Food & Drinks
    '🍽️', '🍕', '🍔', '🌮', '🍜',
    '🍣', '🥗', '🍰', '☕', '🍺',

    // Home & Bills
    '🏠', '🏢', '⚡', '💧', '🔥',
    '📶', '📱', '🛋️', '🛏️', '🪑',

    // Transport & Travel
    '🚗', '🛵', '🚕', '🚌', '🚆',
    '🚇', '✈️', '⛽', '🚲', '🅿️',

    // Health & Fitness
    '🏥', '💊', '🩺', '🦷', '🏋️',
    '🧘', '🏃', '⚽', '🏀', '🎾',

    // Entertainment
    '🎬', '🎮', '🎵', '🎤', '🎭',
    '🎟️', '🎳', '🎯', '🎨', '📷',

    // Education & Work
    '📚', '🎓', '✏️', '📝', '💼',
    '💻', '⌨️', '🖥️', '📊', '📅',

    // Family & Lifestyle
    '👤', '👨‍👩‍👧‍👦', '👶', '❤️', '💄',
    '👗', '👕', '👟', '💍', '💇',

    // Nature & Misc
    '🌱', '🌸', '🌍', '🌞', '🌙',
    '⭐', '🔥', '💧', '🎉', '📌'
  ];

  const defaultIds = useMemo(() => DEFAULT_CATEGORIES.map(c => c.id), []);
  const weeksInCurrentMonth = useMemo(() => {
    const now = new Date();
    return differenceInCalendarWeeks(endOfMonth(now), startOfMonth(now), { weekStartsOn: 1 }) + 1;
  }, []);

  const handleMonthlyLimitChange = (catId: string, value: string) => {
    const monthlyVal = value === '' ? undefined : parseFloat(value);
    const weeklyVal = monthlyVal ? Math.floor(monthlyVal / weeksInCurrentMonth) : undefined;

    onUpdateBudgets(budgets.map(b => b.categoryId === catId ? { ...b, monthlyLimit: monthlyVal, weeklyLimit: weeklyVal } : b)
        .concat(budgets.some(b => b.categoryId === catId) ? [] : [{ categoryId: catId, monthlyLimit: monthlyVal, weeklyLimit: weeklyVal }]));
  };

  const handleExportToExcel = async () => {
    try {
      const monthStart = startOfMonth(new Date());
      const monthTxs = transactions.filter(t => t.timestamp >= monthStart.getTime());

      const exportData: any[] = [];

      categories.forEach(cat => {
        const budget = budgets.find(b => b.categoryId === cat.id);
        const catTxs = monthTxs.filter(t => t.categoryId === cat.id && t.type === 'Debit');
        
        const includedTxs = catTxs.filter(t => !t.isExcluded);
        const excludedTxs = catTxs.filter(t => t.isExcluded);
        
        const totalIncluded = includedTxs.reduce((sum, t) => sum + t.amount, 0);
        const totalExcluded = excludedTxs.reduce((sum, t) => sum + t.amount, 0);
        const totalSpent = totalIncluded + totalExcluded;

        exportData.push({
          'Category': cat.name,
          'Category Icon': cat.icon,
          'Monthly Budget': budget?.monthlyLimit || 0,
          'Total Spent': totalSpent,
          'Included Amount': totalIncluded,
          'Excluded Amount': totalExcluded,
          'Budget Utilization (%)': budget?.monthlyLimit ? ((totalIncluded / budget.monthlyLimit) * 100).toFixed(2) : 'N/A',
          'Transaction Count': catTxs.length,
          'Included Transactions': includedTxs.length,
          'Excluded Transactions': excludedTxs.length
        });

        catTxs.forEach(tx => {
          exportData.push({
            'Category': cat.name,
            'Merchant': tx.merchant,
            'Amount': tx.amount,
            'Date': format(new Date(tx.timestamp), 'yyyy-MM-dd HH:mm'),
            'Type': tx.type,
            'Source': tx.source,
            'Excluded': tx.isExcluded ? 'Yes' : 'No',
            'Is Transaction': 'Yes'
          });
        });
      });

      const uncategorizedTxs = monthTxs.filter(t => !t.categoryId && t.type === 'Debit');
      const uncategorizedIncluded = uncategorizedTxs.filter(t => !t.isExcluded);
      const uncategorizedExcluded = uncategorizedTxs.filter(t => t.isExcluded);
      
      exportData.push({
        'Category': 'Uncategorized',
        'Category Icon': '❓',
        'Monthly Budget': 0,
        'Total Spent': uncategorizedTxs.reduce((sum, t) => sum + t.amount, 0),
        'Included Amount': uncategorizedIncluded.reduce((sum, t) => sum + t.amount, 0),
        'Excluded Amount': uncategorizedExcluded.reduce((sum, t) => sum + t.amount, 0),
        'Budget Utilization (%)': 'N/A',
        'Transaction Count': uncategorizedTxs.length,
        'Included Transactions': uncategorizedIncluded.length,
        'Excluded Transactions': uncategorizedExcluded.length
      });

      uncategorizedTxs.forEach(tx => {
        exportData.push({
          'Category': 'Uncategorized',
          'Merchant': tx.merchant,
          'Amount': tx.amount,
          'Date': format(new Date(tx.timestamp), 'yyyy-MM-dd HH:mm'),
          'Type': tx.type,
          'Source': tx.source,
          'Excluded': tx.isExcluded ? 'Yes' : 'No',
          'Is Transaction': 'Yes'
        });
      });

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Monthly Spending');
      
      const fileName = `FinTrack_Spending_${format(new Date(), 'yyyy-MM')}.xlsx`;
      const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const base64Data = btoa(String.fromCharCode(...new Uint8Array(excelBuffer)));

      if (AndroidOS.isNative()) {
        // Native Android: Use Capacitor Filesystem
        await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Documents,
          recursive: true
        });
        alert(`File saved to Documents folder: ${fileName}`);
      } else {
        // Web: Use browser download
        const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please make sure the xlsx package is installed by running: npm install');
    }
  };

  const tabs: ManageTab[] = ['budgets', 'alerts', 'categories', 'app'];

  return (
      <div className="p-4 space-y-6">
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl transition-colors overflow-x-auto scrollbar-hide sticky top-0 z-20">
          {tabs.map(tab => (
              <button
                  key={tab}
                  onClick={() => onTabChange?.(tab)}
                  className={`flex-1 min-w-[80px] py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all relative ${activeTab === tab ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
              >
                {tab}
                {tab === 'alerts' && notifications.some(n => !n.read) && (
                    <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                )}
              </button>
          ))}
        </div>

        {activeTab === 'app' && (
            <div className="space-y-4">
              <header className={`p-6 rounded-3xl space-y-2 transition-colors duration-500 ${AndroidOS.isNative() ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'}`}>
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    {AndroidOS.isNative() ? <ShieldCheck size={20} /> : <Smartphone size={20} />}
                    {AndroidOS.isNative() ? "Native Verified" : "System Simulator"}
                  </h2>
                </div>
                <p className="text-white/70 text-xs">Transactions are processed on this device.</p>
              </header>

              <MaterialCard className="p-6 space-y-6 shadow-xl">
                <div className="space-y-3">
                  <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">HDFC Gmail alerts</p>
                  <p className="text-xs text-slate-500">Connect Gmail to sync alerts. Google grants read access to your mailbox; FinTrack processes matching alerts on this device.</p>
                  <div className="flex gap-2">
                    <button disabled={gmailBusy} onClick={onGmailSync} className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold disabled:opacity-50">{gmailBusy ? 'Working…' : 'Connect / Sync'}</button>
                    <button disabled={gmailBusy} onClick={onGmailDisconnect} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold disabled:opacity-50">Disconnect</button>
                  </div>
                  {gmailMessage && <p role="status" className="text-xs text-slate-500">{gmailMessage}</p>}
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex gap-3 items-center">
                    <div className={`w-10 h-10 ${privacyMode ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'} rounded-xl flex items-center justify-center transition-colors`}>
                      {privacyMode ? <EyeOff size={20} /> : <Eye size={20} />}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">Privacy Mode</p>
                      <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">{privacyMode ? 'Hiding Amounts' : 'Visible (Default)'}</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={privacyMode} onChange={onTogglePrivacy} className="sr-only peer"/>
                    <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex gap-3 items-center">
                    <div className="w-10 h-10 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 rounded-xl flex items-center justify-center">
                      <PiggyBank size={20} />
                    </div>
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">Include Savings in Spend</p>
                      <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">{includeSavings ? 'Enabled' : 'Disabled (Default)'}</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={includeSavings} onChange={onToggleIncludeSavings} className="sr-only peer"/>
                    <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex gap-3 items-center">
                    <div className={`w-10 h-10 ${smsPermission ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'} rounded-xl flex items-center justify-center transition-colors`}>
                      <Shield size={20} />
                    </div>
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">SMS Permissions</p>
                      <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">{smsPermission ? 'Granted' : 'Restricted'}</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={smsPermission} onChange={onToggleSmsPermission} className="sr-only peer"/>
                    <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex gap-3 items-center">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-xl flex items-center justify-center">
                      <History size={20} />
                    </div>
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">Deep System Scan</p>
                      <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Import last 90 days</p>
                    </div>
                  </div>
                  <button
                      onClick={onDeepScan}
                      className="px-4 py-2 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-md active:scale-95 transition-all"
                  >
                    Scan Now
                  </button>
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex gap-3 items-center">
                    <div className={`w-10 h-10 bg-slate-100 dark:bg-slate-800 text-slate-600 rounded-xl flex items-center justify-center`}>
                      {theme === 'light' ? <Sun size={20} /> : <Moon size={20} />}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">Theme</p>
                      <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">{theme}</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={theme === 'dark'} onChange={onToggleTheme} className="sr-only peer"/>
                    <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex gap-3 items-center">
                    <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 rounded-xl flex items-center justify-center">
                      <Download size={20} />
                    </div>
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">Export Data</p>
                      <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Download Excel Report</p>
                    </div>
                  </div>
                  <button
                    onClick={handleExportToExcel}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider shadow-md active:scale-95 transition-all"
                  >
                    Export Excel
                  </button>
                </div>
              </MaterialCard>

              <MaterialCard className="p-4 bg-blue-50 dark:bg-blue-900/10 border-blue-100">
                <div className="flex gap-3">
                  <Database size={16} className="text-blue-500 shrink-0" />
                  <p className="text-[10px] text-blue-700 dark:text-blue-300 leading-relaxed">
                    Privacy Mode hides all costs using <strong>*</strong>. Calculations remain accurate in the background.
                  </p>
                </div>
              </MaterialCard>
            </div>
        )}

        {activeTab === 'alerts' && (
            <div className="space-y-4">
              <header className="bg-slate-800 dark:bg-slate-900 text-white p-6 rounded-3xl space-y-2">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Bell size={20} className="text-blue-400" /> Notifications
                </h2>
              </header>

              <div className="space-y-3">
                {notifications.length === 0 ? (
                    <div className="text-center py-24 text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-dashed">
                      <CheckCircle2 size={40} className="mx-auto mb-4 opacity-10" />
                      <p className="text-xs font-black uppercase tracking-widest">No Active Alerts</p>
                    </div>
                ) : (
                    notifications.map(n => (
                        <MaterialCard key={n.id} onClick={() => onMarkRead(n.id)} className={`p-5 transition-opacity duration-300 ${n.read ? 'opacity-40' : 'opacity-100 border-l-4 border-l-blue-500'}`}>
                          <div className="flex justify-between items-start mb-1">
                            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">{n.title}</h3>
                            <span className="text-[9px] font-black text-slate-400 uppercase">{format(n.timestamp, 'HH:mm')}</span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{n.message}</p>
                        </MaterialCard>
                    ))
                )}
              </div>
            </div>
        )}

        {activeTab === 'budgets' && (
            <div className="space-y-4">
              <header className="bg-slate-800 dark:bg-slate-900 text-white p-6 rounded-3xl space-y-2">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Target size={20} className="text-blue-400" /> Spending Limits
                </h2>
              </header>

              <div className="space-y-3">
                {categories.map(cat => {
                  const budget = budgets.find(b => b.categoryId === cat.id);
                  return (
                      <MaterialCard key={cat.id} className="p-4 space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl shadow-inner" style={{ backgroundColor: `${cat.color}25` }}>{cat.icon}</div>
                          <h3 className="font-bold text-slate-800 dark:text-slate-200">{cat.name}</h3>
                        </div>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-slate-400 text-lg">₹</span>
                          <input
                              type="number"
                              value={budget?.monthlyLimit || ''}
                              onChange={(e) => handleMonthlyLimitChange(cat.id, e.target.value)}
                              placeholder="Set Monthly Limit"
                              className="w-full pl-9 pr-4 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl font-black text-lg outline-none focus:border-blue-500 transition-all"
                          />
                        </div>
                      </MaterialCard>
                  );
                })}
              </div>
            </div>
        )}

        {activeTab === 'categories' && (
            <div className="space-y-4">
              <header className="bg-indigo-600 text-white p-6 rounded-3xl flex justify-between items-center shadow-lg">
                <div>
                  <h2 className="text-xl font-bold flex items-center gap-2 mb-1"><LayoutGrid size={20} /> Categories</h2>
                </div>
                <button onClick={() => setShowAddCatModal(true)} className="p-3 bg-white/20 rounded-2xl"><Plus size={20} /></button>
              </header>
              <div className="grid grid-cols-1 gap-2">
                {categories.map(cat => (
                    <MaterialCard key={cat.id} className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl" style={{ backgroundColor: `${cat.color}25` }}>{cat.icon}</div>
                        <p className="font-bold text-slate-800 dark:text-slate-200">{cat.name}</p>
                      </div>
                      {!defaultIds.includes(cat.id) && <button onClick={() => onDeleteCategory(cat.id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>}
                    </MaterialCard>
                ))}
              </div>
            </div>
        )}

        {showAddCatModal && (
            <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-end justify-center">
              <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-t-[3rem] p-8 shadow-2xl animate-in slide-in-from-bottom duration-300 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold dark:text-slate-100">Add Category</h2>
                  <button onClick={() => setShowAddCatModal(false)} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-full"><X size={20}/></button>
                </div>
                <div className="space-y-4">
                  <label className="block text-[10px] font-black text-slate-400 uppercase">Category Name</label>
                  <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="e.g. Subscriptions"
                      className="w-full p-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-2xl outline-none focus:border-blue-500 font-bold"
                  />
                  
                  <label className="block text-[10px] font-black text-slate-400 uppercase">Select Icon</label>
                  <div className="grid grid-cols-5 gap-2 max-h-48 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-800 rounded-2xl border-2 border-slate-100 dark:border-slate-700">
                    {ICON_OPTIONS.map((icon) => (
                      <button
                        key={icon}
                        onClick={() => setSelectedIcon(icon)}
                        className={`p-3 rounded-xl text-2xl transition-all ${selectedIcon === icon ? 'bg-blue-100 dark:bg-blue-900/30 ring-2 ring-blue-500' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>
                  
                  <button
                      onClick={() => {
                        if (newCatName.trim()) {
                          onAddCategory({
                            id: `cat_${Date.now()}`,
                            name: newCatName,
                            icon: selectedIcon,
                            color: '#6366f1'
                          });
                          setNewCatName('');
                          setSelectedIcon('📦');
                          setShowAddCatModal(false);
                        }
                      }}
                      className="w-full py-5 bg-blue-600 text-white rounded-3xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-500/20"
                  >
                    Save Category
                  </button>
                </div>
              </div>
            </div>
        )}
      </div>
  );
};

export default React.memo(Manage);
