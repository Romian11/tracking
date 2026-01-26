
import React, { useState, useMemo } from 'react';
import { Transaction, Category } from '../types';
import { format } from 'date-fns';
import {startOfWeek} from 'date-fns/startOfWeek';
import {startOfMonth} from 'date-fns/startOfMonth';
import { Search, Trash2, Calendar, MoreVertical, X, Info, Tag, CreditCard, Clock, MessageSquare, Filter, TrendingDown, TrendingUp, CalendarDays, SortAsc, SortDesc, ArrowDownUp } from 'lucide-react';
import { MaterialCard } from '../components/MaterialCard';

interface TransactionListProps {
  transactions: Transaction[];
  categories: Category[];
  onDelete: (id: string) => void;
  onUpdateCategory: (txId: string, catId: string, remember: boolean) => void;
  privacyMode: boolean;
}

type SortBy = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

const TransactionList: React.FC<TransactionListProps> = ({ transactions, categories, onDelete, onUpdateCategory, privacyMode }) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'All' | 'Debit' | 'Credit' | 'Uncategorized'>('All');
  const [timeFrame, setTimeFrame] = useState<'all' | 'week' | 'month'>('all');
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [detailTxId, setDetailTxId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortBy>('date-desc');
  const [showSortOptions, setShowSortOptions] = useState(false);

  // --- Date Bounds ---
  const now = new Date();
  const weekStartTime = startOfWeek(now, { weekStartsOn: 1 }).getTime();
  const monthStartTime = startOfMonth(now).getTime();

  const filtered = useMemo(() => {
    let result = transactions.filter(t => {
      const matchesSearch = t.merchant.toLowerCase().includes(search.toLowerCase()) ||
          t.amount.toString().includes(search);

      let matchesFilter = true;
      if (filterType === 'Debit') matchesFilter = t.type === 'Debit';
      else if (filterType === 'Credit') matchesFilter = t.type === 'Credit';
      else if (filterType === 'Uncategorized') matchesFilter = !t.categoryId;

      const matchesCat = !activeCategory || t.categoryId === activeCategory;

      let matchesTime = true;
      if (timeFrame === 'week') matchesTime = t.timestamp >= weekStartTime;
      else if (timeFrame === 'month') matchesTime = t.timestamp >= monthStartTime;

      return matchesSearch && matchesFilter && matchesCat && matchesTime;
    });

    // Apply Sorting
    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case 'date-desc': return b.timestamp - a.timestamp;
        case 'date-asc': return a.timestamp - b.timestamp;
        case 'amount-desc': return b.amount - a.amount;
        case 'amount-asc': return a.amount - b.amount;
        default: return 0;
      }
    });

    return result;
  }, [transactions, search, filterType, activeCategory, timeFrame, weekStartTime, monthStartTime, sortBy]);

  const detailTx = useMemo(() => transactions.find(t => t.id === detailTxId), [transactions, detailTxId]);

  // --- Summary Totals ---
  const periodSummary = useMemo(() => {
    const baseSet = transactions.filter(t => {
      let matchesFilter = true;
      if (filterType === 'Debit') matchesFilter = t.type === 'Debit';
      else if (filterType === 'Credit') matchesFilter = t.type === 'Credit';
      else if (filterType === 'Uncategorized') matchesFilter = !t.categoryId;
      const matchesCat = !activeCategory || t.categoryId === activeCategory;
      const matchesSearch = t.merchant.toLowerCase().includes(search.toLowerCase());
      return matchesFilter && matchesCat && matchesSearch;
    });

    const weekTxs = baseSet.filter(t => t.timestamp >= weekStartTime);
    const monthTxs = baseSet.filter(t => t.timestamp >= monthStartTime);

    const calc = (txs: Transaction[]) => txs.reduce((sum, t) => sum + t.amount, 0);

    return {
      week: calc(weekTxs),
      month: calc(monthTxs)
    };
  }, [transactions, filterType, activeCategory, search, weekStartTime, monthStartTime]);

  const activeCatObj = useMemo(() => categories.find(c => c.id === activeCategory), [categories, activeCategory]);

  const mask = (val: number | string) => privacyMode ? '•••••' : `₹${val.toLocaleString()}`;

  const toggleTimeFrame = (frame: 'week' | 'month') => {
    setTimeFrame(prev => prev === frame ? 'all' : frame);
  };

  const getSortLabel = (s: SortBy) => {
    switch (s) {
      case 'date-desc': return 'Newest';
      case 'date-asc': return 'Oldest';
      case 'amount-desc': return 'Highest';
      case 'amount-asc': return 'Lowest';
    }
  };

  return (
      <div className="p-4 space-y-4 pb-32">
        <div className="sticky top-0 bg-slate-50 dark:bg-slate-950 pb-2 z-10 space-y-3 transition-colors">
          <div className="relative flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input type="text" placeholder="Search history..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-11 pr-4 py-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-2xl shadow-sm outline-none focus:ring-2 focus:ring-blue-100 transition-all" />
            </div>
            <button
                onClick={() => setShowSortOptions(!showSortOptions)}
                className={`p-4 rounded-2xl flex items-center justify-center transition-all ${showSortOptions ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-100 dark:border-slate-800'}`}
            >
              <ArrowDownUp size={20} />
            </button>
          </div>

          {/* Sort Options Backdrop Overlay */}
          {showSortOptions && (
              <div className="absolute top-16 right-0 w-48 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-2xl z-50 p-2 animate-in fade-in slide-in-from-top-2 duration-200">
                {(['date-desc', 'date-asc', 'amount-desc', 'amount-asc'] as SortBy[]).map(s => (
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

          {/* Primary Filter Tabs */}
          <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
            {(['All', 'Debit', 'Credit', 'Uncategorized'] as const).map(f => (
                <button
                    key={f}
                    onClick={() => { setFilterType(f); setActiveCategory(null); setTimeFrame('all'); }}
                    className={`flex-1 py-2 text-[10px] font-black uppercase tracking-tight rounded-lg transition-all ${filterType === f ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-500'}`}
                >
                  {f === 'Debit' ? 'Expenses' : f === 'Credit' ? 'Income' : f}
                </button>
            ))}
          </div>

          {/* Category Pill Filters */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button onClick={() => { setActiveCategory(null); setTimeFrame('all'); }} className={`px-4 py-2 rounded-full whitespace-nowrap text-xs font-bold transition-all ${!activeCategory ? 'bg-blue-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-100 dark:border-slate-800'}`}>All Categories</button>
            {categories.map(cat => (
                <button key={cat.id} onClick={() => { setActiveCategory(cat.id); setFilterType('All'); setTimeFrame('all'); }} className={`px-4 py-2 rounded-full whitespace-nowrap text-xs font-bold transition-all flex items-center gap-1.5 ${activeCategory === cat.id ? 'bg-blue-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-100 dark:border-slate-800'}`}>{cat.icon} {cat.name}</button>
            ))}
          </div>
        </div>

        {/* Interactive Dynamic Summary Card */}
        <div className="animate-in fade-in slide-in-from-top-2 duration-500">
          <MaterialCard
              className={`border-none shadow-lg transition-colors overflow-hidden relative p-0 ${activeCatObj ? '' : 'bg-slate-900 text-white dark:bg-slate-800'}`}
              style={activeCatObj ? { backgroundColor: activeCatObj.color, color: 'white' } : {}}
          >
            {/* Decorative background element */}
            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
              {filterType === 'Credit' ? <TrendingUp size={80} /> : <TrendingDown size={80} />}
            </div>

            <div className="flex flex-col relative z-10">
              <div className="flex items-center justify-between p-4 pb-2">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">
                {activeCatObj ? `${activeCatObj.name} Spend` : `${filterType} Summary`}
              </span>
                <div className="flex items-center gap-2">
                  {timeFrame !== 'all' && <span className="text-[9px] font-black bg-white/20 px-2 py-0.5 rounded-full uppercase">Filtered by {timeFrame}</span>}
                  {activeCatObj && <span className="text-xl">{activeCatObj.icon}</span>}
                </div>
              </div>

              <div className="grid grid-cols-2">
                <button
                    onClick={() => toggleTimeFrame('week')}
                    className={`p-4 flex flex-col text-left transition-all duration-300 ${timeFrame === 'week' ? 'bg-white text-slate-900 shadow-inner' : 'hover:bg-white/5 opacity-60'}`}
                >
                  <p className={`text-[9px] font-bold uppercase mb-0.5 ${timeFrame === 'week' ? 'text-blue-600' : 'text-inherit opacity-70'}`}>This Week</p>
                  <p className="text-xl font-black">{mask(periodSummary.week)}</p>
                </button>

                <button
                    onClick={() => toggleTimeFrame('month')}
                    className={`p-4 flex flex-col text-left transition-all duration-300 border-l border-white/10 ${timeFrame === 'month' ? 'bg-white text-slate-900 shadow-inner' : 'hover:bg-white/5 opacity-60'}`}
                >
                  <p className={`text-[9px] font-bold uppercase mb-0.5 ${timeFrame === 'month' ? 'text-blue-600' : 'text-inherit opacity-70'}`}>This Month</p>
                  <p className="text-xl font-black">{mask(periodSummary.month)}</p>
                </button>
              </div>
            </div>
          </MaterialCard>
        </div>

        {/* Filter Info Bar */}
        <div className="flex items-center justify-between px-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
          <div className="flex items-center gap-2">
            <CalendarDays size={14} className="text-blue-500" />
            {timeFrame === 'all' ? 'All records' : `Showing ${timeFrame}ly records`}
            <span className="mx-1">•</span>
            <span className="text-blue-400">Sorted by {getSortLabel(sortBy)}</span>
          </div>
          {timeFrame !== 'all' && <button onClick={() => setTimeFrame('all')} className="text-blue-600 flex items-center gap-1">Clear <X size={12}/></button>}
        </div>

        <div className="space-y-3">
          {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <Filter size={40} className="opacity-10 mb-2" />
                <p className="text-sm font-bold">No transactions found</p>
                {timeFrame !== 'all' && <p className="text-[10px] mt-1 font-black uppercase opacity-60">Try clearing the {timeFrame} filter</p>}
              </div>
          ) : (
              filtered.map(t => {
                const cat = categories.find(c => c.id === t.categoryId);
                const isEditing = editingTxId === t.id;
                return (
                    <MaterialCard key={t.id} onClick={() => setDetailTxId(t.id)} className="p-4 group relative overflow-hidden">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex gap-3">
                          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl bg-slate-50 dark:bg-slate-800">{cat?.icon || '?'}</div>
                          <div className="max-w-[140px]">
                            <h4 className="font-bold text-slate-800 dark:text-slate-200 leading-tight truncate">{t.merchant}</h4>
                            <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-1 font-black uppercase tracking-widest">{format(t.timestamp, 'MMM d • HH:mm')}</p>
                          </div>
                        </div>
                        <div className="text-right flex items-start gap-2">
                          <div onClick={(e) => e.stopPropagation()}>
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
                        <span className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${cat ? 'bg-slate-100 dark:bg-slate-800 text-slate-600' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700'}`}>{cat?.name || 'Uncategorized'}</span>
                        {isEditing && (
                            <button
                                onClick={(e) => { e.stopPropagation(); onDelete(t.id); }}
                                className="p-2 text-red-500 bg-red-50 dark:bg-red-900/20 rounded-xl"
                            >
                              <Trash2 size={16} />
                            </button>
                        )}
                      </div>

                      {isEditing && (
                          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 animate-in slide-in-from-top-2" onClick={(e) => e.stopPropagation()}>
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

        {/* Detail Modal */}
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
                  <h3 className="text-xl font-black text-slate-900 dark:text-slate-100">{detailTx.merchant}</h3>
                  <p className={`text-3xl font-black mt-2 ${detailTx.type === 'Debit' ? 'text-red-500' : 'text-emerald-500'}`}>{mask(detailTx.amount)}</p>
                </div>

                <div className="space-y-4">
                  <DetailRow icon={<Clock size={16}/>} label="Transaction Time" value={format(detailTx.timestamp, 'PPPP p')} />
                  <DetailRow icon={<CreditCard size={16}/>} label="Source" value={`${detailTx.source} (${detailTx.type})`} />
                  <DetailRow icon={<Tag size={16}/>} label="Category" value={categories.find(c => c.id === detailTx.categoryId)?.name || 'Uncategorized'} />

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

export default TransactionList;