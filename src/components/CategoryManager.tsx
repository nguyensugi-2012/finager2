import React, { useState } from 'react';
import { Category, TransactionType } from '../types';
import { ArrowLeft, Plus, Trash2, Edit2, FolderTree, AlertCircle } from 'lucide-react';
import { generateId } from '../constants';

interface Props {
  categories: Category[];
  onBack: () => void;
  onAdd: (c: Category) => void;
  onUpdate: (c: Category) => void;
  onDelete: (id: string) => void;
}

const CategoryManager: React.FC<Props> = ({ categories, onBack, onAdd, onUpdate, onDelete }) => {
  const [activeTab, setActiveTab] = useState<TransactionType>(TransactionType.EXPENSE);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [formName, setFormName] = useState('');
  const [formIcon, setFormIcon] = useState('🏷️');
  const [formParentId, setFormParentId] = useState<string>('');

  const filteredCategories = categories.filter(c => c.type === activeTab);
  const parents = filteredCategories.filter(c => !c.parentId);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formName.trim()) {
        setError("Vui lòng nhập tên danh mục");
        return;
    }

    if (editingId) {
      const existing = categories.find(c => c.id === editingId);
      if (existing) {
        onUpdate({
          ...existing,
          name: formName,
          icon: formIcon || '🏷️',
          parentId: formParentId || undefined
        });
      }
      setEditingId(null);
    } else {
      onAdd({
        id: generateId(),
        name: formName,
        icon: formIcon || '🏷️',
        type: activeTab,
        parentId: formParentId || undefined
      });
    }
    resetForm();
  };

  const resetForm = () => {
    setFormName('');
    setFormIcon('🏷️');
    setFormParentId('');
    setShowAddForm(false);
    setEditingId(null);
    setError(null);
  };

  const startEdit = (c: Category) => {
    setFormName(c.name);
    setFormIcon(c.icon);
    setFormParentId(c.parentId || '');
    setEditingId(c.id);
    setShowAddForm(true);
    setError(null);
  };

  return (
    <div className="absolute inset-0 bg-[#0f172a] z-30 overflow-y-auto custom-scroll pb-20 animate-fade-in text-white">
      {/* Header */}
      <div className="bg-[#0f172a]/80 backdrop-blur-xl px-4 py-4 sticky top-0 z-10 border-b border-white/5 flex items-center gap-3">
        <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full text-slate-300 hover:text-white transition-colors">
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-xl font-bold">Quản lý Danh mục</h1>
      </div>

      <div className="p-4 space-y-4">
        {/* Tabs */}
        <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10 backdrop-blur-md">
          <button 
            onClick={() => { setActiveTab(TransactionType.EXPENSE); resetForm(); }}
            className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === TransactionType.EXPENSE ? 'bg-rose-500 text-white shadow-neon-red' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Chi tiêu
          </button>
          <button 
            onClick={() => { setActiveTab(TransactionType.INCOME); resetForm(); }}
            className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === TransactionType.INCOME ? 'bg-emerald-500 text-white shadow-neon-green' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Thu nhập
          </button>
        </div>

        {/* Add/Edit Form */}
        {showAddForm && (
           <div className="bg-[#1e293b]/60 p-5 rounded-3xl border border-white/10 animate-slide-up backdrop-blur-xl">
              <h3 className="font-bold text-white mb-4 flex items-center justify-between">
                  {editingId ? 'Sửa danh mục' : 'Thêm danh mục mới'}
              </h3>
              
              {error && (
                  <div className="mb-4 p-3 bg-red-500/10 text-red-400 rounded-xl text-sm flex items-center gap-2 border border-red-500/20">
                      <AlertCircle size={16} />
                      {error}
                  </div>
              )}

              <form onSubmit={handleSave} className="space-y-4">
                 <div className="flex gap-3">
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Icon</label>
                        <input 
                          className="w-14 h-14 text-center text-2xl bg-white/5 border border-white/10 rounded-2xl focus:ring-2 focus:ring-cyan-500 outline-none text-white transition-all" 
                          value={formIcon}
                          onChange={e => setFormIcon(e.target.value)}
                          placeholder="🏷️"
                          maxLength={2}
                        />
                    </div>
                    <div className="flex-1 space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Tên danh mục <span className="text-red-400">*</span></label>
                        <input 
                          className="w-full h-14 px-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-cyan-500 font-medium text-white placeholder-slate-600 transition-all" 
                          value={formName}
                          onChange={e => setFormName(e.target.value)}
                          placeholder="Ví dụ: Ăn uống"
                          autoFocus
                        />
                    </div>
                 </div>
                 
                 <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Danh mục cha (Tùy chọn)</label>
                    <select 
                      className="w-full p-4 border border-white/10 rounded-2xl bg-white/5 outline-none focus:ring-2 focus:ring-cyan-500 text-white appearance-none"
                      value={formParentId}
                      onChange={e => setFormParentId(e.target.value)}
                    >
                        <option value="" className="text-black">-- Không có (Danh mục chính) --</option>
                        {parents.filter(p => p.id !== editingId).map(p => (
                            <option key={p.id} value={p.id} className="text-black">{p.icon} {p.name}</option>
                        ))}
                    </select>
                 </div>

                 <div className="flex gap-3 pt-2">
                    <button type="button" onClick={resetForm} className="flex-1 py-3.5 text-slate-400 bg-white/5 rounded-2xl font-bold hover:bg-white/10 hover:text-white transition-colors">Hủy</button>
                    <button type="submit" className="flex-1 py-3.5 text-white bg-gradient-to-r from-cyan-600 to-blue-600 rounded-2xl font-bold shadow-neon-blue hover:brightness-110 transition-all">Lưu</button>
                 </div>
              </form>
           </div>
        )}

        {/* Add Button */}
        {!showAddForm && (
            <button 
              onClick={() => setShowAddForm(true)}
              className="w-full py-4 rounded-2xl border-2 border-dashed border-cyan-500/30 text-cyan-400 font-bold hover:bg-cyan-500/10 hover:border-cyan-500/50 transition-all flex items-center justify-center gap-2"
            >
               <Plus size={20} /> Thêm danh mục
            </button>
        )}

        {/* Category List */}
        <div className="space-y-3 pb-10">
            {parents.length === 0 && !showAddForm && (
                <div className="text-center py-10 flex flex-col items-center text-slate-500">
                    <FolderTree size={48} className="mb-2 opacity-50" />
                    <p>Chưa có danh mục nào.</p>
                </div>
            )}

            {parents.map(parent => {
                const subs = filteredCategories.filter(c => c.parentId === parent.id);
                
                return (
                    <div key={parent.id} className="bg-white/5 rounded-2xl border border-white/10 overflow-hidden backdrop-blur-md transition-all hover:bg-white/10">
                        {/* Parent Row */}
                        <div className="flex justify-between items-center p-4">
                            <div className="flex items-center gap-4">
                                <span className="text-3xl bg-white/5 p-2 rounded-xl">{parent.icon}</span>
                                <span className="font-bold text-lg text-slate-100">{parent.name}</span>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => startEdit(parent)} className="p-2 bg-white/5 text-slate-400 rounded-xl hover:bg-cyan-500/20 hover:text-cyan-400 transition-colors"><Edit2 size={16} /></button>
                                <button onClick={() => onDelete(parent.id)} className="p-2 bg-white/5 text-slate-400 rounded-xl hover:bg-red-500/20 hover:text-red-400 transition-colors"><Trash2 size={16} /></button>
                            </div>
                        </div>
                        
                        {/* Sub Categories */}
                        {subs.length > 0 && (
                            <div className="bg-black/20 border-t border-white/5">
                                {subs.map(sub => (
                                    <div key={sub.id} className="flex justify-between items-center pl-20 pr-4 py-3 border-t border-white/5 hover:bg-white/5 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xl opacity-70">{sub.icon}</span>
                                            <span className="text-sm font-medium text-slate-300">{sub.name}</span>
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => startEdit(sub)} className="p-1.5 bg-white/5 text-slate-500 rounded-lg hover:text-cyan-400 hover:bg-cyan-500/10"><Edit2 size={14} /></button>
                                            <button onClick={() => onDelete(sub.id)} className="p-1.5 bg-white/5 text-slate-500 rounded-lg hover:text-red-400 hover:bg-red-500/10"><Trash2 size={14} /></button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
      </div>
    </div>
  );
};

export default CategoryManager;