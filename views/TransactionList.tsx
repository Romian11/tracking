
import React, { useState, useMemo } from 'react';
import { Transaction, Category } from '../types';
import { format } from 'date-fns';
import { Search, Trash2, Calendar, MoreVertical, X, Info, Tag, CreditCard, Clock, MessageSquare, Filter } from 'lucide-react';
import { MaterialCard } from '../components/MaterialCard';

interface TransactionListProps {
  transactions: Transaction[];
  categories: Category[];
  onDelete: (id: string) => void;
  onUpdateCategory: (txId: string, catId: string, remember: boolean) => void;
  privacyMode: boolean;
}

const TransactionList: React.FC<TransactionListProps> = ({ transactions, categories, onDelete, onUpdateCategory, privacyMode }) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'All' | 'Debit' | 'Credit' | 'Uncategorized'>('All');
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [detailTxId, setDetailTxId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return transactions.filter(t => {
      const matchesSearch = t.merchant.toLowerCase().includes(search.toLowerCase()) || 
                            t.amount.toString().includes(search);
      
      let matchesFilter = true;
      if (filterType === 'Debit') matchesFilter = t.type === 'Debit';
      else if (filterType === 'Credit') matchesFilter = t.type === 'Credit';
      else if (filterType === 'Uncategorized') matchesFilter = !t.categoryId;

      const matchesCat = !activeCategory || t.categoryId === activeCategory;
      return matchesSearch && matchesFilter && matchesCat;
    });
  }, [transactions, search, filterType, activeCategory]);

  const detailTx = useMemo(() => transactions.find(t => t.id === detailTxId), [transactions, detailTxId]);

  const mask = (val: number | string) => privacyMode ? '•••••' : `₹${val.toLocaleString()}`;

  return (
    <div className="p-4 space-y-4">
      <div className="sticky top-0 bg-slate-50 dark:bg-slate-950 pb-2 z-10 space-y-3 transition-colors">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input type="text" placeholder="Search history..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-11 pr-4 py-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-2xl shadow-sm outline-none focus:ring-2 focus:ring-blue-100 transition-all" />
        </div>

        {/* Primary Filter Tabs */}
        <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
          {(['All', 'Debit', 'Credit', 'Uncategorized'] as const).map(f => (
            <button
              key={f}
              onClick={() => { setFilterType(f); setActiveCategory(null); }}
              className={`flex-1 py-2 text-[10px] font-black uppercase tracking-tight rounded-lg transition-all ${filterType === f ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-sm' : 'text-slate-500'}`}
            >
              {f === 'Debit' ? 'Expenses' : f === 'Credit' ? 'Income' : f}
            </button>
          ))}
        </div>

        {/* Category Pill Filters */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          <button onClick={() => setActiveCategory(null)} className={`px-4 py-2 rounded-full whitespace-nowrap text-xs font-bold transition-all ${!activeCategory ? 'bg-blue-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-100 dark:border-slate-800'}`}>All Categories</button>
          {categories.map(cat => (
            <button key={cat.id} onClick={() => { setActiveCategory(cat.id); setFilterType('All'); }} className={`px-4 py-2 rounded-full whitespace-nowrap text-xs font-bold transition-all flex items-center gap-1.5 ${activeCategory === cat.id ? 'bg-blue-600 text-white shadow-md' : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-100 dark:border-slate-800'}`}>{cat.icon} {cat.name}</button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <Filter size={40} className="opacity-10 mb-2" />
            <p className="text-sm font-bold">No transactions found</p>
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
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl animate-in fade-in zoom-in duration-300 relative">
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
