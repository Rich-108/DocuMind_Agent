
import React from 'react';
import { ActionItem } from '../types';
import { X, CheckCircle, Clock, User, Calendar, FileText, CheckCircle2, Circle, Volume2, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Skeleton } from './Skeleton';

interface TaskHubProps {
  isOpen: boolean;
  onClose: () => void;
  isLoading?: boolean;
  loadingStatus?: string;
  tasks: ActionItem[];
  onToggleStatus: (id: string) => void;
  onSourceClick: (filename: string) => void;
  onListenAll?: () => void;
  theme: 'light' | 'dark';
}

export const TaskHub: React.FC<TaskHubProps> = ({ isOpen, onClose, isLoading, loadingStatus, tasks, onToggleStatus, onSourceClick, onListenAll, theme }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 dark:bg-black/80 backdrop-blur-sm z-40"
          />
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full max-w-3xl bg-white dark:bg-[#0F172A] border-l border-[#E2E8F0] dark:border-slate-800 z-50 flex flex-col shadow-2xl transition-colors"
          >
            <div className="p-8 border-b border-[#F1F5F9] dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900/50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center border border-blue-100 dark:border-blue-900/50">
                  <CheckCircle className="w-6 h-6 text-[#3498db]" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#0F172A] dark:text-white uppercase tracking-tighter">Master Task Hub</h2>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest">Global Action Items Tracker</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {tasks.length > 0 && onListenAll && !isLoading && (
                  <button 
                    onClick={onListenAll}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[#3498db] border border-blue-200 dark:border-blue-900/50 hover:bg-[#3498db] hover:text-white transition-all text-[10px] font-bold uppercase tracking-widest"
                  >
                    <Volume2 className="w-4 h-4" />
                    Listen All
                  </button>
                )}
                <button 
                  onClick={onClose}
                  className="p-3 text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl transition-all"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 no-scrollbar bg-slate-50 dark:bg-slate-900/30">
              {isLoading ? (
                <div className="space-y-8">
                  <div className="flex items-center gap-3">
                    <Loader2 className="w-5 h-5 animate-spin text-[#3498db]" />
                    <span className="text-xs font-bold text-[#3498db] uppercase tracking-widest">{loadingStatus}</span>
                  </div>
                  <div className="space-y-4">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className="flex items-center gap-4 bg-white dark:bg-slate-800/50 p-4 rounded-xl border border-transparent">
                        <Skeleton variant="circle" className="w-6 h-6 shrink-0" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-3 w-3/4" />
                          <Skeleton className="h-2 w-1/4" />
                        </div>
                        <Skeleton variant="rect" className="w-20 h-8" />
                        <Skeleton variant="rect" className="w-24 h-8" />
                      </div>
                    ))}
                  </div>
                </div>
              ) : tasks.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center">
                  <div className="w-20 h-20 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center mb-6 shadow-sm">
                    <Clock className="w-10 h-10 text-slate-200 dark:text-slate-700" />
                  </div>
                  <h3 className="text-[#0F172A] dark:text-white font-bold uppercase tracking-widest mb-2">Queue Empty</h3>
                  <p className="text-slate-500 dark:text-slate-500 text-xs font-medium max-w-xs">
                    No action items identified. Use Global Action Scan to extract data from your documents.
                  </p>
                </div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4 }}
                  className="space-y-4"
                >
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest border-b border-[#E2E8F0] dark:border-slate-800">
                        <th className="pb-4 px-4">Status</th>
                        <th className="pb-4 px-4">Action Item</th>
                        <th className="pb-4 px-4">Assignee</th>
                        <th className="pb-4 px-4">Deadline</th>
                        <th className="pb-4 px-4">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {tasks.map((task) => (
                        <tr key={task.id} className="group hover:bg-white dark:hover:bg-slate-800/50 transition-colors">
                          <td className="py-4 px-4">
                            <button 
                              onClick={() => onToggleStatus(task.id)}
                              className={`flex items-center gap-2 p-1.5 rounded-lg transition-all ${
                                task.status === 'Completed' ? 'text-green-500' : 'text-slate-300 dark:text-slate-700 hover:text-[#3498db]'
                              }`}
                            >
                              {task.status === 'Completed' ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                            </button>
                          </td>
                          <td className="py-4 px-4">
                            <p className={`text-sm font-medium ${task.status === 'Completed' ? 'text-slate-400 dark:text-slate-600 line-through' : 'text-[#0F172A] dark:text-[#E2E8F0]'}`}>
                              {task.description}
                            </p>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                              <User className="w-3 h-3" />
                              {task.assignee}
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2 text-[11px] font-bold text-[#3498db] bg-blue-50 dark:bg-blue-900/30 px-2 py-1 rounded-md border border-blue-100 dark:border-blue-900/50 whitespace-nowrap">
                              <Calendar className="w-3 h-3" />
                              {task.deadline}
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <button 
                              onClick={() => onSourceClick(task.source)}
                              className="flex items-center gap-2 text-[10px] font-bold uppercase text-slate-400 hover:text-[#3498db] transition-colors bg-white dark:bg-slate-800 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 shadow-sm"
                            >
                              <FileText className="w-3 h-3" />
                              {task.source.split('.pdf')[0]}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </motion.div>
              )}
            </div>

            <div className="p-8 border-t border-[#F1F5F9] dark:border-slate-800 bg-white dark:bg-slate-900/50">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-slate-500">
                <div className="flex gap-6">
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    Total: {tasks.length}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500"></span>
                    Completed: {tasks.filter(t => t.status === 'Completed').length}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  Live Tracker Active
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
