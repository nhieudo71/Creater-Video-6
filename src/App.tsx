/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { v4 as uuidv4 } from 'uuid';
import { Download, Play, History, Trash2, FileText, Menu, X, Plus, Bookmark, ChevronDown } from 'lucide-react';
import { generateContent } from './services/geminiService';
import { useHistory } from './hooks/useHistory';
import { usePrompts } from './hooks/usePrompts';
import { GeneratedContent } from './types';
import { generateFilename } from './utils/string';

export default function App() {
  const { history, saveToHistory, deleteFromHistory } = useHistory();
  const { prompts, savePrompt, deletePrompt } = usePrompts();
  
  const [title, setTitle] = useState('');
  const [userPrompt, setUserPrompt] = useState('');
  const [output, setOutput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);

  const [showPromptList, setShowPromptList] = useState(false);
  const [promptName, setPromptName] = useState('');
  const [isSavingPrompt, setIsSavingPrompt] = useState(false);
  
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowPromptList(false);
        setIsSavingPrompt(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    // Basic auto-restore of work-in-progress if page reloads accidentally (optional)
    const wipTitle = localStorage.getItem('wip_title');
    const wipPrompt = localStorage.getItem('wip_prompt');
    if (!title && !userPrompt && !selectedHistoryId) {
      if (wipTitle) setTitle(wipTitle);
      if (wipPrompt) setUserPrompt(wipPrompt);
    }
  }, []);

  useEffect(() => {
    if (!selectedHistoryId) {
      localStorage.setItem('wip_title', title);
      localStorage.setItem('wip_prompt', userPrompt);
    }
  }, [title, userPrompt, selectedHistoryId]);

  const handleGenerate = async () => {
    if (!title.trim() || !userPrompt.trim()) {
      alert('Vui lòng nhập đầy đủ Tiêu đề và Prompt kịch bản.');
      return;
    }

    setIsGenerating(true);
    setOutput('');
    setSelectedHistoryId(null);
    
    try {
      const generatedMarkdown = await generateContent(title, userPrompt);
      setOutput(generatedMarkdown);
      
      const newItem: GeneratedContent = {
        id: uuidv4(),
        title,
        userPrompt,
        markdownOutput: generatedMarkdown,
        createdAt: Date.now(),
      };
      
      saveToHistory(newItem);
      setSelectedHistoryId(newItem.id);
    } catch (error) {
      alert('Có lỗi xảy ra khi tạo nội dung. Vui lòng thử lại sau.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = (contentToDownload: string, filenameTitle: string) => {
    const safeName = generateFilename(filenameTitle);
    const blob = new Blob([contentToDownload], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const loadHistoryItem = (item: GeneratedContent) => {
    setTitle(item.title);
    setUserPrompt(item.userPrompt);
    setOutput(item.markdownOutput);
    setSelectedHistoryId(item.id);
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  const handleNew = () => {
    setTitle('');
    setUserPrompt('');
    setOutput('');
    setSelectedHistoryId(null);
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  const displayOutput = output || 'Nội dung tạo ra sẽ hiển thị ở đây...';

  return (
    <div className="flex h-screen bg-[#F1F5F9] text-slate-800 font-sans">
      
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed md:static inset-y-0 left-0 z-30 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-slate-500" />
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Lịch sử đã tạo</h2>
          </div>
          <button className="md:hidden text-slate-400 hover:text-slate-900" onClick={() => setIsSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {history.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-4">Chưa có lịch sử</p>
          ) : (
            history.map((item) => {
              const isSelected = selectedHistoryId === item.id;
              return (
              <div 
                key={item.id} 
                className={`group flex flex-col p-3 cursor-pointer transition-colors border ${isSelected ? 'bg-indigo-50 border-indigo-100 rounded-lg' : 'hover:bg-slate-50 rounded-lg border-transparent'}`}
                onClick={() => loadHistoryItem(item)}
              >
                <div className="flex justify-between items-start mb-1">
                  <h3 className={`text-sm font-medium line-clamp-1 ${isSelected ? 'text-indigo-900' : 'text-slate-700'}`}>{item.title}</h3>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteFromHistory(item.id);
                      if (selectedHistoryId === item.id) {
                         handleNew();
                      }
                    }}
                    className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-opacity ml-2 shrink-0"
                    title="Xóa"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className={`text-[11px] ${isSelected ? 'text-indigo-500' : 'text-slate-400'}`}>
                  {new Date(item.createdAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}
                </p>
              </div>
            )})
          )}
        </div>
        
        <div className="p-4 bg-slate-50 border-t border-slate-200">
          <button 
            onClick={handleNew}
            className="w-full py-2 flex items-center justify-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            <Plus className="w-4 h-4" />
             Tạo Video Mới
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-3">
            <button 
              className="md:hidden text-slate-500 hover:text-slate-900"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-sm">
                <FileText className="w-4 h-4 text-white" />
              </div>
              <h1 className="font-bold text-lg tracking-tight text-slate-900 truncate">Faceless AI Creator</h1>
            </div>
          </div>
          
          {output && (
             <button
               onClick={() => handleDownload(output, title)}
               className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-md text-sm font-medium border border-indigo-100 hover:bg-indigo-100 transition-colors"
             >
               <Download className="w-4 h-4" />
               <span className="hidden sm:inline">Xuất file .md</span>
             </button>
          )}
        </header>

        {/* Workspace */}
        <div className="flex-1 overflow-y-auto lg:overflow-hidden flex flex-col lg:flex-row relative">
          
          {/* Input Panel */}
          <div className="w-full lg:h-full lg:w-5/12 xl:w-1/3 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-200 bg-white shrink-0">
            <div className="flex-1 lg:overflow-y-auto p-4 md:p-6 space-y-6">
              
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Chủ đề video</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Vì sao bạn luôn hết tiền dù không tiêu hoang?"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-slate-800 placeholder:text-slate-400"
                />
              </div>

              <div className="flex-1 flex flex-col min-h-[300px]">
                <div className="flex justify-between items-end mb-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Prompt Tạo Kịch Bản</label>
                  
                  <div className="relative" ref={dropdownRef}>
                    <button 
                      onClick={() => setShowPromptList(!showPromptList)}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1 bg-indigo-50 px-2 py-1 rounded transition-colors"
                    >
                      <Bookmark className="w-3 h-3" />
                      Mẫu đã lưu <ChevronDown className="w-3 h-3"/>
                    </button>
                    
                    {showPromptList && (
                      <div className="absolute right-0 top-full mt-1 w-64 bg-white border border-slate-200 rounded-lg shadow-xl z-20 p-2 flex flex-col gap-1 max-h-60 overflow-y-auto">
                        <div className="text-xs font-bold text-slate-400 uppercase px-2 py-1">Danh sách prompt</div>
                        {prompts.length === 0 ? (
                           <div className="text-xs text-slate-400 text-center py-3">Chưa có mẫu nào</div>
                        ) : (
                          prompts.map(p => (
                            <div 
                              key={p.id} 
                              className="group flex justify-between items-start p-2 hover:bg-slate-50 rounded cursor-pointer border border-transparent hover:border-slate-100" 
                              onClick={() => { setUserPrompt(p.content); setShowPromptList(false); setIsSavingPrompt(false); }}
                            >
                              <span className="text-sm text-slate-700 truncate pr-2 flex items-center gap-1" title={p.name}>
                                {p.name}
                                {p.isDefault && <span className="text-[10px] bg-slate-100 text-slate-500 px-1 py-0.5 rounded leading-none shrink-0 border border-slate-200">Mẫu sẵn có</span>}
                              </span>
                              {!p.isDefault && (
                                <button 
                                  onClick={(e) => { e.stopPropagation(); deletePrompt(p.id); }} 
                                  className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1 shrink-0 mt-0.5"
                                  title="Xóa mẫu này"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          ))
                        )}
                        <div className="border-t border-slate-100 mt-1 pt-2">
                           <button 
                             onClick={() => setIsSavingPrompt(true)} 
                             className="text-xs font-medium text-indigo-600 hover:text-indigo-800 w-full text-left p-2 rounded hover:bg-indigo-50 flex items-center gap-1"
                           >
                             <Plus className="w-3 h-3" /> Lưu prompt hiện tại...
                           </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Inline Save Prompt Form */}
                {isSavingPrompt && showPromptList && (
                  <div className="mb-3 flex flex-col gap-2 p-3 bg-indigo-50 border border-indigo-100 rounded-lg animate-in fade-in slide-in-from-top-2 duration-200">
                    <label className="text-xs font-semibold text-indigo-800">Tên mẫu prompt</label>
                    <input 
                      type="text" 
                      placeholder="VD: Cấu trúc kịch bản TikTok..."
                      value={promptName}
                      onChange={e => setPromptName(e.target.value)}
                      className="w-full px-3 py-2 border border-indigo-200 rounded text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && promptName.trim() && userPrompt.trim()) {
                          savePrompt(promptName.trim(), userPrompt.trim());
                          setPromptName('');
                          setIsSavingPrompt(false);
                          setShowPromptList(false);
                        }
                      }}
                    />
                    <div className="flex gap-2 justify-end">
                      <button 
                        onClick={() => setIsSavingPrompt(false)} 
                        className="px-3 py-1.5 text-slate-500 hover:bg-indigo-100 text-xs font-medium rounded transition-colors"
                      >
                        Huỷ
                      </button>
                      <button 
                        onClick={() => {
                           if(promptName.trim() && userPrompt.trim()) {
                              savePrompt(promptName.trim(), userPrompt.trim());
                              setPromptName('');
                              setIsSavingPrompt(false);
                              setShowPromptList(false);
                           }
                        }}
                        disabled={!promptName.trim() || !userPrompt.trim()}
                        className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                      >
                        Lưu mẫu
                      </button>
                    </div>
                  </div>
                )}

                <textarea
                  value={userPrompt}
                  onChange={(e) => setUserPrompt(e.target.value)}
                  placeholder="Dán cấu trúc nội dung, ý tưởng chính hoặc prompt chi tiết của bạn vào đây..."
                  className="w-full flex-1 px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-slate-800 placeholder:text-slate-400 resize-none min-h-[250px]"
                />
              </div>

            </div>
            
            <div className="p-4 md:p-6 bg-white border-t border-slate-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.02)] shrink-0 sticky bottom-0 z-10 lg:static">
              <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-all shadow-lg shadow-indigo-200 active:scale-[0.98]"
              >
                {isGenerating ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Đang tạo nội dung...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Tạo Video Faceless</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Result Panel */}
          <div className="w-full lg:h-full lg:w-7/12 xl:w-2/3 flex flex-col bg-[#F8FAFC]">
            <div className="px-6 py-4 border-b border-slate-200 bg-white flex justify-between items-center shrink-0">
               <h3 className="text-sm font-bold text-slate-700 mb-0">Nội dung chi tiết</h3>
               <span className="text-[11px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600 border border-slate-200">Markdown</span>
            </div>
            <div className="flex-1 lg:overflow-y-auto p-4 md:p-6 border-l border-slate-200 lg:border-l-0">
              <div className={`bg-white border border-slate-200 rounded-xl p-4 md:p-6 min-h-[300px] lg:min-h-full font-sans text-sm leading-relaxed text-slate-700 shadow-sm ${!output ? 'opacity-50' : ''}`}>
                <div className="prose prose-slate max-w-none">
                  <ReactMarkdown>{displayOutput}</ReactMarkdown>
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

