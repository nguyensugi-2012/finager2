import { AppData, Transaction, Account, Budget, Category, DebtRecord, TransactionType, TransactionNature, SavingGoal, Investment, UserProfile, AppNotification } from '../types';
import { INITIAL_ACCOUNTS, INITIAL_CATEGORIES, INITIAL_BUDGETS, INITIAL_SAVING_GOALS, INITIAL_INVESTMENTS, generateId } from '../constants';
import { isSameMonth, isSameWeek } from 'date-fns';

const STORAGE_KEY = 'smartwallet_data_v3';

const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Người dùng',
  email: 'user@finager.app',
  avatar: '😎',
  currency: 'VND',
  security: {
      enabled: false,
      pin: ''
  }
};

export const getAppData = (): AppData => {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    const parsed = JSON.parse(data);
    if (!parsed.debts) parsed.debts = [];
    if (!parsed.savingGoals) parsed.savingGoals = INITIAL_SAVING_GOALS;
    if (!parsed.investments) parsed.investments = INITIAL_INVESTMENTS;
    if (!parsed.notifications) parsed.notifications = [];
    
    // Migration: Ensure userProfile exists and has security
    if (!parsed.userProfile) {
        parsed.userProfile = DEFAULT_USER_PROFILE;
    } else if (!parsed.userProfile.security) {
        parsed.userProfile.security = { enabled: false, pin: '' };
    }

    // Ensure categories exist (migration safety)
    if (!parsed.categories || parsed.categories.length === 0) parsed.categories = INITIAL_CATEGORIES;
    return parsed;
  }
  const defaultData: AppData = {
    userProfile: DEFAULT_USER_PROFILE,
    accounts: INITIAL_ACCOUNTS,
    categories: INITIAL_CATEGORIES,
    budgets: INITIAL_BUDGETS,
    transactions: [],
    debts: [],
    savingGoals: INITIAL_SAVING_GOALS,
    investments: INITIAL_INVESTMENTS,
    notifications: []
  };
  saveAppData(defaultData);
  return defaultData;
};

export const saveAppData = (data: AppData) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

// --- Notifications System ---

export const markNotificationAsRead = (id: string) => {
    const data = getAppData();
    const notif = data.notifications.find(n => n.id === id);
    if (notif) {
        notif.isRead = true;
        saveAppData(data);
    }
    return data;
};

export const markAllNotificationsRead = () => {
    const data = getAppData();
    data.notifications.forEach(n => n.isRead = true);
    saveAppData(data);
    return data;
};

export const clearAllNotifications = () => {
    const data = getAppData();
    data.notifications = [];
    saveAppData(data);
    return data;
};

