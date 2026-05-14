import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Send, Bot, Settings, Lock, Plus, MessageSquare, Trash2, Edit2, RefreshCw, Copy, Check, Menu, X, Image as ImageIcon } from 'lucide-react';

type Message = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  image?: string; // base64 encoded image
};

type Chat = {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
};

const MODELS = [
  { id: '~google/gemini-pro-latest', name: 'Gemini 3.1 Pro' },
  { id: 'anthropic/claude-opus-4.7-fast', name: 'Claude Opus 4.7' },
  { id: '~google/gemini-flash-latest', name: 'Gemini Flash' },
  { id: 'openai/gpt-chat-latest', name: 'GPT Chat Latest' },
];

const generateId = () => Math.random().toString(36).substring(2, 15);

const MessageBubble = ({ 
  message, 
  onEdit, 
  onDelete, 
  onRegenerate 
}: { 
  message: Message, 
  onEdit: (id: string, newContent: string) => void,
  onDelete: (id: string) => void,
  onRegenerate: (id: string) => void
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
      textareaRef.current.focus();
    }
  }, [isEditing, editContent]);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isEditing) {
    return (
      <div className="bg-[#1e1f20] p-4 rounded-2xl border border-gray-700 my-2">
        <textarea 
          ref={textareaRef}
          value={editContent} 
          onChange={e => setEditContent(e.target.value)}
          className="w-full bg-transparent text-gray-100 outline-none resize-none overflow-hidden"
          rows={1}
        />
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={() => setIsEditing(false)} className="px-4 py-1.5 text-sm font-medium rounded-full hover:bg-gray-700 text-gray-300 transition-colors">Cancel</button>
          <button 
            onClick={() => { setIsEditing(false); onEdit(message.id, editContent); }} 
            className="px-4 py-1.5 text-sm font-medium bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors"
          >
            Save & Submit
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex gap-4 py-4 px-2 hover:bg-[#1e1f20]/50 rounded-2xl transition-colors">
      <div className="flex-shrink-0 mt-1">
        {message.role === 'user' ? 
          <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-white font-medium text-sm">U</div> : 
          <div className="w-8 h-8 rounded-full bg-transparent flex items-center justify-center text-blue-400"><Bot size={24}/></div>
        }
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-gray-200 mb-1 text-sm">
          {message.role === 'user' ? 'User' : 'Model'}
        </div>
        {message.image && (
          <div className="mb-3">
            <img src={message.image} alt="Uploaded" className="max-w-sm rounded-xl max-h-64 object-contain border border-gray-700" />
          </div>
        )}
        <div className="prose prose-invert max-w-none text-gray-300 text-base leading-relaxed">
          {message.role === 'user' ? (
            <p className="whitespace-pre-wrap m-0">{message.content}</p>
          ) : (
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content || '...'}</ReactMarkdown>
          )}
        </div>
        
        {/* Actions (visible on hover) */}
        <div className="flex items-center gap-1 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={handleCopy} className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-700 rounded-full transition-colors" title="Copy text">
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
          {message.role === 'user' && (
            <button onClick={() => setIsEditing(true)} className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-700 rounded-full transition-colors" title="Edit message">
              <Edit2 size={16} />
            </button>
          )}
          {message.role === 'assistant' && (
            <button onClick={() => onRegenerate(message.id)} className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-700 rounded-full transition-colors" title="Regenerate response">
              <RefreshCw size={16} />
            </button>
          )}
          <button onClick={() => onDelete(message.id)} className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-700 rounded-full transition-colors" title="Delete message">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

function App() {
  const [chats, setChats] = useState<Chat[]>(() => {
    const saved = localStorage.getItem('app_chats');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [{ id: generateId(), title: 'New Chat', messages: [], updatedAt: Date.now() }];
  });
  
  const [currentChatId, setCurrentChatId] = useState<string>(() => {
    return localStorage.getItem('app_current_chat') || chats[0]?.id;
  });

  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [password, setPassword] = useState(() => localStorage.getItem('proxy_password') || '');
  const [model, setModel] = useState(() => localStorage.getItem('selected_model') || MODELS[0].id);
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    localStorage.setItem('app_chats', JSON.stringify(chats));
  }, [chats]);

  useEffect(() => {
    localStorage.setItem('app_current_chat', currentChatId);
  }, [currentChatId]);

  useEffect(() => {
    localStorage.setItem('proxy_password', password);
  }, [password]);

  useEffect(() => {
    localStorage.setItem('selected_model', model);
  }, [model]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chats.find(c => c.id === currentChatId)?.messages]);

  const handleInputResize = () => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 200) + 'px';
    }
  };

  useEffect(() => {
    handleInputResize();
  }, [input]);

  const createNewChat = () => {
    const newChat: Chat = { id: generateId(), title: 'New Chat', messages: [], updatedAt: Date.now() };
    setChats(prev => [newChat, ...prev]);
    setCurrentChatId(newChat.id);
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const deleteChat = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setChats(prev => {
      const filtered = prev.filter(c => c.id !== id);
      if (filtered.length === 0) {
        const newChat: Chat = { id: generateId(), title: 'New Chat', messages: [], updatedAt: Date.now() };
        setCurrentChatId(newChat.id);
        return [newChat];
      }
      if (currentChatId === id) {
        setCurrentChatId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImage(reader.result as string);
    };
    reader.readAsDataURL(file);
    e.target.value = ''; // Reset input
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (!file) continue;

        if (file.size > 5 * 1024 * 1024) {
          alert('Image size must be less than 5MB');
          return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
          setSelectedImage(reader.result as string);
        };
        reader.readAsDataURL(file);
        break;
      }
    }
  };

  const generateResponse = async (chatId: string, history: Message[]) => {
    setIsLoading(true);
    const assistantMessageId = generateId();
    
    setChats(prev => prev.map(c => {
      if (c.id === chatId) {
        return { ...c, messages: [...c.messages, { id: assistantMessageId, role: 'assistant', content: '' }], updatedAt: Date.now() };
      }
      return c;
    }));

    try {
      const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:8000' : '');
      const response = await fetch(`${apiUrl}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-proxy-password': password,
        },
        body: JSON.stringify({
          model: model,
          messages: history.map(({ role, content, image }) => {
            if (!image) return { role, content };
            
            // OpenRouter format for multimodal
            return {
              role,
              content: [
                { type: "text", text: content },
                { type: "image_url", image_url: { url: image } }
              ]
            };
          }),
        }),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error('No reader available');

      let assistantMessage = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6);
            if (dataStr === '[DONE]') continue;
            try {
              const data = JSON.parse(dataStr);
              if (data.error) {
                assistantMessage += `\n\n**Error:** ${data.error}\n${data.details || ''}`;
              } else if (data.choices && data.choices[0].delta.content) {
                assistantMessage += data.choices[0].delta.content;
              }
              
              setChats(prev => prev.map(c => {
                if (c.id === chatId) {
                  return {
                    ...c,
                    messages: c.messages.map(m => m.id === assistantMessageId ? { ...m, content: assistantMessage } : m)
                  };
                }
                return c;
              }));
            } catch (e) {
              console.error('Error parsing JSON from stream', e);
            }
          }
        }
      }
    } catch (error) {
      setChats(prev => prev.map(c => {
        if (c.id === chatId) {
          return {
            ...c,
            messages: c.messages.map(m => m.id === assistantMessageId ? { ...m, content: `**Error:** Failed to connect to proxy. ${error}` } : m)
          };
        }
        return c;
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!input.trim() && !selectedImage) || isLoading) return;
    if (!password) {
      alert('Please set the proxy password in settings first.');
      setShowSettings(true);
      return;
    }

    const userMessage: Message = { 
      id: generateId(), 
      role: 'user', 
      content: input,
      image: selectedImage || undefined
    };
    const currentChat = chats.find(c => c.id === currentChatId);
    if (!currentChat) return;

    const newHistory = [...currentChat.messages, userMessage];
    const isFirstMessage = currentChat.messages.length === 0;
    const title = isFirstMessage ? (input.slice(0, 30) || 'Image Chat') + (input.length > 30 ? '...' : '') : currentChat.title;

    setChats(prev => prev.map(c => c.id === currentChatId ? { ...c, title, messages: newHistory, updatedAt: Date.now() } : c));
    setInput('');
    setSelectedImage(null);
    if (inputRef.current) inputRef.current.style.height = 'auto';
    
    await generateResponse(currentChatId, newHistory);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleEditMessage = (messageId: string, newContent: string) => {
    const chat = chats.find(c => c.id === currentChatId);
    if (!chat) return;
    const msgIndex = chat.messages.findIndex(m => m.id === messageId);
    if (msgIndex === -1) return;

    const newHistory = chat.messages.slice(0, msgIndex);
    newHistory.push({ ...chat.messages[msgIndex], content: newContent });
    
    setChats(prev => prev.map(c => c.id === currentChatId ? { ...c, messages: newHistory, updatedAt: Date.now() } : c));
    generateResponse(currentChatId, newHistory);
  };

  const handleDeleteMessage = (messageId: string) => {
    setChats(prev => prev.map(c => {
      if (c.id === currentChatId) {
        return { ...c, messages: c.messages.filter(m => m.id !== messageId), updatedAt: Date.now() };
      }
      return c;
    }));
  };

  const handleRegenerate = (messageId: string) => {
    const chat = chats.find(c => c.id === currentChatId);
    if (!chat) return;
    const msgIndex = chat.messages.findIndex(m => m.id === messageId);
    if (msgIndex === -1) return;

    const newHistory = chat.messages.slice(0, msgIndex);
    setChats(prev => prev.map(c => c.id === currentChatId ? { ...c, messages: newHistory, updatedAt: Date.now() } : c));
    generateResponse(currentChatId, newHistory);
  };

  const currentChat = chats.find(c => c.id === currentChatId);

  return (
    <div className="flex h-screen bg-[#131314] text-gray-100 font-sans overflow-hidden">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed md:static inset-y-0 left-0 z-30 w-72 bg-[#1e1f20] flex flex-col transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="p-4 flex items-center justify-between">
          <button 
            onClick={createNewChat}
            className="flex items-center gap-2 bg-[#282a2c] hover:bg-[#333538] text-gray-200 px-4 py-2.5 rounded-full transition-colors w-full font-medium"
          >
            <Plus size={20} />
            <span>New chat</span>
          </button>
          <button className="md:hidden p-2 text-gray-400" onClick={() => setSidebarOpen(false)}>
            <X size={24} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          <div className="text-xs font-semibold text-gray-500 mb-3 px-3 mt-2">Recent</div>
          {chats.sort((a, b) => b.updatedAt - a.updatedAt).map(chat => (
            <div 
              key={chat.id}
              onClick={() => { setCurrentChatId(chat.id); if (window.innerWidth < 768) setSidebarOpen(false); }}
              className={`group flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${currentChatId === chat.id ? 'bg-[#333538] text-gray-100' : 'text-gray-400 hover:bg-[#282a2c] hover:text-gray-200'}`}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <MessageSquare size={18} className="flex-shrink-0" />
                <span className="truncate text-sm">{chat.title}</span>
              </div>
              <button 
                onClick={(e) => deleteChat(e, chat.id)}
                className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-opacity"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-gray-800">
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center gap-3 text-gray-400 hover:text-gray-200 px-3 py-2.5 rounded-xl hover:bg-[#282a2c] transition-colors w-full"
          >
            <Settings size={20} />
            <span className="text-sm font-medium">Settings</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full min-w-0 relative">
        {/* Header */}
        <header className="flex items-center justify-between px-4 py-3 bg-[#131314] z-10">
          <div className="flex items-center gap-3">
            <button className="md:hidden p-2 text-gray-400 hover:text-gray-200" onClick={() => setSidebarOpen(true)}>
              <Menu size={24} />
            </button>
            <select 
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="bg-transparent text-xl font-semibold text-gray-200 focus:outline-none cursor-pointer hover:bg-[#1e1f20] px-2 py-1 rounded-lg transition-colors appearance-none"
            >
              {MODELS.map(m => (
                <option key={m.id} value={m.id} className="bg-[#1e1f20] text-base">{m.name}</option>
              ))}
            </select>
          </div>
        </header>

        {/* Settings Overlay */}
        {showSettings && (
          <div className="absolute top-16 right-4 z-20 bg-[#1e1f20] border border-gray-700 p-4 rounded-2xl shadow-xl w-80">
            <h3 className="text-lg font-medium mb-4 text-gray-200">Proxy Settings</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Access Password</label>
                <div className="flex items-center gap-2 bg-[#131314] border border-gray-700 rounded-xl px-3 py-2">
                  <Lock size={16} className="text-gray-500" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-transparent w-full focus:outline-none text-sm"
                    placeholder="Enter proxy password"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Chat Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="max-w-4xl mx-auto">
            {!currentChat || currentChat.messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full mt-32 text-center">
                <div className="w-16 h-16 bg-gradient-to-tr from-blue-500 to-purple-500 rounded-full flex items-center justify-center mb-6 shadow-lg shadow-purple-500/20">
                  <Bot size={32} className="text-white" />
                </div>
                <h2 className="text-3xl font-semibold text-gray-100 mb-2">Hello!</h2>
                <p className="text-gray-400 text-lg">How can I help you today?</p>
              </div>
            ) : (
              <div className="space-y-2">
                {currentChat.messages.map((msg) => (
                  <MessageBubble 
                    key={msg.id} 
                    message={msg} 
                    onEdit={handleEditMessage}
                    onDelete={handleDeleteMessage}
                    onRegenerate={handleRegenerate}
                  />
                ))}
                <div ref={messagesEndRef} className="h-4" />
              </div>
            )}
          </div>
        </main>

        {/* Input Area */}
        <div className="bg-[#131314] pt-2 pb-6 px-4 md:px-6">
          <div className="max-w-4xl mx-auto">
            {selectedImage && (
              <div className="mb-2 relative inline-block">
                <img src={selectedImage} alt="Preview" className="h-20 rounded-lg border border-gray-700 object-cover" />
                <button 
                  onClick={() => setSelectedImage(null)}
                  className="absolute -top-2 -right-2 bg-gray-800 text-gray-200 rounded-full p-1 hover:bg-gray-700"
                >
                  <X size={14} />
                </button>
              </div>
            )}
            <form onSubmit={handleSubmit} className="relative flex items-end bg-[#1e1f20] rounded-3xl border border-gray-700 p-2 focus-within:ring-1 focus-within:ring-gray-500 transition-all shadow-lg">
              <label className="p-3 m-1 text-gray-400 hover:text-gray-200 cursor-pointer transition-colors flex-shrink-0">
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleImageUpload}
                  disabled={isLoading}
                />
                <ImageIcon size={20} />
              </label>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder="Enter a prompt here"
                disabled={isLoading}
                className="w-full bg-transparent text-gray-100 placeholder-gray-500 px-2 py-3 outline-none resize-none max-h-48 overflow-y-auto"
                rows={1}
              />
              <button
                type="submit"
                disabled={(!input.trim() && !selectedImage) || isLoading}
                className="p-3 m-1 text-gray-400 hover:text-gray-200 disabled:opacity-30 transition-colors flex-shrink-0"
              >
                <Send size={20} />
              </button>
            </form>
            <p className="text-xs text-center text-gray-500 mt-3">
              LLM Proxy Chatbot. Responses may be inaccurate.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
