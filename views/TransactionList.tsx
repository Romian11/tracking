import React, { useState, useMemo, useEffect } from 'react';
import { Transaction, Category } from '../types';
import { format, endOfMonth, startOfDay, endOfDay } from 'date-fns';
import { startOfMonth } from 'date-fns/startOfMonth';
import { subMonths } from 'date-fns/subMonths';
import { addMonths } from 'date-fns/addMonths';
import { Search, MoreVertical, X, Tag, CreditCard, Clock, MessageSquare, TrendingDown, TrendingUp, CalendarDays, ArrowDownUp, ChevronDown, ChevronUp, AlertCircle, EyeOff, Eye, CheckCircle2, Trash2, ArrowRightLeft } from 'lucide-react';
import { MaterialCard } from '../components/MaterialCard';

interface TransactionListProps {
  transactions: Transaction[];
  categories: Category[];
  onUpdateCategory: (txId: string, catId: string, remember: boolean) => void;
  privacyMode: boolean;
  onToggleExclude: (id: string) => void;
  onDeleteTransaction: (id: string) => void;
  includeSavings?: boolean;
  onMarkAllSeen?: () => void;
  onToggleMoveToNextMonth: (id: string) => void;
  onUpdateTransactionName: (txId: string, customName: string) => void;
}

type SortBy = 'date-desc' | 'date-asc' | 'name-asc' | 'name-desc' | 'amount-desc' | 'amount-asc';