// The brain of the notification system
export const generateSystemNotifications = (): AppData => {
    const data = getAppData();
    const now = new Date();
    const newNotifications: AppNotification[] = [];

    // Helper to check if a similar notification exists today to prevent spam
    const hasSimilarNotificationToday = (title: string) => {
        return data.notifications.some(n => 
            n.title === title && 
            new Date(n.date).getDate() === now.getDate() &&
            new Date(n.date).getMonth() === now.getMonth()
        );
    };

    // 1. Check Budgets
    data.budgets.forEach(budget => {
        const catName = data.categories.find(c => c.id === budget.categoryId)?.name || 'Danh mục';
        const subCategoryIds = data.categories.filter(c => c.parentId === budget.categoryId).map(c => c.id);

        // Budget Logic Update: Support Weekly calculation
        const spent = data.transactions
            .filter(t => {
                const isMatchingCategory = t.categoryId === budget.categoryId || subCategoryIds.includes(t.categoryId);
                const tDate = new Date(t.date);
                
                let isWithinPeriod = false;
                if (budget.period === 'WEEK') {
                    isWithinPeriod = isSameWeek(tDate, now, { weekStartsOn: 1 }); // Start on Monday
                } else {
                    isWithinPeriod = isSameMonth(tDate, now);
                }

                const isExpense = t.type === TransactionType.EXPENSE;
                return isMatchingCategory && isWithinPeriod && isExpense;
            })
            .reduce((sum, t) => sum + t.amount, 0);
        
        const percentage = (spent / budget.amount) * 100;
        const threshold = budget.alertThreshold || 80;
        const periodText = budget.period === 'WEEK' ? 'tuần này' : 'tháng này';

        // Danger Zone (> 100%)
        if (percentage >= 100) {
            const title = `Vượt ngân sách: ${catName}`;
            if (!hasSimilarNotificationToday(title)) {
                newNotifications.push({
                    id: generateId(),
                    type: 'ERROR',
                    title: title,
                    message: `Bạn đã chi vượt quá 100% ngân sách ${periodText} (${percentage.toFixed(0)}%). Hãy điều chỉnh chi tiêu!`,
                    date: now.toISOString(),
                    isRead: false
                });
            }
        } 
        // Warning Zone (> Threshold)
        else if (percentage >= threshold) {
             const title = `Cảnh báo ngân sách: ${catName}`;
             if (!hasSimilarNotificationToday(title)) {
                newNotifications.push({
                    id: generateId(),
                    type: 'WARNING',
                    title: title,
                    message: `Bạn đã dùng ${percentage.toFixed(0)}% ngân sách ${periodText} (Ngưỡng: ${threshold}%). Còn lại: ${(budget.amount - spent).toLocaleString()}đ.`,
                    date: now.toISOString(),
                    isRead: false
                });
             }
        }
    });

    // 2. Check Backup (If not backed up in 7 days)
    const lastBackup = data.userProfile.lastBackupDate ? new Date(data.userProfile.lastBackupDate) : null;
    if (!lastBackup || (now.getTime() - lastBackup.getTime() > 7 * 24 * 60 * 60 * 1000)) {
        const title = "Nhắc nhở sao lưu";
        // Check if we already notified about backup in the last 24h
        if (!hasSimilarNotificationToday(title)) {
            newNotifications.push({
                id: generateId(),
                type: 'INFO',
                title: title,
                message: "Đã lâu bạn chưa sao lưu dữ liệu. Hãy vào Tài khoản > Dữ liệu để tải file backup tránh mất mát.",
                date: now.toISOString(),
                isRead: false
            });
        }
    }

    // 3. Check Debts (Due Date)
    data.debts.forEach(debt => {
        if (!debt.isPaid && debt.dueDate) {
            const dueDate = new Date(debt.dueDate);
            const diffDays = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 3600 * 24));
            
            // Due within 3 days
            if (diffDays >= 0 && diffDays <= 3) {
                 const title = `Sắp đến hạn ${debt.type === 'BORROWED' ? 'trả nợ' : 'thu nợ'}`;
                 const uniqueTitle = `${title}: ${debt.personName}`;
                 if (!hasSimilarNotificationToday(uniqueTitle)) {
                    newNotifications.push({
                        id: generateId(),
                        type: 'WARNING',
                        title: uniqueTitle,
                        message: `Khoản ${debt.type === 'BORROWED' ? 'nợ' : 'cho vay'} ${debt.amount.toLocaleString()}đ với ${debt.personName} hết hạn trong ${diffDays === 0 ? 'hôm nay' : diffDays + ' ngày nữa'}.`,
                        date: now.toISOString(),
                        isRead: false
                    });
                 }
            }
            // Overdue
            else if (diffDays < 0) {
                 const title = `QUÁ HẠN ${debt.type === 'BORROWED' ? 'TRẢ NỢ' : 'THU NỢ'}`;
                 const uniqueTitle = `${title}: ${debt.personName}`;
                 if (!hasSimilarNotificationToday(uniqueTitle)) {
                    newNotifications.push({
                        id: generateId(),
                        type: 'ERROR',
                        title: uniqueTitle,
                        message: `Khoản ${debt.amount.toLocaleString()}đ với ${debt.personName} đã quá hạn ${Math.abs(diffDays)} ngày.`,
                        date: now.toISOString(),
                        isRead: false
                    });
                 }
            }
        }
    });

    if (newNotifications.length > 0) {
        data.notifications = [...newNotifications, ...data.notifications];
        // Keep only last 50 notifications
        if (data.notifications.length > 50) {
            data.notifications = data.notifications.slice(0, 50);
        }
        saveAppData(data);
    }

    return data;
};

// --- User Profile ---
export const updateUserProfile = (profile: UserProfile) => {
    const data = getAppData();
    data.userProfile = profile;
    saveAppData(data);
    return data;
};

// --- Data Management (Export/Import/Reset) ---

