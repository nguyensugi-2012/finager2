import React, {  } from 'react';
import { Budget, Category, Transaction, TransactionType } from '../types';
import { Edit2, TrendingUp, AlertTriangle, Info } from 'lucide-react';
import { isSameWeek, endOfWeek, differenceInCalendarDays } from 'date-fns';

interface Props {
  budgets: Budget[];
  categories: Category[];
  transactions: Transaction[];
  onAddBudget: () => void;
  onEditBudget: (b: Budget) => void;
}

const BudgetList: React.FC<Props> = ({ budgets, categories, transactions, onAddBudget, onEditBudget }) => {
  const currentDate = new Date();
  
  // Calculate days remaining in the current week (Assuming week starts on Monday)
  const endOfCurrentWeek = endOfWeek(currentDate, { weekStartsOn: 1 });
  const daysRemaining = differenceInCalendarDays(endOfCurrentWeek, currentDate);

  // Calculate Aggregates
  let totalBudgetAmount = 0;
  let totalSpentAmount = 0;

  const budgetItems = budgets.map(budget => {
    const category = categories.find(c => c.id === budget.categoryId);
    const subCategoryIds = categories.filter(c => c.parentId === budget.categoryId).map(c => c.id);

    const spent = transactions
      .filter(t => {
        const isMatchingCategory = t.categoryId === budget.categoryId || subCategoryIds.includes(t.categoryId);
        const tDate = new Date(t.date);
        
        // Filter by Week if budget period is WEEK (currently default)
        const isWithinPeriod = budget.period === 'WEEK' 
             ? isSameWeek(tDate, currentDate, { weekStartsOn: 1 })
             : (tDate.getMonth() === currentDate.getMonth() && tDate.getFullYear() === currentDate.getFullYear());

        const isExpense = t.type === TransactionType.EXPENSE;
        return isMatchingCategory && isWithinPeriod && isExpense;
      })
      .reduce((sum, t) => sum + t.amount, 0);
    
    totalBudgetAmount += budget.amount;
    totalSpentAmount += spent;

    const percentage = Math.min((spent / budget.amount) * 100, 100);
    const isOver = spent > budget.amount;
    const threshold = budget.alertThreshold || 80;
    const isNearLimit = percentage >= threshold && !isOver;

    return { budget, category, spent, percentage, isOver, isNearLimit, threshold };
  });

  const totalRemaining = totalBudgetAmount - totalSpentAmount;
  const safeDailySpend = daysRemaining > 0 ? Math.max(0, totalRemaining / (daysRemaining + 1)) : totalRemaining; // +1 to include today
  const totalPercentage = totalBudgetAmount > 0 ? (totalSpentAmount / totalBudgetAmount) * 100 : 0;

  return (
    <div className="p-6 space-y-6 animate-fade-in pb-32">
       {/* Header */}
       <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-white pt-4">Ngân sách tuần</h1>
            <button 
                onClick={onAddBudget} 
                className="bg-cyan-600 text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-neon-blue hover:bg-cyan-500 transition-all hover:scale-105 border border-white/10"
            >
                + Tạo mới
            </button>
        </div>

        {/* Dashboard Card (Glass) */}
        <div className="bg-gradient-to-br from-gray-900 to-black/80 rounded-3xl p-6 text-white shadow-glass border border-white/10 relative overflow-hidden backdrop-blur-xl">
            <div className="absolute top-0 right-0 p-4 opacity-10 text-cyan-500">
                <TrendingUp size={120} />
            </div>
            
            <div className="relative z-10">
                <div className="flex justify-between items-start mb-6">
                    <div>
                        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Thực chi tuần này</p>
                        <p className="text-3xl font-bold">{totalSpentAmount.toLocaleString()} ₫</p>
                    </div>
                    <div className="text-right">
                        <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Tổng hạn mức</p>
                        <p className="text-lg font-medium text-slate-300">{totalBudgetAmount.toLocaleString()} ₫</p>
                    </div>
                </div>

                <div className="w-full bg-white/10 rounded-full h-3 mb-3 p-0.5 border border-white/5">
                    <div 
                        className={`h-2 rounded-full transition-all duration-1000 shadow-[0_0_15px_rgba(255,255,255,0.5)] ${totalPercentage > 100 ? 'bg-rose-500 shadow-neon-red' : 'bg-cyan-500 shadow-neon-blue'}`} 
                        style={{ width: `${Math.min(totalPercentage, 100)}%` }}
                    />
                </div>
                <div className="flex justify-between text-xs font-medium text-slate-400">
                    <span>{totalPercentage.toFixed(1)}%</span>
                    <span>Dư: {(totalBudgetAmount - totalSpentAmount).toLocaleString()} ₫</span>
                </div>
            </div>
        </div>

        {/* Insight */}
        {totalBudgetAmount > 0 && totalRemaining > 0 && (
            <div className="bg-blue-900/20 border border-blue-500/30 p-5 rounded-3xl flex items-start gap-3 backdrop-blur-sm">
                <div className="p-1.5 bg-blue-500/20 text-blue-300 rounded-lg shrink-0 border border-blue-500/30">
                    <Info size={16} />
                </div>
                <div>
                    <h4 className="font-bold text-blue-200 text-sm mb-1">Kế hoạch chi tiêu tuần</h4>
                    <p className="text-sm text-blue-100/70 leading-relaxed">
                        Còn <span className="font-bold text-white">{daysRemaining} ngày</span> trong tuần này. 
                        Bạn nên chi tối đa <span className="font-bold bg-white/10 px-1.5 py-0.5 rounded text-blue-200 border border-white/10 mx-1">{safeDailySpend.toLocaleString()} ₫</span> mỗi ngày để đạt mục tiêu.
                    </p>
                </div>
            </div>
        )}

        {/* List */}
        <div className="space-y-4">
            {budgetItems.length === 0 && (
                <div className="text-center py-12">
                     <p className="text-slate-500 text-sm mb-3">Chưa có ngân sách tuần nào.</p>
                     <button onClick={onAddBudget} className="text-cyan-400 font-bold text-sm hover:underline">Thiết lập ngay</button>
                </div>
            )}

            {budgetItems.map(({ budget, category, spent, percentage, isOver, isNearLimit, threshold }) => (
                <div 
                    key={budget.id} 
                    className={`bg-white/5 p-5 rounded-3xl shadow-sm border backdrop-blur-md transition-all ${
                        isOver ? 'border-rose-500/50 bg-rose-500/5' : 
                        isNearLimit ? 'border-orange-500/50 bg-orange-500/5' : 
                        'border-white/10 hover:border-white/20'
                    }`}
                >
                    <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3.5">
                            <div className="w-11 h-11 bg-white/5 rounded-2xl flex items-center justify-center text-xl shadow-inner border border-white/5">
                                {category?.icon || '💰'}
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-200 text-sm">{category?.name || 'Không xác định'}</h4>
                                <div className="flex items-center gap-2 mt-0.5">
                                    {isOver && <span className="text-[9px] font-bold text-white bg-rose-500 px-1.5 py-0.5 rounded-md shadow-neon-red">QUÁ HẠN MỨC</span>}
                                    {isNearLimit && <span className="text-[9px] font-bold text-white bg-orange-500 px-1.5 py-0.5 rounded-md shadow-sm flex items-center gap-1"><AlertTriangle size={8}/> CẢNH BÁO</span>}
                                    {!isOver && !isNearLimit && <span className="text-[10px] text-emerald-400 font-medium">Đang kiểm soát tốt</span>}
                                </div>
                            </div>
                        </div>
                        <button onClick={() => onEditBudget(budget)} className="p-2 text-slate-500 hover:text-white hover:bg-white/10 rounded-xl transition-colors">
                            <Edit2 size={16} />
                        </button>
                    </div>

                    <div className="h-4 bg-black/20 rounded-full overflow-hidden mb-3 relative p-0.5 border border-white/5">
                         <div 
                            className="absolute top-0 bottom-0 w-0.5 bg-white/50 z-10 opacity-50" 
                            style={{ left: `${threshold}%` }} 
                         />
                        <div 
                            className={`h-full rounded-full transition-all duration-700 ease-out shadow-sm ${
                                isOver ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]' : 
                                isNearLimit ? 'bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]' : 
                                'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                            }`} 
                            style={{ width: `${percentage}%` }}
                        />
                    </div>
                    
                    <div className="flex justify-between items-end">
                        <div>
                            <p className={`text-lg font-bold ${isOver ? 'text-rose-400' : 'text-slate-100'}`}>
                                {spent.toLocaleString()} ₫
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs text-slate-500 font-medium mb-0.5">Hạn mức</p>
                            <p className="text-sm font-bold text-slate-300">{budget.amount.toLocaleString()} ₫</p>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    </div>
  );
};

export default BudgetList;