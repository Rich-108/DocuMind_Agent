
import React, { useRef, useEffect, useState } from 'react';
import { Message, DocFile, Language } from '../types';
// Added ShieldCheck to the lucide-react imports
import { Send, Bot, User, Loader2, Sparkles, Volume2, Copy, Check, FileText, ListChecks, Languages, Mic, Type, AlertCircle, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Skeleton } from './Skeleton';

interface ChatAreaProps {
  messages: Message[];
  isLoading: boolean;
  loadingStatus: string;
  onSendMessage: (text: string) => void;
  onUpload: (files: FileList) => void;
  onCitationClick: (filename: string, phrase?: string) => void;
  onListen: (text: string) => void;
  hasFiles: boolean;
  isTranslateOn: boolean;
  onToggleTranslate: () => void;
  isPlainTextMode: boolean;
  onTogglePlainText: () => void;
  selectedLanguage: Language;
  theme: 'light' | 'dark';
}

export const ChatArea: React.FC<ChatAreaProps> = ({ 
  messages, isLoading, loadingStatus, onSendMessage, onUpload, onCitationClick, onListen, hasFiles, isTranslateOn, onToggleTranslate, isPlainTextMode, onTogglePlainText, selectedLanguage, theme
}) => {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = selectedLanguage.code;

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => prev + (prev ? ' ' : '') + transcript);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => setIsListening(false);
      recognitionRef.current.onerror = () => setIsListening(false);
    }
  }, [selectedLanguage.code]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else if (recognitionRef.current) {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input);
      setInput('');
    }
  };

  const renderContent = (content: string) => {
    let sanitizedContent = content;
    if (isPlainTextMode) {
      sanitizedContent = content
        .replace(/#{1,6}\s?/g, '')
        .replace(/\*\*\*(.*?)\*\*\*/g, '$1')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/\*(.*?)\*/g, '$1')
        .replace(/_{1,3}(.*?)_{1,3}/g, '$1')
        .replace(/`{1,3}(.*?)`{1,3}/gs, '$1')
        .replace(/^\s*[-*+]\s+/gm, '• ')
        .trim();
    }

    const citationRegex = /\[(.*?\.pdf)(?:\|(.*?))?\]/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = citationRegex.exec(sanitizedContent)) !== null) {
      if (match.index > lastIndex) {
        parts.push(sanitizedContent.substring(lastIndex, match.index));
      }
      const filename = match[1];
      const phrase = match[2];
      parts.push(
        <button 
          key={match.index} 
          onClick={() => onCitationClick(filename, phrase)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 mx-0.5 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-[#3498db] border border-blue-200/50 dark:border-blue-900/50 text-[10px] font-black uppercase tracking-widest hover:bg-[#3498db] hover:text-white transition-all shadow-sm"
        >
          <FileText className="w-3 h-3" />
          {filename}
        </button>
      );
      lastIndex = citationRegex.lastIndex;
    }
    if (lastIndex < sanitizedContent.length) {
      parts.push(sanitizedContent.substring(lastIndex));
    }
    return <div className="whitespace-pre-wrap leading-relaxed font-medium">{parts.length > 0 ? parts : sanitizedContent}</div>;
  };

  const quickActions = [
    { label: 'Summarize All', icon: <Sparkles className="w-3.5 h-3.5" />, prompt: "Perform a high-level forensic summary of all uploaded documents. Highlight cross-document synergies." },
    { label: 'Theme Map', icon: <AlertCircle className="w-3.5 h-3.5" />, prompt: "Map the recurring technical or strategic themes across these assets." },
    { label: 'Timeline Scrape', icon: <ListChecks className="w-3.5 h-3.5" />, prompt: "Identify every specific deadline, milestone, or date mentioned across all files." }
  ];

  return (
    <div className="flex-1 flex flex-col h-full bg-professional dark:bg-[#0F172A] relative transition-colors">
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-8 md:px-12 py-8 space-y-8 no-scrollbar">
        <AnimatePresence mode="popLayout">
          {messages.map((msg) => (
            <motion.div 
              key={msg.id} 
              initial={{ opacity: 0, y: 12 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ duration: 0.4, ease: "easeOut" }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex gap-4 w-full max-w-[95%] sm:max-w-[85%] md:max-w-[75%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-lg border transition-colors ${
                  msg.role === 'user' ? 'bg-[#3498db] text-white border-blue-400' : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-100 dark:border-slate-700'
                }`}>
                  {msg.role === 'user' ? <User className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5 text-[#3498db]" />}
                </div>
                <div className="relative group/msg min-w-0">
                  <div className={`p-4 sm:p-5 rounded-2xl text-[14px] shadow-md border ${
                    msg.role === 'user' 
                    ? 'bg-[#3498db] text-white border-blue-400 rounded-tr-none' 
                    : 'bg-white dark:bg-slate-800 text-[#0F172A] dark:text-[#E2E8F0] border-slate-100 dark:border-slate-700 rounded-tl-none'
                  }`}>
                    {renderContent(msg.content)}
                  </div>
                  {msg.role === 'assistant' && (
                    <div className="absolute -bottom-8 left-0 flex items-center gap-1 opacity-0 group-hover/msg:opacity-100 transition-all duration-300">
                      <button onClick={() => onListen(msg.content)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 transition-colors" title="Narrate with Gemini">
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => { navigator.clipboard.writeText(msg.content); setCopiedId(msg.id); setTimeout(() => setCopiedId(null), 2000); }} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 transition-colors">
                        {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
          {isLoading && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex justify-start">
              <div className="flex gap-4 w-full max-w-[85%] items-start">
                <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-sm">
                  <Loader2 className="w-5 h-5 animate-spin text-[#3498db]" />
                </div>
                <div className="flex-1 space-y-4 pt-1">
                  <span className="text-[10px] font-black text-[#3498db] uppercase tracking-[0.2em]">{loadingStatus}</span>
                  <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-5 rounded-2xl rounded-tl-none space-y-4 shadow-sm">
                    <Skeleton className="h-2.5 w-5/6 rounded-full" />
                    <Skeleton className="h-2.5 w-full rounded-full" />
                    <Skeleton className="h-2.5 w-4/6 rounded-full" />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="px-4 sm:px-6 py-6 bg-white dark:bg-[#0F172A] border-t border-[#E2E8F0] dark:border-slate-800">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center justify-between gap-4 overflow-x-auto no-scrollbar py-1">
            <div className="flex gap-2 shrink-0">
              {quickActions.map((action, i) => (
                <button 
                  key={i} 
                  onClick={() => onSendMessage(action.prompt)}
                  disabled={!hasFiles || isLoading}
                  className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 hover:border-[#3498db] hover:text-[#3498db] transition-all disabled:opacity-30 whitespace-nowrap"
                >
                  {action.icon} {action.label}
                </button>
              ))}
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              <button 
                onClick={onTogglePlainText}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest transition-all ${
                  isPlainTextMode ? 'bg-blue-50 dark:bg-blue-900/20 border-[#3498db] text-[#3498db]' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                }`}
                title="Toggle plain text response"
              >
                <Type className="w-3.5 h-3.5" /> <span className="hidden xs:inline">Plain</span>
              </button>

              <button 
                onClick={onToggleTranslate}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest transition-all ${
                  isTranslateOn ? 'bg-blue-50 dark:bg-blue-900/20 border-[#3498db] text-[#3498db]' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                <Languages className="w-3.5 h-3.5" /> <span className="hidden xs:inline">{isTranslateOn ? selectedLanguage.name : 'Translation'}</span>
              </button>
            </div>
          </div>
          
          <form onSubmit={handleSubmit} className="relative group">
            <div className="flex items-center bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-1.5 shadow-lg shadow-black/5 dark:shadow-none transition-all focus-within:ring-4 focus-within:ring-[#3498db]/10 focus-within:border-[#3498db] focus-within:bg-white dark:focus-within:bg-slate-800">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={hasFiles ? (isListening ? "Listening..." : "Deep analysis command...") : "Upload documents to begin forensic analysis."}
                disabled={isLoading}
                className={`flex-1 bg-transparent border-none pl-5 pr-2 py-4 text-[#0F172A] dark:text-white placeholder:text-slate-400 outline-none font-semibold text-[14px] ${isListening ? 'animate-pulse' : ''}`}
              />
              <div className="flex items-center gap-1.5 pr-2">
                <button 
                  type="button"
                  onClick={toggleListening}
                  className={`p-2.5 rounded-xl transition-all ${isListening ? 'text-red-500 bg-red-50 dark:bg-red-900/20 animate-pulse' : 'text-slate-400 hover:text-[#3498db]'}`}
                >
                  <Mic size={20} />
                </button>
                <button 
                  type="submit" 
                  disabled={!input.trim() || isLoading} 
                  className="p-3 bg-[#3498db] text-white rounded-xl shadow-lg shadow-blue-500/30 hover:bg-[#2980b9] disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 disabled:shadow-none transition-all active:scale-95"
                >
                  <Send size={20} />
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
