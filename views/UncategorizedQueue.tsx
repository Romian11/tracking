
import React, { useState, useEffect } from 'react';
import { Transaction, Category } from '../types';
import { MaterialCard } from '../components/MaterialCard';
import { format } from 'date-fns';
import { Check, Info, Save } from 'lucide-react';

interface UncategorizedQueueProps {
  transactions: Transaction[];
  categories: Category[];
  onCategorize: (txId: string, catId: string, remember: boolean) => void;
}

const UncategorizedQueue: React.FC<UncategorizedQueueProps> = ({ transactions, categories, onCategorize }) => {
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);
  const [remember, setRemember] = useState(true);

  // Initialize selection
  useEffect(() => {
    if (!selectedTxId && transactions.length > 0) {
      setSelectedTxId(transactions[0].id);
    } else if (selectedTxId && !transactions.some(t => t.id === selectedTxId)) {
      // If the selected item was categorized, pick the new first item
      setSelectedTxId(transactions[0]?.id || null);
    }
  }, [transactions, selectedTxId]);

  const selectedTx = transactions.find(t => t.id === selectedTxId);

  if (transactions.length === 0) {
    return (
      <div className="p-8 text-center space-y-4">
        <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mx-auto mb-6">
          <Check size={40} />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">All Clear!</h2>
        <p className="text-slate-500 dark:text-slate-400">Every transaction has been categorized. Your budgets are now up to date.</p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6">
      {/* Header Stat */}
      <div className="bg-amber-100 dark:bg-amber-900/20 p-6 rounded-3xl text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-900/40">
        <h2 className="text-3xl font-bold mb-1">{transactions.length}</h2>
        <p className="text-sm font-medium opacity-80 uppercase tracking-wider">Needs Category</p>
      </div>

      {/* Main UI */}
      <div className="space-y-4">
        {selectedTx && (
          <MaterialCard className="border-2 border-blue-100 dark:border-blue-900/50 bg-blue-50/20 dark:bg-blue-900/10 p-6">
            <div className="text-center mb-8">
              <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">{format(selectedTx.timestamp, 'MMMM d, yyyy')}</p>
              <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2 truncate">{selectedTx.merchant}</h3>
              <p className="text-4xl font-black text-blue-600 dark:text-blue-400">₹{selectedTx.amount.toLocaleString()}</p>
            </div>

            <div className="grid grid-cols-4 gap-3 mb-8">
              {categories.map(cat => (
                <button 
                  key={cat.id}
                  onClick={() => onCategorize(selectedTx.id, cat.id, remember)}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-white/50 dark:bg-slate-800/50 active:scale-95 transition-all border border-transparent hover:border-slate-100 dark:hover:border-slate-700 hover:shadow-sm"
                >
                  <span className="text-3xl">{cat.icon}</span>
                  <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase">{cat.name}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between p-4 bg-white/60 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-md flex items-center justify-center">
                  <Save size={14} />
                </div>
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Remember rule</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={remember} onChange={() => setRemember(!remember)} className="sr-only peer"/>
                <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 dark:peer-checked:bg-blue-500"></div>
              </label>
            </div>
            
            {selectedTx.rawSms && (
              <div className="mt-6 p-4 bg-slate-100 dark:bg-slate-800/50 rounded-2xl">
                <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500 mb-2">
                  <Info size={14} />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Original SMS</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight italic">"{selectedTx.rawSms}"</p>
              </div>
            )}
          </MaterialCard>
        )}

        {/* Queue Preview */}
        {transactions.length > 1 && (
          <div className="space-y-2">
            <h4 className="font-bold text-slate-400 dark:text-slate-500 text-xs uppercase px-2">Up Next</h4>
            {transactions.filter(t => t.id !== selectedTxId).slice(0, 3).map(t => (
              <MaterialCard 
                key={t.id} 
                onClick={() => setSelectedTxId(t.id)}
                className="flex items-center justify-between py-3 px-4 border-dashed"
              >
                <div className="flex flex-col">
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-sm truncate max-w-[150px]">{t.merchant}</span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">{format(t.timestamp, 'HH:mm')}</span>
                </div>
                <span className="font-bold text-slate-600 dark:text-slate-400">₹{t.amount}</span>
              </MaterialCard>
            ))}
            {transactions.length > 4 && (
              <p className="text-center text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider py-2">
                + {transactions.length - 4} more pending
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default UncategorizedQueue;
