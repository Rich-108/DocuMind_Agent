
import React from 'react';
import { Square, Pause, Play, AudioLines } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface VoiceControlBarProps {
  isSpeaking: boolean;
  isPaused: boolean;
  onStop: () => void;
  onPause: () => void;
  onResume: () => void;
  theme: 'light' | 'dark';
}

export const VoiceControlBar: React.FC<VoiceControlBarProps> = ({ 
  isSpeaking, 
  isPaused, 
  onStop, 
  onPause, 
  onResume,
  theme
}) => {
  return (
    <AnimatePresence>
      {(isSpeaking || isPaused) && (
        <motion.div 
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-32 left-1/2 -translate-x-1/2 z-50"
        >
          <div className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl border border-[#3498db]/30 dark:border-[#3498db]/50 px-6 py-4 rounded-[2.5rem] flex items-center gap-6 shadow-2xl shadow-blue-500/10">
            <div className="flex items-center gap-3 pr-6 border-r border-slate-200 dark:border-slate-700">
              <div className="relative flex items-center justify-center">
                <div className="w-10 h-10 rounded-full bg-[#3498db] flex items-center justify-center">
                  <AudioLines className="w-5 h-5 text-white animate-pulse" />
                </div>
                <div className="absolute inset-0 rounded-full bg-[#3498db]/20 animate-ping"></div>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[#3498db] uppercase tracking-widest">AI Narrator</p>
                <div className="flex gap-1 mt-1">
                  {[1, 2, 3, 4].map((i) => (
                    <motion.div
                      key={i}
                      animate={{ height: isPaused ? 4 : [4, 12, 4] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.1 }}
                      className="w-1 bg-[#3498db] rounded-full"
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button 
                onClick={isPaused ? onResume : onPause}
                className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center text-slate-700 dark:text-white transition-all border border-slate-200 dark:border-slate-600 shadow-sm"
              >
                {isPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4 fill-current" />}
              </button>
              <button 
                onClick={onStop}
                className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-900/20 hover:bg-red-500 text-red-500 hover:text-white flex items-center justify-center transition-all border border-red-100 dark:border-red-900/50 shadow-sm"
              >
                <Square className="w-4 h-4 fill-current" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
