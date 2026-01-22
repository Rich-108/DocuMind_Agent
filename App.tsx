
import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { PreviewPanel } from './components/PreviewPanel';
import { TaskHub } from './components/TaskHub';
import { VoiceControlBar } from './components/VoiceControlBar';
import { DocFile, Message, ActionItem, Language } from './types';
import { sendMessageToGemini, categorizeDocument, extractActionItems, extractDocumentText, generateTTS, decodeBase64, decodeAudioData } from './services/geminiService';
import { LANGUAGES } from './constants';
import { Globe, ChevronDown, ShieldCheck, Sun, Moon, FileDown, FileType, Menu, Eye, Table } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

const App: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('documind-theme');
    return (saved as 'light' | 'dark') || 'light';
  });
  const [files, setFiles] = useState<DocFile[]>([]);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Hello. I am DocuMind Pro. I am ready to perform deep forensic analysis and cross-document mapping. Please upload your PDF assets to begin.",
      timestamp: Date.now(),
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState("Processing...");
  const [isCitationMode, setIsCitationMode] = useState(true);
  const [isPlainTextMode, setIsPlainTextMode] = useState(true);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [highlightText, setHighlightText] = useState<string | null>(null);
  const [isComparisonMode, setIsComparisonMode] = useState(false);
  const [comparisonIds, setComparisonIds] = useState<string[]>([]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isPreviewOpenMobile, setIsPreviewOpenMobile] = useState(false);
  
  const [selectedLanguage, setSelectedLanguage] = useState<Language>(LANGUAGES[0]);
  const [isTranslateOn, setIsTranslateOn] = useState(false);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  
  const langMenuRef = useRef<HTMLDivElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [isTaskHubOpen, setIsTaskHubOpen] = useState(false);

  // Audio state
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isNarrationLoading, setIsNarrationLoading] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const statusMessages = ["Scanning pages...", "Extracting entities...", "Summarizing insights...", "Mapping neural links...", "Validating forensic data..."];

  useEffect(() => {
    localStorage.setItem('documind-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    if (files.length > 0 && !selectedFileId && !isComparisonMode) {
      setSelectedFileId(files[0].id);
    }
  }, [files, selectedFileId, isComparisonMode]);

  useEffect(() => {
    let interval: number;
    if (isLoading) {
      let i = 0;
      interval = window.setInterval(() => {
        setLoadingStatus(statusMessages[i % statusMessages.length]);
        i++;
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setIsLangMenuOpen(false);
      }
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFileUpload = async (fileList: FileList) => {
    const newDocs: DocFile[] = [];
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      if (file.type !== 'application/pdf') continue;

      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve) => {
        reader.onload = (ev) => resolve(ev.target?.result as string);
        reader.readAsDataURL(file);
      });

      const tempDoc: DocFile = {
        id: Math.random().toString(36).substr(2, 9),
        name: file.name,
        type: file.type,
        size: file.size,
        base64,
        uploadDate: new Date().toLocaleDateString(),
        category: 'Analyzing...'
      };
      newDocs.push(tempDoc);
    }
    
    setFiles(prev => [...prev, ...newDocs]);

    newDocs.forEach(async (doc) => {
      const cat = await categorizeDocument(doc);
      setFiles(prev => prev.map(f => f.id === doc.id ? { ...f, category: cat } : f));
    });
  };

  const handleDeleteFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    if (selectedFileId === id) setSelectedFileId(null);
    setComparisonIds(prev => prev.filter(cid => cid !== id));
    setActionItems(prev => prev.filter(item => {
      const doc = files.find(f => f.id === id);
      return item.source !== doc?.name;
    }));
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    setLoadingStatus("Scanning pages...");

    try {
      const activeFiles = isComparisonMode && comparisonIds.length > 0 
        ? files.filter(f => comparisonIds.includes(f.id))
        : files;

      const response = await sendMessageToGemini(
        text, 
        activeFiles, 
        messages, 
        isCitationMode, 
        isTranslateOn ? selectedLanguage.name : undefined,
        isPlainTextMode
      );

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: Date.now(),
        language: isTranslateOn ? selectedLanguage.code : 'en-US'
      }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: "I encountered an error while analyzing the documents. Please try again.",
        timestamp: Date.now(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const playGeminiAudio = async (text: string) => {
    if (isSpeaking) {
      handleStopSpeaking();
    }
    
    setIsNarrationLoading(true);
    try {
      const audioBase64 = await generateTTS(text);
      if (!audioBase64) throw new Error("No audio data");

      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      
      const audioData = decodeBase64(audioBase64);
      const audioBuffer = await decodeAudioData(audioData, audioContextRef.current);
      
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      
      source.onended = () => {
        setIsSpeaking(false);
        setIsPaused(false);
        audioSourceRef.current = null;
      };

      audioSourceRef.current = source;
      source.start();
      setIsSpeaking(true);
      setIsPaused(false);
    } catch (err) {
      console.error("Audio playback error:", err);
    } finally {
      setIsNarrationLoading(false);
    }
  };

  const handleStopSpeaking = () => {
    if (audioSourceRef.current) {
      audioSourceRef.current.stop();
      audioSourceRef.current = null;
    }
    setIsSpeaking(false);
    setIsPaused(false);
  };

  const handlePauseSpeaking = () => {
    if (audioContextRef.current && audioContextRef.current.state === 'running') {
      audioContextRef.current.suspend();
      setIsPaused(true);
    }
  };

  const handleResumeSpeaking = () => {
    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
      setIsPaused(false);
    }
  };

  const handleCitationClick = (filename: string, phrase?: string) => {
    const file = files.find(f => f.name === filename);
    if (file) {
      setSelectedFileId(file.id);
      setHighlightText(phrase || null);
      setIsPreviewOpenMobile(true);
    }
  };

  const handleExtractTasks = async () => {
    if (files.length === 0 || isLoading) return;
    setIsLoading(true);
    setLoadingStatus("Extracting entities...");
    try {
      const newTasks = await extractActionItems(files, isTranslateOn ? selectedLanguage.name : undefined);
      setActionItems(newTasks);
      setIsTaskHubOpen(true);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    setMessages([
      {
        id: 'welcome-' + Date.now(),
        role: 'assistant',
        content: "Intel session reset. I am ready for a fresh document analysis. How can I assist you?",
        timestamp: Date.now(),
      }
    ]);
    setSelectedFileId(null);
    setHighlightText(null);
    setComparisonIds([]);
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    const margin = 20;
    const pageWidth = doc.internal.pageSize.getWidth();
    let cursorY = 20;

    doc.setFontSize(22);
    doc.setTextColor(52, 152, 219);
    doc.text("DocuMind Pro Analysis Report", margin, cursorY);
    cursorY += 10;
    
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated: ${new Date().toLocaleString()}`, margin, cursorY);
    cursorY += 15;

    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text("Analyzed Assets:", margin, cursorY);
    cursorY += 8;
    doc.setFontSize(10);
    files.forEach(f => {
      doc.text(`• ${f.name} (${f.category})`, margin + 5, cursorY);
      cursorY += 5;
    });
    cursorY += 10;

    doc.setFontSize(14);
    doc.text("Intel Intelligence Stream:", margin, cursorY);
    cursorY += 10;

    messages.forEach(m => {
      if (cursorY > 270) {
        doc.addPage();
        cursorY = 20;
      }
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(m.role === 'user' ? 52 : 0, m.role === 'user' ? 152 : 0, m.role === 'user' ? 219 : 0);
      doc.text(m.role.toUpperCase(), margin, cursorY);
      cursorY += 5;
      doc.setFont("helvetica", "normal");
      doc.setTextColor(60, 60, 60);
      const splitText = doc.splitTextToSize(m.content, pageWidth - (margin * 2));
      doc.text(splitText, margin, cursorY);
      cursorY += (splitText.length * 5) + 8;
    });

    doc.save(`DocuMind_Analysis_${Date.now()}.pdf`);
    setIsExportMenuOpen(false);
  };

  const exportToExcel = () => {
    if (actionItems.length === 0) return;
    const worksheet = XLSX.utils.json_to_sheet(actionItems.map(t => ({
      Description: t.description,
      Assignee: t.assignee,
      Deadline: t.deadline,
      Source: t.source,
      Status: t.status
    })));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Action Items");
    XLSX.writeFile(workbook, `DocuMind_Tasks_${Date.now()}.xlsx`);
    setIsExportMenuOpen(false);
  };

  return (
    <div className="flex w-full h-full min-h-screen bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#E2E8F0] overflow-hidden font-['Inter'] transition-colors duration-300">
      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[45] lg:hidden"
          />
        )}
      </AnimatePresence>

      <Sidebar 
        files={files} 
        onUpload={handleFileUpload} 
        onDelete={handleDeleteFile}
        selectedFileId={selectedFileId}
        onSelectFile={id => {
          if (isComparisonMode) {
            setComparisonIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
          } else {
            setSelectedFileId(id);
            setHighlightText(null);
            setIsPreviewOpenMobile(true);
          }
          if (isMobileMenuOpen) setIsMobileMenuOpen(false);
        }}
        isCitationMode={isCitationMode}
        onToggleCitation={() => setIsCitationMode(!isCitationMode)}
        isComparisonMode={isComparisonMode}
        onToggleComparison={() => {
          setIsComparisonMode(!isComparisonMode);
          if (!isComparisonMode) setComparisonIds([]);
        }}
        comparisonIds={comparisonIds}
        onExtractTasks={handleExtractTasks}
        onOpenTaskHub={() => setIsTaskHubOpen(true)}
        onNewChat={handleNewChat}
        taskCount={actionItems.filter(t => t.status !== 'Completed').length}
        theme={theme}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileMenuOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      <main className="flex-1 flex flex-col relative overflow-hidden h-full border-x border-[#E2E8F0] dark:border-slate-800">
        <header className="h-16 flex items-center justify-between px-4 sm:px-6 z-10 shrink-0 bg-white/80 dark:bg-[#0F172A]/80 backdrop-blur-md border-b border-[#E2E8F0] dark:border-slate-800">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Menu className="w-6 h-6 text-slate-600 dark:text-slate-300" />
            </button>
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-[#3498db] stroke-[2.5]" />
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#3498db]">DocuMind</span>
                <span className="text-[8px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 hidden sm:block">Intelligence Node</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5 sm:gap-4">
            <button 
              onClick={() => setIsPreviewOpenMobile(!isPreviewOpenMobile)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Toggle Preview"
            >
              <Eye className={`w-5 h-5 ${isPreviewOpenMobile ? 'text-[#3498db]' : 'text-slate-600 dark:text-slate-300'}`} />
            </button>

            <button
              onClick={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-[#3498db] transition-colors"
            >
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>

            <div className="relative" ref={langMenuRef}>
              <button 
                onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
                className="flex items-center gap-2 px-2 sm:px-3 py-1.5 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all"
              >
                <Globe className="w-4 h-4 text-slate-400" />
                <span className="text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 hidden md:block">{selectedLanguage.name}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>
              <AnimatePresence>
                {isLangMenuOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 5 }}
                    className="absolute right-0 mt-2 w-48 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl p-2 z-50"
                  >
                    {LANGUAGES.map((lang) => (
                      <button key={lang.code} onClick={() => { setSelectedLanguage(lang); setIsLangMenuOpen(false); }}
                        className={`w-full text-left px-4 py-2 rounded-lg text-xs font-medium ${selectedLanguage.code === lang.code ? 'bg-[#3498db] text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                      >
                        {lang.name}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            <div className="relative" ref={exportMenuRef}>
               <button 
                onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
                className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl bg-[#3498db] text-white font-black text-[10px] uppercase shadow-lg shadow-blue-500/20 hover:bg-[#2980b9] transition-all"
               >
                 <FileDown className="w-4 h-4" />
                 <span className="hidden sm:inline">Export</span>
               </button>
               <AnimatePresence>
                 {isExportMenuOpen && (
                   <motion.div 
                      initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 5 }}
                      className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xl p-2 z-50"
                   >
                     <p className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 dark:border-slate-700 mb-1">Select Format</p>
                     <button onClick={exportToPDF} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all">
                       <FileType className="w-4 h-4 text-red-500" /> Professional PDF Report
                     </button>
                     <button onClick={exportToExcel} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all">
                       <Table className="w-4 h-4 text-green-500" /> Action Items (XLSX)
                     </button>
                   </motion.div>
                 )}
               </AnimatePresence>
            </div>
          </div>
        </header>

        <ChatArea 
          messages={messages} 
          isLoading={isLoading} 
          loadingStatus={loadingStatus}
          onSendMessage={handleSendMessage}
          onUpload={handleFileUpload}
          onCitationClick={handleCitationClick}
          onListen={playGeminiAudio}
          hasFiles={files.length > 0}
          isTranslateOn={isTranslateOn}
          onToggleTranslate={() => setIsTranslateOn(!isTranslateOn)}
          isPlainTextMode={isPlainTextMode}
          onTogglePlainText={() => setIsPlainTextMode(!isPlainTextMode)}
          selectedLanguage={selectedLanguage}
          theme={theme}
        />
      </main>

      <div className={`${isPreviewOpenMobile ? 'fixed inset-0 z-[60] lg:relative lg:inset-auto lg:z-auto lg:block' : 'hidden lg:block'}`}>
        <PreviewPanel 
          file={files.find(f => f.id === selectedFileId) || null} 
          highlightText={highlightText}
          onClose={() => { setSelectedFileId(null); setHighlightText(null); setIsPreviewOpenMobile(false); }}
          onListen={async (file) => {
            setIsNarrationLoading(true);
            const text = await extractDocumentText(file);
            await playGeminiAudio(text);
          }}
          isNarrationLoading={isNarrationLoading}
          theme={theme}
          isMobileOpen={isPreviewOpenMobile}
          onCloseMobile={() => setIsPreviewOpenMobile(false)}
        />
      </div>

      <TaskHub 
        isOpen={isTaskHubOpen} 
        onClose={() => setIsTaskHubOpen(false)}
        isLoading={isLoading}
        loadingStatus={loadingStatus}
        tasks={actionItems}
        onToggleStatus={id => setActionItems(items => items.map(i => i.id === id ? {...i, status: i.status === 'Completed' ? 'Pending' : 'Completed'} : i))}
        onSourceClick={(name) => {
          const file = files.find(f => f.name === name);
          if (file) { setSelectedFileId(file.id); setHighlightText(null); setIsTaskHubOpen(false); setIsPreviewOpenMobile(true); }
        }}
        onListenAll={() => {
          const taskSummary = actionItems.map(t => `${t.description} assigned to ${t.assignee} with deadline ${t.deadline}`).join(". ");
          playGeminiAudio(`Action Item Summary: ${taskSummary}`);
        }}
        theme={theme}
      />

      <VoiceControlBar 
        isSpeaking={isSpeaking}
        isPaused={isPaused}
        onStop={handleStopSpeaking}
        onPause={handlePauseSpeaking}
        onResume={handleResumeSpeaking}
        theme={theme}
      />
    </div>
  );
};

export default App;
