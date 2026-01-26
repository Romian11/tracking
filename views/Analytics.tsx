
import React, { useMemo } from 'react';
import { Transaction, Category } from '../types';
import { MaterialCard } from '../components/MaterialCard';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell
} from 'recharts';
import {startOfMonth} from 'date-fns/startOfMonth';
import { TrendingUp, TrendingDown, ArrowRightLeft } from 'lucide-react';

interface AnalyticsProps {
  transactions: Transaction[];
  categories: Category[];
  privacyMode: boolean;
  includeSavings: boolean;
}

const Analytics: React.FC<AnalyticsProps> = ({ transactions, categories, privacyMode, includeSavings }) => {
  const now = new Date();
  const monthStart = startOfMonth(now);

  const stats = useMemo(() => {
    const monthTxs = transactions.filter(t => t.timestamp >= monthStart.getTime() && !t.isExcluded);
    
    const calc = (txs: Transaction[], type: 'Debit' | 'Credit') => {
      return txs
        .filter(t => {
          if (t.type !== type) return false;
          // Logic: Filter out savings by default
          if (type === 'Debit' && t.categoryId === 'cat_savings' && !includeSavings) return false;
          return true;
        })
        .reduce((s, t) => s + t.amount, 0);
    };

    const income = calc(monthTxs, 'Credit');
    const expense = calc(monthTxs, 'Debit');
    return { income, expense, balance: income - expense };
  }, [transactions, monthStart, includeSavings]);

  const debitChartData = useMemo(() => {
    const monthTxs = transactions.filter(t => 
      t.timestamp >= monthStart.getTime() && 
      t.type === 'Debit' && 
      !t.isExcluded &&
      (includeSavings || t.categoryId !== 'cat_savings')
    );

    return categories.map(cat => ({
      name: cat.name,
      amount: monthTxs.filter(t => t.categoryId === cat.id).reduce((s, t) => s + t.amount, 0),
      color: cat.color
    })).filter(d => d.amount > 0).sort((a, b) => b.amount - a.amount);
  }, [transactions, categories, monthStart, includeSavings]);

  const creditChartData = useMemo(() => {
    const monthTxs = transactions.filter(t => t.timestamp >= monthStart.getTime() && t.type === 'Credit' && !t.isExcluded);
    const uncategorizedAmount = monthTxs.filter(t => !t.categoryId).reduce((s, t) => s + t.amount, 0);
    const cats = categories.map(cat => ({
      name: cat.name,
      amount: monthTxs.filter(t => t.categoryId === cat.id).reduce((s, t) => s + t.amount, 0),
      color: cat.color
    })).filter(d => d.amount > 0);
    
    if (uncategorizedAmount > 0) {
      cats.push({ name: 'Other Income', amount: uncategorizedAmount, color: '#94a3b8' });
    }
    return cats.sort((a, b) => b.amount - a.amount);
  }, [transactions, categories, monthStart]);

  // Updated to use asterisks as requested
  const mask = (val: number | string) => privacyMode ? '₹****' : `₹${val.toLocaleString()}`;

  return (
    <div className="p-4 space-y-6">
      <section className="space-y-3">
        <h3 className="font-black text-slate-800 dark:text-slate-200 text-[10px] uppercase tracking-[0.2em] px-1">Cash Flow (This Month)</h3>
        <MaterialCard className="p-6 bg-slate-900 text-white border-none shadow-xl">
           <div className="flex justify-between items-center mb-4">
             <div className="flex items-center gap-2"><ArrowRightLeft size={16} className="text-blue-400"/> <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Net Balance</span></div>
             <span className={`text-lg font-black ${stats.balance >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{stats.balance >= 0 ? '+' : ''}{mask(stats.balance)}</span>
           </div>
           <div className="grid grid-cols-2 gap-4 border-t border-slate-800 pt-4">
              <div>
                <p className="text-[9px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1"><TrendingUp size={10}/> Total Income</p>
                <p className="text-xl font-black text-emerald-400">{mask(stats.income)}</p>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-bold text-slate-500 uppercase mb-1 flex items-center justify-end gap-1"><TrendingDown size={10}/> Total Spend</p>
                <p className="text-xl font-black text-red-400">{mask(stats.expense)}</p>
              </div>
           </div>
        </MaterialCard>
      </section>

      <section className="space-y-4">
        <h3 className="font-black text-slate-800 dark:text-slate-200 text-[10px] uppercase tracking-[0.2em] px-1 text-red-500">Expense Breakdown</h3>
        <MaterialCard className="h-56">
          {debitChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={debitChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 'bold', fill: '#94a3b8' }} />
                <YAxis hide={privacyMode} axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 'bold', fill: '#94a3b8' }} />
                <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} formatter={(val: any) => [mask(val), 'Amount']} />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                  {debitChartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="h-full flex items-center justify-center text-slate-300 text-xs italic">No expenses recorded</div>}
        </MaterialCard>
      </section>

      <div className="p-6 bg-slate-100 dark:bg-slate-900 rounded-3xl text-center pb-12">
        <p className="text-[9px] font-bold text-slate-400 uppercase mb-2 tracking-widest">Trust Metrics</p>
        <p className="text-[10px] text-slate-500 leading-relaxed italic">All cash flow analysis is performed on-device. Excluded transactions are ignored in charts.</p>
      </div>
    </div>
  );
};

export default Analytics;
