import React, { useState, useEffect } from 'react';
import { Home, PieChart, Wallet, User, Plus, Bot, Settings, BarChart3, Filter, BellRing, X, Check, Trash2, AlertTriangle, Info } from 'lucide-react';
import { 
    getAppData, addTransaction, updateTransaction, deleteTransaction,
    updateAccount, addAccount, deleteAccount, 
    addBudget, updateBudget, deleteBudget,
    addDebt, processDebtSettlement, deleteDebt,
    addCategory, updateCategory, deleteCategory, settleLentTransaction,
    addSavingGoal, updateSavingGoal, deleteSavingGoal,
    addInvestment, updateInvestment, deleteInvestment,
    updateUserProfile, resetAppToFactory,
    generateSystemNotifications, markNotificationAsRead, markAllNotificationsRead, clearAllNotifications
} from './services/storageService';
import { getFinancialAdvice } from './services/geminiService';
import { AppData, Transaction, Period, TransactionType, Account, Budget, DebtRecord, Category, SavingGoal, Investment, UserProfile, AppNotification } from './types';
import { generateId } from './constants';
import TransactionList from './components/TransactionList';
import AddTransactionModal from './components/AddTransactionModal';
import AccountModal from './components/AccountModal';
import BudgetModal from './components/BudgetModal';
import BudgetList from './components/BudgetList';
import DebtBook from './components/DebtBook';
import CategoryManager from './components/CategoryManager';
import SavingsManager from './components/SavingsManager';
import InvestmentManager from './components/InvestmentManager';
import UserProfileComponent from './components/UserProfile';
import LockScreen from './components/LockScreen';
import { 
    PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, 
    BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, CartesianGrid 
} from 'recharts';
import { isSameWeek, isSameMonth, isSameYear } from 'date-fns';

enum Page {
  OVERVIEW = 'OVERVIEW',
  MANAGEMENT = 'MANAGEMENT',
  BUDGETS = 'BUDGETS',
  PROFILE = 'PROFILE',
}

enum HistoryFilter {
    WEEK = 'WEEK',
    MONTH = 'MONTH',
    YEAR = 'YEAR',
    ALL = 'ALL'
}

