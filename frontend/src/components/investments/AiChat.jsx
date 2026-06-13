// Floating AI investment-advisor chat: multi-session history persisted in
// localStorage, message send/receive via the backend, and trade suggestions.
import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Bot, User, Loader2, Sparkles, TrendingUp, ShieldAlert, Plus, MessageSquare, ChevronRight, History, Minus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const AiChat = ({ isOpen, onClose, onMinimize, selectedAsset, privacyMode }) => {
    const { user } = useAuth();
    const { isDark } = useTheme();
    const messagesEndRef = useRef(null);

    // --- State Management ---
    const [sessions, setSessions] = useState(() => {
        const saved = localStorage.getItem('ai_chat_sessions');
        return saved ? JSON.parse(saved) : [];
    });

    const [currentSessionId, setCurrentSessionId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    // --- History & Persistence Logic ---

    // Load or Initialize Session
    useEffect(() => {
        if (!isOpen) return;

        if (currentSessionId) {
            // Load existing session
            const session = sessions.find(s => s.id === currentSessionId);
            if (session) setMessages(session.messages);
        } else if (sessions.length > 0) {
            // Load most recent session
            const recent = sessions[0];
            setCurrentSessionId(recent.id);
        } else {
            // Create New Default Session if none exist
            createNewSession();
        }
    }, [isOpen, currentSessionId]);

    // Save Sessions whenever messages change
    useEffect(() => {
        if (!currentSessionId || messages.length === 0) return;

        const updatedSessions = sessions.map(session => {
            if (session.id === currentSessionId) {
                return {
                    ...session,
                    messages,
                    preview: messages[messages.length - 1].text.substring(0, 30) + (messages[messages.length - 1].text.length > 30 ? '...' : ''),
                    timestamp: Date.now()
                };
            }
            return session;
        });

        // If session didn't exist (newly created logic handled in createNewSession, but double check)
        setSessions(updatedSessions);
        localStorage.setItem('ai_chat_sessions', JSON.stringify(updatedSessions));
    }, [messages]);

    const createNewSession = () => {
        const newId = Date.now().toString();
        const initialMsg = {
            id: 1,
            text: "Hello! I'm your AI Investment Advisor. How can I help you today?",
            sender: 'bot',
            timestamp: Date.now()
        };

        const newSession = {
            id: newId,
            title: `Chat ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
            timestamp: Date.now(),
            messages: [initialMsg],
            preview: 'New Conversation'
        };

        const newSessions = [newSession, ...sessions]; // Add to top
        setSessions(newSessions);
        setCurrentSessionId(newId);
        setMessages([initialMsg]);
        localStorage.setItem('ai_chat_sessions', JSON.stringify(newSessions));
    };

    const switchSession = (sessionId) => {
        setCurrentSessionId(sessionId);
        setIsHistoryOpen(false); // Close sidebar on mobile/compact views if needed
    };

    // --- Chat Logic ---

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    // Enhanced Suggestion Engine
    const smartPrompts = React.useMemo(() => {
        const basePrompts = [
            "How balanced is my current portfolio?",
            "What is my total exposure to the Tech sector?",
            "Analyze my portfolio's volatility compared to the S&P 500",
            "What are the top market movers today?",
            "Summarize today's NASDAQ session"
        ];

        if (selectedAsset) {
            return [
                `Analyze ${selectedAsset.symbol} vs Market`,
                `What is the sentiment for ${selectedAsset.symbol}?`,
                ...basePrompts
            ];
        }

        return basePrompts;
    }, [selectedAsset]);

    const handleSend = async (textOverride) => {
        const textToSend = typeof textOverride === 'string' ? textOverride : input;

        if ((!textToSend?.trim()) || isLoading) return;

        const userMsg = { id: Date.now(), text: textToSend, sender: 'user', timestamp: Date.now() };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);

        try {
            const response = await api.post('/api/ai/chat', {
                message: textToSend,
                context: selectedAsset ? { symbol: selectedAsset.symbol } : null,
                sessionId: currentSessionId // Pass session ID if backend supports it
            });

            const botResponse = response.data.response || "I couldn't process that request.";

            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                text: botResponse,
                sender: 'bot',
                timestamp: Date.now()
            }]);

        } catch (error) {
            console.error("AI Chat Error:", error);
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                text: "Connection instability detected. Attempting to reconnect...",
                sender: 'bot',
                isError: true,
                timestamp: Date.now()
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        handleSend();
    }

    // --- Render ---

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop (Optional: Non-blocking or allowing clicks based on preference, here using partial blocking for focus) */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onMinimize}
                        className="fixed inset-0 z-40 bg-transparent pointer-events-none md:pointer-events-auto" // Click through on mobile? No, keeping consistent
                    />

                    {/* Chat Drawer */}
                    <motion.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                        className={`fixed top-0 right-0 z-50 h-full w-full md:w-[400px] lg:w-[30%] shadow-2xl flex flex-col overflow-hidden border-l backdrop-blur-3xl ${isDark ? 'bg-slate-900/80 border-slate-700' : 'bg-white/90 border-slate-200'}`}
                    >
                        {/* Header */}
                        <div className={`p-4 border-b flex justify-between items-center backdrop-blur-md z-10 ${isDark ? 'border-slate-700/50 bg-slate-900/50' : 'border-slate-200/50 bg-white/50'}`}>

                            {/* Left: Branding & History Toggle */}
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => setIsHistoryOpen(!isHistoryOpen)}
                                    className={`p-2 rounded-xl transition-all ${isHistoryOpen ? 'bg-indigo-600 text-white' : (isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500')}`}
                                    title="Chat History"
                                >
                                    <History size={18} />
                                </button>

                                <div className="flex flex-col">
                                    <h3 className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>AI Advisor</h3>
                                    <span className="text-[10px] text-emerald-500 flex items-center gap-1 font-medium">
                                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                                        Online
                                    </span>
                                </div>
                            </div>

                            {/* Right: Actions */}
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={createNewSession}
                                    className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800 text-indigo-400' : 'hover:bg-indigo-50 text-indigo-600'}`}
                                    title="New Chat"
                                >
                                    <Plus size={20} />
                                </button>
                                <div className={`w-px h-6 mx-1 ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}></div>
                                <button
                                    onClick={onMinimize}
                                    className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}
                                    title="Minimize"
                                >
                                    <Minus size={18} />
                                </button>
                                <button
                                    onClick={onClose}
                                    className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-red-900/30 text-slate-400 hover:text-red-400' : 'hover:bg-red-50 text-slate-500 hover:text-red-500'}`}
                                    title="Close"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        {/* Main Content Area (Stack logic) */}
                        <div className="flex-1 relative overflow-hidden flex flex-col">

                            {/* History Sidebar Overlay */}
                            <AnimatePresence>
                                {isHistoryOpen && (
                                    <motion.div
                                        initial={{ x: '-100%' }}
                                        animate={{ x: 0 }}
                                        exit={{ x: '-100%' }}
                                        transition={{ bounce: 0, duration: 0.2 }}
                                        className={`absolute inset-y-0 left-0 w-64 z-20 border-r shadow-xl ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
                                    >
                                        <div className="p-4 border-b border-dashed border-slate-700/50">
                                            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500">Recent Sessions</h4>
                                        </div>
                                        <div className="overflow-y-auto h-full p-2 space-y-1">
                                            {sessions.map(session => (
                                                <button
                                                    key={session.id}
                                                    onClick={() => switchSession(session.id)}
                                                    className={`w-full text-left p-3 rounded-lg text-sm transition-all border ${currentSessionId === session.id
                                                        ? (isDark ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' : 'bg-white border-indigo-100 text-indigo-900 shadow-sm')
                                                        : (isDark ? 'border-transparent text-slate-400 hover:bg-slate-700' : 'border-transparent text-slate-600 hover:bg-slate-200')
                                                        }`}
                                                >
                                                    <p className="font-bold truncate">{session.title}</p>
                                                    <p className="text-xs opacity-70 truncate mt-1">{session.preview || 'No messages'}</p>
                                                    <p className="text-[10px] opacity-40 mt-2 text-right">{new Date(session.timestamp).toLocaleDateString()}</p>
                                                </button>
                                            ))}
                                            {sessions.length === 0 && (
                                                <div className="text-center p-8 text-slate-500 text-xs">No history yet. Start chatting!</div>
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Chat Messages */}
                            <div className={`flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar ${isDark ? 'bg-slate-900/30' : 'bg-slate-50/50'}`}>
                                {messages.map((msg) => (
                                    <div
                                        key={msg.id}
                                        className={`flex gap-3 ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                                    >
                                        <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center mt-1 shadow-sm ${msg.sender === 'user'
                                            ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white'
                                            : 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white'
                                            }`}>
                                            {msg.sender === 'user' ? <User size={14} /> : <Bot size={14} />}
                                        </div>

                                        <div className={`max-w-[85%] space-y-1 ${msg.sender === 'user' ? 'items-end flex flex-col' : 'items-start'}`}>
                                            <div className={`p-4 rounded-2xl text-sm leading-relaxed shadow-sm backdrop-blur-sm ${msg.sender === 'user'
                                                ? (isDark ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-indigo-600 text-white rounded-tr-sm')
                                                : msg.isError
                                                    ? 'bg-red-50 text-red-600 border border-red-100 rounded-tl-sm'
                                                    : (isDark ? 'bg-slate-800/80 text-slate-100 border border-slate-700 rounded-tl-sm' : 'bg-white text-slate-800 border border-slate-200 rounded-tl-sm')
                                                } ${privacyMode && msg.sender === 'bot' ? 'blur-[4px] hover:blur-none transition-all duration-300 cursor-pointer' : ''}`}>
                                                {msg.text}
                                            </div>
                                            <span className="text-[10px] text-slate-400 px-1 opacity-60">
                                                {new Date(msg.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                                {isLoading && (
                                    <div className="flex gap-3 animate-pulse">
                                        <div className="w-8 h-8 rounded-full bg-slate-700 flex-shrink-0 flex items-center justify-center mt-1 text-white opacity-50">
                                            <Bot size={14} />
                                        </div>
                                        <div className={`px-4 py-3 rounded-2xl rounded-tl-none text-sm shadow-sm flex items-center gap-2 ${isDark ? 'bg-slate-800 border border-slate-700' : 'bg-white border border-slate-200'}`}>
                                            <Loader2 size={14} className="animate-spin text-indigo-500" />
                                            <span className="text-slate-400 text-xs font-medium">Analyzing...</span>
                                        </div>
                                    </div>
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Input Area */}
                            <div className={`p-4 border-t backdrop-blur-md z-10 space-y-4 ${isDark ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-white/80'}`}>

                                {/* Context Badge */}
                                {selectedAsset && (
                                    <div className={`flex items-center justify-between px-3 py-1.5 rounded-lg border ${isDark ? 'bg-indigo-900/20 border-indigo-500/30' : 'bg-indigo-50 border-indigo-100'}`}>
                                        <div className="flex items-center gap-2 text-xs">
                                            <Sparkles size={12} className="text-indigo-400" />
                                            <span className={isDark ? 'text-indigo-200' : 'text-indigo-800'}>Context: <span className="font-bold">{selectedAsset.symbol}</span></span>
                                        </div>
                                        {privacyMode && <ShieldAlert size={12} className="text-emerald-500" />}
                                    </div>
                                )}

                                {/* Smart Prompts */}
                                <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                                    {smartPrompts.map((prompt, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => handleSend(prompt)}
                                            className={`whitespace-nowrap px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wide border transition-all active:scale-95 flex items-center gap-1.5 ${isDark
                                                ? 'border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-indigo-600 hover:border-indigo-500 hover:text-white'
                                                : 'border-slate-200 bg-white text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700'
                                                }`}
                                        >
                                            {prompt}
                                        </button>
                                    ))}
                                </div>

                                {/* Input Form */}
                                <form onSubmit={handleFormSubmit} className="relative group">
                                    <input
                                        type="text"
                                        value={input}
                                        onChange={(e) => setInput(e.target.value)}
                                        placeholder="Type your question..."
                                        className={`w-full pl-5 pr-14 py-4 rounded-2xl border focus:outline-none focus:ring-2 focus:ring-offset-0 transition-all shadow-sm ${isDark
                                            ? 'bg-slate-950/80 border-slate-700 text-white placeholder-slate-600 focus:ring-indigo-500/50 focus:border-indigo-500'
                                            : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:ring-indigo-500/20 focus:border-indigo-500'
                                            }`}
                                    />
                                    <button
                                        type="submit"
                                        disabled={!input.trim() || isLoading}
                                        className={`absolute right-2 top-2 p-2 rounded-xl transition-all duration-200 ${!input.trim() || isLoading
                                            ? 'bg-transparent text-slate-300 dark:text-slate-700 cursor-not-allowed'
                                            : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-500/30 hover:scale-105 active:scale-95'
                                            }`}
                                    >
                                        <Send size={18} />
                                    </button>
                                </form>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default AiChat;