export const exportDataToJson = () => {
    const data = getAppData();
    // Update backup date
    data.userProfile.lastBackupDate = new Date().toISOString();
    saveAppData(data);

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `finager_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    
    // Return data to update state if needed (mainly for the lastBackupDate)
    return data; 
};

export const exportDataToCSV = () => {
    const data = getAppData();
    const transactions = data.transactions;
    const categories = data.categories;
    const accounts = data.accounts;

    // CSV Header
    const headers = ["ID", "Ngày", "Nội dung", "Số tiền", "Loại", "Danh mục", "Tài khoản", "Ghi chú"];
    
    // Map transactions to rows
    const rows = transactions.map(t => {
        const catName = categories.find(c => c.id === t.categoryId)?.name || 'Khác';
        const accName = accounts.find(a => a.id === t.accountId)?.name || 'Unknown';
        const dateStr = new Date(t.date).toLocaleDateString('vi-VN');
        
        return [
            t.id,
            dateStr,
            `"${t.content.replace(/"/g, '""')}"`, // Escape quotes
            t.amount,
            t.type,
            `"${catName}"`,
            `"${accName}"`,
            `"${(t.note || '').replace(/"/g, '""')}"`
        ].join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n"); // Add BOM for Excel UTF-8
    const encodedUri = encodeURI("data:text/csv;charset=utf-8," + csvContent);
    
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `finager_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
};

export const importDataFromJson = (jsonString: string): boolean => {
    try {
        const parsed = JSON.parse(jsonString);
        // Basic validation check
        if (parsed.accounts && parsed.transactions && parsed.categories) {
            saveAppData(parsed);
            return true;
        }
        return false;
    } catch (e) {
        console.error("Invalid JSON", e);
        return false;
    }
};

export const resetAppToFactory = (): AppData => {
    try {
        localStorage.removeItem(STORAGE_KEY);
        // Return fresh default data immediately so UI can update without reload
        return getAppData();
    } catch (error) {
        console.error("Failed to reset app data:", error);
        return getAppData();
    }
};

// Helper to apply transaction effect to balances
const applyTransactionToBalances = (accounts: Account[], t: Transaction, reverse: boolean = false) => {
  const modifier = reverse ? -1 : 1;
  
  const fromAcc = accounts.find(a => a.id === t.accountId);
  const toAcc = t.toAccountId ? accounts.find(a => a.id === t.toAccountId) : null;

  if (t.type === TransactionType.INCOME) {
    if (fromAcc) fromAcc.balance += (t.amount * modifier);
  } else if (t.type === TransactionType.EXPENSE) {
    if (fromAcc) fromAcc.balance -= (t.amount * modifier);
  } else if (t.type === TransactionType.TRANSFER) {
    if (fromAcc) fromAcc.balance -= (t.amount * modifier);
    if (toAcc) toAcc.balance += (t.amount * modifier);
  }
};

export const addTransaction = (transaction: Transaction) => {
  const data = getAppData();
  data.transactions.unshift(transaction);
  applyTransactionToBalances(data.accounts, transaction, false);

  // --- Sync with Debt Book ---
  if (transaction.nature === TransactionNature.LENT || transaction.nature === TransactionNature.BORROWED) {
    const debtType = transaction.nature === TransactionNature.LENT ? 'LENT' : 'BORROWED';
    const personName = transaction.content; 

    const newDebt: DebtRecord = {
      id: generateId(),
      personName: personName,
      amount: transaction.amount,
      type: debtType,
      isPaid: false,
      note: `Tự động tạo từ giao dịch: ${transaction.note || ''}`,
      createdAt: new Date().toISOString(),
      transactionId: transaction.id
    };
    data.debts.unshift(newDebt);
  }

  saveAppData(data);
  return data;
};

export const updateTransaction = (updatedT: Transaction) => {
  const data = getAppData();
  const index = data.transactions.findIndex(t => t.id === updatedT.id);
  
  if (index > -1) {
    const oldT = data.transactions[index];
    applyTransactionToBalances(data.accounts, oldT, true);
    applyTransactionToBalances(data.accounts, updatedT, false);
    
    // --- SYNC DEBT LOGIC START ---
    const linkedDebtIndex = data.debts.findIndex(d => d.transactionId === updatedT.id);
    const isDebtNature = updatedT.nature === TransactionNature.LENT || updatedT.nature === TransactionNature.BORROWED;

    if (linkedDebtIndex > -1) {
        // Linked debt exists
        if (!isDebtNature) {
            // Nature changed to something else (e.g. Default), remove the debt record
            data.debts.splice(linkedDebtIndex, 1);
        } else {
            // Update existing debt record
            const debtType = updatedT.nature === TransactionNature.LENT ? 'LENT' : 'BORROWED';
            data.debts[linkedDebtIndex].amount = updatedT.amount;
            data.debts[linkedDebtIndex].personName = updatedT.content;
            data.debts[linkedDebtIndex].type = debtType;
            data.debts[linkedDebtIndex].note = `Tự động cập nhật từ giao dịch: ${updatedT.note || ''}`;
        }
    } else {
        // No existing linked debt, but logic requires one now?
        if (isDebtNature) {
             const debtType = updatedT.nature === TransactionNature.LENT ? 'LENT' : 'BORROWED';
             const newDebt: DebtRecord = {
                id: generateId(),
                personName: updatedT.content,
                amount: updatedT.amount,
                type: debtType,
                isPaid: updatedT.isRepaid || false,
                note: `Tự động tạo từ việc chỉnh sửa giao dịch: ${updatedT.note || ''}`,
                createdAt: new Date().toISOString(),
                transactionId: updatedT.id
             };
             data.debts.unshift(newDebt);
        }
    }
    // --- SYNC DEBT LOGIC END ---

    data.transactions[index] = updatedT;
    saveAppData(data);
  }
  return data;
};

export const deleteTransaction = (id: string) => {
  const data = getAppData();
  const index = data.transactions.findIndex(t => t.id === id);
  
  if (index > -1) {
    const t = data.transactions[index];
    applyTransactionToBalances(data.accounts, t, true);
    
    // Remove linked debt
    data.debts = data.debts.filter(d => d.transactionId !== id);

    data.transactions.splice(index, 1);
    saveAppData(data);
  }
  return data;
};

// --- Sync Logic: Transaction List "Repay" Button ---
export const settleLentTransaction = (originalTransactionId: string) => {
  const data = getAppData();
  const originalTxIndex = data.transactions.findIndex(t => t.id === originalTransactionId);

  if (originalTxIndex > -1) {
    const originalTx = data.transactions[originalTxIndex];
    
    if (originalTx.isRepaid || originalTx.nature !== TransactionNature.LENT) return data;

    // 1. Mark original as repaid
    originalTx.isRepaid = true;
    data.transactions[originalTxIndex] = originalTx;

    // 2. Create Income Transaction
    const repaymentTx: Transaction = {
      id: generateId(),
      content: `Hoàn tiền: ${originalTx.content}`,
      amount: originalTx.amount,
      type: TransactionType.INCOME,
      nature: TransactionNature.DEFAULT,
      categoryId: originalTx.categoryId, 
      date: new Date().toISOString(),
      note: `Hoàn lại khoản đã cho mượn vào ngày ${new Date(originalTx.date).toLocaleDateString('vi-VN')}`,
      accountId: originalTx.accountId, 
      relatedTransactionId: originalTx.id
    };

    data.transactions.unshift(repaymentTx);
    applyTransactionToBalances(data.accounts, repaymentTx, false);

    // 3. Sync Debt Record
    const linkedDebtIndex = data.debts.findIndex(d => d.transactionId === originalTransactionId);
    if (linkedDebtIndex > -1) {
        data.debts[linkedDebtIndex].isPaid = true;
    }

    saveAppData(data);
  }
  return data;
};

// --- Sync Logic: Debt Book "Mark Paid" ---
export const processDebtSettlement = (debtId: string, accountId: string) => {
    const data = getAppData();
    const debtIndex = data.debts.findIndex(d => d.id === debtId);

    if (debtIndex > -1) {
        const debt = data.debts[debtIndex];
        
        if (debt.isPaid) return data; // Already paid

        // 1. Mark debt as paid
        debt.isPaid = true;
        data.debts[debtIndex] = debt;

        // 2. Update linked transaction if exists
        if (debt.transactionId) {
            const txIndex = data.transactions.findIndex(t => t.id === debt.transactionId);
            if (txIndex > -1) {
                data.transactions[txIndex].isRepaid = true;
            }
        }

        // 3. Create the Settlement Transaction (Money Flow)
        const type = debt.type === 'BORROWED' ? TransactionType.EXPENSE : TransactionType.INCOME;
        const contentPrefix = debt.type === 'BORROWED' ? 'Trả nợ' : 'Thu nợ';

        const settlementTx: Transaction = {
            id: generateId(),
            content: `${contentPrefix}: ${debt.personName}`,
            amount: debt.amount,
            type: type,
            nature: TransactionNature.DEFAULT,
            categoryId: 'debt-settlement', 
            date: new Date().toISOString(),
            note: `Xác nhận đã trả/thu từ Sổ nợ. Ghi chú gốc: ${debt.note || ''}`,
            accountId: accountId
        };

        const defaultCat = data.categories.find(c => c.type === type);
        if (defaultCat) settlementTx.categoryId = defaultCat.id;

        data.transactions.unshift(settlementTx);
        applyTransactionToBalances(data.accounts, settlementTx, false);

        saveAppData(data);
    }
    return data;
};

export const updateAccount = (updatedAccount: Account) => {
  const data = getAppData();
  const index = data.accounts.findIndex(a => a.id === updatedAccount.id);
  if (index > -1) {
    data.accounts[index] = updatedAccount;
    saveAppData(data);
  }
  return data;
};

export const deleteAccount = (id: string) => {
    const data = getAppData();
    data.accounts = data.accounts.filter(a => a.id !== id);
    saveAppData(data);
    return data;
}

export const addAccount = (newAccount: Account) => {
    const data = getAppData();
    data.accounts.push(newAccount);
    saveAppData(data);
    return data;
};

// --- Budget Management ---
export const addBudget = (newBudget: Budget) => {
    const data = getAppData();
    data.budgets.push(newBudget);
    saveAppData(data);
    return data;
}

export const updateBudget = (updatedBudget: Budget) => {
    const data = getAppData();
    const index = data.budgets.findIndex(b => b.id === updatedBudget.id);
    if (index > -1) {
        data.budgets[index] = updatedBudget;
        saveAppData(data);
    }
    return data;
}

export const deleteBudget = (id: string) => {
    const data = getAppData();
    data.budgets = data.budgets.filter(b => b.id !== id);
    saveAppData(data);
    return data;
}

// --- Category Management ---
export const addCategory = (cat: Category) => {
  const data = getAppData();
  data.categories.push(cat);
  saveAppData(data);
  return data;
}

export const updateCategory = (cat: Category) => {
  const data = getAppData();
  const index = data.categories.findIndex(c => c.id === cat.id);
  if (index > -1) {
    data.categories[index] = cat;
    saveAppData(data);
  }
  return data;
}

export const deleteCategory = (id: string) => {
  const data = getAppData();
  data.categories = data.categories.filter(c => c.id !== id && c.parentId !== id);
  saveAppData(data);
  return data;
}

// --- Debt Book ---
export const addDebt = (newDebt: DebtRecord) => {
    const data = getAppData();
    data.debts.unshift(newDebt);
    saveAppData(data);
    return data;
}

export const deleteDebt = (id: string) => {
    const data = getAppData();
    data.debts = data.debts.filter(d => d.id !== id);
    saveAppData(data);
    return data;
}

// --- Savings / Goals ---
export const addSavingGoal = (goal: SavingGoal) => {
    const data = getAppData();
    data.savingGoals.push(goal);
    saveAppData(data);
    return data;
}

export const updateSavingGoal = (goal: SavingGoal) => {
    const data = getAppData();
    const index = data.savingGoals.findIndex(g => g.id === goal.id);
    if (index > -1) {
        data.savingGoals[index] = goal;
        saveAppData(data);
    }
    return data;
}

export const deleteSavingGoal = (id: string) => {
    const data = getAppData();
    data.savingGoals = data.savingGoals.filter(g => g.id !== id);
    saveAppData(data);
    return data;
}

// --- Investment ---
export const addInvestment = (inv: Investment) => {
    const data = getAppData();
    data.investments.push(inv);
    saveAppData(data);
    return data;
}

export const updateInvestment = (inv: Investment) => {
    const data = getAppData();
    const index = data.investments.findIndex(i => i.id === inv.id);
    if (index > -1) {
        data.investments[index] = inv;
        saveAppData(data);
    }
    return data;
}

export const deleteInvestment = (id: string) => {
    const data = getAppData();
    data.investments = data.investments.filter(i => i.id !== id);
    saveAppData(data);
    return data;
}