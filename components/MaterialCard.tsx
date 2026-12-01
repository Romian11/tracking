
import React from 'react';

interface MaterialCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const MaterialCard: React.FC<MaterialCardProps> = React.memo(({ children, className = '', onClick }) => {
  return (
    <div 
      onClick={onClick}
      className={`bg-white dark:bg-slate-900 rounded-3xl p-4 shadow-sm border border-slate-100 dark:border-slate-800 transition-all active:scale-[0.98] ${onClick ? 'cursor-pointer hover:shadow-md dark:hover:shadow-slate-900/50' : ''} ${className}`}
    >
      {children}
    </div>
  );
});