function App() {
  const [activePage, setActivePage] = useState<Page>(Page.OVERVIEW);
  const [data, setData] = useState<AppData | null>(null);
  const [period, setPeriod] = useState<Period>(Period.MONTH);
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  
  // History Filter State
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>(HistoryFilter.MONTH);
  
  // Lock Screen State
  const [isLocked, setIsLocked] = useState(false);

  // Notification State
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  // Modal States
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  
  // Management Sub-features State
  const [viewingDebtBook, setViewingDebtBook] = useState(false);
  const [viewingCategoryManager, setViewingCategoryManager] = useState(false);
  const [viewingSavingsManager, setViewingSavingsManager] = useState(false);
  const [viewingInvestmentManager, setViewingInvestmentManager] = useState(false);

  // Initial Data Load
  useEffect(() => {
    // 1. Generate new notifications (checks budgets, debts, etc.)
    generateSystemNotifications();

    // 2. Load latest data
    const loadedData = getAppData();
    setData(loadedData);

    // 3. Check security settings
    if (loadedData.userProfile.security?.enabled) {
        setIsLocked(true);
    }
  }, []);

  // --- Transaction Handlers ---
  const handleSaveTransaction = (t: Transaction) => {
    let newData;
    if (editingTransaction) {
        newData = updateTransaction(t);
    } else {
        newData = addTransaction(t);
    }
    // Refresh notifications after transaction change (might affect budget)
    generateSystemNotifications();
    setData(getAppData()); // Reload to get new notifications
    setAiAdvice(null);
    setEditingTransaction(null);
  };

  const handleDeleteTransaction = (id: string) => {
      deleteTransaction(id);
      setData(getAppData());
      setEditingTransaction(null);
      setIsTransactionModalOpen(false);
  };

  const handleRepayLent = (t: Transaction) => {
      if(window.confirm(`Xác nhận đã thu lại tiền cho giao dịch: "${t.content}"? Số tiền sẽ được cộng lại vào tài khoản.`)) {
          const newData = settleLentTransaction(t.id);
          setData(newData);
      }
  };

  const openAddTransaction = () => {
      setEditingTransaction(null);
      setIsTransactionModalOpen(true);
  };

  const openEditTransaction = (t: Transaction) => {
      setEditingTransaction(t);
      setIsTransactionModalOpen(true);
  };

  // --- Account Handlers ---
  const handleSaveAccount = (acc: Account) => {
      let newData;
      if (editingAccount) {
          newData = updateAccount(acc);
      } else {
          newData = addAccount(acc);
      }
      setData(newData);
      setEditingAccount(null);
  };

  const handleDeleteAccount = (id: string) => {
      const newData = deleteAccount(id);
      setData(newData);
  };

  const openAddAccount = () => {
      setEditingAccount(null);
      setIsAccountModalOpen(true);
  };

  const openEditAccount = (acc: Account) => {
      setEditingAccount(acc);
      setIsAccountModalOpen(true);
  };
  
  // --- Category Handlers ---
  const handleAddCategory = (c: Category) => {
      const newData = addCategory(c);
      setData(newData);
  }
  const handleUpdateCategory = (c: Category) => {
      const newData = updateCategory(c);
      setData(newData);
  }
  const handleDeleteCategory = (id: string) => {
      if(window.confirm('Xóa danh mục này?')) {
        const newData = deleteCategory(id);
        setData(newData);
      }
  }

  // --- Budget Handlers ---
  const openAddBudget = () => {
      setEditingBudget(null);
      setIsBudgetModalOpen(true);
  }

  const openEditBudget = (b: Budget) => {
      setEditingBudget(b);
      setIsBudgetModalOpen(true);
  }

  const handleSaveBudget = (b: Budget) => {
      let newData;
      if (editingBudget) {
          newData = updateBudget(b);
      } else {
          newData = addBudget(b);
      }
      setData(newData);
      setEditingBudget(null);
  }

  const handleDeleteBudget = (id: string) => {
      const newData = deleteBudget(id);
      setData(newData);
  }

  // --- Debt Book Handlers ---
  const handleAddDebt = (debt: DebtRecord) => {
      const newData = addDebt(debt);
      setData(newData);
  };

  const handleSettleDebt = (debtId: string, accountId: string) => {
      const newData = processDebtSettlement(debtId, accountId);
      setData(newData);
  };

  const handleDeleteDebt = (id: string) => {
      const newData = deleteDebt(id);
      setData(newData);
  };

  // --- Savings Handlers ---
  const handleAddSaving = (g: SavingGoal) => {
      const newData = addSavingGoal(g);
      setData(newData);
  }
  const handleUpdateSaving = (g: SavingGoal) => {
      const newData = updateSavingGoal(g);
      setData(newData);
  }
  const handleDeleteSaving = (id: string) => {
      const newData = deleteSavingGoal(id);
      setData(newData);
  }

  // --- Investment Handlers ---
  const handleAddInvestment = (i: Investment) => {
      const newData = addInvestment(i);
      setData(newData);
  }
  const handleUpdateInvestment = (i: Investment) => {
      const newData = updateInvestment(i);
      setData(newData);
  }
  const handleDeleteInvestment = (id: string) => {
      const newData = deleteInvestment(id);
      setData(newData);
  }

  // --- User Profile Handlers ---
  const handleUpdateProfile = (p: UserProfile) => {
      const newData = updateUserProfile(p);
      setData(newData);
  }

  const handleResetApp = () => {
      const defaultData = resetAppToFactory();
      setData(defaultData);
      setIsLocked(false);
      alert("Ứng dụng đã được đặt lại về mặc định.");
  };

  // --- Notification Handlers ---
  const handleMarkRead = (id: string) => {
      const newData = markNotificationAsRead(id);
      setData(newData);
  };

  const handleMarkAllRead = () => {
      const newData = markAllNotificationsRead();
      setData(newData);
  };

  const handleClearNotifications = () => {
      const newData = clearAllNotifications();
      setData(newData);
  };

  const triggerAiAdvice = async () => {
    if (!data) return;
    setLoadingAi(true);
    const advice = await getFinancialAdvice(data.transactions, data.accounts, data.categories);
    setAiAdvice(advice);
    setLoadingAi(false);
  };

  const resetManagementViews = () => {
      setViewingDebtBook(false);
      setViewingCategoryManager(false);
      setViewingSavingsManager(false);
      setViewingInvestmentManager(false);
  };

  const getFilteredHistory = () => {
      if (!data) return [];
      const now = new Date();
      return data.transactions.filter(t => {
          const tDate = new Date(t.date);
          if (historyFilter === HistoryFilter.WEEK) return isSameWeek(tDate, now, { weekStartsOn: 1 });
          if (historyFilter === HistoryFilter.MONTH) return isSameMonth(tDate, now);
          if (historyFilter === HistoryFilter.YEAR) return isSameYear(tDate, now);
          return true;
      });
  };

  // UI Helpers
  const getGradient = (colorClass: string) => {
    // Glassy gradients for cards
    if (colorClass.includes('green')) return 'bg-gradient-to-br from-emerald-500/80 to-teal-800/80 border-emerald-400/30';
    if (colorClass.includes('blue')) return 'bg-gradient-to-br from-cyan-500/80 to-blue-800/80 border-cyan-400/30';
    if (colorClass.includes('purple')) return 'bg-gradient-to-br from-violet-500/80 to-purple-900/80 border-violet-400/30';
    if (colorClass.includes('red')) return 'bg-gradient-to-br from-rose-500/80 to-red-900/80 border-rose-400/30';
    return 'bg-gradient-to-br from-slate-500/80 to-gray-800/80 border-gray-400/30';
  };

  if (!data) return <div className="flex h-screen items-center justify-center text-cyan-400 bg-gray-900"><Bot className="animate-bounce mr-2"/> Đang khởi tạo...</div>;

  // LOCK SCREEN CHECK
  if (isLocked) {
      return (
          <LockScreen 
              correctPin={data.userProfile.security?.pin || ''} 
              onUnlock={() => setIsLocked(false)} 
          />
      );
  }

  const totalBalance = data.accounts.reduce((sum, acc) => sum + acc.balance, 0);

  // Filter Transactions for Overview
  const filteredTransactions = data.transactions.filter(t => {
    const d = new Date(t.date);
    const now = new Date();
    if (period === Period.DAY) return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    if (period === Period.MONTH) return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    if (period === Period.YEAR) return d.getFullYear() === now.getFullYear();
    return true;
  });

  const income = filteredTransactions.filter(t => t.type === TransactionType.INCOME).reduce((sum, t) => sum + t.amount, 0);
  const expense = filteredTransactions.filter(t => t.type === TransactionType.EXPENSE).reduce((sum, t) => sum + t.amount, 0);

  // Data for Pie Chart
  const pieChartData = [
    { name: 'Thu', value: income, color: '#06b6d4' }, // Cyan
    { name: 'Chi', value: expense, color: '#f43f5e' }, // Rose
  ];
  
  const finalPieChartData = (income === 0 && expense === 0) 
    ? [{ name: 'Trống', value: 1, color: 'rgba(255,255,255,0.1)' }] 
    : pieChartData;

  // Data for Bar Chart
  const expenseByCategory = filteredTransactions
    .filter(t => t.type === TransactionType.EXPENSE)
    .reduce((acc: Record<string, number>, t: Transaction) => {
        const cat = data.categories.find(c => c.id === t.categoryId);
        const name = cat ? cat.name : 'Khác';
        acc[name] = (acc[name] || 0) + t.amount;
        return acc;
    }, {} as Record<string, number>);

  const barChartData = Object.entries(expenseByCategory)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => (b.value as number) - (a.value as number))
    .slice(0, 5);

  const isViewingManagementHome = activePage === Page.MANAGEMENT && !viewingDebtBook && !viewingCategoryManager && !viewingSavingsManager && !viewingInvestmentManager;
  
  const unreadNotifications = data.notifications.filter(n => !n.isRead).length;

  return (
    <div className="min-h-screen flex justify-center font-sans text-slate-100">
      <div className="w-full max-w-md min-h-screen relative pb-28 sm:my-8 sm:min-h-[calc(100vh-4rem)] sm:h-[calc(100vh-4rem)] sm:overflow-hidden flex flex-col sm:rounded-[3rem] sm:border sm:border-white/10 sm:backdrop-blur-3xl sm:bg-black/20">
        
        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto custom-scroll scroll-smooth relative">
          
          {/* --- PAGE 1: OVERVIEW --- */}
          {activePage === Page.OVERVIEW && (
            <div className="p-6 space-y-8 animate-fade-in relative">
              {/* Header */}
              <div className="flex justify-between items-start pt-4 relative z-20">
                <div>
                   <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center text-sm border border-white/20 shadow-neon-blue">
                          {data.userProfile.avatar}
                      </div>
                      <span className="text-sm font-medium text-cyan-200">Hi, {data.userProfile.name}</span>
                   </div>
                   <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-white tracking-tight drop-shadow-sm">
                      {totalBalance.toLocaleString()} <span className="text-lg text-slate-400 font-medium">₫</span>
                   </h1>
                   <p className="text-xs text-slate-400 font-medium mt-1 uppercase tracking-widest">Tổng tài sản</p>
                </div>
                
                <div className="relative">
                    <button 
                        onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                        className={`p-3 border rounded-full transition-all relative backdrop-blur-md ${isNotificationOpen ? 'bg-cyan-500 text-white border-cyan-400 shadow-neon-blue' : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10'}`}
                    >
                        <BellRing size={20} />
                        {unreadNotifications > 0 && (
                            <span className="absolute top-2 right-2.5 w-2.5 h-2.5 bg-rose-500 rounded-full shadow-[0_0_8px_rgba(244,63,94,0.8)] border border-black animate-pulse"></span>
                        )}
                    </button>
                    
                    {/* Notification Dropdown Panel */}
                    {isNotificationOpen && (
                        <>
                            <div className="fixed inset-0 z-10" onClick={() => setIsNotificationOpen(false)}></div>
                            <div className="absolute top-14 right-0 w-80 max-w-[90vw] bg-[#0f172a]/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl z-20 overflow-hidden animate-slide-up origin-top-right">
                                <div className="p-3 border-b border-white/5 flex justify-between items-center bg-white/5">
                                    <h3 className="font-bold text-sm text-white pl-1">Thông báo ({unreadNotifications})</h3>
                                    <div className="flex gap-2">
                                        <button onClick={handleMarkAllRead} className="p-1.5 text-slate-400 hover:text-cyan-400 transition-colors bg-white/5 rounded-lg" title="Đánh dấu đã đọc">
                                            <Check size={14} />
                                        </button>
                                        <button onClick={handleClearNotifications} className="p-1.5 text-slate-400 hover:text-red-400 transition-colors bg-white/5 rounded-lg" title="Xóa tất cả">
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                                <div className="max-h-80 overflow-y-auto custom-scroll">
                                    {data.notifications.length === 0 ? (
                                        <div className="py-8 text-center text-slate-500 text-xs">
                                            Không có thông báo mới
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-white/5">
                                            {data.notifications.map(n => (
                                                <div 
                                                    key={n.id} 
                                                    onClick={() => handleMarkRead(n.id)}
                                                    className={`p-4 hover:bg-white/5 transition-colors cursor-pointer flex gap-3 ${n.isRead ? 'opacity-60' : 'bg-white/[0.02]'}`}
                                                >
                                                    <div className={`mt-1 shrink-0 ${n.type === 'ERROR' ? 'text-rose-500' : n.type === 'WARNING' ? 'text-orange-400' : n.type === 'SUCCESS' ? 'text-emerald-400' : 'text-blue-400'}`}>
                                                        {n.type === 'ERROR' || n.type === 'WARNING' ? <AlertTriangle size={16} /> : <Info size={16} />}
                                                    </div>
                                                    <div>
                                                        <p className={`text-sm font-bold mb-0.5 ${n.isRead ? 'text-slate-400' : 'text-slate-200'}`}>{n.title}</p>
                                                        <p className="text-xs text-slate-500 leading-relaxed">{n.message}</p>
                                                        <p className="text-[10px] text-slate-600 mt-2 font-medium">{new Date(n.date).toLocaleDateString('vi-VN')} • {new Date(n.date).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})}</p>
                                                    </div>
                                                    {!n.isRead && (
                                                        <div className="shrink-0 mt-2">
                                                            <div className="w-2 h-2 bg-cyan-500 rounded-full shadow-neon-blue"></div>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>
              </div>

              {/* Accounts Widget (Glass Cards) */}
              <div className="space-y-4">
                 <div className="flex justify-between items-center px-1">
                    <h3 className="font-bold text-slate-200 text-lg">Ví của tôi</h3>
                    <button onClick={openAddAccount} className="text-xs font-bold bg-cyan-500/20 text-cyan-300 px-3 py-1.5 rounded-full hover:bg-cyan-500/30 border border-cyan-500/30 transition-colors">
                        + Thêm ví
                    </button>
                 </div>
                 
                <div className="grid grid-cols-2 gap-4">
                  {data.accounts.map(acc => (
                    <div 
                        key={acc.id} 
                        onClick={() => openEditAccount(acc)}
                        className={`p-5 rounded-3xl text-white ${getGradient(acc.color)} border backdrop-blur-md relative group cursor-pointer hover:scale-[1.02] active:scale-95 transition-all duration-300 aspect-[1.5/1] flex flex-col justify-between overflow-hidden shadow-glass`}
                    >
                      {/* Fluid Background inside card */}
                      <div className="absolute -right-8 -top-8 w-24 h-24 bg-white/20 rounded-full blur-2xl"></div>
                      
                      <div className="flex justify-between items-start relative z-10">
                          <p className="text-[10px] font-bold uppercase tracking-wider bg-black/20 px-2 py-0.5 rounded-md backdrop-blur-md border border-white/10">{acc.type}</p>
                          <Settings size={14} className="opacity-0 group-hover:opacity-100 transition-opacity text-white/80" />
                      </div>
                      <div className="relative z-10">
                          <p className="font-bold text-lg truncate mb-0.5 text-white drop-shadow-md">{acc.name}</p>
                          <p className="font-medium text-sm opacity-90 truncate">{acc.balance.toLocaleString()} ₫</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* AI Insight Widget (Glass) */}
              <div className="glass-card p-5 rounded-3xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity text-cyan-400">
                    <Bot size={80} />
                </div>
                <div className="relative z-10">
                    <div className="flex justify-between items-center mb-3">
                        <div className="flex items-center gap-2">
                            <div className="p-1.5 bg-cyan-500/20 text-cyan-300 rounded-lg border border-cyan-500/30 shadow-neon-blue">
                                <Bot size={18} />
                            </div>
                            <h3 className="font-bold text-slate-200 text-sm">Gemini Advisor</h3>
                        </div>
                        {!aiAdvice && (
                            <button 
                                onClick={triggerAiAdvice} 
                                disabled={loadingAi}
                                className="text-[10px] bg-cyan-500 text-black px-3 py-1.5 rounded-full font-bold shadow-neon-blue hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50"
                            >
                                {loadingAi ? 'Thinking...' : 'Phân tích'}
                            </button>
                        )}
                    </div>
                    
                    {aiAdvice ? (
                        <p className="text-sm text-cyan-100/90 leading-relaxed italic animate-fade-in bg-cyan-900/20 p-3 rounded-xl border border-cyan-500/20">
                            "{aiAdvice}"
                        </p>
                    ) : (
                        !loadingAi && <p className="text-xs text-slate-400 pl-1">Nhấn nút để nhận lời khuyên tài chính thông minh.</p>
                    )}
                </div>
              </div>

              {/* Income/Expense Report */}
              <div>
                <div className="flex justify-between items-center mb-4 px-1">
                    <h3 className="font-bold text-slate-200 text-lg">Báo cáo</h3>
                    <div className="flex bg-white/5 border border-white/10 rounded-xl p-1 gap-1 backdrop-blur-md">
                        {[Period.DAY, Period.MONTH, Period.YEAR].map(p => (
                            <button
                                key={p}
                                onClick={() => setPeriod(p)}
                                className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-all ${period === p ? 'bg-white/20 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                            >
                                {p === Period.DAY ? 'Ngày' : p === Period.MONTH ? 'Tháng' : 'Năm'}
                            </button>
                        ))}
                    </div>
                </div>
                
                <div className="glass-panel p-5 rounded-3xl flex items-center justify-between gap-4">
                    <div className="h-32 w-32 relative shrink-0">
                         <ResponsiveContainer width="100%" height="100%">
                            <RechartsPie>
                                <Pie 
                                    data={finalPieChartData} 
                                    dataKey="value" 
                                    innerRadius={35} 
                                    outerRadius={50} 
                                    paddingAngle={5} 
                                    stroke="none"
                                >
                                    {finalPieChartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                            </RechartsPie>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex items-center justify-center text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                            {period === Period.MONTH ? 'T.Nay' : period === Period.YEAR ? 'Năm' : 'H.Nay'}
                        </div>
                    </div>
                    <div className="flex-1 space-y-4">
                        <div className="flex justify-between items-center">
                            <div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase mb-0.5">Thu nhập</p>
                                <p className="text-lg font-bold text-cyan-400">+{income.toLocaleString()}</p>
                            </div>
                            <div className="w-12 h-1 bg-white/10 rounded-full overflow-hidden">
                                <div className="h-full bg-cyan-500 w-full shadow-neon-blue"></div>
                            </div>
                        </div>
                        <div className="flex justify-between items-center">
                            <div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase mb-0.5">Chi tiêu</p>
                                <p className="text-lg font-bold text-rose-400">-{expense.toLocaleString()}</p>
                            </div>
                            <div className="w-12 h-1 bg-white/10 rounded-full overflow-hidden">
                                <div className="h-full bg-rose-500 w-full shadow-[0_0_10px_rgba(244,63,94,0.5)]"></div>
                            </div>
                        </div>
                    </div>
                </div>
              </div>

              {/* Expense Analysis Chart */}
              {barChartData.length > 0 && (
                  <div>
                      <h3 className="font-bold text-slate-200 text-lg mb-4 flex items-center gap-2 px-1">
                          <BarChart3 size={20} className="text-slate-400" /> Phân tích chi tiêu
                      </h3>
                      <div className="glass-panel p-5 rounded-3xl h-72">
                          <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={barChartData} layout="vertical" margin={{ top: 10, right: 30, left: 20, bottom: 5 }}>
                                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.05)" />
                                  <XAxis type="number" hide />
                                  <YAxis 
                                    dataKey="name" 
                                    type="category" 
                                    width={90} 
                                    tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 500 }} 
                                    axisLine={false}
                                    tickLine={false}
                                  />
                                  <RechartsTooltip 
                                    formatter={(value: number) => [`${value.toLocaleString()} ₫`, '']}
                                    cursor={{fill: 'rgba(255,255,255,0.05)'}}
                                    contentStyle={{ borderRadius: '16px', background: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                                    itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                                  />
                                  <Bar dataKey="value" fill="#f43f5e" radius={[0, 6, 6, 0]} barSize={24}>
                                    {barChartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={index === 0 ? '#f43f5e' : 'rgba(244, 63, 94, 0.6)'} />
                                    ))}
                                  </Bar>
                              </BarChart>
                          </ResponsiveContainer>
                      </div>
                  </div>
              )}

              {/* Recent Transactions */}
              <div className="pb-10">
                <h3 className="font-bold text-slate-200 text-lg mb-4 px-1">Giao dịch gần đây</h3>
                <TransactionList 
                    transactions={data.transactions.slice(0, 5)} 
                    categories={data.categories} 
                    onTransactionClick={openEditTransaction}
                    onRepayLent={handleRepayLent}
                    onDelete={handleDeleteTransaction}
                />
              </div>
            </div>
          )}

          {/* --- PAGE 2: MANAGEMENT --- */}
          {isViewingManagementHome && (
            <div className="p-6 space-y-8 animate-fade-in">
              <h1 className="text-3xl font-bold text-white pt-4">Quản lý</h1>
              
              <div className="grid grid-cols-2 gap-4">
                {[
                    { title: 'Danh mục', icon: '📂', color: 'from-orange-500/20 to-amber-600/20', border: 'border-orange-500/30', text: 'text-orange-400', onClick: () => setViewingCategoryManager(true) },
                    { title: 'Sổ nợ', icon: '📒', color: 'from-rose-500/20 to-red-600/20', border: 'border-rose-500/30', text: 'text-rose-400', onClick: () => setViewingDebtBook(true) },
                    { title: 'Đầu tư', icon: '📈', color: 'from-violet-500/20 to-purple-600/20', border: 'border-violet-500/30', text: 'text-violet-400', onClick: () => setViewingInvestmentManager(true) },
                    { title: 'Tiết kiệm', icon: '🐷', color: 'from-emerald-500/20 to-green-600/20', border: 'border-emerald-500/30', text: 'text-emerald-400', onClick: () => setViewingSavingsManager(true) }
                ].map((item, idx) => (
                    <button 
                        key={idx}
                        onClick={item.onClick}
                        className={`bg-gradient-to-br ${item.color} border ${item.border} backdrop-blur-md p-6 rounded-3xl flex flex-col items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all shadow-glass`}
                    >
                        <span className="text-4xl filter drop-shadow-md">{item.icon}</span>
                        <span className={`font-bold ${item.text}`}>{item.title}</span>
                    </button>
                ))}
              </div>

              <div className="pt-2">
                 <h3 className="font-bold text-slate-200 text-lg mb-4">Lịch sử giao dịch</h3>
                 
                 {/* Modern Filter Tabs */}
                 <div className="flex bg-white/5 border border-white/10 p-1 rounded-2xl mb-6 backdrop-blur-md">
                    {[
                        { id: HistoryFilter.WEEK, label: 'Tuần' },
                        { id: HistoryFilter.MONTH, label: 'Tháng' },
                        { id: HistoryFilter.YEAR, label: 'Năm' },
                        { id: HistoryFilter.ALL, label: 'Tất cả' },
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setHistoryFilter(tab.id)}
                            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
                                historyFilter === tab.id 
                                ? 'bg-white/20 text-white shadow-sm' 
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                 </div>

                 <TransactionList 
                    transactions={getFilteredHistory()} 
                    categories={data.categories}
                    onTransactionClick={openEditTransaction} 
                    onRepayLent={handleRepayLent}
                    onDelete={handleDeleteTransaction}
                 />
              </div>
            </div>
          )}

          {/* --- SUB-PAGES --- */}
          {activePage === Page.MANAGEMENT && viewingDebtBook && (
             <DebtBook 
                debts={data.debts}
                accounts={data.accounts}
                onBack={() => setViewingDebtBook(false)}
                onAddDebt={handleAddDebt}
                onSettleDebt={handleSettleDebt}
                onDelete={handleDeleteDebt}
             />
          )}

          {activePage === Page.MANAGEMENT && viewingCategoryManager && (
             <CategoryManager 
                categories={data.categories}
                onBack={() => setViewingCategoryManager(false)}
                onAdd={handleAddCategory}
                onUpdate={handleUpdateCategory}
                onDelete={handleDeleteCategory}
             />
          )}

          {activePage === Page.MANAGEMENT && viewingSavingsManager && (
              <SavingsManager 
                  goals={data.savingGoals}
                  onBack={() => setViewingSavingsManager(false)}
                  onAdd={handleAddSaving}
                  onUpdate={handleUpdateSaving}
                  onDelete={handleDeleteSaving}
              />
          )}

          {activePage === Page.MANAGEMENT && viewingInvestmentManager && (
              <InvestmentManager 
                  investments={data.investments}
                  onBack={() => setViewingInvestmentManager(false)}
                  onAdd={handleAddInvestment}
                  onUpdate={handleUpdateInvestment}
                  onDelete={handleDeleteInvestment}
              />
          )}

          {/* --- PAGE 3: BUDGETS --- */}
          {activePage === Page.BUDGETS && (
              <BudgetList 
                  budgets={data.budgets}
                  categories={data.categories}
                  transactions={data.transactions}
                  onAddBudget={openAddBudget}
                  onEditBudget={openEditBudget}
              />
          )}

          {/* --- PAGE 4: PROFILE --- */}
          {activePage === Page.PROFILE && (
              <UserProfileComponent 
                  profile={data.userProfile}
                  onUpdateProfile={handleUpdateProfile}
                  onReset={handleResetApp}
              />
          )}

        </main>

        {/* --- LIQUID FLOATING DOCK NAVIGATION --- */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 w-full max-w-[90%] sm:max-w-[380px]">
             <nav className="glass-dock rounded-3xl px-6 py-4 flex justify-between items-center relative">
               
               <button 
                  onClick={() => { setActivePage(Page.OVERVIEW); resetManagementViews(); }}
                  className={`flex flex-col items-center gap-1 transition-all duration-300 relative ${activePage === Page.OVERVIEW ? 'text-cyan-400 -translate-y-2' : 'text-slate-400 hover:text-slate-200'}`}
               >
                  <Home size={24} strokeWidth={activePage === Page.OVERVIEW ? 2.5 : 2} />
                  {activePage === Page.OVERVIEW && <span className="absolute -bottom-2 w-1 h-1 rounded-full bg-cyan-400 shadow-neon-blue"></span>}
               </button>

               <button 
                  onClick={() => { setActivePage(Page.MANAGEMENT); resetManagementViews(); }}
                  className={`flex flex-col items-center gap-1 transition-all duration-300 relative ${activePage === Page.MANAGEMENT ? 'text-cyan-400 -translate-y-2' : 'text-slate-400 hover:text-slate-200'}`}
               >
                  <PieChart size={24} strokeWidth={activePage === Page.MANAGEMENT ? 2.5 : 2} />
                  {activePage === Page.MANAGEMENT && <span className="absolute -bottom-2 w-1 h-1 rounded-full bg-cyan-400 shadow-neon-blue"></span>}
               </button>

               {/* Central Floating Action Button */}
               <div className="relative -top-10">
                   <button 
                      onClick={openAddTransaction}
                      className="w-16 h-16 bg-gradient-to-tr from-cyan-500 to-blue-600 rounded-full flex items-center justify-center text-white shadow-neon-blue hover:scale-110 active:scale-95 transition-all duration-300 border-4 border-[#0f172a]"
                   >
                       <Plus size={32} />
                   </button>
               </div>

               <button 
                  onClick={() => { setActivePage(Page.BUDGETS); resetManagementViews(); }}
                  className={`flex flex-col items-center gap-1 transition-all duration-300 relative ${activePage === Page.BUDGETS ? 'text-cyan-400 -translate-y-2' : 'text-slate-400 hover:text-slate-200'}`}
               >
                  <Wallet size={24} strokeWidth={activePage === Page.BUDGETS ? 2.5 : 2} />
                  {activePage === Page.BUDGETS && <span className="absolute -bottom-2 w-1 h-1 rounded-full bg-cyan-400 shadow-neon-blue"></span>}
               </button>

               <button 
                  onClick={() => { setActivePage(Page.PROFILE); resetManagementViews(); }}
                  className={`flex flex-col items-center gap-1 transition-all duration-300 relative ${activePage === Page.PROFILE ? 'text-cyan-400 -translate-y-2' : 'text-slate-400 hover:text-slate-200'}`}
               >
                  <User size={24} strokeWidth={activePage === Page.PROFILE ? 2.5 : 2} />
                  {activePage === Page.PROFILE && <span className="absolute -bottom-2 w-1 h-1 rounded-full bg-cyan-400 shadow-neon-blue"></span>}
               </button>
            </nav>
        </div>

        {/* Transaction Modal (Add & Edit) */}
        <AddTransactionModal 
            isOpen={isTransactionModalOpen} 
            onClose={() => setIsTransactionModalOpen(false)} 
            onSave={handleSaveTransaction}
            onDelete={editingTransaction ? handleDeleteTransaction : undefined}
            initialData={editingTransaction}
            accounts={data.accounts}
            categories={data.categories}
            savingGoals={data.savingGoals}
            historyTransactions={data.transactions}
        />

        {/* Account Modal (Add & Edit) */}
        <AccountModal
            isOpen={isAccountModalOpen}
            onClose={() => setIsAccountModalOpen(false)}
            onSave={handleSaveAccount}
            onDelete={editingAccount ? handleDeleteAccount : undefined}
            initialData={editingAccount}
        />

        {/* Budget Modal */}
        <BudgetModal
            isOpen={isBudgetModalOpen}
            onClose={() => setIsBudgetModalOpen(false)}
            onSave={handleSaveBudget}
            onDelete={editingBudget ? handleDeleteBudget : undefined}
            initialData={editingBudget}
            categories={data.categories}
        />

      </div>
    </div>
  );
}

export default App;