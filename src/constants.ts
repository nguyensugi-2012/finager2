import { Account, Category, TransactionType, Budget, SavingGoal, Investment } from './types';

export const INITIAL_ACCOUNTS: Account[] = [
  { id: '1', name: 'Tiền mặt', type: 'CASH', balance: 1500000, color: 'bg-green-500' },
  { id: '2', name: 'Vietcombank', type: 'BANK', balance: 12500000, color: 'bg-blue-600' },
  { id: '3', name: 'Tiết kiệm', type: 'SAVINGS', balance: 50000000, color: 'bg-purple-500' },
];

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'c1', name: 'Ăn uống', icon: '🍔', type: TransactionType.EXPENSE },
  { id: 'c2', name: 'Di chuyển', icon: '🚗', type: TransactionType.EXPENSE },
  { id: 'c3', name: 'Mua sắm', icon: '🛍️', type: TransactionType.EXPENSE },
  { id: 'c4', name: 'Hóa đơn', icon: '🧾', type: TransactionType.EXPENSE },
  { id: 'c5', name: 'Lương', icon: '💰', type: TransactionType.INCOME },
  { id: 'c6', name: 'Thưởng', icon: '🎁', type: TransactionType.INCOME },
  { id: 'c7', name: 'Đầu tư', icon: '📈', type: TransactionType.INCOME },
];

export const INITIAL_BUDGETS: Budget[] = [
  { id: 'b1', categoryId: 'c1', amount: 1000000, period: 'WEEK' }, // 1M/week for Food
  { id: 'b2', categoryId: 'c2', amount: 300000, period: 'WEEK' },  // 300k/week for Transport
];

export const INITIAL_SAVING_GOALS: SavingGoal[] = [
  { id: 'sg1', name: 'Mua Macbook', targetAmount: 30000000, currentAmount: 5000000, icon: '💻', color: 'bg-gray-800' },
  { id: 'sg2', name: 'Du lịch hè', targetAmount: 10000000, currentAmount: 2000000, icon: '✈️', color: 'bg-blue-400' },
];

export const INITIAL_INVESTMENTS: Investment[] = [
  { id: 'inv1', name: 'Vàng SJC', type: 'GOLD', amountInvested: 15000000, currentValue: 17500000, note: 'Mua từ đầu năm' },
  { id: 'inv2', name: 'Vinamilk (VNM)', type: 'STOCK', amountInvested: 10000000, currentValue: 9500000, note: 'Đang lỗ nhẹ' },
];

// Helper to generate IDs
export const generateId = () => Math.random().toString(36).substr(2, 9);