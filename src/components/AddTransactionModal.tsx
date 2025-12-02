import React, { useState, useEffect, useMemo, useRef } from 'react';
import { X, Trash2, AlertCircle, ScanLine, Loader2, Wand2 } from 'lucide-react';
import { Account, Category, TransactionType, Transaction, TransactionNature, SavingGoal } from '../types';
import { generateId } from '../constants';
import { scanReceipt } from '../services/geminiService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (t: Transaction) => void;
  onDelete?: (id: string) => void;
  accounts: Account[];
  categories: Category[];
  savingGoals: SavingGoal[];
  initialData?: Transaction | null;
  historyTransactions?: Transaction[];
}

const AddTransactionModal: React.FC<Props> = ({ 
  isOpen, 
  onClose, 
  onSave, 
  onDelete,
  accounts, 
  categories,
  savingGoals,
  initialData,
  historyTransactions = []
}) => {
  const [type, setType] = useState<TransactionType>(TransactionType.EXPENSE);
  
  const [content, setContent] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [nature, setNature] = useState<TransactionNature>(TransactionNature.DEFAULT);
  const [categoryId, setCategoryId] = useState('');
  const [goalId, setGoalId] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [note, setNote] = useState('');

  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');

  const [validationError, setValidationError] = useState<string | null>(null);
  
  const [isScanning, setIsScanning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const contentSuggestions = useMemo(() => {
    const unique = new Set(historyTransactions.map(t => t.content));
    return Array.from(unique).slice(0, 50);
  }, [historyTransactions]);

  useEffect(() => {
    if (isOpen) {
      setValidationError(null);
      if (initialData) {
        setType(initialData.type);
        setContent(initialData.content);
        setAmountStr(initialData.amount.toString());
        setNature(initialData.nature);
        setCategoryId(initialData.categoryId);
        setGoalId(initialData.goalId || '');
        setDateTime(initialData.date.substring(0, 16));
        setNote(initialData.note || '');
        setAccountId(initialData.accountId);
        setToAccountId(initialData.toAccountId || '');
      } else {
        setType(TransactionType.EXPENSE);
        setContent('');
        setAmountStr('');
        setNature(TransactionNature.DEFAULT);
        setCategoryId('');
        setGoalId('');
        setDateTime(new Date().toISOString().substring(0, 16));
        setNote('');
        setAccountId(accounts[0]?.id || '');
        setToAccountId(accounts.length > 1 ? accounts[1].id : '');
      }
    }
  }, [isOpen, initialData, accounts]);

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\./g, '');
    if (!isNaN(Number(rawValue))) {
      setAmountStr(rawValue);
    }
  };

  const getFormattedAmount = () => {
    if (!amountStr) return '';
    return parseInt(amountStr).toLocaleString('vi-VN');
  };

  const handleDelete = () => {
      if (!initialData || !onDelete) return;
      onDelete(initialData.id);
      onClose();
  };

  const handleScanReceipt = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setIsScanning(true);
      const reader = new FileReader();
      reader.onload = async (event) => {
          const base64 = event.target?.result as string;
          try {
              const result = await scanReceipt(base64);
              if (result) {
                  if (result.amount) setAmountStr(result.amount.toString());
                  if (result.content) setContent(result.content);
                  if (result.date) setDateTime(result.date);
                  
                  if (result.categoryGuess) {
                      const lowerGuess = result.categoryGuess.toLowerCase();
                      const matchedCat = categories.find(c => c.name.toLowerCase().includes(lowerGuess));
                      if (matchedCat) {
                          setCategoryId(matchedCat.id);
                          setType(matchedCat.type);
                      }
                  }
                  setNote("Được quét tự động từ hóa đơn");
              } else {
                  setValidationError("Không thể đọc thông tin từ hóa đơn này.");
              }
          } catch (err) {
              setValidationError("Lỗi khi quét hóa đơn.");
          } finally {
              setIsScanning(false);
          }
      };
      reader.readAsDataURL(file);
      e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!content.trim()) {
        setValidationError('Vui lòng nhập nội dung giao dịch.');
        return;
    }
    if (!amountStr || parseInt(amountStr) <= 0) {
        setValidationError('Vui lòng nhập số tiền hợp lệ.');
        return;
    }
    if (!accountId) {
        setValidationError('Vui lòng chọn tài khoản nguồn.');
        return;
    }
    if (type === TransactionType.TRANSFER && !toAccountId) {
        setValidationError('Vui lòng chọn tài khoản đến.');
        return;
    }
    if (type === TransactionType.TRANSFER && accountId === toAccountId) {
        setValidationError('Tài khoản đến phải khác tài khoản nguồn.');
        return;
    }
    if (type !== TransactionType.TRANSFER && !categoryId) {
        setValidationError('Vui lòng chọn danh mục.');
        return;
    }

    const transaction: Transaction = {
      id: initialData ? initialData.id : generateId(),
      content,
      amount: parseInt(amountStr),
      type,
      nature,
      categoryId: type === TransactionType.TRANSFER ? 'transfer' : categoryId,
      goalId: goalId || undefined,
      date: new Date(dateTime).toISOString(),
      note,
      accountId,
      toAccountId: type === TransactionType.TRANSFER ? toAccountId : undefined,
      isRepaid: initialData?.isRepaid
    };

    onSave(transaction);
    onClose();
  };

  if (!isOpen) return null;

  const currentTypeCategories = categories.filter(c => c.type === type);
  const parentCategories = currentTypeCategories.filter(c => !c.parentId);
  
  const renderCategorySelection = () => {
    return (
        <div className="space-y-3 max-h-60 overflow-y-auto pr-1 custom-scroll">
            {parentCategories.map(parent => {
                const subCats = currentTypeCategories.filter(c => c.parentId === parent.id);
                const isParentDirectlySelected = categoryId === parent.id;
                const isChildSelected = subCats.some(c => c.id === categoryId);
                const isParentActive = isParentDirectlySelected || isChildSelected;
                
                return (
                    <div key={parent.id} className={`border rounded-2xl overflow-hidden transition-all duration-200 ${isParentActive ? 'border-cyan-500/50 bg-cyan-900/10' : 'border-white/10 bg-white/5'}`}>
                        <button
                            type="button"
                            onClick={() => setCategoryId(parent.id)}
                            className={`w-full flex items-center gap-3 p-3 text-left hover:bg-white/5 transition-colors`}
                        >
                            <span className="text-2xl">{parent.icon}</span>
                            <span className={`font-bold text-sm flex-1 ${isParentActive ? 'text-cyan-300' : 'text-slate-200'}`}>{parent.name}</span>
                            {isParentDirectlySelected && <div className="w-2 h-2 bg-cyan-400 rounded-full shadow-neon-blue" />}
                        </button>
                        
                        {subCats.length > 0 && (
                            <div className="px-3 pb-3 pt-0 grid grid-cols-2 gap-2">
                                {subCats.map(sub => {
                                    const isSubSelected = categoryId === sub.id;
                                    return (
                                        <button
                                            key={sub.id}
                                            type="button"
                                            onClick={() => setCategoryId(sub.id)}
                                            className={`flex items-center gap-2 p-2 rounded-xl text-xs font-medium border transition-all ${
                                                isSubSelected 
                                                ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 shadow-sm' 
                                                : 'bg-black/20 border-transparent hover:bg-black/40 text-slate-400'
                                            }`}
                                        >
                                            <span className="text-lg">{sub.icon}</span>
                                            <span className="truncate">{sub.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            })}
            
            {parentCategories.length === 0 && (
                <div className="text-center py-6 text-slate-500 text-sm">
                    Chưa có danh mục nào.
                </div>
            )}
        </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md">
      <div className="bg-[#0f172a] w-full sm:max-w-xl sm:rounded-3xl shadow-2xl animate-slide-up max-h-[95vh] overflow-y-auto flex flex-col rounded-t-[2rem] border border-white/10 custom-scroll text-white">
        
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
              <h2 className="text-xl font-extrabold tracking-tight">
                {initialData ? 'Sửa giao dịch' : 'Thêm giao dịch'}
              </h2>
              {/* Scan Button */}
              {!initialData && (
                  <>
                    <button 
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isScanning}
                        className="flex items-center gap-1.5 bg-violet-500/20 text-violet-300 px-3 py-1.5 rounded-full text-xs font-bold hover:bg-violet-500/30 transition-colors border border-violet-500/30"
                    >
                        {isScanning ? <Loader2 size={14} className="animate-spin" /> : <ScanLine size={14} />}
                        {isScanning ? 'Đang quét...' : 'Scan'}
                    </button>
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleScanReceipt} 
                    />
                  </>
              )}
          </div>
          <button onClick={onClose} className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto">
          
          {/* Validation Error */}
          {validationError && (
              <div className="bg-red-500/10 text-red-400 p-4 rounded-2xl text-sm flex items-start gap-3 font-medium animate-pulse border border-red-500/20">
                  <AlertCircle size={18} className="mt-0.5" />
                  <span>{validationError}</span>
              </div>
          )}

          {/* Type Tabs */}
          <div className="flex p-1 bg-white/5 rounded-2xl border border-white/5">
            {[
              { id: TransactionType.EXPENSE, label: 'Chi', activeClass: 'bg-rose-500 text-white shadow-neon-red' },
              { id: TransactionType.INCOME, label: 'Thu', activeClass: 'bg-emerald-500 text-white shadow-neon-green' },
              { id: TransactionType.TRANSFER, label: 'Chuyển', activeClass: 'bg-blue-500 text-white shadow-neon-blue' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${
                  type === tab.id ? tab.activeClass : 'text-slate-400 hover:text-slate-200'
                }`}
                onClick={() => { setType(tab.id as TransactionType); setCategoryId(''); }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Amount & Content Group */}
          <div className="space-y-4">
             {/* Content Input */}
             <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-2 block pl-1">
                    Nội dung
                    {isScanning && <Wand2 size={12} className="text-violet-400 animate-pulse ml-1 inline"/>}
                </label>
                <input
                    list="content-suggestions"
                    type="text"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white font-semibold text-lg placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 outline-none transition-all"
                    placeholder="Nhập nội dung..."
                    autoFocus={!initialData}
                />
                <datalist id="content-suggestions">
                    {contentSuggestions.map((item, index) => (
                        <option key={index} value={item} />
                    ))}
                </datalist>
             </div>

             {/* Amount Input */}
             <div>
                <label className="text-xs font-bold text-slate-500 uppercase mb-2 block pl-1">
                    Số tiền
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={getFormattedAmount()}
                    onChange={handleAmountChange}
                    className={`w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-3xl font-bold placeholder-slate-600 focus:ring-2 focus:ring-cyan-500 outline-none transition-all ${
                        type === TransactionType.INCOME ? 'text-emerald-400' : type === TransactionType.EXPENSE ? 'text-rose-400' : 'text-blue-400'
                    }`}
                    placeholder="0"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">VND</span>
                </div>
             </div>
          </div>

          {/* Accounts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase pl-1">
                  {type === TransactionType.TRANSFER ? 'Từ nguồn' : 'Tài khoản'}
              </label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl font-semibold text-white focus:ring-2 focus:ring-cyan-500 outline-none appearance-none cursor-pointer"
              >
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id} className="text-black">{acc.name} ({acc.balance.toLocaleString()} ₫)</option>
                ))}
              </select>
            </div>
            
            {type === TransactionType.TRANSFER && (
               <div className="space-y-2">
                 <label className="text-xs font-bold text-slate-500 uppercase pl-1">Đến ví</label>
                 <select
                   value={toAccountId}
                   onChange={(e) => setToAccountId(e.target.value)}
                   className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl font-semibold text-white focus:ring-2 focus:ring-cyan-500 outline-none appearance-none cursor-pointer"
                 >
                   <option value="" className="text-black">Chọn ví đích</option>
                   {accounts.filter(a => a.id !== accountId).map(acc => (
                     <option key={acc.id} value={acc.id} className="text-black">{acc.name} ({acc.balance.toLocaleString()} ₫)</option>
                   ))}
                 </select>
               </div>
            )}
          </div>

          {/* Properties */}
          <div className="space-y-2">
             <label className="text-xs font-bold text-slate-500 uppercase pl-1">Tính chất</label>
             <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {Object.values(TransactionNature).map((nat) => (
                    <button
                        key={nat}
                        type="button"
                        onClick={() => setNature(nat)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all ${
                            nature === nat 
                            ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 shadow-sm' 
                            : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                        }`}
                    >
                        {nat}
                    </button>
                ))}
             </div>
          </div>

          {/* Category */}
          {type !== TransactionType.TRANSFER && (
            <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase pl-1">Danh mục</label>
                {renderCategorySelection()}
            </div>
          )}

          {/* Goal & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
             <div className="space-y-2">
                 <label className="text-xs font-bold text-slate-500 uppercase pl-1">Mục tiêu</label>
                 <select
                   value={goalId}
                   onChange={(e) => setGoalId(e.target.value)}
                   className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl font-medium text-sm text-white focus:ring-2 focus:ring-cyan-500 outline-none appearance-none"
                 >
                    <option value="" className="text-black">-- Không chọn --</option>
                    {savingGoals.map(g => (
                        <option key={g.id} value={g.id} className="text-black">{g.icon} {g.name}</option>
                    ))}
                 </select>
             </div>
             <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase pl-1">Thời gian</label>
                <input
                    type="datetime-local"
                    value={dateTime}
                    onChange={(e) => setDateTime(e.target.value)}
                    className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl font-medium text-sm text-white focus:ring-2 focus:ring-cyan-500 outline-none"
                    style={{ colorScheme: 'dark' }}
                />
             </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase pl-1">Ghi chú</label>
            <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú thêm..."
                rows={2}
                className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl font-medium text-sm text-white placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 outline-none resize-none"
            />
          </div>
          
          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 pb-2">
            {initialData && onDelete && (
                <button
                    type="button"
                    onClick={handleDelete}
                    className="p-4 bg-red-500/10 text-red-500 border border-red-500/20 rounded-2xl hover:bg-red-500/20 transition-colors flex items-center justify-center"
                >
                    <Trash2 size={24} />
                </button>
            )}
            <button
                type="submit"
                disabled={isScanning}
                className="flex-1 py-4 bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold text-lg rounded-2xl hover:brightness-110 transition-all shadow-neon-blue active:scale-95 disabled:opacity-70 disabled:scale-100 border border-white/10"
            >
                {isScanning ? 'Đang xử lý...' : (initialData ? 'Lưu thay đổi' : 'Thêm giao dịch')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddTransactionModal;