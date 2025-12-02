import React, { useState } from 'react';
import { DebtRecord, Account } from '../types';
import { ArrowLeft, Plus, Check, Trash2, Calendar, User, FileText, X, Filter } from 'lucide-react';
import { generateId } from '../constants';

interface Props {
  debts: DebtRecord[];
  accounts: Account[];
  onBack: () => void;
  onAddDebt: (debt: DebtRecord) => void;
  onSettleDebt: (debtId: string, accountId: string) => void;
  onDelete: (id: string) => void;
}

const DebtBook: React.FC<Props> = ({ debts, accounts, onBack, onAddDebt, onSettleDebt, onDelete }) => {
  const [activeTab, setActiveTab] = useState<'BORROWED' | 'LENT'>('BORROWED');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'UNPAID'>('ALL');
  const [showForm, setShowForm] = useState(false);
  
  // Settle Modal State
  const [settleDebtId, setSettleDebtId] = useState<string | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>(accounts[0]?.id || '');

  // Form State
  const [personName, setPersonName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');

  const totalBorrowed = debts
    .filter(d => d.type === 'BORROWED' && !d.isPaid)
    .reduce((sum, d) => sum + d.amount, 0);

  const totalLent = debts
    .filter(d => d.type === 'LENT' && !d.isPaid)
    .reduce((sum, d) => sum + d.amount, 0);

  const filteredDebts = debts.filter(d => {
      if (d.type !== activeTab) return false;
      if (statusFilter === 'PAID') return d.isPaid;
      if (statusFilter === 'UNPAID') return !d.isPaid;
      return true;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!personName || !amount) return;

    const newDebt: DebtRecord = {
      id: generateId(),
      personName,
      amount: parseFloat(amount),
      type: activeTab,
      isPaid: false,
      dueDate: dueDate || undefined,
      note,
      createdAt: new Date().toISOString()
    };

    onAddDebt(newDebt);
    setPersonName('');
    setAmount('');
    setDueDate('');
    setNote('');
    setShowForm(false);
  };

  const handleSettleSubmit = () => {
      if (settleDebtId && selectedAccountId) {
          onSettleDebt(settleDebtId, selectedAccountId);
          setSettleDebtId(null);
      }
  };

  return (
    <div className="absolute inset-0 bg-[#0f172a] z-20 overflow-y-auto custom-scroll pb-20 animate-fade-in text-white">
      {/* Header */}
      <div className="bg-[#0f172a]/80 backdrop-blur-xl px-4 py-4 sticky top-0 z-10 border-b border-white/5 flex items-center gap-3">
        <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full text-slate-300 hover:text-white transition-colors">
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-xl font-bold">Sổ nợ</h1>
      </div>

      <div className="p-4 space-y-4">
        
        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-red-500/10 p-4 rounded-3xl border border-red-500/20 backdrop-blur-md">
            <p className="text-[10px] text-red-400 font-bold uppercase mb-1">Tôi đi vay (Phải trả)</p>
            <p className="text-xl font-bold text-red-400">{totalBorrowed.toLocaleString()} ₫</p>
          </div>
          <div className="bg-emerald-500/10 p-4 rounded-3xl border border-emerald-500/20 backdrop-blur-md">
            <p className="text-[10px] text-emerald-400 font-bold uppercase mb-1">Cho vay (Phải thu)</p>
            <p className="text-xl font-bold text-emerald-400">{totalLent.toLocaleString()} ₫</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10 backdrop-blur-md">
          <button 
            onClick={() => { setActiveTab('BORROWED'); setShowForm(false); }}
            className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'BORROWED' ? 'bg-red-500 text-white shadow-neon-red' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Đi vay
          </button>
          <button 
            onClick={() => { setActiveTab('LENT'); setShowForm(false); }}
            className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'LENT' ? 'bg-emerald-500 text-white shadow-neon-green' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Cho vay
          </button>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            <div className="flex items-center gap-1 text-slate-400 text-xs font-medium px-2 shrink-0">
               <Filter size={14} />
               <span>Lọc:</span>
            </div>
            {[
                { id: 'ALL', label: 'Tất cả' },
                { id: 'UNPAID', label: 'Chưa xong' },
                { id: 'PAID', label: 'Đã xong' }
            ].map((f) => (
                <button
                    key={f.id}
                    onClick={() => setStatusFilter(f.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border whitespace-nowrap transition-colors ${
                        statusFilter === f.id
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50' 
                        : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10'
                    }`}
                >
                    {f.label}
                </button>
            ))}
        </div>

        {/* Add Button */}
        {!showForm ? (
            <button 
                onClick={() => setShowForm(true)}
                className={`w-full py-4 rounded-2xl border-2 border-dashed flex items-center justify-center gap-2 font-bold transition-all hover:scale-[1.01] active:scale-95 ${
                    activeTab === 'BORROWED' 
                    ? 'border-red-500/30 text-red-400 hover:bg-red-500/10' 
                    : 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10'
                }`}
            >
                <Plus size={20} />
                <span>Thêm khoản {activeTab === 'BORROWED' ? 'nợ' : 'cho vay'} mới</span>
            </button>
        ) : (
            <div className="bg-[#1e293b]/50 p-5 rounded-3xl border border-white/10 animate-slide-up backdrop-blur-xl">
                <h3 className="font-bold text-white mb-4">
                    Thêm khoản {activeTab === 'BORROWED' ? 'nợ' : 'cho vay'}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1">
                         <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Tên đối tác</label>
                         <div className="flex items-center gap-3 bg-white/5 p-3 rounded-2xl border border-white/10 focus-within:border-cyan-500/50 transition-colors">
                            <User size={18} className="text-slate-400" />
                            <input 
                                placeholder="Tên người / Đơn vị" 
                                value={personName}
                                onChange={(e) => setPersonName(e.target.value)}
                                className="bg-transparent w-full outline-none text-sm text-white placeholder-slate-600 font-medium"
                                autoFocus
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Số tiền</label>
                        <div className="flex items-center gap-3 bg-white/5 p-3 rounded-2xl border border-white/10 focus-within:border-cyan-500/50 transition-colors">
                            <span className="text-slate-400 font-bold">₫</span>
                            <input 
                                type="number" 
                                placeholder="0" 
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                className="bg-transparent w-full outline-none text-sm font-bold text-white placeholder-slate-600"
                                required
                            />
                        </div>
                    </div>

                    <div className="flex gap-4">
                        <div className="flex-1 space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Hạn trả</label>
                            <div className="flex items-center gap-3 bg-white/5 p-3 rounded-2xl border border-white/10">
                                <Calendar size={18} className="text-slate-400" />
                                <input 
                                    type="date"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                    className="bg-transparent w-full outline-none text-sm text-white/80"
                                    style={{ colorScheme: 'dark' }}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Ghi chú</label>
                        <div className="flex items-center gap-3 bg-white/5 p-3 rounded-2xl border border-white/10 focus-within:border-cyan-500/50 transition-colors">
                            <FileText size={18} className="text-slate-400" />
                            <input 
                                placeholder="Nhập ghi chú (Tùy chọn)" 
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                className="bg-transparent w-full outline-none text-sm text-white placeholder-slate-600"
                            />
                        </div>
                    </div>
                    
                    <div className="flex gap-3 pt-2">
                        <button 
                            type="button" 
                            onClick={() => setShowForm(false)}
                            className="flex-1 py-3 text-slate-400 font-bold hover:text-white transition-colors"
                        >
                            Hủy
                        </button>
                        <button 
                            type="submit"
                            className={`flex-1 py-3 rounded-xl text-white font-bold shadow-lg hover:brightness-110 transition-all ${
                                activeTab === 'BORROWED' ? 'bg-red-500 shadow-neon-red' : 'bg-emerald-500 shadow-neon-green'
                            }`}
                        >
                            Lưu
                        </button>
                    </div>
                </form>
            </div>
        )}

        {/* List */}
        <div className="space-y-3 pb-10">
            {filteredDebts.length === 0 && !showForm && (
                <div className="text-center py-10 text-slate-500">
                    <p>Danh sách trống</p>
                </div>
            )}
            
            {filteredDebts.map(debt => (
                <div key={debt.id} className={`bg-white/5 p-5 rounded-3xl border backdrop-blur-md flex justify-between items-center transition-all ${
                    debt.isPaid ? 'border-white/5 opacity-50' : (activeTab === 'BORROWED' ? 'border-red-500/30 bg-red-500/5' : 'border-emerald-500/30 bg-emerald-500/5')
                }`}>
                    <div className="flex-1 min-w-0 pr-4">
                        <div className="flex items-center gap-2 mb-1">
                            <h4 className={`font-bold truncate ${debt.isPaid ? 'line-through text-slate-500' : 'text-white'}`}>
                                {debt.personName}
                            </h4>
                            {debt.isPaid && <span className="text-[9px] bg-white/10 px-1.5 py-0.5 rounded text-slate-300 font-bold border border-white/10">Đã xong</span>}
                        </div>
                        <p className={`font-bold text-xl ${debt.isPaid ? 'text-slate-500' : (activeTab === 'BORROWED' ? 'text-red-400' : 'text-emerald-400')}`}>
                            {debt.amount.toLocaleString()} ₫
                        </p>
                        <div className="flex flex-wrap gap-3 text-[11px] text-slate-400 mt-1.5 font-medium">
                           {debt.dueDate && <span className="bg-white/5 px-2 py-0.5 rounded-md">Hạn: {new Date(debt.dueDate).toLocaleDateString('vi-VN')}</span>}
                           {debt.note && <span className="italic truncate max-w-full">{debt.note}</span>}
                        </div>
                    </div>
                    <div className="flex flex-col gap-2">
                         <button 
                             onClick={() => !debt.isPaid && setSettleDebtId(debt.id)}
                             disabled={debt.isPaid}
                             className={`p-3 rounded-xl transition-all ${
                                 debt.isPaid 
                                 ? 'bg-white/5 text-slate-600 cursor-default' 
                                 : (activeTab === 'BORROWED' ? 'bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white' : 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white')
                             }`}
                         >
                            <Check size={18} strokeWidth={3} />
                         </button>
                         <button 
                             onClick={() => onDelete(debt.id)}
                             className="p-3 rounded-xl bg-white/5 text-slate-500 hover:bg-white/10 hover:text-red-400 transition-colors"
                         >
                            <Trash2 size={18} />
                         </button>
                    </div>
                </div>
            ))}
        </div>

      </div>

      {/* Settle Confirmation Modal */}
      {settleDebtId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
              <div className="bg-[#0f172a] border border-white/10 w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-fade-in relative overflow-hidden">
                  {/* Background Decoration */}
                  <div className="absolute top-0 right-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent"></div>
                  
                  <h3 className="font-bold text-lg text-white mb-2">
                      Xác nhận {activeTab === 'BORROWED' ? 'trả nợ' : 'đã thu tiền'}
                  </h3>
                  <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                      Vui lòng chọn tài khoản để {activeTab === 'BORROWED' ? 'trừ tiền' : 'cộng tiền'}. Số dư sẽ được cập nhật tự động.
                  </p>

                  <div className="space-y-4">
                      <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-400 uppercase ml-1">Tài khoản</label>
                          <select 
                              value={selectedAccountId}
                              onChange={(e) => setSelectedAccountId(e.target.value)}
                              className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none text-white appearance-none focus:ring-2 focus:ring-cyan-500"
                          >
                              {accounts.map(acc => (
                                  <option key={acc.id} value={acc.id} className="text-black">
                                      {acc.name} ({acc.balance.toLocaleString()} ₫)
                                  </option>
                              ))}
                          </select>
                      </div>

                      <div className="flex gap-3 pt-2">
                          <button 
                              onClick={() => setSettleDebtId(null)}
                              className="flex-1 py-3.5 text-slate-400 font-bold hover:text-white hover:bg-white/5 rounded-2xl transition-colors"
                          >
                              Hủy
                          </button>
                          <button 
                              onClick={handleSettleSubmit}
                              className="flex-1 py-3.5 bg-cyan-600 text-white font-bold rounded-2xl hover:bg-cyan-500 shadow-neon-blue transition-all"
                          >
                              Xác nhận
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};

export default DebtBook;