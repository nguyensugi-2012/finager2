import React, { useState, useEffect } from 'react';
import { X, Trash2 } from 'lucide-react';
import { Account } from '../types';
import { generateId } from '../constants';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (acc: Account) => void;
  onDelete?: (id: string) => void;
  initialData?: Account | null;
}

const AccountModal: React.FC<Props> = ({ isOpen, onClose, onSave, onDelete, initialData }) => {
    const [name, setName] = useState('');
    const [balance, setBalance] = useState('');
    const [type, setType] = useState<'CASH' | 'BANK' | 'SAVINGS'>('CASH');

    useEffect(() => {
        if(isOpen) {
            if(initialData) {
                setName(initialData.name);
                setBalance(initialData.balance.toString());
                setType(initialData.type);
            } else {
                setName('');
                setBalance('');
                setType('CASH');
            }
        }
    }, [isOpen, initialData]);

    const handleBalanceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value.replace(/\./g, '');
        if (!isNaN(Number(rawValue))) {
            setBalance(rawValue);
        }
    };

    const getFormattedBalance = () => {
        if (!balance) return '';
        return parseInt(balance).toLocaleString('vi-VN');
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!name) return;

        const acc: Account = {
            id: initialData ? initialData.id : generateId(),
            name,
            balance: parseFloat(balance) || 0,
            type,
            color: initialData?.color || 'bg-blue-500'
        };
        onSave(acc);
        onClose();
    };

    if(!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <div className="bg-[#0f172a] border border-white/10 w-full max-w-sm rounded-3xl shadow-2xl animate-fade-in p-6 space-y-6 text-white relative overflow-hidden">
                {/* Background Blob */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl pointer-events-none"></div>

                <div className="flex justify-between items-center relative z-10">
                     <h3 className="font-bold text-xl">{initialData ? 'Sửa ví' : 'Thêm ví mới'}</h3>
                     <button onClick={onClose} className="p-2 bg-white/5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
                        <X size={20} />
                     </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Tên tài khoản</label>
                        <input 
                            value={name}
                            onChange={e => setName(e.target.value)}
                            className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-cyan-500 text-white placeholder-slate-600 font-medium transition-all"
                            placeholder="Ví dụ: Techcombank"
                            autoFocus
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Số dư hiện tại</label>
                        <div className="relative">
                            <input 
                                type="text"
                                value={getFormattedBalance()}
                                onChange={handleBalanceChange}
                                className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-cyan-500 text-white font-bold text-xl placeholder-slate-600 transition-all"
                                placeholder="0"
                            />
                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">VND</span>
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Loại ví</label>
                        <select 
                            value={type} 
                            onChange={(e) => setType(e.target.value as any)}
                            className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-cyan-500 text-white appearance-none cursor-pointer"
                        >
                            <option value="CASH" className="text-black">Tiền mặt</option>
                            <option value="BANK" className="text-black">Ngân hàng</option>
                            <option value="SAVINGS" className="text-black">Tiết kiệm</option>
                        </select>
                    </div>

                    <div className="flex gap-3 pt-2">
                        {initialData && onDelete && (
                             <button 
                                type="button"
                                onClick={() => { if(window.confirm('Bạn có chắc muốn xóa ví này?')) { onDelete(initialData.id); onClose(); } }}
                                className="p-4 bg-red-500/10 text-red-500 border border-red-500/20 rounded-2xl hover:bg-red-500/20 transition-colors"
                             >
                                <Trash2 size={22} />
                             </button>
                        )}
                        <button type="submit" className="flex-1 bg-cyan-600 text-white font-bold text-lg py-4 rounded-2xl hover:bg-cyan-500 shadow-neon-blue transition-all">
                            Lưu thay đổi
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
};

export default AccountModal;