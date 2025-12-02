import React, { useState } from 'react';
import { Investment } from '../types';
import { ArrowLeft, Plus, Trash2, Edit2, TrendingUp, TrendingDown } from 'lucide-react';
import { generateId } from '../constants';

interface Props {
  investments: Investment[];
  onBack: () => void;
  onAdd: (i: Investment) => void;
  onUpdate: (i: Investment) => void;
  onDelete: (id: string) => void;
}

const InvestmentManager: React.FC<Props> = ({ investments, onBack, onAdd, onUpdate, onDelete }) => {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [type, setType] = useState<Investment['type']>('STOCK');
  const [amountInvested, setAmountInvested] = useState('');
  const [currentValue, setCurrentValue] = useState('');
  const [note, setNote] = useState('');

  // Metrics
  const totalInvested = investments.reduce((sum, i) => sum + i.amountInvested, 0);
  const totalCurrent = investments.reduce((sum, i) => sum + i.currentValue, 0);
  const totalProfit = totalCurrent - totalInvested;
  const profitPercent = totalInvested > 0 ? (totalProfit / totalInvested) * 100 : 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !amountInvested) return;

    const inv: Investment = {
        id: editingId || generateId(),
        name,
        type,
        amountInvested: parseFloat(amountInvested),
        currentValue: parseFloat(currentValue) || parseFloat(amountInvested), // Default to invested if not set
        note
    };

    if (editingId) onUpdate(inv);
    else onAdd(inv);

    resetForm();
  };

  const resetForm = () => {
    setName('');
    setType('STOCK');
    setAmountInvested('');
    setCurrentValue('');
    setNote('');
    setEditingId(null);
    setShowForm(false);
  };

  const startEdit = (i: Investment) => {
    setName(i.name);
    setType(i.type);
    setAmountInvested(i.amountInvested.toString());
    setCurrentValue(i.currentValue.toString());
    setNote(i.note || '');
    setEditingId(i.id);
    setShowForm(true);
  };

  const getTypeLabel = (t: string) => {
      switch(t) {
          case 'GOLD': return 'Vàng';
          case 'STOCK': return 'Chứng khoán';
          case 'CRYPTO': return 'Crypto';
          case 'REAL_ESTATE': return 'BĐS';
          default: return 'Khác';
      }
  };

  const getTypeIcon = (t: string) => {
    switch(t) {
        case 'GOLD': return '🧈';
        case 'STOCK': return '📊';
        case 'CRYPTO': return '🪙';
        case 'REAL_ESTATE': return '🏠';
        default: return '💎';
    }
  };

  return (
    <div className="absolute inset-0 bg-[#0f172a] z-30 overflow-y-auto custom-scroll pb-20 animate-fade-in text-white">
      {/* Header */}
      <div className="bg-[#0f172a]/80 backdrop-blur-xl px-4 py-4 sticky top-0 z-10 border-b border-white/5 flex items-center gap-3">
        <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full text-slate-300 hover:text-white transition-colors">
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-xl font-bold">Danh mục Đầu tư</h1>
      </div>

      <div className="p-4 space-y-6">
        
        {/* Dashboard Cards */}
        <div className="grid grid-cols-2 gap-4">
             <div className="bg-white/5 p-5 rounded-3xl border border-white/10 backdrop-blur-md">
                 <p className="text-[10px] text-slate-400 font-bold uppercase">Tổng vốn đầu tư</p>
                 <p className="text-lg font-bold text-white mt-1">{totalInvested.toLocaleString()} ₫</p>
             </div>
             <div className="bg-white/5 p-5 rounded-3xl border border-white/10 backdrop-blur-md">
                 <p className="text-[10px] text-slate-400 font-bold uppercase">Giá trị hiện tại</p>
                 <p className={`text-lg font-bold mt-1 ${totalCurrent >= totalInvested ? 'text-blue-400' : 'text-orange-400'}`}>
                    {totalCurrent.toLocaleString()} ₫
                 </p>
             </div>
        </div>

        {/* Profit Highlight */}
        <div className={`p-6 rounded-3xl flex items-center justify-between shadow-lg border backdrop-blur-md ${
             totalProfit >= 0 
             ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
             : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
        }`}>
             <div className="flex items-center gap-4">
                 <div className={`p-3 rounded-full ${totalProfit >= 0 ? 'bg-emerald-500/20' : 'bg-rose-500/20'}`}>
                     {totalProfit >= 0 ? <TrendingUp size={24} /> : <TrendingDown size={24} />}
                 </div>
                 <div>
                     <p className="text-xs font-bold opacity-70 uppercase tracking-wide">Lợi nhuận ròng</p>
                     <p className="text-2xl font-bold mt-0.5">{totalProfit > 0 ? '+' : ''}{totalProfit.toLocaleString()} ₫</p>
                 </div>
             </div>
             <div className="text-right">
                 <p className="text-3xl font-bold">{profitPercent.toFixed(1)}%</p>
             </div>
        </div>

        {/* Add/Edit Form */}
        {showForm && (
            <div className="bg-[#1e293b]/60 p-5 rounded-3xl border border-white/10 animate-slide-up backdrop-blur-xl">
                <h3 className="font-bold text-white mb-4">{editingId ? 'Cập nhật danh mục' : 'Thêm khoản đầu tư'}</h3>
                <form onSubmit={handleSave} className="space-y-4">
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Tên tài sản</label>
                        <input 
                            value={name} onChange={e => setName(e.target.value)}
                            className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 text-white font-medium"
                            placeholder="Ví dụ: Vàng PNJ, Cổ phiếu FPT"
                            autoFocus
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Loại hình</label>
                        <select 
                            value={type} onChange={e => setType(e.target.value as any)}
                            className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 text-white appearance-none"
                        >
                            <option value="STOCK" className="text-black">Chứng khoán</option>
                            <option value="GOLD" className="text-black">Vàng</option>
                            <option value="CRYPTO" className="text-black">Tiền điện tử (Crypto)</option>
                            <option value="REAL_ESTATE" className="text-black">Bất động sản</option>
                            <option value="OTHER" className="text-black">Khác</option>
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Vốn bỏ ra</label>
                            <input 
                                type="number"
                                value={amountInvested} onChange={e => setAmountInvested(e.target.value)}
                                className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 text-white font-bold"
                                placeholder="0"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Giá trị hiện tại</label>
                            <input 
                                type="number"
                                value={currentValue} onChange={e => setCurrentValue(e.target.value)}
                                className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 text-white font-bold"
                                placeholder="0"
                            />
                        </div>
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Ghi chú</label>
                        <input 
                            value={note} onChange={e => setNote(e.target.value)}
                            className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 text-white placeholder-slate-600"
                            placeholder="Ghi chú thêm..."
                        />
                    </div>

                    <div className="flex gap-3 pt-2">
                        <button type="button" onClick={resetForm} className="flex-1 py-3.5 text-slate-400 bg-white/5 rounded-2xl font-bold hover:bg-white/10 hover:text-white transition-colors">Hủy</button>
                        <button type="submit" className="flex-1 py-3.5 text-white bg-blue-600 rounded-2xl font-bold shadow-neon-blue hover:brightness-110 transition-all">Lưu</button>
                    </div>
                </form>
            </div>
        )}

        {/* List */}
        {!showForm && (
            <>
                <button 
                    onClick={() => setShowForm(true)}
                    className="w-full py-4 rounded-2xl border-2 border-dashed border-blue-500/30 text-blue-400 font-bold hover:bg-blue-500/10 hover:border-blue-500/50 transition-all flex items-center justify-center gap-2"
                >
                    <Plus size={20} /> Thêm khoản đầu tư mới
                </button>

                <div className="space-y-3 pb-10">
                    {investments.length === 0 && (
                        <div className="text-center py-8 text-slate-500">
                            Chưa có danh mục đầu tư nào.
                        </div>
                    )}
                    {investments.map(item => {
                        const profit = item.currentValue - item.amountInvested;
                        const percent = item.amountInvested > 0 ? (profit / item.amountInvested) * 100 : 0;
                        const isPositive = profit >= 0;

                        return (
                            <div key={item.id} className="bg-white/5 p-5 rounded-3xl border border-white/10 hover:bg-white/10 transition-all backdrop-blur-md">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center text-2xl shadow-inner border border-white/5">
                                            {getTypeIcon(item.type)}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-white text-lg">{item.name}</h4>
                                            <p className="text-xs text-slate-400 font-medium">{getTypeLabel(item.type)}</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button onClick={() => startEdit(item)} className="p-2 bg-white/5 text-slate-400 rounded-xl hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors"><Edit2 size={16} /></button>
                                        <button onClick={() => onDelete(item.id)} className="p-2 bg-white/5 text-slate-400 rounded-xl hover:text-red-400 hover:bg-red-500/10 transition-colors"><Trash2 size={16} /></button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/5">
                                    <div>
                                        <p className="text-[10px] text-slate-500 font-bold uppercase">Vốn</p>
                                        <p className="font-medium text-slate-300">{item.amountInvested.toLocaleString()} ₫</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] text-slate-500 font-bold uppercase">Hiện tại</p>
                                        <p className={`font-bold text-lg ${isPositive ? 'text-blue-400' : 'text-orange-400'}`}>
                                            {item.currentValue.toLocaleString()} ₫
                                        </p>
                                    </div>
                                </div>

                                <div className={`mt-3 text-xs font-bold flex justify-end items-center gap-1 ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                                    {profit > 0 ? '+' : ''}{profit.toLocaleString()} ₫ ({percent.toFixed(1)}%)
                                </div>
                            </div>
                        );
                    })}
                </div>
            </>
        )}

      </div>
    </div>
  );
};

export default InvestmentManager;