const TransactionList: React.FC<TransactionListProps> = ({ transactions, categories, onUpdateCategory, privacyMode, onToggleExclude, onDeleteTransaction, includeSavings = false, onMarkAllSeen, onToggleMoveToNextMonth, onUpdateTransactionName }) => {
  const [search, setSearch] = useState('');
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [detailTxId, setDetailTxId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortBy>('date-desc');
  const [showSortOptions, setShowSortOptions] = useState(false);
  const [showSummary, setShowSummary] = useState(true);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [isEditingName, setIsEditingName] = useState(false);
  const [longPressTimer, setLongPressTimer] = useState<NodeJS.Timeout | null>(null);

  // Cleanup long press timer on unmount
  useEffect(() => {
    return () => {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
      }
    };
  }, [longPressTimer]);

  const monthOptions = useMemo(() => {
    const now = new Date();
    const options = [
      { id: 0, date: now, label: 'Current Month' },
      { id: 1, date: subMonths(now, 1), label: format(subMonths(now, 1), 'MMMM') },
      { id: 2, date: subMonths(now, 2), label: format(subMonths(now, 2), 'MMMM') }
    ];
    
    // Only include future months when we actually reach that date
    // Don't show April until April 1st
    const nextMonth = addMonths(now, 1);
    const isFirstOfNextMonth = now.getDate() === 1 && now.getMonth() === nextMonth.getMonth();
    
    if (isFirstOfNextMonth) {
      options.push({ id: 3, date: nextMonth, label: format(nextMonth, 'MMMM') });
    }
    
    return options;
  }, []);

  const [selectedMonthIdx, setSelectedMonthIdx] = useState(0);
  const selectedMonthDate = monthOptions[selectedMonthIdx].date;
  const selectedMonthStart = startOfMonth(selectedMonthDate).getTime();
  const selectedMonthEnd = endOfMonth(selectedMonthDate).getTime();
  
  console.log(`[TransactionList] Selected month: ${selectedMonthIdx}, date=${selectedMonthDate.toLocaleDateString()}, start=${selectedMonthStart}, end=${selectedMonthEnd}`);

  const todayStart = startOfDay(new Date()).getTime();
  const todayEnd = endOfDay(new Date()).getTime();
  const todaySpent = transactions.filter(t => t.type === 'Debit' && t.timestamp >= todayStart && t.timestamp <= todayEnd && !t.isExcluded).reduce((sum, t) => sum + t.amount, 0);

  const filtered = useMemo(() => {
    let result = transactions.filter(t => {
      // Special handling for income filter - include moved transactions even if original timestamp is outside range
      if (activeCategoryFilter === 'income') {
        if (t.type !== 'Credit') return false;
        
        console.log(`[TransactionList] Income filter checking: ${t.merchant} ₹${t.amount}, movedToNextMonth=${t.movedToNextMonth}, timestamp=${t.timestamp}, selectedMonthStart=${selectedMonthStart}`);
        
        if (t.movedToNextMonth) {
          // Check if this transaction was moved FROM current month TO next month
          const txDate = new Date(t.timestamp);
          const txMonth = new Date(txDate.getFullYear(), txDate.getMonth(), 1);
          const nextMonth = new Date(txMonth.getFullYear(), txMonth.getMonth() + 1, 1);
          const isMovedFromCurrentMonth = txMonth.getTime() === selectedMonthStart;
          console.log(`[TransactionList] Moved transaction: txMonth=${txMonth.getTime()}, nextMonth=${nextMonth.getTime()}, isMovedFromCurrentMonth=${isMovedFromCurrentMonth}`);
          if (isMovedFromCurrentMonth) return false;
          
          // Check if this transaction was moved TO current month from previous month
          const isMovedToCurrentMonth = nextMonth.getTime() === selectedMonthStart;
          console.log(`[TransactionList] Moved transaction check: txMonth=${txMonth.getTime()}, nextMonth=${nextMonth.getTime()}, selectedMonthStart=${selectedMonthStart}, isMovedToCurrentMonth=${isMovedToCurrentMonth}`);
          return isMovedToCurrentMonth;
        } else {
          // Regular transaction - must be in current month range
          const isInRange = t.timestamp >= selectedMonthStart && t.timestamp <= selectedMonthEnd;
          if (!isInRange) return false;
          console.log(`[TransactionList] Regular transaction in current month: ${t.merchant}`);
          return true;
        }
      }
      
      // For all other filters, use normal date range filtering
      const isInRange = t.timestamp >= selectedMonthStart && t.timestamp <= selectedMonthEnd;
      if (!isInRange) return false;

      if (activeCategoryFilter === 'uncategorized') {
        if (t.categoryId) return false;
      } else if (activeCategoryFilter === 'excluded') {
        if (!t.isExcluded) return false;
      } else if (activeCategoryFilter) {
        if (t.categoryId !== activeCategoryFilter) return false;
      }

      const matchesSearch = t.merchant.toLowerCase().includes(search.toLowerCase()) || 
                            t.amount.toString().includes(search);
      
      return matchesSearch;
    });

    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case 'date-desc': return b.timestamp - a.timestamp;
        case 'date-asc': return a.timestamp - b.timestamp;
        case 'name-asc': return a.merchant.localeCompare(b.merchant);
        case 'name-desc': return b.merchant.localeCompare(a.merchant);
        case 'amount-desc': return b.amount - a.amount;
        case 'amount-asc': return a.amount - b.amount;
        default: return 0;
      }
    });

    return result;
  }, [transactions, search, selectedMonthStart, selectedMonthEnd, sortBy, activeCategoryFilter]);

  const monthlyStats = useMemo(() => {
    const monthTxs = transactions.filter(t => t.timestamp >= selectedMonthStart && t.timestamp <= selectedMonthEnd && !t.isExcluded);
    
    // Exclude moved transactions from current month income
    const currentMonthTxs = monthTxs.filter(t => !t.movedToNextMonth);
    const income = currentMonthTxs.filter(t => t.type === 'Credit').reduce((s, t) => s + t.amount, 0);
    
    // Add income moved to this month from previous month
    const movedIncome = transactions
      .filter(t => 
        t.type === 'Credit' && 
        t.movedToNextMonth && 
        !t.isExcluded
      )
      .reduce((sum, t) => {
        const txDate = new Date(t.timestamp);
        const txMonth = new Date(txDate.getFullYear(), txDate.getMonth(), 1);
        const nextMonth = new Date(txMonth.getFullYear(), txMonth.getMonth() + 1, 1);
        const matches = nextMonth.getTime() === selectedMonthStart;
        console.log(`[TransactionList] Moved transaction: ${t.merchant} ₹${t.amount} from ${txMonth.toLocaleDateString()} → ${nextMonth.toLocaleDateString()} matches current=${matches}`);
        return matches ? sum + t.amount : sum;
      }, 0);
    
    const totalIncome = income + movedIncome;
    
    const expense = monthTxs.filter(t => {
      if (t.type !== 'Debit') return false;
      if (t.categoryId === 'cat_self') return false;
      if (t.categoryId === 'cat_savings' && !includeSavings) return false;
      return true;
    }).reduce((s, t) => s + t.amount, 0);
    
    const categoryBreakdown = categories.map(cat => {
      const spent = monthTxs
        .filter(t => t.categoryId === cat.id && t.type === 'Debit')
        .reduce((s, t) => s + t.amount, 0);
      
      const isActuallyExcluded = cat.id === 'cat_self' || (cat.id === 'cat_savings' && !includeSavings);
      
      return { ...cat, spent, isActuallyExcluded };
    }).filter(c => c.spent > 0).sort((a, b) => b.spent - a.spent);

    const uncategorized = monthTxs.filter(t => !t.categoryId && t.type === 'Debit');
    const uncategorizedTotal = uncategorized.reduce((s, t) => s + t.amount, 0);
    const uncategorizedCount = uncategorized.length;

    // Calculate excluded transactions for the month
    const excludedTxs = transactions.filter(t => t.timestamp >= selectedMonthStart && t.timestamp <= selectedMonthEnd && t.isExcluded);
    const excludedTotal = excludedTxs.reduce((s, t) => s + t.amount, 0);
    const excludedCount = excludedTxs.length;

    return { income: totalIncome, expense, categoryBreakdown, uncategorizedTotal, uncategorizedCount, excludedTotal, excludedCount };
  }, [transactions, categories, selectedMonthStart, selectedMonthEnd, includeSavings]);

  const unseenInSelection = useMemo(() => filtered.some(t => t.isSeen === false), [filtered]);

  // Calculate income transactions for the selected month
  const incomeTransactions = useMemo(() => {
    const monthEnd = new Date(selectedMonthDate.getFullYear(), selectedMonthDate.getMonth() + 1, 0).getTime();
    
    // Current month income (excluding moved transactions)
    const currentMonthIncome = transactions.filter(t => 
      t.timestamp >= selectedMonthStart && 
      t.timestamp <= monthEnd &&
      t.type === 'Credit' && 
      !t.isExcluded &&
      !t.movedToNextMonth
    );
    
    // Income moved to this month from previous month
    const movedIncome = transactions.filter(t => 
      t.type === 'Credit' && 
      t.movedToNextMonth && 
      !t.isExcluded
    ).filter(t => {
      const txDate = new Date(t.timestamp);
      const txMonth = new Date(txDate.getFullYear(), txDate.getMonth(), 1);
      const nextMonth = new Date(txMonth.getFullYear(), txMonth.getMonth() + 1, 1);
      return nextMonth.getTime() === selectedMonthStart;
    });
    
    return [...currentMonthIncome, ...movedIncome].sort((a, b) => b.timestamp - a.timestamp);
  }, [transactions, selectedMonthStart, selectedMonthDate]);

  const incomeCount = incomeTransactions.length;

  const detailTx = useMemo(() => transactions.find(t => t.id === detailTxId), [transactions, detailTxId]);

  const mask = (val: number | string) => privacyMode ? '₹****' : `₹${val.toLocaleString()}`;

  const getSortLabel = (s: SortBy) => {
    switch (s) {
      case 'date-desc': return 'Newest First';
      case 'date-asc': return 'Oldest First';
      case 'name-asc': return 'Name A-Z';
      case 'name-desc': return 'Name Z-A';
      case 'amount-desc': return 'Highest Amount';
      case 'amount-asc': return 'Lowest Amount';
    }
  };

  const currentFilterName = useMemo(() => {
    if (activeCategoryFilter === 'uncategorized') return 'Uncategorized';
    if (activeCategoryFilter === 'excluded') return 'Excluded';
    if (activeCategoryFilter === 'income') return 'Income';
    if (activeCategoryFilter) return categories.find(c => c.id === activeCategoryFilter)?.name || 'Filtered';
    return null;
  }, [activeCategoryFilter, categories]);

  return (
    <div className="p-4 space-y-4 pb-32">
      {/* Show today's spending at the top */}
      <div className="mb-2 p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-between">
        <span className="text-xs font-black uppercase text-blue-700 dark:text-blue-300">Spent Today</span>
        <span className="text-lg font-black text-blue-900 dark:text-blue-100">₹{todaySpent.toLocaleString()}</span>
      </div>

      <div className="sticky top-0 bg-slate-50 dark:bg-slate-950 pb-2 z-30 space-y-3 transition-colors">
        <div className="flex bg-slate-200/50 dark:bg-slate-900/50 p-1 rounded-2xl border border-slate-100 dark:border-slate-800">
          {monthOptions.map((m, idx) => (
            <button
              key={m.id}
              onClick={() => { setSelectedMonthIdx(idx); setActiveCategoryFilter(null); }}
              className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${selectedMonthIdx === idx ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-500'}`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="relative flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder={`Search ${monthOptions[selectedMonthIdx].label}...`} 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              className="w-full pl-11 pr-4 py-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-2xl shadow-sm outline-none focus:ring-2 focus:ring-blue-100 transition-all" 
            />
          </div>
          <button 
            onClick={() => setShowSortOptions(!showSortOptions)}
            className={`p-4 rounded-2xl flex items-center justify-center transition-all ${showSortOptions ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-100 dark:border-slate-800'}`}
          >
            <ArrowDownUp size={20} />
          </button>
        </div>

        {showSortOptions && (
          <div className="absolute top-32 right-0 w-52 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-2xl z-50 p-2 animate-in fade-in slide-in-from-top-2 duration-200">
            {(['date-desc', 'date-asc', 'name-asc', 'name-desc', 'amount-desc', 'amount-asc'] as SortBy[]).map(s => (
              <button
                key={s}
                onClick={() => { setSortBy(s); setShowSortOptions(false); }}
                className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold transition-all ${sortBy === s ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
              >
                {getSortLabel(s)}
              </button>
            ))}
          </div>
        )}
      </div>

      {unseenInSelection && (
        <button 
          onClick={onMarkAllSeen}
          className="w-full flex items-center justify-center gap-2 py-3 bg-blue-50 dark:bg-blue-900/10 text-blue-600 dark:text-blue-400 rounded-2xl text-[10px] font-black uppercase tracking-widest border border-blue-100 dark:border-blue-800 animate-in fade-in duration-500"
        >
          <CheckCircle2 size={14} />
          Mark all as viewed
        </button>
      )}

      <MaterialCard className="p-0 overflow-hidden border-none shadow-lg">
        <div className="bg-slate-900 dark:bg-slate-800 text-white p-5">
          <div className="flex justify-between items-center mb-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{monthOptions[selectedMonthIdx].label} Summary</p>
              <h2 className="text-2xl font-black">{mask(monthlyStats.expense)}</h2>
            </div>
            <button 
              onClick={() => setShowSummary(!showSummary)}
              className="p-2 bg-white/10 rounded-xl text-slate-300"
            >
              {showSummary ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-4">
             <div>
               <p className="text-[9px] font-bold text-slate-500 uppercase flex items-center gap-1"><TrendingUp size={10} className="text-emerald-500" /> Income</p>
               <p className="text-sm font-black text-emerald-400">{mask(monthlyStats.income)}</p>
             </div>
             <div className="text-right">
               <p className="text-[9px] font-bold text-slate-500 uppercase flex items-center justify-end gap-1"><TrendingDown size={10} className="text-red-500" /> Spent</p>
               <p className="text-sm font-black text-red-400">{mask(monthlyStats.expense)}</p>
             </div>
          </div>
        </div>

        {showSummary && (
          <div className="p-4 bg-white dark:bg-slate-900 animate-in slide-in-from-top duration-300">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Category Breakdown</h4>
            <div className="space-y-1">
              {monthlyStats.categoryBreakdown.map(cat => {
                const isActive = activeCategoryFilter === cat.id;
                const isExcluded = (cat as any).isActuallyExcluded;

                return (
                  <button 
                    key={cat.id} 
                    onClick={() => setActiveCategoryFilter(isActive ? null : cat.id)}
                    className={`w-full flex items-center justify-between p-2 rounded-xl transition-all ${isActive ? 'bg-blue-50 dark:bg-blue-900/20 ring-1 ring-blue-100 dark:ring-blue-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{cat.icon}</span>
                      <div className="text-left">
                        <span className={`text-xs font-bold block leading-none ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'}`}>{cat.name}</span>
                        {isExcluded && <span className="text-[8px] font-black uppercase text-slate-400">Excluded from total</span>}
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className={`text-xs font-black ${isActive ? 'text-blue-700 dark:text-blue-300' : isExcluded ? 'text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>{mask(cat.spent)}</span>
                    </div>
                  </button>
                );
              })}

              {monthlyStats.uncategorizedCount > 0 && (
                <button 
                  onClick={() => setActiveCategoryFilter(activeCategoryFilter === 'uncategorized' ? null : 'uncategorized')}
                  className={`w-full flex items-center justify-between p-2 rounded-xl transition-all mt-2 border-t border-slate-50 dark:border-slate-800 pt-3 ${activeCategoryFilter === 'uncategorized' ? 'bg-amber-50 dark:bg-amber-900/10 ring-1 ring-amber-100 dark:ring-amber-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
                >
                  <div className="flex items-center gap-2">
                    <AlertCircle size={14} className="text-amber-500" />
                    <span className="text-xs font-bold text-amber-700 dark:text-amber-500">Uncategorized ({monthlyStats.uncategorizedCount})</span>
                  </div>
                  <span className="text-xs font-black text-amber-600">{mask(monthlyStats.uncategorizedTotal)}</span>
                </button>
              )}

              {monthlyStats.excludedCount > 0 && (
                <button 
                  onClick={() => setActiveCategoryFilter(activeCategoryFilter === 'excluded' ? null : 'excluded')}
                  className={`w-full flex items-center justify-between p-2 rounded-xl transition-all mt-2 border-t border-slate-50 dark:border-slate-800 pt-3 ${activeCategoryFilter === 'excluded' ? 'bg-red-50 dark:bg-red-900/10 ring-1 ring-red-100 dark:ring-red-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
                >
                  <div className="flex items-center gap-2">
                    <EyeOff size={14} className="text-red-500" />
                    <span className="text-xs font-bold text-red-700 dark:text-red-500">Excluded ({monthlyStats.excludedCount})</span>
                  </div>
                  <span className="text-xs font-black text-red-600">{mask(monthlyStats.excludedTotal)}</span>
                </button>
              )}

              {monthlyStats.income > 0 && (
                <button 
                  onClick={() => setActiveCategoryFilter(activeCategoryFilter === 'income' ? null : 'income')}
                  className={`w-full flex items-center justify-between p-2 rounded-xl transition-all mt-2 border-t border-slate-50 dark:border-slate-800 pt-3 ${activeCategoryFilter === 'income' ? 'bg-emerald-50 dark:bg-emerald-900/10 ring-1 ring-emerald-100 dark:ring-emerald-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
                >
                  <div className="flex items-center gap-2">
                    <TrendingUp size={14} className="text-emerald-500" />
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-500">Income ({incomeCount})</span>
                  </div>
                  <span className="text-xs font-black text-emerald-600">{mask(monthlyStats.income)}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </MaterialCard>

      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
              {activeCategoryFilter ? `Filtered: ${currentFilterName}` : 'All Transactions'}
            </h4>
            {activeCategoryFilter && (
              <button onClick={() => setActiveCategoryFilter(null)} className="text-slate-400"><X size={10} /></button>
            )}
          </div>
          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tight">{filtered.length} Records</span>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <CalendarDays size={40} className="opacity-10 mb-2" />
            <p className="text-sm font-bold">No records found</p>
          </div>
        ) : (
          filtered.map(t => {
            const cat = categories.find(c => c.id === t.categoryId);
            const isEditing = editingTxId === t.id;
            const isNew = t.isSeen === false;
            const isManual = t.source === 'Cash';
            
            return (
              <MaterialCard key={t.id} onClick={() => setDetailTxId(t.id)} className={`p-4 group relative overflow-hidden transition-all ${t.isExcluded ? 'opacity-40 grayscale' : 'opacity-100'} ${isNew ? 'ring-2 ring-blue-500/20 border-blue-200 dark:border-blue-900/50' : ''}`}>
                <div className="flex justify-between items-start mb-2">
                  <div className="flex gap-3">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl bg-slate-50 dark:bg-slate-800 relative">
                      {cat?.icon || <AlertCircle className="text-amber-500" size={20} />}
                      {isNew && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-blue-500 rounded-full border-2 border-white dark:border-slate-900"></span>}
                    </div>
                    <div className="max-w-[140px]">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-800 dark:text-slate-200 leading-tight truncate">
                          {t.customName || t.merchant}
                        </h4>
                        {isNew && <span className="text-[8px] font-black bg-blue-600 text-white px-1.5 py-0.5 rounded-full shrink-0">NEW</span>}
                        {t.movedToNextMonth && <span className="text-[8px] font-black bg-emerald-600 text-white px-1.5 py-0.5 rounded-full shrink-0">→ Next</span>}
                      </div>
                      <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-1 font-black uppercase tracking-widest">{format(t.timestamp, 'MMM d • HH:mm')}</p>
                    </div>
                  </div>
                  <div className="text-right flex items-start gap-2">
                    <div>
                      <p className={`font-black text-lg ${t.type === 'Debit' ? 'text-red-600' : 'text-emerald-600'}`}>
                        {t.type === 'Debit' ? '-' : '+'}{mask(t.amount)}
                      </p>
                      <p className="text-[9px] font-black uppercase text-slate-400">{t.source}</p>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setEditingTxId(isEditing ? null : t.id); }} 
                      className="p-1 text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                    >
                      {isEditing ? <X size={18}/> : <MoreVertical size={18} />}
                    </button>
                  </div>
                </div>
                
                <div className="flex justify-between items-center mt-4 pt-3 border-t border-slate-50 dark:border-slate-800">
                  <div className="flex gap-2 items-center">
                    <span className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${cat ? 'bg-slate-100 dark:bg-slate-800 text-slate-600' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700'}`}>{cat?.name || 'Uncategorized'}</span>
                    {t.isExcluded && <span className="text-[8px] font-black uppercase bg-slate-100 dark:bg-slate-800 text-slate-400 px-2 py-1 rounded-full">Excluded</span>}
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 animate-in slide-in-from-top-2" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-[10px] font-black text-slate-400 uppercase">Manage</p>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => onToggleExclude(t.id)} 
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all ${t.isExcluded ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}
                        >
                          {t.isExcluded ? <Eye size={12}/> : <EyeOff size={12}/>}
                          {t.isExcluded ? 'Include' : 'Exclude'}
                        </button>
                        <button 
                          onClick={() => { if(confirm('Delete this transaction?')) onDeleteTransaction(t.id); }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-red-50 dark:bg-red-900/20 text-red-600 transition-all hover:bg-red-100"
                        >
                          <Trash2 size={12} />
                          Delete
                        </button>
                      </div>
                    </div>

                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-3">Change Category</p>
                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                      {categories.map(c => (
                        <button key={c.id} onClick={() => { onUpdateCategory(t.id, c.id, false); setEditingTxId(null); }} className={`p-3 rounded-2xl flex flex-col items-center gap-1 border min-w-[70px] ${t.categoryId === c.id ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200' : 'bg-white dark:bg-slate-900'}`}><span className="text-xl">{c.icon}</span><span className="text-[9px] font-bold text-slate-500 uppercase">{c.name}</span></button>
                      ))}
                    </div>
                  </div>
                )}
              </MaterialCard>
            );
          })
        )}
      </div>

      {detailTx && (
        <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-sm rounded-[2.5rem] p-8 shadow-2xl animate-in fade-in zoom-in duration-300 relative">
            <button onClick={() => setDetailTxId(null)} className="absolute top-6 right-6 p-2 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-500">
              <X size={20} />
            </button>

            <div className="flex flex-col items-center text-center mb-8">
              <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-[2rem] flex items-center justify-center text-4xl mb-4">
                {categories.find(c => c.id === detailTx.categoryId)?.icon || '❓'}
              </div>
              {isEditingName && editingTxId === detailTx.id ? (
                <input
                  type="text"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  onBlur={() => {
                    if (editingName.trim()) {
                      onUpdateTransactionName(detailTx.id, editingName.trim());
                    }
                    setIsEditingName(false);
                    setEditingName('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (editingName.trim()) {
                        onUpdateTransactionName(detailTx.id, editingName.trim());
                      }
                      setIsEditingName(false);
                      setEditingName('');
                    } else if (e.key === 'Escape') {
                      setIsEditingName(false);
                      setEditingName('');
                    }
                  }}
                  className="text-xl font-black text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-center w-full max-w-[250px]"
                  autoFocus
                  style={{ userSelect: 'none' }}
                />
              ) : (
                <h3
                  className="text-xl font-black text-slate-900 dark:text-slate-100 select-none"
                  onTouchStart={() => {
                    const timer = setTimeout(() => {
                      setEditingName(detailTx.customName || detailTx.merchant);
                      setIsEditingName(true);
                      setEditingTxId(detailTx.id);
                    }, 500);
                    setLongPressTimer(timer);
                  }}
                  onTouchEnd={() => {
                    if (longPressTimer) {
                      clearTimeout(longPressTimer);
                      setLongPressTimer(null);
                    }
                  }}
                  onTouchMove={() => {
                    if (longPressTimer) {
                      clearTimeout(longPressTimer);
                      setLongPressTimer(null);
                    }
                  }}
                  onMouseDown={() => {
                    const timer = setTimeout(() => {
                      setEditingName(detailTx.customName || detailTx.merchant);
                      setIsEditingName(true);
                      setEditingTxId(detailTx.id);
                    }, 500);
                    setLongPressTimer(timer);
                  }}
                  onMouseUp={() => {
                    if (longPressTimer) {
                      clearTimeout(longPressTimer);
                      setLongPressTimer(null);
                    }
                  }}
                  onMouseLeave={() => {
                    if (longPressTimer) {
                      clearTimeout(longPressTimer);
                      setLongPressTimer(null);
                    }
                  }}
                >
                  {detailTx.customName || detailTx.merchant}
                </h3>
              )}
              <p className={`text-3xl font-black mt-2 ${detailTx.type === 'Debit' ? 'text-red-500' : 'text-emerald-500'}`}>{mask(detailTx.amount)}</p>
            </div>

            <div className="space-y-4">
              <DetailRow icon={<Clock size={16}/>} label="Transaction Time" value={format(detailTx.timestamp, 'PPPP p')} />
              <DetailRow icon={<CreditCard size={16}/>} label="Source" value={`${detailTx.source} (${detailTx.type})`} />
              <DetailRow icon={<Tag size={16}/>} label="Category" value={categories.find(c => c.id === detailTx.categoryId)?.name || 'Uncategorized'} />
              
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                {detailTx.type === 'Credit' && (
                  <button 
                    onClick={() => { onToggleMoveToNextMonth(detailTx.id); setDetailTxId(null); }}
                    className={`flex-1 py-4 rounded-2xl text-xs font-black uppercase transition-all flex items-center justify-center gap-2 ${detailTx.movedToNextMonth ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-500'}`}
                  >
                    <ArrowRightLeft size={16} />
                    {detailTx.movedToNextMonth ? 'Moved to Next' : 'Move to Next'}
                  </button>
                )}
                <button 
                  onClick={() => { onToggleExclude(detailTx.id); setDetailTxId(null); }}
                  className={`flex-1 py-4 rounded-2xl text-xs font-black uppercase transition-all flex items-center justify-center gap-2 ${detailTx.isExcluded ? 'bg-blue-50 text-blue-600' : 'bg-slate-50 text-slate-500'}`}
                >
                  {detailTx.isExcluded ? <Eye size={16}/> : <EyeOff size={16}/>}
                  {detailTx.isExcluded ? 'Restore' : 'Exclude'}
                </button>
                <button 
                  onClick={() => { if(confirm('Delete this transaction?')) { onDeleteTransaction(detailTx.id); setDetailTxId(null); } }}
                  className="px-6 py-4 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center"
                >
                  <Trash2 size={20} />
                </button>
              </div>

              {detailTx.rawSms && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                   <div className="flex items-center gap-2 mb-2 text-slate-400">
                     <MessageSquare size={14} />
                     <span className="text-[10px] font-black uppercase tracking-widest">Original SMS Content</span>
                   </div>
                   <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                     <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed italic">"{detailTx.rawSms}"</p>
                   </div>
                </div>
              )}
            </div>

            <button 
              onClick={() => setDetailTxId(null)}
              className="w-full mt-8 py-4 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-2xl font-bold active:scale-95 transition-all"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const DetailRow = ({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) => (
  <div className="flex items-center gap-3">
    <div className="text-slate-300 dark:text-slate-600">{icon}</div>
    <div>
      <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">{label}</p>
      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{value}</p>
    </div>
  </div>
);

export default React.memo(TransactionList);
