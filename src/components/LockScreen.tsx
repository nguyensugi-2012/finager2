import React, { useState, useEffect } from 'react';
import { Lock, Unlock, Delete } from 'lucide-react';

interface Props {
  correctPin: string;
  onUnlock: () => void;
}

const LockScreen: React.FC<Props> = ({ correctPin, onUnlock }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (pin.length === 4) {
      if (pin === correctPin) {
        setTimeout(onUnlock, 150);
      } else {
        setError(true);
        setTimeout(() => {
          setPin('');
          setError(false);
        }, 500);
      }
    }
  }, [pin, correctPin, onUnlock]);

  const handleNumClick = (num: string) => {
    if (pin.length < 4) {
      setPin(prev => prev + num);
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#020617] flex flex-col items-center justify-center text-white overflow-hidden">
      {/* Liquid Background */}
      <div className="absolute inset-0 pointer-events-none opacity-30">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-purple-900 rounded-full blur-[100px] animate-blob"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-cyan-900 rounded-full blur-[100px] animate-blob" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="relative z-10 flex flex-col items-center gap-6 animate-fade-in w-full max-w-sm px-6">
        
        {/* Lock Icon & Text */}
        <div className="flex flex-col items-center gap-3 mb-4">
            <div className={`w-20 h-20 rounded-3xl flex items-center justify-center transition-all duration-300 shadow-[0_0_30px_rgba(0,0,0,0.5)] border border-white/10 backdrop-blur-xl ${
                error 
                ? 'bg-red-500/20 text-red-500 border-red-500/50 shadow-neon-red animate-shake' 
                : 'bg-white/5 text-cyan-400 border-cyan-500/30 shadow-neon-blue'
            }`}>
              <Lock size={36} strokeWidth={2.5} />
            </div>
            <div className="text-center">
                <h2 className="text-2xl font-bold tracking-tight text-white drop-shadow-md">SmartWallet Locked</h2>
                <p className="text-cyan-200/60 text-sm font-medium mt-1">Vui lòng nhập mã PIN bảo mật</p>
            </div>
        </div>

        {/* PIN Dots */}
        <div className="flex gap-6 mb-8 h-8 items-center">
          {[0, 1, 2, 3].map((i) => (
            <div 
              key={i} 
              className={`w-4 h-4 rounded-full transition-all duration-300 border ${
                pin.length > i 
                  ? (error ? 'bg-red-500 border-red-500 shadow-neon-red scale-110' : 'bg-cyan-400 border-cyan-400 shadow-neon-blue scale-110') 
                  : 'bg-white/10 border-white/20'
              }`}
            />
          ))}
        </div>

        {/* Glass Numpad */}
        <div className="grid grid-cols-3 gap-5 w-full">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button
              key={num}
              onClick={() => handleNumClick(num.toString())}
              className="aspect-square rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-cyan-500/30 flex items-center justify-center text-3xl font-bold transition-all active:scale-90 active:bg-cyan-500/20 active:text-cyan-300 shadow-lg backdrop-blur-md group"
            >
              <span className="group-hover:drop-shadow-[0_0_5px_rgba(6,182,212,0.8)] transition-all">{num}</span>
            </button>
          ))}
          
          <div className="aspect-square"></div> {/* Spacer */}
          
          <button
            onClick={() => handleNumClick('0')}
            className="aspect-square rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-cyan-500/30 flex items-center justify-center text-3xl font-bold transition-all active:scale-90 active:bg-cyan-500/20 active:text-cyan-300 shadow-lg backdrop-blur-md group"
          >
            <span className="group-hover:drop-shadow-[0_0_5px_rgba(6,182,212,0.8)] transition-all">0</span>
          </button>
          
          <button
            onClick={handleDelete}
            className="aspect-square rounded-2xl bg-transparent hover:bg-red-500/10 border border-transparent hover:border-red-500/30 flex items-center justify-center text-slate-500 hover:text-red-400 transition-all active:scale-90"
          >
            <Delete size={32} strokeWidth={2} />
          </button>
        </div>
        
        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-4">Secured by SmartWallet</p>
      </div>
    </div>
  );
};

export default LockScreen;