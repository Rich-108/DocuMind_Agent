
import React, { useState, useMemo } from 'react';
import { DocFile } from '../types';
import { Trash2, FileText, Database, ShieldCheck, Layers, ClipboardList, Zap, Plus, Search, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Skeleton } from './Skeleton';

interface SidebarProps {
  files: DocFile[];
  onUpload: (files: FileList) => void;
  onDelete: (id: string) => void;
  selectedFileId: string | null;
  onSelectFile: (id: string) => void;
  isCitationMode: boolean;
  onToggleCitation: () => void;
  isComparisonMode: boolean;
  onToggleComparison: () => void;
  comparisonIds: string[];
  onExtractTasks: () => void;
  onOpenTaskHub: () => void;
  onNewChat: () => void;
  taskCount: number;
  theme: 'light' | 'dark';
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileMenuOpen?: boolean;
  onCloseMobile?: () => void;
}

type SortBy = 'name' | 'date' | 'size';

export const Sidebar: React.FC<SidebarProps> = ({ 
  files, onUpload, onDelete, selectedFileId, onSelectFile, isCitationMode, onToggleCitation,
  isComparisonMode, onToggleComparison, comparisonIds, onExtractTasks, onOpenTaskHub, onNewChat, taskCount, theme, isCollapsed, onToggleCollapse,
  isMobileMenuOpen, onCloseMobile
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('date');

  const filteredAndSortedFiles = useMemo(() => {
    let result = files.filter(f => f.name.toLowerCase().includes(searchTerm.toLowerCase()));
    
    result.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'date') return new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime();
      if (sortBy === 'size') return b.size - a.size;
      return 0;
    });
    
    return result;
  }, [files, searchTerm, sortBy]);

  const isActuallyCollapsed = isCollapsed && !isMobileMenuOpen;

  const sidebarVariants = {
    expanded: { x: 0, width: 320 },
    collapsed: { x: 0, width: 84 },
    mobileHidden: { x: '-100%', width: 320 }
  };

  return (
    <motion.div 
      initial={isMobileMenuOpen ? "mobileHidden" : (isActuallyCollapsed ? "collapsed" : "expanded")}
      animate={isMobileMenuOpen ? "expanded" : (isActuallyCollapsed ? "collapsed" : "expanded")}
      variants={sidebarVariants}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className={`bg-white dark:bg-slate-900 flex flex-col h-full z-50 shrink-0 border-r border-[#E2E8F0] dark:border-slate-800 transition-colors relative overflow-hidden ${isMobileMenuOpen ? 'fixed left-0 top-0 shadow-2xl' : 'hidden lg:flex'}`}
    >
      <div className="p-6 border-b border-[#F1F5F9] dark:border-slate-800 flex items-center justify-between">
        <div className={`flex items-center gap-3 ${isActuallyCollapsed ? 'justify-center w-full' : ''}`}>
          <div className="w-9 h-9 rounded-xl bg-[#3498db] flex items-center justify-center shadow-lg shadow-blue-500/20 shrink-0">
            <ShieldCheck className="text-white w-5 h-5 stroke-[2.5]" />
          </div>
          {!isActuallyCollapsed && (
            <div className="whitespace-nowrap">
              <h1 className="text-sm font-black text-[#0F172A] dark:text-white uppercase tracking-tighter">DocuMind</h1>
              <p className="text-[8px] text-slate-500 dark:text-slate-500 font-black uppercase tracking-[0.2em]">Master Edition</p>
            </div>
          )}
        </div>
        {!isActuallyCollapsed && (
          <button 
            onClick={isMobileMenuOpen ? onCloseMobile : onToggleCollapse}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isMobileMenuOpen ? <X size={20} /> : <ChevronLeft size={20} />}
          </button>
        )}
      </div>

      <div className="p-4 space-y-4">
        <button 
          onClick={onNewChat}
          className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all border ${
            isActuallyCollapsed 
              ? 'justify-center border-transparent bg-slate-100 dark:bg-slate-800 text-[#3498db]' 
              : 'border-[#E2E8F0] dark:border-slate-800 hover:border-[#3498db] text-slate-700 dark:text-slate-300'
          }`}
          title="New Investigation"
        >
          <Plus size={20} className="shrink-0" />
          {!isActuallyCollapsed && <span className="text-xs font-bold uppercase tracking-widest">New Session</span>}
        </button>

        {!isActuallyCollapsed && (
          <div className="space-y-4">
            <label className="group relative flex flex-col items-center justify-center w-full h-20 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-900/50 hover:bg-white dark:hover:bg-slate-800 hover:border-[#3498db] transition-all cursor-pointer">
              <div className="flex flex-col items-center gap-1">
                <Database className="w-5 h-5 text-slate-400 group-hover:text-[#3498db]" />
                <p className="text-[9px] text-slate-500 dark:text-slate-400 font-black uppercase tracking-widest">Ingest PDF</p>
              </div>
              <input type="file" multiple accept=".pdf" className="hidden" onChange={(e) => e.target.files && onUpload(e.target.files)} />
            </label>

            <div className="flex gap-2">
              <button 
                onClick={onToggleComparison}
                className={`flex-1 py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 border text-[9px] font-black uppercase tracking-widest transition-all ${
                  isComparisonMode ? 'bg-[#3498db] border-[#3498db] text-white shadow-lg shadow-blue-500/20' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-[#3498db]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> Compare
              </button>
              <button 
                onClick={onExtractTasks}
                disabled={files.length === 0}
                className="flex-1 py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 bg-[#3498db] text-white border border-[#3498db] text-[9px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/20 disabled:opacity-30 transition-all hover:bg-[#2980b9]"
              >
                <Zap className="w-3.5 h-3.5" /> Scan
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-2 no-scrollbar">
        {!isActuallyCollapsed && (
          <div className="mb-4 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Filter library..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-lg py-2 pl-9 pr-4 text-[11px] font-medium outline-none focus:border-[#3498db] transition-all"
            />
          </div>
        )}

        <div className="space-y-1.5">
          {filteredAndSortedFiles.map(file => {
            const isSelected = isComparisonMode ? comparisonIds.includes(file.id) : selectedFileId === file.id;
            return (
              <div 
                key={file.id}
                onClick={() => onSelectFile(file.id)}
                className={`group flex items-center gap-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                  isSelected 
                    ? 'bg-blue-50 dark:bg-blue-900/20 border-[#3498db]/30' 
                    : 'bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50'
                } ${isActuallyCollapsed ? 'justify-center' : ''}`}
                title={file.name}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                  isSelected ? 'bg-[#3498db] text-white border-[#3498db]' : 'bg-white dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-100 dark:border-slate-800'
                }`}>
                  {file.category === 'Analyzing...' ? (
                    <div className="w-4 h-4 rounded-full border-2 border-[#3498db] border-t-transparent animate-spin" />
                  ) : (
                    <FileText size={16} />
                  )}
                </div>
                
                {!isActuallyCollapsed && (
                  <div className="flex-1 min-w-0">
                    <p className={`text-[12px] font-bold truncate ${isSelected ? 'text-[#3498db]' : 'text-slate-700 dark:text-slate-300'}`}>{file.name}</p>
                    <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest">{file.category}</p>
                  </div>
                )}

                {!isActuallyCollapsed && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); onDelete(file.id); }}
                    className="p-1.5 text-slate-300 dark:text-slate-700 hover:text-red-500 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-[#F1F5F9] dark:border-slate-800 bg-white dark:bg-slate-900">
        <button 
          onClick={onOpenTaskHub}
          className={`w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:border-[#3498db] transition-all flex items-center group ${isActuallyCollapsed ? 'p-3 aspect-square justify-center' : 'p-3 justify-between'}`}
          title="Task Tracker"
        >
          <div className="flex items-center gap-3 min-w-0">
            <ClipboardList className="text-[#3498db] shrink-0 w-5 h-5" />
            {!isActuallyCollapsed && <span className="text-[11px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest truncate">Action Items</span>}
          </div>
          {!isActuallyCollapsed && taskCount > 0 && (
            <span className="bg-[#3498db] text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-lg shadow-blue-500/30">
              {taskCount}
            </span>
          )}
        </button>
        {isActuallyCollapsed && (
          <button 
            onClick={onToggleCollapse}
            className="mt-4 w-full p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 flex justify-center transition-colors"
          >
            <ChevronRight size={20} />
          </button>
        )}
      </div>
    </motion.div>
  );
};
