import React, { useState } from 'react';
import { SavingGoal } from '../types';
import { ArrowLeft, Plus, Trash2, Edit2 } from 'lucide-react';
import { generateId } from '../constants';

interface Props {
  goals: SavingGoal[];
  onBack: () => void;
  onAdd: (g: SavingGoal) => void;
  onUpdate: (g: SavingGoal) => void;
  onDelete: (id: string) => void;
}

const SavingsManager: React.FC<Props> = ({ goals, onBack, onAdd, onUpdate, onDelete }) => {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [current, setCurrent] = useState('');
  const [icon, setIcon] = useState('🎯');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !target) return;

    const goalData: SavingGoal = {
        id: editingId || generateId(),
        name,
        targetAmount: parseFloat(target),
        currentAmount: parseFloat(current) || 0,
        icon,
        color: 'bg-blue-500' // Default color for simplicity
    };

    if (editingId) onUpdate(goalData);
    else onAdd(goalData);

    resetForm();
  };

  const resetForm = () => {
      setName('');
      setTarget('');
      setCurrent('');
      setIcon('🎯');
      setEditingId(null);
      setShowForm(false);
  };

  const startEdit = (g: SavingGoal) => {
      setName(g.name);
      setTarget(g.targetAmount.toString());
      setCurrent(g.currentAmount.toString());
      setIcon(g.icon);
      setEditingId(g.id);
      setShowForm(true);
  };

  return (
    <div className="absolute inset-0 bg-[#0f172a] z-30 overflow-y-auto custom-scroll pb-20 animate-fade-in text-white">
      <div className="bg-[#0f172a]/80 backdrop-blur-xl px-4 py-4 sticky top-0 z-10 border-b border-white/5 flex items-center gap-3">
        <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full text-slate-300 hover:text-white transition-colors">
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-xl font-bold">Mục tiêu tiết kiệm</h1>
      </div>

      <div className="p-4 space-y-4">
          
        {/* Add Button */}
        {!showForm ? (
            <button 
              onClick={() => setShowForm(true)}
              className="w-full py-4 rounded-2xl border-2 border-dashed border-emerald-500/30 text-emerald-400 font-bold hover:bg-emerald-500/10 hover:border-emerald-500/50 transition-all flex items-center justify-center gap-2"
            >
               <Plus size={20} /> Tạo mục tiêu mới
            </button>
        ) : (
            <div className="bg-[#1e293b]/60 p-5 rounded-3xl border border-white/10 animate-slide-up backdrop-blur-xl">
                <h3 className="font-bold text-white mb-4">{editingId ? 'Sửa mục tiêu' : 'Mục tiêu mới'}</h3>
                <form onSubmit={handleSave} className="space-y-4">
                    <div className="flex gap-3">
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Icon</label>
                            <input 
                                className="w-14 h-14 text-center text-2xl bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 text-white" 
                                value={icon} onChange={e => setIcon(e.target.value)} placeholder="Icon" 
                            />
                        </div>
                        <div className="flex-1 space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Tên mục tiêu</label>
                            <input 
                                className="w-full h-14 px-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-white placeholder-slate-500" 
                                value={name} onChange={e => setName(e.target.value)} placeholder="Nhập tên" autoFocus 
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Mục tiêu (VND)</label>
                            <input type="number" className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 text-white font-bold" value={target} onChange={e => setTarget(e.target.value)} placeholder="0" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Đã có (VND)</label>
                            <input type="number" className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 text-white font-bold" value={current} onChange={e => setCurrent(e.target.value)} placeholder="0" />
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button type="button" onClick={resetForm} className="flex-1 py-3.5 text-slate-400 bg-white/5 rounded-2xl font-bold hover:bg-white/10 hover:text-white transition-colors">Hủy</button>
                        <button type="submit" className="flex-1 py-3.5 text-white bg-emerald-600 rounded-2xl font-bold shadow-neon-green hover:brightness-110 transition-all">Lưu</button>
                    </div>
                </form>
            </div>
        )}

        <div className="space-y-3 pb-10">
            {goals.map(g => {
                const percent = Math.min((g.currentAmount / g.targetAmount) * 100, 100);
                return (
                    <div key={g.id} className="bg-white/5 p-5 rounded-3xl border border-white/10 relative group backdrop-blur-md hover:bg-white/10 transition-all">
                        <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-4">
                                <span className="text-3xl w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center border border-white/5 shadow-inner">{g.icon}</span>
                                <div>
                                    <h4 className="font-bold text-lg text-white">{g.name}</h4>
                                    <p className="text-xs text-slate-400 font-medium mt-0.5">{Math.round(percent)}% hoàn thành</p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => startEdit(g)} className="p-2 bg-white/5 text-slate-400 rounded-xl hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors"><Edit2 size={16} /></button>
                                <button onClick={() => onDelete(g.id)} className="p-2 bg-white/5 text-slate-400 rounded-xl hover:text-red-400 hover:bg-red-500/10 transition-colors"><Trash2 size={16} /></button>
                            </div>
                        </div>
                        
                        <div className="h-3 bg-black/20 rounded-full overflow-hidden mb-3 border border-white/5 p-0.5">
                            <div className="h-full bg-emerald-500 rounded-full transition-all duration-700 shadow-[0_0_10px_rgba(16,185,129,0.5)]" style={{ width: `${percent}%` }}></div>
                        </div>
                        
                        <div className="flex justify-between text-xs font-bold">
                            <span className="text-emerald-400 text-sm">{g.currentAmount.toLocaleString()} ₫</span>
                            <span className="text-slate-500 mt-0.5">/ {g.targetAmount.toLocaleString()} ₫</span>
                        </div>
                    </div>
                );
            })}
        </div>
      </div>
    </div>
  );
};

export default SavingsManager;