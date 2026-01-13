'use client';

import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { sendMessages, sendMessagesStream, Message } from './actions';

// 模型選項 (Poe API 模型名稱)
const MODELS = [
  { id: 'Gemini-3-Flash', name: 'Gemini 3 Flash' },
  { id: 'GPT-5.1', name: 'GPT 5.1' },
];

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [streamingEnabled, setStreamingEnabled] = useState(true);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<{ name: string; content: string }[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 處理圖片上傳
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setSelectedImages((prev) => [...prev, base64]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  // 處理檔案上傳 (PDF, TXT, MD, DOCX)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    for (const file of Array.from(files)) {
      const fileName = file.name;
      const fileType = file.type;
      
      if (fileType === 'application/pdf') {
        // PDF 檔案轉 base64，後端處理
        const reader = new FileReader();
        reader.onload = (event) => {
          const base64 = event.target?.result as string;
          setSelectedFiles((prev) => [...prev, { name: fileName, content: base64 }]);
        };
        reader.readAsDataURL(file);
      } else {
        // 文字檔案直接讀取
        const reader = new FileReader();
        reader.onload = (event) => {
          const content = event.target?.result as string;
          setSelectedFiles((prev) => [...prev, { name: fileName, content }]);
        };
        reader.readAsText(file);
      }
    }
    e.target.value = '';
  };

  // 移除已選圖片
  const removeImage = (index: number) => {
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
  };

  // 移除已選檔案
  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && selectedImages.length === 0 && selectedFiles.length === 0) || isLoading) return;

    const userMessage: Message = { 
      role: 'user', 
      content: input,
      images: selectedImages.length > 0 ? selectedImages : undefined,
      files: selectedFiles.length > 0 ? selectedFiles : undefined,
    };
    
    // 顯示用戶訊息
    const displayContent = input + 
      (selectedImages.length > 0 ? `\n[${selectedImages.length} 張圖片]` : '') +
      (selectedFiles.length > 0 ? `\n[${selectedFiles.map(f => f.name).join(', ')}]` : '');
    
    const displayMessage: Message = { role: 'user', content: displayContent };
    const newMessages = [...messages, displayMessage];

    setMessages(newMessages);
    setInput('');
    setSelectedImages([]);
    setSelectedFiles([]);
    setIsLoading(true);

    // 取得當前選擇的模型顯示名稱
    const currentModelName = MODELS.find(m => m.id === selectedModel)?.name || selectedModel;

    try {
      if (streamingEnabled) {
        // Streaming 模式
        const botMessage: Message = { role: 'assistant', content: '', modelName: currentModelName };
        setMessages((prev) => [...prev, botMessage]);
        
        await sendMessagesStream(
          [...messages, userMessage],
          selectedModel,
          (chunk) => {
            setMessages((prev) => {
              const updated = [...prev];
              updated[updated.length - 1] = {
                ...updated[updated.length - 1],
                content: updated[updated.length - 1].content + chunk,
              };
              return updated;
            });
          }
        );
      } else {
        // 非 Streaming 模式
        const responseContent = await sendMessages([...messages, userMessage], selectedModel);
        if (responseContent) {
          const botMessage: Message = { role: 'assistant', content: responseContent, modelName: currentModelName };
          setMessages((prev) => [...prev, botMessage]);
        }
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Error: Could not get response.', modelName: currentModelName }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen max-w-4xl mx-auto bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
      {/* Header with glassmorphism effect */}
      <header className="p-4 border-b border-cyan-500/20 bg-slate-900/80 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/25">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                AI Chatbot
              </h1>
              <p className="text-xs text-slate-400">Powered by POE API</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Model Selection Dropdown */}
            <div className="relative">
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="appearance-none px-4 py-2 pr-8 bg-slate-800/80 border border-cyan-500/30 rounded-xl text-sm text-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 cursor-pointer transition-all hover:border-cyan-400"
              >
                {MODELS.map((model) => (
                  <option key={model.id} value={model.id} className="bg-slate-800">
                    {model.name}
                  </option>
                ))}
              </select>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-cyan-400">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>

            {/* Streaming Toggle */}
            <label className="flex items-center gap-2 cursor-pointer group">
              <span className="text-sm text-slate-400 group-hover:text-cyan-300 transition-colors">Stream</span>
              <div className="relative">
                <input
                  type="checkbox"
                  checked={streamingEnabled}
                  onChange={(e) => setStreamingEnabled(e.target.checked)}
                  className="sr-only"
                />
                <div className={`w-11 h-6 rounded-full transition-all duration-300 ${streamingEnabled ? 'bg-gradient-to-r from-cyan-500 to-blue-500 shadow-lg shadow-cyan-500/30' : 'bg-slate-700'}`}>
                  <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-all duration-300 shadow-md ${streamingEnabled ? 'translate-x-5' : ''}`} />
                </div>
              </div>
            </label>
          </div>
        </div>
      </header>

      {/* Chat Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center mb-4 border border-cyan-500/20">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-slate-300 mb-2">Start a Conversation</h2>
            <p className="text-slate-500 text-sm max-w-md">Send a message, upload an image, or share a file to begin chatting with AI</p>
          </div>
        )}
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}
          >
            <div
              className={`max-w-[80%] p-4 rounded-2xl ${msg.role === 'user'
                ? 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white rounded-br-sm shadow-lg shadow-cyan-500/20'
                : 'bg-slate-800/80 text-slate-200 rounded-bl-sm border border-slate-700/50 backdrop-blur-sm'
                }`}
            >
              {msg.role === 'assistant' ? (
                <div>
                  {/* 模型名稱標籤 */}
                  {msg.modelName && (
                    <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-700/50">
                      <div className="w-5 h-5 rounded-md bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <span className="text-xs font-semibold text-cyan-400">{msg.modelName}</span>
                    </div>
                  )}
                  <div className="prose prose-sm prose-invert max-w-none prose-p:my-1 prose-pre:bg-slate-900 prose-pre:border prose-pre:border-slate-700 prose-code:text-cyan-300 prose-headings:text-cyan-300">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                </div>
              ) : (
                <div className="whitespace-pre-wrap">{msg.content}</div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-slate-800/80 border border-slate-700/50 p-4 rounded-2xl rounded-bl-sm backdrop-blur-sm">
              <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-700/50">
                <div className="w-5 h-5 rounded-md bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <span className="text-xs font-semibold text-cyan-400">{MODELS.find(m => m.id === selectedModel)?.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
                <span className="text-slate-400 text-sm">Thinking...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 已選擇的圖片和檔案預覽 */}
      {(selectedImages.length > 0 || selectedFiles.length > 0) && (
        <div className="px-4 py-3 border-t border-cyan-500/20 bg-slate-800/50 backdrop-blur-sm flex flex-wrap gap-3">
          {selectedImages.map((img, index) => (
            <div key={`img-${index}`} className="relative group">
              <img src={img} alt="preview" className="h-16 w-16 object-cover rounded-xl border-2 border-cyan-500/30 shadow-lg" />
              <button
                onClick={() => removeImage(index)}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center hover:bg-red-600 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
              >
                ×
              </button>
            </div>
          ))}
          {selectedFiles.map((file, index) => (
            <div key={`file-${index}`} className="relative group flex items-center gap-2 bg-slate-700/50 px-3 py-2 rounded-xl border border-cyan-500/20 text-sm text-cyan-300">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>{file.name}</span>
              <button
                onClick={() => removeFile(index)}
                className="ml-1 text-red-400 hover:text-red-300 transition-colors"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-cyan-500/20 bg-slate-900/80 backdrop-blur-xl">
        {/* Hidden file inputs */}
        <input
          type="file"
          ref={imageInputRef}
          onChange={handleImageUpload}
          accept="image/*"
          multiple
          className="hidden"
        />
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          accept=".pdf,.txt,.md,.docx"
          multiple
          className="hidden"
        />

        <div className="flex items-center gap-2 bg-slate-800/80 rounded-2xl border border-slate-700/50 p-2 focus-within:border-cyan-500/50 focus-within:ring-2 focus-within:ring-cyan-500/20 transition-all">
          {/* Image Upload Button */}
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            disabled={isLoading}
            className="p-2 text-slate-400 hover:text-cyan-400 hover:bg-slate-700/50 rounded-xl disabled:opacity-50 transition-all"
            title="Upload Image"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </button>

          {/* File Upload Button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            className="p-2 text-slate-400 hover:text-cyan-400 hover:bg-slate-700/50 rounded-xl disabled:opacity-50 transition-all"
            title="Upload File (PDF, TXT, MD, DOCX)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
          </button>

          <div className="w-px h-6 bg-slate-700"></div>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 bg-transparent px-2 py-2 text-slate-200 placeholder-slate-500 focus:outline-none"
            disabled={isLoading}
          />

          <button
            type="submit"
            disabled={isLoading || (!input.trim() && selectedImages.length === 0 && selectedFiles.length === 0)}
            className="p-2.5 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-xl hover:from-cyan-400 hover:to-blue-400 disabled:from-slate-600 disabled:to-slate-600 disabled:cursor-not-allowed transition-all shadow-lg shadow-cyan-500/25 disabled:shadow-none"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
}
