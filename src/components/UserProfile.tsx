import React, { useState, useRef } from 'react';
import { UserProfile } from '../types';
import { 
    Download, Upload, RefreshCw, 
    Settings, Shield, ChevronRight, Edit2, Check, X,
    AlertTriangle, FileJson, Camera, Smile, Lock, Image as ImageIcon,
    FileSpreadsheet, LogOut
} from 'lucide-react';
import { exportDataToJson, importDataFromJson, exportDataToCSV } from '../services/storageService';

interface Props {
  profile: UserProfile;
  onUpdateProfile: (p: UserProfile) => void;
  onReset: () => void;
}

const UserProfileComponent: React.FC<Props> = ({ profile, onUpdateProfile, onReset }) => {
  const [isEditing, setIsEditing] = useState(false);
  
  // Profile Edit State
  const [editName, setEditName] = useState('');
  const [avatarType, setAvatarType] = useState<'EMOJI' | 'IMAGE'>('EMOJI');
  const [tempEmoji, setTempEmoji] = useState('😎');
  const [tempImage, setTempImage] = useState('');

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  
  // Security State
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [securityStep, setSecurityStep] = useState<'ENTER_CURRENT' | 'CREATE_NEW' | 'CONFIRM_NEW'>('CREATE_NEW');
  const [pinInput, setPinInput] = useState('');
  const [firstPin, setFirstPin] = useState(''); 
  const [securityError, setSecurityError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null); // For JSON Import
  const avatarInputRef = useRef<HTMLInputElement>(null); // For Avatar Image

  // Helper to check avatar type
  const isImageAvatar = (avatarStr: string) => {
    return avatarStr.startsWith('data:image') || avatarStr.startsWith('http');
  };

  // Initialize Edit State
  const startEditing = () => {
      setEditName(profile.name);
      
      const currentIsImage = isImageAvatar(profile.avatar);
      setAvatarType(currentIsImage ? 'IMAGE' : 'EMOJI');
      
      if (currentIsImage) {
          setTempImage(profile.avatar);
          setTempEmoji('😎'); // Default fallback
      } else {
          setTempEmoji(profile.avatar);
          setTempImage(''); 
      }
      setIsEditing(true);
  };

  const handleSaveProfile = () => {
      const finalAvatar = avatarType === 'IMAGE' && tempImage ? tempImage : tempEmoji;
      
      onUpdateProfile({
          ...profile,
          name: editName,
          avatar: finalAvatar
      });
      setIsEditing(false);
  };

  const handleConfirmReset = (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      onReset();
      setShowResetConfirm(false);
  };

  // --- Security Logic ---
  const handleToggleSecurity = () => {
      if (profile.security?.enabled) {
          // Turning OFF: Require current PIN
          setSecurityStep('ENTER_CURRENT');
          setPinInput('');
          setSecurityError('');
          setShowSecurityModal(true);
      } else {
          // Turning ON: Create new PIN
          setSecurityStep('CREATE_NEW');
          setPinInput('');
          setSecurityError('');
          setShowSecurityModal(true);
      }
  };

  const handleSecuritySubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (pinInput.length !== 4) return;

      if (securityStep === 'ENTER_CURRENT') {
          if (pinInput === profile.security.pin) {
              // Correct PIN -> Disable Security
              onUpdateProfile({
                  ...profile,
                  security: { enabled: false, pin: '' }
              });
              setShowSecurityModal(false);
          } else {
              setSecurityError('Mã PIN không đúng');
              setPinInput('');
          }
      } else if (securityStep === 'CREATE_NEW') {
          setFirstPin(pinInput);
          setSecurityStep('CONFIRM_NEW');
          setPinInput('');
          setSecurityError('');
      } else if (securityStep === 'CONFIRM_NEW') {
          if (pinInput === firstPin) {
              // Match -> Enable Security
              onUpdateProfile({
                  ...profile,
                  security: { enabled: true, pin: pinInput }
              });
              setShowSecurityModal(false);
          } else {
              setSecurityError('Mã PIN không khớp, vui lòng thử lại');
              setSecurityStep('CREATE_NEW');
              setPinInput('');
          }
      }
  };

  // Handle JSON Import
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          const content = event.target?.result as string;
          if (content) {
              const success = importDataFromJson(content);
              if (success) {
                  alert("Khôi phục dữ liệu thành công! Ứng dụng sẽ tự tải lại.");
                  window.location.reload();
              } else {
                  alert("File không hợp lệ hoặc bị lỗi.");
              }
          }
      };
      reader.readAsText(file);
  };

  // Handle Avatar Image Upload & Resize
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      // Limit size to 5MB
      if (file.size > 5 * 1024 * 1024) {
          alert("File ảnh quá lớn. Vui lòng chọn ảnh dưới 5MB.");
          return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
          const img = new Image();
          img.onload = () => {
              const canvas = document.createElement('canvas');
              const ctx = canvas.getContext('2d');
              
              // Resize to max 200px
              const maxSize = 200;
              let width = img.width;
              let height = img.height;
              
              if (width > height) {
                  if (width > maxSize) {
                      height *= maxSize / width;
                      width = maxSize;
                  }
              } else {
                  if (height > maxSize) {
                      width *= maxSize / height;
                      height = maxSize;
                  }
              }
              
              canvas.width = width;
              canvas.height = height;
              ctx?.drawImage(img, 0, 0, width, height);
              
              // Convert to Base64 JPEG
              const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
              setTempImage(dataUrl);
          };
          img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
  };

  // Determine what to show in the circle
  const getDisplayAvatar = () => {
      if (isEditing) {
          return avatarType === 'IMAGE' ? (tempImage || '🖼️') : (tempEmoji || '😎');
      }
      return profile.avatar;
  };

  const currentDisplayAvatar = getDisplayAvatar();
  const isCurrentDisplayImage = isImageAvatar(currentDisplayAvatar);

  return (
    <div className="p-6 space-y-6 animate-fade-in pb-32 text-white">
      <h1 className="text-3xl font-bold pt-4">Tài khoản</h1>

      {/* Profile Card (Glass) */}
      <div className="glass-card p-8 rounded-3xl flex flex-col items-center gap-6 text-center transition-all relative overflow-hidden group">
          {/* Decorative Glow */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-50"></div>
          
          <div className="relative">
              {/* Avatar Circle */}
              <div className="w-32 h-32 bg-white/5 rounded-full flex items-center justify-center border-2 border-white/10 shadow-neon-blue overflow-hidden relative backdrop-blur-md">
                  {isCurrentDisplayImage ? (
                      <img 
                        src={currentDisplayAvatar} 
                        alt="Avatar" 
                        className="w-full h-full object-cover"
                      />
                  ) : (
                      <span className="text-6xl select-none drop-shadow-md">
                          {currentDisplayAvatar}
                      </span>
                  )}
              </div>
              
              {/* Hidden File Input */}
              <input 
                type="file" 
                ref={avatarInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleAvatarChange} 
              />

              {/* Edit/Save Button */}
              <button 
                onClick={() => {
                    if (isEditing) handleSaveProfile();
                    else startEditing();
                }}
                className={`absolute bottom-0 right-0 p-3 rounded-full shadow-lg text-white border border-white/20 transition-all z-10 backdrop-blur-md ${isEditing ? 'bg-emerald-500 hover:bg-emerald-400 shadow-neon-green' : 'bg-cyan-600 hover:bg-cyan-500 shadow-neon-blue'}`}
              >
                  {isEditing ? <Check size={18} strokeWidth={3} /> : <Edit2 size={18} />}
              </button>

              {/* Cancel Button */}
              {isEditing && (
                  <button 
                    onClick={() => setIsEditing(false)}
                    className="absolute bottom-0 -left-1 p-2.5 rounded-full shadow-sm bg-white/10 text-slate-300 hover:bg-white/20 border border-white/10 z-10 backdrop-blur-md"
                  >
                      <X size={16} />
                  </button>
              )}
          </div>
          
          <div className="w-full flex flex-col items-center max-w-xs z-10">
              {isEditing ? (
                  <div className="w-full space-y-5 animate-slide-up">
                    {/* Name Input */}
                    <input 
                        className="text-2xl font-bold text-white text-center w-full outline-none border-b border-cyan-500/50 pb-2 bg-transparent placeholder-slate-500 focus:border-cyan-400 transition-colors"
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        placeholder="Nhập tên hiển thị"
                        autoFocus
                    />

                    {/* Avatar Type Toggle */}
                    <div className="flex bg-black/20 p-1 rounded-xl border border-white/5">
                        <button 
                            type="button"
                            onClick={() => setAvatarType('EMOJI')}
                            className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-lg transition-all ${avatarType === 'EMOJI' ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                            <Smile size={14} /> Emoji
                        </button>
                        <button 
                            type="button"
                            onClick={() => setAvatarType('IMAGE')}
                            className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-lg transition-all ${avatarType === 'IMAGE' ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                            <ImageIcon size={14} /> Ảnh
                        </button>
                    </div>

                    {/* Inputs based on type */}
                    {avatarType === 'EMOJI' ? (
                         <div className="flex items-center gap-3 justify-center bg-white/5 p-3 rounded-xl border border-white/10">
                             <span className="text-xs text-slate-400 font-bold uppercase">Nhập Emoji:</span>
                             <input 
                                className="w-14 text-center text-2xl bg-black/20 border border-white/10 rounded-lg outline-none focus:ring-1 focus:ring-cyan-500 text-white"
                                value={tempEmoji}
                                onChange={e => setTempEmoji(e.target.value)}
                                maxLength={2}
                             />
                        </div>
                    ) : (
                        <button 
                            type="button"
                            onClick={() => avatarInputRef.current?.click()}
                            className="w-full py-3 bg-cyan-500/10 text-cyan-400 font-bold text-xs rounded-xl border border-cyan-500/30 hover:bg-cyan-500/20 transition-all flex items-center justify-center gap-2 shadow-neon-blue"
                        >
                            <Camera size={14} /> 
                            {tempImage ? 'Chọn ảnh khác' : 'Tải ảnh lên'}
                        </button>
                    )}
                  </div>
              ) : (
                  <>
                    <h2 className="text-2xl font-bold text-white tracking-wide">{profile.name}</h2>
                    <p className="text-sm text-cyan-200/70 font-medium">{profile.email}</p>
                  </>
              )}
          </div>
      </div>

       {/* Settings Section */}
      <div className="bg-white/5 rounded-3xl shadow-sm border border-white/5 overflow-hidden backdrop-blur-md">
          <div className="p-4 border-b border-white/5 bg-white/5">
              <h3 className="font-bold text-slate-200 flex items-center gap-2 text-sm uppercase tracking-wider">
                  <Settings size={16} className="text-cyan-400"/>
                  Bảo mật
              </h3>
          </div>
          <div className="divide-y divide-white/5">
               <div className="p-4 flex justify-between items-center cursor-pointer hover:bg-white/5 transition-colors group" onClick={handleToggleSecurity}>
                  <div className="flex items-center gap-4">
                      <div className={`p-2.5 rounded-xl transition-colors ${profile.security?.enabled ? 'bg-emerald-500/20 text-emerald-400 shadow-neon-green' : 'bg-white/5 text-slate-400'}`}>
                          <Shield size={20} />
                      </div>
                      <div>
                          <span className="text-slate-200 font-bold block text-sm">Khóa ứng dụng</span>
                          <span className="text-xs text-slate-500 group-hover:text-slate-400 transition-colors">Yêu cầu PIN khi mở app</span>
                      </div>
                  </div>
                  <div className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-300 ${profile.security?.enabled ? 'bg-emerald-500 shadow-neon-green' : 'bg-slate-700'}`}>
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${profile.security?.enabled ? 'translate-x-5' : ''}`}></div>
                  </div>
               </div>
          </div>
      </div>

      {/* Data Management Section */}
      <div className="bg-white/5 rounded-3xl shadow-sm border border-white/5 overflow-hidden backdrop-blur-md">
          <div className="p-4 border-b border-white/5 bg-white/5">
              <h3 className="font-bold text-slate-200 flex items-center gap-2 text-sm uppercase tracking-wider">
                  <FileJson size={16} className="text-orange-400"/>
                  Dữ liệu
              </h3>
          </div>
          
          <div className="divide-y divide-white/5">
               {/* Export Excel / CSV */}
              <button 
                onClick={exportDataToCSV}
                className="w-full p-4 hover:bg-white/5 flex justify-between items-center text-left transition-colors group"
              >
                  <div className="flex items-center gap-4">
                      <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/20 group-hover:bg-emerald-500/30 transition-colors">
                          <FileSpreadsheet size={20} />
                      </div>
                      <div>
                          <p className="font-bold text-slate-200 text-sm">Xuất Excel (.CSV)</p>
                          <p className="text-xs text-slate-500">Tải dữ liệu giao dịch</p>
                      </div>
                  </div>
                  <ChevronRight size={18} className="text-slate-600 group-hover:text-slate-300" />
              </button>

              {/* Export JSON */}
              <button 
                onClick={exportDataToJson}
                className="w-full p-4 hover:bg-white/5 flex justify-between items-center text-left transition-colors group"
              >
                  <div className="flex items-center gap-4">
                      <div className="p-2.5 bg-blue-500/20 text-blue-400 rounded-xl border border-blue-500/20 group-hover:bg-blue-500/30 transition-colors">
                          <Download size={20} />
                      </div>
                      <div>
                          <p className="font-bold text-slate-200 text-sm">Sao lưu (.JSON)</p>
                          <p className="text-xs text-slate-500">Lưu toàn bộ cài đặt & dữ liệu</p>
                      </div>
                  </div>
                  <ChevronRight size={18} className="text-slate-600 group-hover:text-slate-300" />
              </button>

              {/* Import */}
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="w-full p-4 hover:bg-white/5 flex justify-between items-center text-left transition-colors group"
              >
                  <div className="flex items-center gap-4">
                      <div className="p-2.5 bg-purple-500/20 text-purple-400 rounded-xl border border-purple-500/20 group-hover:bg-purple-500/30 transition-colors">
                          <Upload size={20} />
                      </div>
                      <div>
                          <p className="font-bold text-slate-200 text-sm">Khôi phục dữ liệu</p>
                          <p className="text-xs text-slate-500">Tải lên file sao lưu JSON</p>
                      </div>
                  </div>
                  <ChevronRight size={18} className="text-slate-600 group-hover:text-slate-300" />
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept=".json" 
                onChange={handleFileUpload}
              />

              {/* Reset */}
              <button 
                onClick={() => setShowResetConfirm(true)}
                className="w-full p-4 hover:bg-red-500/10 flex justify-between items-center text-left group transition-colors"
              >
                  <div className="flex items-center gap-4">
                      <div className="p-2.5 bg-red-500/20 text-red-500 rounded-xl border border-red-500/20 group-hover:bg-red-500/30 transition-colors shadow-neon-red">
                          <RefreshCw size={20} />
                      </div>
                      <div>
                          <p className="font-bold text-red-400 text-sm">Đặt lại ứng dụng</p>
                          <p className="text-xs text-red-500/70">Xóa toàn bộ dữ liệu</p>
                      </div>
                  </div>
                  <ChevronRight size={18} className="text-slate-600 group-hover:text-red-400" />
              </button>
          </div>
      </div>

      <div className="text-center pt-6 opacity-60">
          <p className="text-sm font-bold text-cyan-400">Finager</p>
          <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Build 2025 • Liquid Glass</p>
      </div>

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-6">
              <div className="bg-[#0f172a] border border-red-500/30 w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-slide-up text-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-red-500/5"></div>
                  <div className="relative z-10">
                      <div className="w-16 h-16 bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mx-auto mb-5 border border-red-500/30 shadow-neon-red animate-pulse">
                          <AlertTriangle size={32} />
                      </div>
                      <h3 className="text-xl font-bold text-white mb-2">Xóa toàn bộ dữ liệu?</h3>
                      <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                          Hành động này sẽ xóa vĩnh viễn tất cả giao dịch, tài khoản và cài đặt. Dữ liệu không thể khôi phục.
                      </p>
                      <div className="flex gap-3">
                          <button 
                            onClick={() => setShowResetConfirm(false)}
                            className="flex-1 py-3.5 text-slate-300 bg-white/5 border border-white/10 rounded-2xl font-bold hover:bg-white/10 transition-colors"
                          >
                              Hủy
                          </button>
                          <button 
                            onClick={handleConfirmReset}
                            className="flex-1 py-3.5 text-white bg-red-600 rounded-2xl font-bold hover:bg-red-500 shadow-neon-red transition-all"
                          >
                              Xóa ngay
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Security PIN Setup Modal */}
      {showSecurityModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-6">
              <div className="bg-[#0f172a] border border-cyan-500/30 w-full max-w-xs rounded-3xl p-6 shadow-2xl animate-slide-up text-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-cyan-500/5"></div>
                  <div className="relative z-10">
                      <div className="w-14 h-14 bg-cyan-500/20 text-cyan-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-cyan-500/30 shadow-neon-blue">
                          <Lock size={24} />
                      </div>
                      
                      <h3 className="text-lg font-bold text-white mb-1">
                          {securityStep === 'ENTER_CURRENT' && 'Nhập mã PIN hiện tại'}
                          {securityStep === 'CREATE_NEW' && 'Tạo mã PIN mới'}
                          {securityStep === 'CONFIRM_NEW' && 'Xác nhận mã PIN'}
                      </h3>
                      <p className="text-xs text-slate-400 mb-5">
                          {securityStep === 'ENTER_CURRENT' && 'Để tắt tính năng khóa'}
                          {securityStep === 'CREATE_NEW' && 'Mã PIN gồm 4 chữ số'}
                          {securityStep === 'CONFIRM_NEW' && 'Nhập lại mã PIN vừa tạo'}
                      </p>

                      <form onSubmit={handleSecuritySubmit}>
                          <input 
                            type="password"
                            inputMode="numeric"
                            maxLength={4}
                            autoFocus
                            value={pinInput}
                            onChange={(e) => {
                                const val = e.target.value.replace(/[^0-9]/g, '');
                                setPinInput(val);
                            }}
                            className="w-full text-center text-3xl tracking-[0.5em] font-bold py-3 bg-white/5 border-b-2 border-cyan-500/50 focus:border-cyan-400 outline-none text-white mb-2 rounded-t-lg transition-colors"
                            placeholder="••••"
                          />
                          
                          {securityError && (
                              <p className="text-xs text-red-400 font-bold mb-3 bg-red-500/10 py-1 rounded-lg border border-red-500/20">{securityError}</p>
                          )}

                          <div className="flex gap-3 mt-5">
                              <button 
                                type="button"
                                onClick={() => { setShowSecurityModal(false); setPinInput(''); }}
                                className="flex-1 py-2.5 text-slate-400 bg-white/5 border border-white/5 rounded-xl text-sm font-bold hover:text-white hover:bg-white/10"
                              >
                                  Hủy
                              </button>
                              <button 
                                type="submit"
                                disabled={pinInput.length !== 4}
                                className="flex-1 py-2.5 text-white bg-cyan-600 rounded-xl text-sm font-bold shadow-neon-blue hover:bg-cyan-500 disabled:opacity-50 disabled:shadow-none transition-all"
                              >
                                  Tiếp tục
                              </button>
                          </div>
                      </form>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default UserProfileComponent;