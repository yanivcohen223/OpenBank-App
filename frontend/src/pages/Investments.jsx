
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import api from '../api/api';
import {
    TrendingUp, TrendingDown, PieChart, DollarSign,
    Activity, Zap, MessageCircle, ArrowUpRight,
    ShieldCheck, Wallet, Globe, Lock, X, Send, Bot, Sparkles, User, Trash2, Plus, AlertCircle
} from 'lucide-react';
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';

const Investments = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [account, setAccount] = useState(null);

    // Dynamic Market Data
    const [marketIndices, setMarketIndices] = useState([
        { name: 'S&P 500', value: '4,783.45', change: '+1.2%', trend: 'up' }, // Initial Fallback
        { name: 'NASDAQ', value: '16,274.91', change: '+0.8%', trend: 'up' },
        { name: 'TA-125', value: '1,982.10', change: '-0.3%', trend: 'down' },
    ]);

    // Mock Asset Data (Derived from Balance)
    const [assets, setAssets] = useState([]);

    // Chat State
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [chatMessages, setChatMessages] = useState([]);
    const [chatInput, setChatInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [showClearConfirm, setShowClearConfirm] = useState(false);
    const [aiProvider, setAiProvider] = useState('gemini');

    const handleProviderChange = async (provider) => {
        try {
            await api.post('/api/ai/provider', { provider });
            setAiProvider(provider);
        } catch (error) {
            console.error("Failed to switch provider", error);
        }
    };

    // Fetch Initial Provider
    useEffect(() => {
        const fetchProvider = async () => {
            try {
                const res = await api.get('/api/ai/provider');
                if (res.data.provider) {
                    setAiProvider(res.data.provider);
                }
            } catch (error) {
                console.error("Failed to fetch provider", error);
            }
        };
        fetchProvider();

        // Market Snapshot Fetcher
        const fetchMarketSnapshot = async () => {
            try {
                const res = await api.get('/api/stocks/snapshot');
                if (res.data && res.data.length > 0) {
                    setMarketIndices(res.data);
                }
            } catch (error) {
                console.error("Failed to fetch market snapshot", error);
            }
        };

        fetchMarketSnapshot();
        const intervalId = setInterval(fetchMarketSnapshot, 300000); // 5 minutes

        return () => clearInterval(intervalId);
    }, []);

    // Persistence & Init
    useEffect(() => {
        if (user?.id) {
            const savedChat = localStorage.getItem(`investment_chat_${user.id}`);
            if (savedChat) {
                setChatMessages(JSON.parse(savedChat));
            } else {
                setChatMessages([{ type: 'bot', text: 'Hello! I am your AI Investment Advisor. How can I help you optimize your portfolio today?' }]);
            }
        }
    }, [user?.id]);

    // Save on Change
    useEffect(() => {
        if (user?.id && chatMessages.length > 0) {
            localStorage.setItem(`investment_chat_${user.id}`, JSON.stringify(chatMessages));
        }
    }, [chatMessages, user?.id]);

    // Actions
    const handleClearChat = () => {
        setChatMessages([]);
        localStorage.removeItem(`investment_chat_${user?.id}`);
        setShowClearConfirm(false);
    };

    const handleNewChat = () => {
        const welcomeMsg = [{ type: 'bot', text: 'Hello! I am your AI Investment Advisor. How can I help you optimize your portfolio today?' }];
        setChatMessages(welcomeMsg);
        localStorage.setItem(`investment_chat_${user?.id}`, JSON.stringify(welcomeMsg));
    };

    const chatEndRef = React.useRef(null);
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages, isChatOpen]);

    const handleSendMessage = async (text) => {
        if (!text.trim()) return;

        // 1. Add User Message
        const newMsg = { type: 'user', text };
        const updatedHistory = [...chatMessages, newMsg];
        setChatMessages(updatedHistory);
        setChatInput('');
        setIsTyping(true);

        // 2. Real Backend Logic
        try {
            // Optimistic UI update already happened above

            const payload = {
                message: text,
                // The backend handles context, so we just send the message
                // If we need to send context, we can add it here
            };

            const response = await api.post('/api/ai/chat', payload);

            const botResponse = response.data.response;

            setChatMessages(prev => [...prev, { type: 'bot', text: botResponse }]);

        } catch (error) {
            console.error("Failed to get AI response", error);
            const errorMsg = "I apologize, but I am having trouble connecting to the server. Please try again later.";
            setChatMessages(prev => [...prev, { type: 'bot', text: errorMsg }]);
        } finally {
            setIsTyping(false);
        }
    };

    useEffect(() => {
        const fetchInvestmentAccount = async () => {
            try {
                const res = await api.get('/api/accounts');
                // Find first INVESTMENT account
                const invAccount = res.data.find(acc => acc.type === 'INVESTMENT');

                if (invAccount) {
                    // Ensure balance is parsed correctly as a number
                    invAccount.balance = Number(invAccount.balance) || 0;
                    setAccount(invAccount);

                    // Generate Asset Distribution based on real balance
                    const balance = invAccount.balance;
                    setAssets([
                        { name: 'Stocks (מניות)', value: balance * 0.45, color: '#10b981' }, // Emerald-500
                        { name: 'Funds (קרנות)', value: balance * 0.25, color: '#3b82f6' }, // Blue-500
                        { name: 'Bonds (אג״ח)', value: balance * 0.15, color: '#6366f1' }, // Indigo-500
                        { name: 'Crypto (קריפטו)', value: balance * 0.10, color: '#a855f7' }, // Purple-500
                        { name: 'Cash (מזומן)', value: balance * 0.05, color: '#cbd5e1' }, // Slate-300
                    ]);
                }
            } catch (error) {
                console.error("Failed to fetch accounts", error);
            } finally {
                setLoading(false);
            }
        };

        fetchInvestmentAccount();
    }, []);

    const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: account?.currency || 'USD' }).format(Number(val) || 0);

    if (loading) {
        return (
            <div className="w-full h-screen flex items-center justify-center bg-slate-50">
                <div className="w-16 h-16 border-4 border-slate-200 border-t-brand-600 rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 p-6 md:p-8 animate-fade-in flex flex-col">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Investments</h1>
                    <p className="text-slate-500 mt-1">Portfolio Overview & Market Insights</p>
                </div>
                {account && (
                    <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-slate-100 shadow-sm">
                        <ShieldCheck size={18} className="text-emerald-500" />
                        <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">Secure Portfolio</span>
                    </div>
                )}
            </div>

            {!account ? (
                // ZERO STATE
                <div className="flex-1 flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-8">
                    <div className="w-32 h-32 bg-brand-50 rounded-full flex items-center justify-center shadow-xl shadow-brand-500/10 mb-4">
                        <TrendingUp size={64} className="text-brand-600" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900">Start Your Investment Journey</h2>
                        <p className="text-slate-500 mt-3 text-lg">You don't have an active investment portfolio yet. Open an account to start growing your wealth.</p>
                    </div>
                    <Link to="/accounts" className="px-8 py-4 bg-slate-900 text-white font-bold rounded-2xl shadow-lg hover:bg-slate-800 transition-all hover:-translate-y-1 flex items-center gap-3">
                        <Wallet size={20} />
                        Open Investment Account
                    </Link>
                </div>
            ) : (
                // DASHBOARD GRID
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 flex-1">

                    {/* LEFT COLUMN (2/3) */}
                    <div className="lg:col-span-2 space-y-6 lg:space-y-8 flex flex-col">

                        {/* 1. PORTFOLIO SUMMARY CARD */}
                        <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100 relative overflow-hidden group">
                            {/* Decorative BG */}
                            <div className="absolute top-0 right-0 w-64 h-64 bg-slate-50 rounded-full -translate-y-1/2 translate-x-1/3 group-hover:bg-slate-100 transition-colors duration-500"></div>

                            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-8">
                                <div className="md:col-span-1">
                                    <p className="text-slate-500 font-medium mb-1">Total Portfolio Value</p>
                                    <h2 className="text-4xl font-bold text-slate-900 tracking-tight">{formatCurrency(account.balance)}</h2>
                                    <div className="flex items-center gap-2 mt-3">
                                        <div className="px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-xs font-bold flex items-center gap-1">
                                            <TrendingUp size={12} /> +5.4%
                                        </div>
                                        <span className="text-xs text-slate-400">All time</span>
                                    </div>
                                </div>

                                <div className="md:col-span-2 flex flex-col md:flex-row gap-8 md:items-center md:border-l md:border-slate-100 md:pl-8">
                                    <div>
                                        <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Total Invested</p>
                                        <p className="text-xl font-bold text-slate-700">{formatCurrency(account.balance * 0.85)}</p>
                                    </div>
                                    <div>
                                        <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Profit / Loss</p>
                                        <p className="text-xl font-bold text-emerald-600">+{formatCurrency(account.balance * 0.15)}</p>
                                    </div>

                                    {/* Digital Advisor Button (Placed here or separately) - Placing here as secondary action */}
                                    {/* User asked for it to be like a button. Let's put it in the grid later or here. */}
                                </div>
                            </div>
                        </div>

                        {/* 2. ASSET ALLOCATION */}
                        <div className="flex-1 bg-white p-6 md:p-8 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col">
                            <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                                <PieChart size={20} className="text-brand-600" /> Asset Allocation
                            </h3>

                            <div className="flex-1 flex flex-col md:flex-row items-center gap-8">
                                {/* Chart */}
                                <div className="w-48 h-48 shrink-0 relative">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <RechartsPie>
                                            <Pie
                                                data={assets}
                                                innerRadius={60}
                                                outerRadius={80}
                                                paddingAngle={5}
                                                dataKey="value"
                                                stroke="none"
                                            >
                                                {assets.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <RechartsTooltip formatter={(val) => formatCurrency(val)} />
                                        </RechartsPie>
                                    </ResponsiveContainer>
                                    {/* Center Text */}
                                    <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                                        <span className="text-xs text-slate-400 font-bold uppercase">Assets</span>
                                        <span className="text-lg font-bold text-slate-900">5</span>
                                    </div>
                                </div>

                                {/* List */}
                                <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {assets.map((asset) => (
                                        <div key={asset.name} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100 group">
                                            <div className="flex items-center gap-3">
                                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: asset.color }}></div>
                                                <span className="font-medium text-slate-700 text-sm">{asset.name}</span>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-bold text-slate-900 text-sm">{formatCurrency(asset.value)}</p>
                                                <p className="text-xs text-slate-400 font-mono">
                                                    {((asset.value / account.balance) * 100).toFixed(0)}%
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT COLUMN (1/3) */}
                    <div className="flex flex-col gap-6 lg:gap-8">

                        {/* 3. MARKET SNAPSHOT */}
                        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
                            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                                <Globe size={20} className="text-slate-400" /> Market Snapshot
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse ml-1" title="Live Updates"></span>
                            </h3>
                            <div className="space-y-3">
                                {marketIndices.map((idx) => (
                                    <div key={idx.name} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                        <div>
                                            <p className="font-bold text-slate-900 text-sm">{idx.name}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-mono font-bold text-slate-700 text-sm">{idx.value}</p>
                                            <p className={`text-xs font-bold ${idx.trend === 'up' ? 'text-emerald-500' : 'text-red-500'}`}>
                                                {idx.change}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* 4. SMART INSIGHTS */}
                        <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-[2rem] shadow-lg text-white">
                            <div className="flex items-center gap-2 mb-4 text-brand-300">
                                <Zap size={20} />
                                <h3 className="font-bold text-sm uppercase tracking-wide">AI Insights</h3>
                            </div>
                            <div className="space-y-4">
                                <div className="bg-white/10 p-4 rounded-xl border border-white/5 backdrop-blur-sm">
                                    <p className="text-sm font-medium leading-relaxed">
                                        "Your portfolio is heavily weighted towards <span className="text-emerald-300">US Tech Stocks</span>. Consider diversifying into bonds."
                                    </p>
                                </div>
                                <div className="bg-white/10 p-4 rounded-xl border border-white/5 backdrop-blur-sm">
                                    <p className="text-sm font-medium leading-relaxed">
                                        "You have <span className="text-brand-300">5%</span> in idle cash. We recommend automatic reinvestment."
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* 5. DIGITAL ADVISOR BUTTON */}
                        <button
                            onClick={() => setIsChatOpen(true)}
                            className="w-full py-4 border-2 border-dashed border-slate-300 rounded-[2rem] flex items-center justify-center gap-3 text-slate-500 font-bold hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 transition-all group"
                        >
                            <div className="p-2 bg-slate-100 rounded-full group-hover:bg-white transition-colors">
                                <MessageCircle size={20} />
                            </div>
                            Talk to Investment Advisor
                        </button>

                    </div>
                </div>
            )}

            {/* CHAT SIDEBAR - Fixed Right, No Backdrop for "Permanent" Feel */}
            {isChatOpen && (
                <div className="fixed top-0 right-0 h-full w-full md:w-[480px] bg-white shadow-2xl flex flex-col z-[100] animate-slide-in-right border-l border-slate-200">
                    {/* Header */}
                    <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white z-10 shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-brand-100 rounded-full flex items-center justify-center text-brand-600">
                                <Bot size={20} />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-900">AI Investment Advisor</h3>
                                <p className="text-xs text-slate-500 flex items-center gap-1">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Online
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1">
                            {/* Model Switcher Toggle - Segmented Control */}
                            <div className="flex items-center bg-slate-100 rounded-lg p-1 mr-4 border border-slate-200">
                                <button
                                    onClick={() => handleProviderChange('gemini')}
                                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${aiProvider === 'gemini'
                                        ? 'bg-white text-slate-900 shadow-sm'
                                        : 'text-slate-500 hover:text-slate-700'
                                        }`}
                                >
                                    Gemini
                                </button>
                                <button
                                    onClick={() => handleProviderChange('openai')}
                                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${aiProvider === 'openai'
                                        ? 'bg-white text-slate-900 shadow-sm'
                                        : 'text-slate-500 hover:text-slate-700'
                                        }`}
                                >
                                    OpenAI
                                </button>
                            </div>
                            {!showClearConfirm ? (
                                <>
                                    <button
                                        onClick={handleNewChat}
                                        title="New Chat"
                                        className="p-2 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-full transition-colors"
                                    >
                                        <Plus size={20} />
                                    </button>
                                    <button
                                        onClick={() => setShowClearConfirm(true)}
                                        title="Clear History"
                                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                                    >
                                        <Trash2 size={20} />
                                    </button>
                                </>
                            ) : (
                                <div className="flex items-center gap-2 mr-2 animate-fade-in-right">
                                    <span className="text-xs text-slate-500 font-bold">Clear?</span>
                                    <button
                                        onClick={handleClearChat}
                                        className="p-1 px-2 bg-red-100 text-red-600 rounded-lg text-xs font-bold hover:bg-red-200"
                                    >
                                        Yes
                                    </button>
                                    <button
                                        onClick={() => setShowClearConfirm(false)}
                                        className="p-1 text-slate-400 hover:text-slate-600"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            )}
                            <div className="w-px h-6 bg-slate-200 mx-1"></div>
                            <button onClick={() => setIsChatOpen(false)} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-full transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                    </div>

                    {/* Messages Body */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50 scrollbar-hide min-h-0">
                        {chatMessages.map((msg, idx) => (
                            <div key={idx} className={`flex gap-3 ${msg.type === 'user' ? 'flex-row-reverse' : ''}`}>
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.type === 'user' ? 'bg-slate-200 text-slate-600' : 'bg-brand-600 text-white'}`}>
                                    {msg.type === 'user' ? <User size={14} /> : <Bot size={14} />}
                                </div>
                                <div className={`max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed ${msg.type === 'user'
                                    ? 'bg-slate-900 text-white rounded-tr-none'
                                    : 'bg-white border border-slate-100 text-slate-700 rounded-tl-none shadow-sm'
                                    }`}>
                                    {msg.text}
                                </div>
                            </div>
                        ))}
                        {isTyping && (
                            <div className="flex gap-3">
                                <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0">
                                    <Bot size={14} />
                                </div>
                                <div className="bg-white border border-slate-100 p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-75"></span>
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-150"></span>
                                </div>
                            </div>
                        )}
                        <div ref={chatEndRef}></div>
                    </div>

                    {/* Footer (Input & Quick Actions) */}
                    <div className="p-4 border-t border-slate-100 bg-white space-y-4">
                        {/* Quick Actions */}
                        <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide">
                            {['Analyze Portfolio', 'Market Trends', 'Investment Risk'].map(action => (
                                <button
                                    key={action}
                                    onClick={() => handleSendMessage(action)}
                                    className="whitespace-nowrap px-3 py-1.5 bg-slate-50 text-brand-600 text-xs font-bold rounded-lg border border-slate-200 hover:border-brand-300 hover:bg-brand-50 transition-colors flex items-center gap-1.5"
                                >
                                    <Sparkles size={12} /> {action}
                                </button>
                            ))}
                        </div>

                        {/* Input */}
                        <form
                            onSubmit={(e) => { e.preventDefault(); handleSendMessage(chatInput); }}
                            className="relative flex items-center gap-2"
                        >
                            <input
                                type="text"
                                placeholder="Ask about your finances..."
                                className="w-full pl-4 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none text-sm font-medium transition-all"
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                            />
                            <button
                                type="submit"
                                disabled={!chatInput.trim()}
                                className="absolute right-2 p-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            >
                                <Send size={16} />
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Investments;
