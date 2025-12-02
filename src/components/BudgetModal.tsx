import React, { useState, useEffect } from 'react';
import { X, Trash2 } from 'lucide-react';
import { Budget, Category, TransactionType } from '../types';
import { generateId } from '../constants';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (b: Budget) => void;
  onDelete?: (id: string) => void;
  initialData?: Budget | null;
  categories: Category[];
}

const BudgetModal: React.FC<Props> = ({ isOpen, onClose, onSave, onDelete, initialData, categories }) => {
    const [categoryId, setCategoryId] = useState('');
    const [amountStr, setAmountStr] = useState('');
    const [alertThreshold, setAlertThreshold] = useState('80');

    // Only allow expense categories
    const expenseCategories = categories.filter(c => c.type === TransactionType.EXPENSE);
    const parentCategories = expenseCategories.filter(c => !c.parentId);
    
    const presets = [50, 75, 80, 90, 100];

    useEffect(() => {
        if(isOpen) {
            if(initialData) {
                setCategoryId(initialData.categoryId);
                setAmountStr(initialData.amount.toString());
                setAlertThreshold(initialData.alertThreshold ? initialData.alertThreshold.toString() : '80');
            } else {
                setCategoryId('');
                setAmountStr('');
                setAlertThreshold('80');
            }
        }
    }, [isOpen, initialData]);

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

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!categoryId || !amountStr) return;

        const newBudget: Budget = {
            id: initialData ? initialData.id : generateId(),
            categoryId,
            amount: parseInt(amountStr),
            period: 'WEEK', // Default to WEEK
            alertThreshold: parseInt(alertThreshold)
        };
        onSave(newBudget);
        onClose();
    };

    if(!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <div className="bg-[#0f172a] border border-white/10 w-full max-w-sm rounded-3xl shadow-2xl animate-fade-in p-6 space-y-6 text-white relative overflow-hidden">
                <div className="absolute -top-10 -left-10 w-32 h-32 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none"></div>

                <div className="flex justify-between items-center relative z-10">
                     <h3 className="font-bold text-xl text-white">
                         {initialData ? 'Sửa ngân sách' : 'Ngân sách tuần mới'}
                     </h3>
                     <button onClick={onClose} className="p-2 bg-white/5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
                        <X size={20} />
                     </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
                    
                    {/* Category Selection */}
                    <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-400 uppercase ml-1">Danh mục áp dụng</label>
                        <select 
                            value={categoryId} 
                            onChange={(e) => setCategoryId(e.target.value)}
                            className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-cyan-500 text-white appearance-none disabled:opacity-50"
                            disabled={!!initialData}
                        >
                            <option value="" className="text-black">-- Chọn danh mục --</option>
                            {parentCategories.map(parent => (
                                <optgroup key={parent.id} label={parent.name} className="text-black">
                                    <option value={parent.id} className="text-black">{parent.name}</option>
                                </optgroup>
                            ))}
                        </select>
                        <p className="text-[10px] text-slate-500 pl-1">Áp dụng cho cả danh mục con.</p>
                    </div>

                    {/* Amount Input */}
                    <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-400 uppercase ml-1">Hạn mức tuần</label>
                        <div className="relative">
                            <input 
                                type="text"
                                value={getFormattedAmount()}
                                onChange={handleAmountChange}
                                className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-cyan-500 text-xl font-bold text-white placeholder-slate-600"
                                placeholder="0"
                            />
                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">VND</span>
                        </div>
                    </div>

                    {/* Alert Threshold */}
                    <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                        <div className="flex justify-between items-center mb-3">
                            <label className="block text-xs font-bold text-slate-400 uppercase">Cảnh báo khi đạt</label>
                            <span className="font-bold text-cyan-400 text-sm">{alertThreshold}%</span>
                        </div>
                        
                        <input 
                            type="range" 
                            min="10" max="100" step="5"
                            value={alertThreshold}
                            onChange={(e) => setAlertThreshold(e.target.value)}
                            className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500 mb-4"
                        />
                        
                        <div className="flex justify-between gap-2">
                            {presets.map(p => (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => setAlertThreshold(p.toString())}
                                    className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg border transition-all ${
                                        alertThreshold === p.toString() 
                                        ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300' 
                                        : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                                    }`}
                                >
                                    {p}%
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex gap-3 pt-2">
                        {initialData && onDelete && (
                             <button 
                                type="button"
                                onClick={() => { if(window.confirm('Xóa ngân sách này?')) { onDelete(initialData.id); onClose(); } }}
                                className="p-4 bg-red-500/10 text-red-500 border border-red-500/20 rounded-2xl hover:bg-red-500/20 transition-colors"
                             >
                                <Trash2 size={22} />
                             </button>
                        )}
                        <button type="submit" className="flex-1 bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold text-lg py-4 rounded-2xl hover:brightness-110 transition-all shadow-neon-blue">
                            {initialData ? 'Cập nhật' : 'Tạo ngân sách'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
};

export default BudgetModal;