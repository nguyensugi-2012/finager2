
export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
  TRANSFER = 'TRANSFER',
}

export enum Period {
  DAY = 'DAY',
  MONTH = 'MONTH',
  YEAR = 'YEAR',
}

export enum TransactionNature {
  DEFAULT = 'Mặc định',
  UPCOMING = 'Sắp tới',
  RECURRING = 'Lặp lại',
  PLANNED = 'Kế hoạch',
  LENT = 'Cho mượn',
  BORROWED = 'Đã mượn',
}

export interface Account {
  id: string;
  name: string;
  type: 'CASH' | 'BANK' | 'SAVINGS';
  balance: number;
  color: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  type: TransactionType;
  parentId?: string; // For sub-categories
}

export interface SavingGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  icon: string;
  color: string;
}

export interface Investment {
  id: string;
  name: string;
  type: 'GOLD' | 'STOCK' | 'CRYPTO' | 'REAL_ESTATE' | 'OTHER';
  amountInvested: number; // Vốn bỏ ra
  currentValue: number;   // Giá trị hiện tại
  note?: string;
}

export interface Transaction {
  id: string;
  content: string;
  amount: number;
  type: TransactionType;
  nature: TransactionNature;
  categoryId: string;
  goalId?: string; // Changed from goal string to goalId
  date: string;
  note?: string;
  accountId: string;
  toAccountId?: string;
  isRepaid?: boolean; // For LENT transactions
  relatedTransactionId?: string; // To link the repayment income to the original loan
}

export interface Budget {
  id: string;
  categoryId: string;
  amount: number;
  period: 'WEEK' | 'MONTH'; // Updated to support WEEK
  alertThreshold?: number; // Percentage (e.g., 80) to warn user
}

export interface DebtRecord {
  id: string;
  personName: string;
  amount: number;
  type: 'BORROWED' | 'LENT';
  dueDate?: string;
  isPaid: boolean;
  note?: string;
  createdAt: string;
  transactionId?: string; // Link back to the transaction that created this debt
}

export interface AppNotification {
    id: string;
    type: 'WARNING' | 'INFO' | 'SUCCESS' | 'ERROR';
    title: string;
    message: string;
    date: string;
    isRead: boolean;
    actionLink?: string; // Optional: Link to a specific page
}

export interface UserProfile {
  name: string;
  email: string; // Optional/Decorative for now
  avatar: string; // Emoji
  currency: string;
  security: {
      enabled: boolean;
      pin: string;
  };
  lastBackupDate?: string; // Track last backup to remind user
}

export interface AppData {
  userProfile: UserProfile;
  accounts: Account[];
  transactions: Transaction[];
  budgets: Budget[];
  categories: Category[];
  debts: DebtRecord[];
  savingGoals: SavingGoal[];
  investments: Investment[];
  notifications: AppNotification[];
}