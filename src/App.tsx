/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { v4 as uuidv4 } from 'uuid';
import { Download, Play, History, Trash2, FileText, Menu, X, Plus, Bookmark, ChevronDown, Image as ImageIcon, Mic, RefreshCw, Volume2, Key } from 'lucide-react';
import { generateContent } from './services/geminiService';
import { generateThumbnail } from './services/imageService';
import { generateTTS, VoiceName } from './services/ttsService';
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

  const [activeTab, setActiveTab] = useState<'script' | 'thumbnail' | 'tts'>('script');

  // Thumbnail State
  const [thumbnailPrompt, setThumbnailPrompt] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [isGeneratingThumbnail, setIsGeneratingThumbnail] = useState(false);

  // TTS State
  const [ttsText, setTtsText] = useState('');
  const [ttsVoice, setTtsVoice] = useState<VoiceName>('Kore');
  const [ttsInstruction, setTtsInstruction] = useState('');
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const [ttsSpeed, setTtsSpeed] = useState(1); // 1 is normal
  const [ttsPitch, setTtsPitch] = useState(1); // 1 is normal
  const [isGeneratingTTS, setIsGeneratingTTS] = useState(false);

  const [showPromptList, setShowPromptList] = useState(false);
  const [promptName, setPromptName] = useState('');
  const [isSavingPrompt, setIsSavingPrompt] = useState(false);
  
  const [userApiKey, setUserApiKey] = useState(localStorage.getItem('user_gemini_api_key') || '');
  const [showSettings, setShowSettings] = useState(false);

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
      const generatedMarkdown = await generateContent(title, userPrompt, userApiKey);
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

  const handleGenerateThumbnail = async () => {
    if (!thumbnailPrompt.trim()) {
      alert('Vui lòng nhập prompt tạo ảnh.');
      return;
    }
    setIsGeneratingThumbnail(true);
    try {
      const url = await generateThumbnail(thumbnailPrompt, "16:9", userApiKey);
      setThumbnailUrl(url);
    } catch (e) {
      alert('Lỗi khi tạo ảnh thumbnail. Vui lòng kiểm tra API Key.');
    } finally {
      setIsGeneratingThumbnail(false);
    }
  };

  const TTS_VOICE_PRESETS = [
    { label: "Trầm ấm", prompt: "[Speak with a deep, warm, and soothing tone]" },
    { label: "Kể chuyện", prompt: "[Speak in an engaging, narrative storytelling style, with expressive pauses]" },
    { label: "Tâm sự", prompt: "[Speak slowly, softly, with empathy like a late-night talk show host]" },
    { label: "Phân tích", prompt: "[Speak clearly, professionally, and objectively, like a news anchor]" },
  ];

  const handleGenerateTTS = async () => {
    if (!ttsText.trim()) {
      alert('Vui lòng nhập văn bản muốn đọc.');
      return;
    }
    setIsGeneratingTTS(true);
    setTtsAudioUrl(null);
    try {
      let speedText = "";
      if (ttsSpeed < 1) speedText = "[Speak very slowly] ";
      if (ttsSpeed > 1) speedText = "[Speak fast] ";

      let pitchText = "";
      if (ttsPitch < 1) pitchText = "[Speak with a lower pitch] ";
      if (ttsPitch > 1) pitchText = "[Speak with a higher pitch] ";

      const finalInstruction = [speedText, pitchText, ttsInstruction].filter(Boolean).join(" ");
      const audioUrl = await generateTTS(ttsText, ttsVoice, finalInstruction, userApiKey);
      setTtsAudioUrl(audioUrl);
    } catch (e) {
      alert('Lỗi khi tạo âm thanh. Vui lòng kiểm tra API Key.');
    } finally {
      setIsGeneratingTTS(false);
    }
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
        
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col gap-2">
          <button 
            onClick={() => setShowSettings(true)}
            className="w-full py-2 flex items-center justify-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded transition-colors"
          >
            <Key className="w-4 h-4" />
             Cài đặt API Key
          </button>
          <button 
            onClick={handleNew}
            className="w-full py-2 flex items-center justify-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            <Plus className="w-4 h-4" />
             Tạo Video Mới
          </button>
        </div>
      </aside>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Key className="w-5 h-5 text-indigo-600" /> Cấu hình API Key
              </h3>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <p className="text-sm text-slate-500 mb-4 leading-relaxed">
              Nhập Google Gemini API Key của bạn để sử dụng công cụ. Việc lưu trữ diễn ra hoàn toàn trên trình duyệt của bạn.
            </p>

            <div className="mb-6">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Gemini API Key</label>
              <input
                type="password"
                value={userApiKey}
                onChange={(e) => {
                  const val = e.target.value;
                  setUserApiKey(val);
                  localStorage.setItem('user_gemini_api_key', val);
                }}
                placeholder="AIzaSy..."
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-slate-800 placeholder:text-slate-400"
              />
              <p className="text-[11px] text-slate-400 mt-2">
                 Ứng dụng sẽ sử dụng model <span className="font-mono text-indigo-600">gemini-2.5-flash</span> cho kịch bản. Nếu để trống, sẽ dùng bộ key dự phòng (nếu có).
              </p>
            </div>

            <button
               onClick={() => setShowSettings(false)}
               className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
            >
               Lưu & Đóng
            </button>
          </div>
        </div>
      )}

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
          
          {output && activeTab === 'script' && (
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
            <div className="px-6 border-b border-slate-200 bg-white flex items-center shrink-0">
              <div className="flex gap-6 h-14">
                <button
                  onClick={() => setActiveTab('script')}
                  className={`flex items-center gap-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'script' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                  <FileText className="w-4 h-4" /> Kịch bản
                </button>
                <button
                  onClick={() => setActiveTab('thumbnail')}
                  className={`flex items-center gap-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'thumbnail' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                  <ImageIcon className="w-4 h-4" /> Thumbnail
                </button>
                <button
                  onClick={() => setActiveTab('tts')}
                  className={`flex items-center gap-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'tts' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                  <Mic className="w-4 h-4" /> Giọng đọc
                </button>
              </div>
            </div>
            
            <div className="flex-1 lg:overflow-y-auto p-4 md:p-6 border-l border-slate-200 lg:border-l-0">
              
              {/* Script Tab Content */}
              {activeTab === 'script' && (
                <div className={`bg-white border border-slate-200 rounded-xl p-4 md:p-6 min-h-[300px] lg:min-h-full font-sans text-sm leading-relaxed text-slate-700 shadow-sm ${!output ? 'opacity-50' : ''}`}>
                  <div className="prose prose-slate max-w-none">
                    <ReactMarkdown>{displayOutput}</ReactMarkdown>
                  </div>
                </div>
              )}

              {/* Thumbnail Tab Content */}
              {activeTab === 'thumbnail' && (
                <div className="bg-white border border-slate-200 rounded-xl p-4 md:p-6 min-h-[300px] lg:min-h-full flex flex-col gap-6 shadow-sm">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Prompt Tạo Thumbnail</label>
                    <textarea
                      value={thumbnailPrompt}
                      onChange={(e) => setThumbnailPrompt(e.target.value)}
                      placeholder="VD: A cinematic shot of a person looking stressed at bills..."
                      className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-slate-800 placeholder:text-slate-400 resize-y min-h-[100px]"
                    />
                    <button
                      onClick={handleGenerateThumbnail}
                      disabled={isGeneratingThumbnail || !thumbnailPrompt.trim()}
                      className="mt-3 flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                    >
                      {isGeneratingThumbnail ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                      Tạo ảnh Thumbnail
                    </button>
                  </div>

                  <div className="flex-1 border-t border-slate-100 pt-6">
                    <h4 className="text-sm font-bold text-slate-700 mb-4">Kết Quả:</h4>
                    {thumbnailUrl ? (
                      <div className="flex flex-col gap-4">
                        <img 
                           src={thumbnailUrl} 
                           alt="Generated Thumbnail" 
                           className="w-full max-w-2xl rounded border border-slate-200 shadow-sm object-cover aspect-video" 
                           referrerPolicy="no-referrer" 
                        />
                        <a
                          href={thumbnailUrl}
                          download={`thumbnail-${Date.now()}.jpg`}
                          className="w-fit flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-sm font-medium transition-colors"
                        >
                          <Download className="w-4 h-4" /> Tải ảnh về máy
                        </a>
                      </div>
                    ) : (
                      <div className="text-sm text-slate-400 italic">Chưa có ảnh nào được tạo.</div>
                    )}
                  </div>
                </div>
              )}

              {/* TTS Tab Content */}
              {activeTab === 'tts' && (
                <div className="bg-white border border-slate-200 rounded-xl p-4 md:p-6 min-h-[300px] lg:min-h-full flex flex-col gap-5 shadow-sm">
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Chọn Giọng Đọc</label>
                      <select 
                        value={ttsVoice}
                        onChange={(e) => setTtsVoice(e.target.value as VoiceName)}
                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-slate-800 bg-white"
                      >
                        <option value="Kore">Kore (Giọng tự nhiên, thân thiện)</option>
                        <option value="Puck">Puck (Giọng nam nhẹ nhàng)</option>
                        <option value="Charon">Charon (Giọng nam trầm, dứt khoát)</option>
                        <option value="Fenrir">Fenrir (Giọng nam mạnh mẽ)</option>
                        <option value="Zephyr">Zephyr (Giọng nữ ấm áp)</option>
                      </select>
                    </div>
                    
                    <div className="flex flex-col gap-2 justify-end">
                       <label className="block text-xs font-bold text-slate-500 uppercase">Gợi ý phong cách (Click để chọn):</label>
                       <div className="flex flex-wrap gap-2">
                         {TTS_VOICE_PRESETS.map((preset, idx) => (
                           <button 
                             key={idx}
                             onClick={() => setTtsInstruction(preset.prompt)}
                             className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-xs font-medium transition-colors"
                           >
                             {preset.label}
                           </button>
                         ))}
                       </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Tốc độ (Speed: {ttsSpeed})</label>
                      <input 
                        type="range" min="0.5" max="2" step="0.1" 
                        value={ttsSpeed} onChange={(e) => setTtsSpeed(parseFloat(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Độ cao (Pitch: {ttsPitch})</label>
                      <input 
                        type="range" min="0.5" max="2" step="0.1" 
                        value={ttsPitch} onChange={(e) => setTtsPitch(parseFloat(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                  </div>

                  <div>
                     <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Hướng dẫn thêm cho giọng đọc (Instruction)</label>
                     <input
                        type="text"
                        value={ttsInstruction}
                        onChange={(e) => setTtsInstruction(e.target.value)}
                        placeholder="VD: Speak slowly and with a deep pitch..."
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-slate-800 placeholder:text-slate-400"
                      />
                  </div>

                  <div className="flex-1 flex flex-col min-h-[150px]">
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Nội dung cần đọc</label>
                    <textarea
                      value={ttsText}
                      onChange={(e) => setTtsText(e.target.value)}
                      placeholder="Dán đoạn kịch bản cần chuyển thành giọng nói vào đây..."
                      className="w-full flex-1 px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-slate-800 placeholder:text-slate-400 resize-y"
                    />
                  </div>

                  <div className="flex items-center gap-4 border-t border-slate-100 pt-4">
                    <button
                      onClick={handleGenerateTTS}
                      disabled={isGeneratingTTS || !ttsText.trim()}
                      className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-medium px-6 py-2.5 rounded-lg transition-colors"
                    >
                      {isGeneratingTTS ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                      Tạo Âm Thanh
                    </button>
                    {ttsAudioUrl && (
                      <audio controls src={ttsAudioUrl} className="h-10"></audio>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

