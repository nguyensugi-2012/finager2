import React, { useState, useEffect } from 'react';
import { Transaction, Category, TransactionType, TransactionNature } from '../types';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { ArrowRightLeft, Undo2, Search, ChevronDown } from 'lucide-react';

interface Props {
  transactions: Transaction[];
  categories: Category[];
  onTransactionClick?: (t: Transaction) => void;
  onRepayLent?: (t: Transaction) => void;
  onDelete?: (id: string) => void;
}

const ITEMS_PER_PAGE = 20;

const TransactionList: React.FC<Props> = ({ transactions, categories, onTransactionClick, onRepayLent, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);

  const getCategory = (id: string) => categories.find(c => c.id === id);

  // Reset pagination when search term changes
  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE);
  }, [searchTerm]);

  // Filter transactions based on search term
  const filteredTransactions = transactions.filter(t => {
    const term = searchTerm.toLowerCase();
    const category = getCategory(t.categoryId);
    const categoryName = category?.name.toLowerCase() || '';
    const content = t.content.toLowerCase();
    const amount = t.amount.toString();
    const isTransfer = t.type === TransactionType.TRANSFER;
    
    return (
        content.includes(term) || 
        categoryName.includes(term) || 
        amount.includes(term) ||
        (isTransfer && 'chuyển khoản'.includes(term))
    );
  });

  // Apply pagination
  const visibleTransactions = filteredTransactions.slice(0, visibleCount);
  const hasMore = filteredTransactions.length > visibleCount;

  // Group by date
  const grouped = visibleTransactions.reduce((acc, t) => {
    const dateKey = t.date.split('T')[0];
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(t);
    return acc;
  }, {} as Record<string, Transaction[]>);

  const sortedDates = Object.keys(grouped).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  const handleLoadMore = () => {
    setVisibleCount(prev => prev + ITEMS_PER_PAGE);
  };

  return (
    <div className="space-y-6">
      {/* Search Bar (Dark Glass) */}
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="text-slate-500 group-focus-within:text-cyan-400 transition-colors" size={18} />
        </div>
        <input 
          type="text" 
          placeholder="Tìm kiếm giao dịch..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-white/10 bg-white/5 shadow-glass focus:ring-1 focus:ring-cyan-500/50 focus:border-cyan-500/50 outline-none transition-all text-sm text-white font-medium placeholder-slate-500 backdrop-blur-md"
        />
      </div>

      {sortedDates.length === 0 ? (
          <div className="text-center py-12">
              <div className="w-16 h-16 bg-white/5 border border-white/10 rounded-full flex items-center justify-center mx-auto mb-3 backdrop-blur-md">
                  <Search size={24} className="text-slate-500 opacity-50" />
              </div>
              <p className="text-slate-500 text-sm">{searchTerm ? 'Không tìm thấy kết quả.' : 'Chưa có giao dịch nào.'}</p>
          </div>
      ) : (
          <div className="space-y-6">
            {sortedDates.map(date => (
                <div key={date} className="relative">
                  {/* Sticky Date Header (Glass) */}
                  <div className="sticky top-0 z-10 bg-[#0f172a]/80 backdrop-blur-xl py-2 px-1 mb-2 flex items-center rounded-lg border-b border-white/5">
                    <span className="text-xs font-bold text-cyan-500 uppercase tracking-wider pl-1">
                      {format(new Date(date), 'EEEE, dd/MM', { locale: vi })}
                    </span>
                    <div className="h-px bg-white/10 flex-1 ml-3"></div>
                  </div>

                  <div className="space-y-3">
                    {grouped[date].map(t => {
                      const cat = getCategory(t.categoryId);
                      const isTransfer = t.type === TransactionType.TRANSFER;
                      const isLent = t.nature === TransactionNature.LENT;
                      
                      return (
                        <div 
                            key={t.id} 
                            className="bg-white/5 rounded-2xl p-4 shadow-sm border border-white/5 hover:bg-white/10 hover:border-white/20 hover:shadow-lg transition-all cursor-pointer group backdrop-blur-md"
                            onClick={() => onTransactionClick && onTransactionClick(t)}
                        >
                           <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3.5 overflow-hidden">
                                <div className={`w-11 h-11 rounded-2xl flex shrink-0 items-center justify-center text-xl shadow-inner ${
                                  t.type === TransactionType.INCOME ? 'bg-emerald-500/10 text-emerald-400' : 
                                  t.type === TransactionType.EXPENSE ? 'bg-rose-500/10 text-rose-400' : 'bg-blue-500/10 text-blue-400'
                                }`}>
                                  {isTransfer ? <ArrowRightLeft size={18} /> : (cat?.icon || '📄')}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-200 truncate text-[15px] mb-0.5">{t.content}</p>
                                  <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                                      <span>{format(new Date(t.date), 'HH:mm')}</span>
                                      <span className="w-1 h-1 rounded-full bg-slate-600"></span>
                                      <span className="truncate max-w-[100px]">{isTransfer ? 'Chuyển khoản' : (cat?.name || 'Khác')}</span>
                                      {t.nature !== TransactionNature.DEFAULT && (
                                          <span className={`px-1.5 py-px rounded-md text-[10px] border ${
                                              isLent ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' : 'bg-white/10 text-slate-400 border-white/10'
                                          }`}>
                                              {t.nature}
                                              {t.isRepaid && ' (Đã trả)'}
                                          </span>
                                      )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <div className="flex flex-col items-end gap-1">
                                    <div className={`font-bold text-[15px] shrink-0 drop-shadow-sm ${
                                        t.type === TransactionType.INCOME ? 'text-emerald-400' : 
                                        t.type === TransactionType.EXPENSE ? 'text-rose-400' : 'text-blue-400'
                                    }`}>
                                        {t.type === TransactionType.INCOME ? '+' : t.type === TransactionType.EXPENSE ? '-' : ''}
                                        {t.amount.toLocaleString()} ₫
                                    </div>

                                    {/* Repay Button for LENT items */}
                                    {isLent && !t.isRepaid && onRepayLent && (
                                        <button 
                                            onClick={(e) => {
                                                e.stopPropagation(); // Stop parent onClick
                                                onRepayLent(t);
                                            }}
                                            className="text-[10px] font-bold bg-emerald-600/80 text-white px-2 py-1 rounded-lg flex items-center gap-1 hover:bg-emerald-500 shadow-sm z-10 transition-colors border border-emerald-500/30"
                                        >
                                            <Undo2 size={10} />
                                            Đã thu
                                        </button>
                                    )}
                                </div>
                              </div>
                           </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              
              {hasMore && (
                  <button 
                    onClick={handleLoadMore}
                    className="w-full py-3.5 bg-white/5 border border-white/10 text-cyan-400 font-bold rounded-2xl shadow-sm hover:bg-white/10 transition-colors flex items-center justify-center gap-2 mt-6 text-sm backdrop-blur-md"
                  >
                      Xem thêm giao dịch <ChevronDown size={16} />
                  </button>
              )}
          </div>
      )}
    </div>
  );
};

export default TransactionList;