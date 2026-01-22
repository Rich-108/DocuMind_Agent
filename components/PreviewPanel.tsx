
import React, { useMemo, useEffect, useState } from 'react';
import { DocFile } from '../types';
import { FileText, X, ShieldCheck, Loader2, Volume2, Database, AlertCircle, ArrowLeft, Search, Quote } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface PreviewPanelProps {
  file: DocFile | null;
  highlightText?: string | null;
  onClose: () => void;
  onListen: (file: DocFile) => void;
  isNarrationLoading?: boolean;
  theme: 'light' | 'dark';
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const PreviewPanel: React.FC<PreviewPanelProps> = ({ 
  file, 
  highlightText, 
  onClose, 
  onListen,
  isNarrationLoading,
  theme,
  isMobileOpen,
  onCloseMobile
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isIframeLoading, setIsIframeLoading] = useState(true);

  useEffect(() => {
    if (file) {
      setIsIframeLoading(true);
      const base64Data = file.base64.split(',')[1];
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setBlobUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setBlobUrl(null);
    }
  }, [file]);

  const finalUrl = useMemo(() => {
    if (!blobUrl) return null;
    // We use search term directly without quotes as most browser viewers handle 
    // it better in a URL fragment. We also add view=FitH to ensure scrolling.
    if (highlightText) {
      return `${blobUrl}#view=FitH&search=${encodeURIComponent(highlightText)}`;
    }
    return blobUrl;
  }, [blobUrl, highlightText]);

  const panelClasses = `
    h-full border-l border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col overflow-hidden shrink-0 transition-all duration-300
    ${isMobileOpen ? 'fixed inset-0 z-[60]' : 'lg:w-[450px] xl:w-[550px]'}
  `;

  if (!file) return (
    <div className={panelClasses}>
      {isMobileOpen && (
        <button onClick={onCloseMobile} className="absolute top-6 right-6 p-2 bg-white dark:bg-slate-800 rounded-full shadow-xl border border-slate-100 dark:border-slate-700 text-slate-400 hover:text-red-500 z-50">
          <X className="w-6 h-6" />
        </button>
      )}
      <div className="flex-1 flex flex-col items-center justify-center p-8 sm:p-12 text-center bg-slate-50 dark:bg-[#0F172A] relative overflow-hidden">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center max-w-[320px] relative z-10"
        >
          <div className="relative mb-12">
            <div className="w-28 h-28 rounded-[2.5rem] bg-white dark:bg-slate-800 flex items-center justify-center border border-slate-100 dark:border-slate-700 shadow-2xl relative z-10 rotate-3">
              <Database className="w-12 h-12 text-[#3498db]" />
            </div>
            <div className="absolute inset-0 rounded-[2.5rem] bg-blue-500/10 animate-ping" />
            <div className="absolute inset-0 rounded-[2.5rem] bg-blue-500/5 animate-pulse scale-150" />
            
            <motion.div 
              animate={{ x: [-15, 0, -15] }}
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
              className="absolute -left-28 top-1/2 -translate-y-1/2 hidden lg:flex flex-col items-center gap-2"
            >
              <ArrowLeft className="w-10 h-10 text-[#3498db]" />
              <span className="text-[10px] font-black text-[#3498db] uppercase tracking-[0.2em] whitespace-nowrap">Load Data</span>
            </motion.div>
          </div>

          <h3 className="text-base font-black text-slate-800 dark:text-white uppercase tracking-[0.25em] mb-4">Core Repository</h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-bold uppercase tracking-wider mb-8">
            Select a forensic asset from your library to initiate real-time preview and analysis.
          </p>

          <div className="w-full space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 opacity-40">
                <div className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-700" />
                <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-700 rounded-full" />
              </div>
            ))}
          </div>
        </motion.div>
        
        <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#3498db 1px, transparent 0)', backgroundSize: '24px 24px' }} />
      </div>
    </div>
  );

  return (
    <motion.div 
      initial={isMobileOpen ? { y: '100%' } : { opacity: 0, x: 20 }}
      animate={isMobileOpen ? { y: 0 } : { opacity: 1, x: 0 }}
      exit={isMobileOpen ? { y: '100%' } : { opacity: 0, x: 20 }}
      className={panelClasses}
    >
      <div className="p-4 border-b border-[#F1F5F9] dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900 shrink-0">
        <div className="flex items-center gap-3 overflow-hidden flex-1">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center border border-blue-100 dark:border-blue-900/50 shrink-0">
            <FileText className="w-5 h-5 text-[#3498db]" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-black text-slate-700 dark:text-white truncate block uppercase tracking-tight">{file.name}</span>
            <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">{file.category}</span>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0 ml-4">
          <button 
            onClick={() => onListen(file)}
            disabled={isNarrationLoading}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[10px] font-black text-[#3498db] border border-blue-200/50 dark:border-blue-900/50 uppercase tracking-widest hover:bg-[#3498db] hover:text-white transition-all disabled:opacity-50"
          >
            {isNarrationLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Volume2 size={16} />}
            <span className="hidden xs:inline">Narrate</span>
          </button>
          
          <button onClick={isMobileOpen ? onCloseMobile : onClose} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
            <X size={20} />
          </button>
        </div>
      </div>
      
      <div className="flex-1 bg-slate-100 dark:bg-black overflow-hidden flex flex-col relative">
        <AnimatePresence>
          {isIframeLoading && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-white dark:bg-slate-900 z-10"
            >
              <Loader2 className="w-8 h-8 animate-spin text-[#3498db] mb-4" />
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Syncing Forensic Stream</span>
            </motion.div>
          )}
        </AnimatePresence>
        
        {!finalUrl ? (
          <div className="flex-1 flex items-center justify-center bg-white dark:bg-slate-900">
            <Loader2 className="w-6 h-6 animate-spin text-[#3498db]" />
          </div>
        ) : (
          <iframe 
            key={finalUrl} // Crucial: Key change forces iframe to reload and re-trigger PDF search highlight
            src={finalUrl} 
            onLoad={() => setIsIframeLoading(false)}
            className="w-full h-full border-none"
            title="Forensic PDF Viewer"
          />
        )}

        {/* Forensic Snippet Explorer Overlay */}
        <AnimatePresence>
          {highlightText && (
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="absolute bottom-6 left-6 right-6 p-5 rounded-2xl bg-white/95 dark:bg-slate-800/95 backdrop-blur-md border border-orange-200 dark:border-orange-900/50 shadow-2xl z-20 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                    <Search className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <span className="text-[10px] font-black text-orange-600 dark:text-orange-400 uppercase tracking-[0.2em]">Snippet Intelligence Sync</span>
                </div>
                <button 
                  onClick={() => onClose()} // This clears the highlight state
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md transition-colors"
                >
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
              <div className="flex gap-3 items-start">
                <Quote className="w-5 h-5 text-slate-200 dark:text-slate-700 shrink-0 mt-1" />
                <p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200 leading-relaxed italic">
                  "{highlightText}"
                </p>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex-1 h-1 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 1.5 }}
                    className="h-full bg-orange-500"
                  />
                </div>
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Auto-Highlighting Active</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      <div className="p-4 bg-white dark:bg-slate-900 border-t border-[#F1F5F9] dark:border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
          <ShieldCheck className="w-4 h-4 text-green-500" />
          Verified Secure Analysis
        </div>
        <div className="flex items-center gap-3">
          {highlightText && (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 text-[9px] font-black text-[#3498db] border border-blue-200/50 dark:border-blue-900/50 uppercase tracking-widest shadow-sm">
              <AlertCircle className="w-3.5 h-3.5" />
              Intelligence Map: {file.name.split('.pdf')[0]}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
