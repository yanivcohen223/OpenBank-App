
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import api from '../api/api';
import {
    TrendingUp, TrendingDown, PieChart, DollarSign,
    Activity, Zap, MessageCircle, ArrowUpRight,
    ShieldCheck, Wallet, Globe, Lock, X, Send, Bot, Sparkles, User, Trash2, Plus, AlertCircle, Clock
} from 'lucide-react';
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import TradeRecommendationCard from '../components/TradeRecommendationCard';

const Investments = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [account, setAccount] = useState(null); // Used for Currency only
    const [portfolio, setPortfolio] = useState({
        assets: [],
        buyingPower: 0,
        totalInvested: 0,
        totalPnlPercent: 0
    });
    const [activeTab, setActiveTab] = useState('overview');

    const [error, setError] = useState(null);

    // Dynamic Market Data
    const [marketIndices, setMarketIndices] = useState([
        { name: 'S&P 500', value: '4,783.45', change: '+1.2%', trend: 'up' },
        { name: 'NASDAQ', value: '16,274.91', change: '+0.8%', trend: 'up' },
        { name: 'TA-125', value: '1,982.10', change: '-0.3%', trend: 'down' },
    ]);

    // Mock Asset Data (Derived from Balance) - Used for Chart
    const [assets, setAssets] = useState([]);

    // Manual Trade State
    const [buySymbol, setBuySymbol] = useState('');
    const [buyAmount, setBuyAmount] = useState(''); // Amount in Dollars
    const [tradeType, setTradeType] = useState('STOCK');

    // Confirmation Modal State
    const [showConfirm, setShowConfirm] = useState(false);
    const [pendingTrade, setPendingTrade] = useState(null);

    // Chat State
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [chatMessages, setChatMessages] = useState([]);
    const [chatInput, setChatInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [aiProvider, setAiProvider] = useState('gemini');

    // New Chat Features State
    const [conversations, setConversations] = useState([]);
    const [activeConversationId, setActiveConversationId] = useState(null);
    const [showChatSidebar, setShowChatSidebar] = useState(false);

    // Initial Load & Provider Fetch & Persistence Restoration
    useEffect(() => {
        const init = async () => {
            try {
                // Restore View State
                const savedIsOpen = localStorage.getItem('chat_isOpen') === 'true';
                const savedActiveId = localStorage.getItem('chat_activeId');

                if (savedIsOpen) setIsChatOpen(true);

                // Fetch Provider
                const provRes = await api.get('/api/ai/provider');
                if (provRes.data.provider) setAiProvider(provRes.data.provider);

                // Fetch Market Data
                const mktRes = await api.get('/api/stocks/snapshot');
                if (mktRes.data && mktRes.data.length > 0) setMarketIndices(mktRes.data);

                // Fetch Conversations
                if (user?.id) {
                    await fetchConversations();
                    // Restore Active Chat if it was saved
                    if (savedIsOpen && savedActiveId && savedActiveId !== 'null') {
                        loadConversation(Number(savedActiveId));
                    }
                }
            } catch (e) { console.error("Init failed", e); }
        };
        init();

        const intervalId = setInterval(() => {
            // Refresh market data every 5 mins
            api.get('/api/stocks/snapshot').then(res => {
                if (res.data) setMarketIndices(res.data);
            }).catch(e => { });
        }, 300000);
        return () => clearInterval(intervalId);
    }, [user?.id]);

    // Persist View State
    useEffect(() => {
        localStorage.setItem('chat_isOpen', isChatOpen);
        localStorage.setItem('chat_activeId', activeConversationId);
    }, [isChatOpen, activeConversationId]);

    const fetchConversations = async () => {
        try {
            const res = await api.get('/api/ai/conversations');
            setConversations(res.data);
        } catch (error) { console.error("Failed to fetch conversations", error); }
    };

    const loadConversation = async (id) => {
        try {
            setLoading(true); // Small local loading maybe?
            const res = await api.get(`/api/ai/conversations/${id}/messages`);
            const formattedMessages = res.data.map(msg => ({
                type: msg.sender === 'USER' ? 'user' : 'bot',
                text: msg.message,
                tradeData: null // We might store this in DB later if needed, for now mostly text history
            }));

            setChatMessages(formattedMessages);
            setActiveConversationId(id);
            if (window.innerWidth < 768) setShowChatSidebar(false); // Auto close sidebar on mobile
        } catch (error) {
            console.error("Failed to load conversation", error);
        } finally {
            setLoading(false);
        }
    };

    const startNewChat = () => {
        setActiveConversationId(null);
        setChatMessages([{ type: 'bot', text: 'Hello! I am your AI Investment Advisor. How can I help you optimize your portfolio today?' }]);
        if (window.innerWidth < 768) setShowChatSidebar(false);
    };

    const deleteConversation = async (e, id) => {
        e.stopPropagation();
        if (!window.confirm("Delete this conversation?")) return;
        try {
            await api.delete(`/api/ai/conversations/${id}`);
            fetchConversations();
            if (activeConversationId === id) startNewChat();
        } catch (error) { console.error("Failed to delete", error); }
    };

    const chatEndRef = React.useRef(null);
    useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatMessages, isChatOpen]);

    // FETCH REAL PORTFOLIO DATA
    const fetchPortfolioData = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await api.get('/api/portfolio/summary');
            const data = res.data;
            setPortfolio(data);

            // Calculate Assets for Chart
            const chartAssets = data.assets.map((a, idx) => ({
                name: a.symbol,
                value: a.currentValue, // Use current value for chart
                color: ['#10b981', '#3b82f6', '#6366f1', '#a855f7', '#f43f5e', '#f59e0b'][idx % 6]
            }));

            // Add Buying Power
            if (data.buyingPower > 0) {
                chartAssets.push({ name: 'Buying Power', value: data.buyingPower, color: '#cbd5e1' });
            }

            setAssets(chartAssets);
            setAccount({ currency: 'USD' });

        } catch (error) {
            console.error("Failed to fetch portfolio", error);
            setError("Portfolio data temporarily unavailable. Please try again in a moment.");
        } finally {
            setLoading(false);
        }
    };

    // Execute Trade (API Call)
    const executeTradeBackend = async () => {
        if (!pendingTrade) return;

        try {
            let payload = { symbol: pendingTrade.symbol };

            if (pendingTrade.type === 'BUY') {
                payload.amount = parseFloat(pendingTrade.amount);
                payload.assetType = 'STOCK';
                await api.post('/api/portfolio/buy', payload);
            } else {
                payload.quantity = parseFloat(pendingTrade.quantity);
                await api.post('/api/portfolio/sell', payload);
            }

            // Success
            fetchPortfolioData();
            setShowConfirm(false);
            setPendingTrade(null);
            if (pendingTrade.source === 'manual') alert("Trade Executed Successfully!");

        } catch (error) {
            console.error("Trade failed", error);
            alert("Trade failed: " + (error.response?.data?.message || error.message));
            setShowConfirm(false);
        }
    };

    const handleManualBuy = async () => {
        if (!buySymbol || !buyAmount) return;

        try {
            // Fetch live price for preview
            const res = await api.get(`/api/stocks/price/${buySymbol.toUpperCase()}`);
            const price = res.data.price;
            const estQty = (parseFloat(buyAmount) / price).toFixed(4);

            setPendingTrade({
                type: 'BUY',
                symbol: buySymbol.toUpperCase(),
                amount: buyAmount,
                estimatedQuantity: estQty,
                price: price, // Store for display
                source: 'manual'
            });
            setShowConfirm(true);
            setBuySymbol('');
            setBuyAmount('');
        } catch (error) {
            alert("Invalid Ticker or Market Data Unavailable.");
        }
    };

    const handleManualSell = async (symbol, quantity) => {
        try {
            const res = await api.get(`/api/stocks/price/${symbol.toUpperCase()}`);
            const price = res.data.price;
            const estTotal = (price * parseFloat(quantity)).toFixed(2);

            setPendingTrade({
                type: 'SELL',
                symbol: symbol,
                quantity: quantity,
                estimatedTotal: estTotal,
                price: price,
                source: 'manual'
            });
            setShowConfirm(true);
        } catch (error) {
            // Fallback if price fetch fails (though safe to try)
            setPendingTrade({
                type: 'SELL',
                symbol: symbol,
                quantity: quantity,
                estimatedTotal: '???',
                source: 'manual'
            });
            setShowConfirm(true);
        }
    };

    const handleSendMessage = async (text) => {
        if (!text.trim()) return;
        setChatMessages(prev => [...prev, { type: 'user', text }]);
        setChatInput('');
        setIsTyping(true);

        try {
            const payload = {
                message: text,
                context: JSON.stringify(portfolio)
            };
            const response = await api.post('/api/ai/chat', payload);
            const botResponse = response.data.response;

            let parsedResponse = null;
            try {
                if (botResponse.trim().startsWith('{') && botResponse.trim().endsWith('}')) {
                    parsedResponse = JSON.parse(botResponse);
                }
            } catch (e) { }

            if (parsedResponse && parsedResponse.action === 'SUGGEST_BUY') {
                setChatMessages(prev => [...prev, {
                    type: 'bot',
                    text: 'I have analyzed the market. Here is a recommendation:',
                    tradeData: parsedResponse
                }]);
            } else {
                setChatMessages(prev => [...prev, { type: 'bot', text: botResponse }]);
            }
        } catch (error) {
            console.error("Failed to get AI response", error);
            setChatMessages(prev => [...prev, { type: 'bot', text: "I apologize, but I am having trouble connecting to the server." }]);
        } finally {
            setIsTyping(false);
        }
    };

    useEffect(() => {
        fetchPortfolioData();
    }, []);

    const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(val) || 0);

    if (loading) {
        return (
            <div className="w-full h-screen flex items-center justify-center bg-slate-50">
                <div className="w-16 h-16 border-4 border-slate-200 border-t-brand-600 rounded-full animate-spin"></div>
            </div>
        );
    }

    const totalValue = (portfolio.buyingPower || 0) + (portfolio.totalInvested || 0);

    return (
        <div className="min-h-screen bg-slate-50 p-6 md:p-8 animate-fade-in flex flex-col relative">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Investments</h1>
                    <p className="text-slate-500 mt-1">Portfolio Overview & Market Insights</p>
                </div>
                <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-slate-100 shadow-sm">
                    <ShieldCheck size={18} className="text-emerald-500" />
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">Secure Portfolio</span>
                </div>
            </div>

            {/* ERROR ALERT */}
            {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2">
                    <AlertCircle size={20} />
                    <span>{error}</span>
                </div>
            )}

            {/* CONFIRMATION MODAL */}
            {showConfirm && pendingTrade && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                <AlertCircle className="text-brand-600" /> Confirm Trade
                            </h3>
                            <button onClick={() => setShowConfirm(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="flex justify-between items-center p-4 bg-slate-50 rounded-xl">
                                <span className="text-slate-500 font-medium">Action</span>
                                <span className={`font-bold px-3 py-1 rounded-lg text-sm ${pendingTrade.type === 'BUY' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                                    {pendingTrade.type}
                                </span>
                            </div>
                            <div className="flex justify-between items-center px-2">
                                <span className="text-slate-500">Symbol</span>
                                <span className="font-bold text-slate-900">{pendingTrade.symbol}</span>
                            </div>

                            {/* DYNAMIC FIELD: Amount/Est Units OR Quantity/Est Total */}
                            {pendingTrade.type === 'BUY' ? (
                                <>
                                    <div className="flex justify-between items-center px-2">
                                        <span className="text-slate-500">Investment Amount</span>
                                        <span className="font-bold text-xl text-slate-900">{formatCurrency(pendingTrade.amount)}</span>
                                    </div>
                                    <div className="flex justify-between items-center px-2 pt-2 border-t border-slate-100">
                                        <span className="text-slate-500 text-sm">Est. Units</span>
                                        <span className="font-mono font-bold text-slate-700">{pendingTrade.estimatedQuantity}</span>
                                    </div>
                                    <div className="text-right px-2">
                                        <span className="text-xs text-slate-400">@ approx {formatCurrency(pendingTrade.price)}</span>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="flex justify-between items-center px-2">
                                        <span className="text-slate-500">Shares to Sell</span>
                                        <span className="font-bold text-xl text-slate-900">{pendingTrade.quantity}</span>
                                    </div>
                                    <div className="flex justify-between items-center px-2 pt-2 border-t border-slate-100">
                                        <span className="text-slate-500 text-sm">Est. Total</span>
                                        <span className="font-mono font-bold text-slate-700">{formatCurrency(pendingTrade.estimatedTotal)}</span>
                                    </div>
                                </>
                            )}

                            <p className="text-xs text-slate-400 text-center mt-4">
                                Market orders are executed at the best available price.
                            </p>
                        </div>
                        <div className="p-6 bg-slate-50 flex gap-3">
                            <button onClick={() => setShowConfirm(false)} className="flex-1 py-3 text-slate-600 font-bold hover:bg-slate-200 rounded-xl transition-colors">Cancel</button>
                            <button onClick={executeTradeBackend} className="flex-1 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors shadow-lg shadow-brand-900/20">Confirm Execution</button>
                        </div>
                    </div>
                </div>
            )}

            {/* DASHBOARD GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 flex-1">

                {/* LEFT COLUMN (2/3) */}
                <div className="lg:col-span-2 space-y-6 lg:space-y-8 flex flex-col">

                    {/* 1. PORTFOLIO SUMMARY CARD */}
                    <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-slate-50 rounded-full -translate-y-1/2 translate-x-1/3 group-hover:bg-slate-100 transition-colors duration-500"></div>

                        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-8">
                            <div className="md:col-span-1">
                                <p className="text-slate-500 font-medium mb-1">Total Portfolio Value</p>
                                <h2 className="text-4xl font-bold text-slate-900 tracking-tight">{formatCurrency(totalValue)}</h2>
                                <div className="flex items-center gap-2 mt-3">
                                    <div className={`px-2 py-1 rounded-lg text-xs font-bold flex items-center gap-1 ${portfolio.totalPnlPercent >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                                        {portfolio.totalPnlPercent >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                                        {portfolio.totalPnlPercent?.toFixed(2)}% P&L
                                    </div>
                                </div>
                            </div>

                            <div className="md:col-span-2 flex flex-col md:flex-row gap-8 md:items-center md:border-l md:border-slate-100 md:pl-8">
                                <div>
                                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Buying Power</p>
                                    <p className="text-xl font-bold text-slate-700">{formatCurrency(portfolio.buyingPower)}</p>
                                </div>
                                <div>
                                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Invested Asset Value</p>
                                    <p className="text-xl font-bold text-emerald-600">{formatCurrency(portfolio.totalInvested)}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 2. SMART WIDGET (Tabs: Overview / Trade Center) */}
                    <div className="flex-1 bg-white p-6 md:p-8 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                <PieChart size={20} className="text-brand-600" /> Portfolio Manager
                            </h3>
                            <div className="flex bg-slate-100 p-1 rounded-xl">
                                <button onClick={() => setActiveTab('overview')} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'overview' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}>Overview</button>
                                <button onClick={() => setActiveTab('trade')} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'trade' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}>Trade Center</button>
                            </div>
                        </div>

                        {activeTab === 'overview' ? (
                            <div className="flex-1 flex flex-col md:flex-row items-center gap-8 animate-fade-in">
                                {/* Chart */}
                                <div className="w-48 h-48 shrink-0 relative">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <RechartsPie>
                                            <Pie data={assets} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" stroke="none">
                                                {assets.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                            </Pie>
                                            <RechartsTooltip formatter={(val) => formatCurrency(val)} />
                                        </RechartsPie>
                                    </ResponsiveContainer>
                                    <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                                        <span className="text-xs text-slate-400 font-bold uppercase">Assets</span>
                                        <span className="text-lg font-bold text-slate-900">{portfolio.assets?.length || 0}</span>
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
                                                    {totalValue > 0 ? ((asset.value / totalValue) * 100).toFixed(0) : 0}%
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="flex-1 animate-fade-in space-y-6">
                                {/* Manual Buy */}
                                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                                    <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2"><DollarSign size={16} /> Instant Buy</h4>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            placeholder="Symbol (e.g., AAPL)"
                                            value={buySymbol}
                                            onChange={(e) => setBuySymbol(e.target.value.toUpperCase())}
                                            className="w-1/3 px-3 py-2 text-sm rounded-lg border border-slate-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                                        />
                                        <input
                                            type="number"
                                            placeholder="Amount ($USD)"
                                            value={buyAmount}
                                            onChange={(e) => setBuyAmount(e.target.value)}
                                            className="w-1/3 px-3 py-2 text-sm rounded-lg border border-slate-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
                                        />
                                        <button
                                            onClick={handleManualBuy}
                                            className="flex-1 bg-slate-900 text-white text-sm font-bold rounded-lg hover:bg-slate-800 transition-colors"
                                        >
                                            Preview Order
                                        </button>
                                    </div>
                                </div>

                                {/* Asset List with Sell Actions */}
                                <div className="space-y-3">
                                    <h4 className="text-sm font-bold text-slate-900">Your Holdings</h4>
                                    {portfolio.assets && portfolio.assets.length > 0 ? (
                                        portfolio.assets.map((asset) => {
                                            const totalReturn = (asset.currentValue - (asset.quantity * asset.averagePrice));
                                            const isPositive = asset.pnlPercent >= 0;

                                            return (
                                                <div key={asset.id} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl hover:shadow-sm transition-shadow">
                                                    <div>
                                                        <p className="font-bold text-slate-900">{asset.symbol}</p>
                                                        <p className="text-xs text-slate-500">{asset.quantity} shares @ {formatCurrency(asset.averagePrice)}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="font-mono font-bold text-slate-700">{formatCurrency(asset.currentValue)}</p>
                                                        <p className={`text-xs font-bold ${isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
                                                            {isPositive ? '+' : ''}{formatCurrency(totalReturn)} ({asset.pnlPercent?.toFixed(2)}%)
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center ml-4">
                                                        <button
                                                            onClick={() => {
                                                                const qty = prompt(`Enter quantity of ${asset.symbol} to sell (Max: ${asset.quantity}):`, "1");
                                                                if (qty) handleManualSell(asset.symbol, qty);
                                                            }}
                                                            className="px-3 py-1 bg-red-50 text-red-600 text-xs font-bold rounded-lg hover:bg-red-100"
                                                        >
                                                            Sell
                                                        </button>
                                                    </div>
                                                </div>
                                            )
                                        })
                                    ) : (
                                        <p className="text-slate-400 text-sm text-center py-4">No assets found. Start trading!</p>
                                    )}
                                </div>
                            </div>
                        )}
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

                    {/* 4. DIGITAL ADVISOR BUTTON */}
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

            {/* CHAT OVERLAY & WINDOW */}
            {isChatOpen && (
                <div className="fixed inset-0 z-[90] flex justify-end">
                    {/* BACKDROP BLUR */}
                    <div
                        className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm transition-opacity"
                        onClick={() => setIsChatOpen(false)}
                    ></div>

                    {/* CHAT DRAWER */}
                    <div className="relative h-full w-full md:w-[600px] bg-white shadow-2xl flex z-[100] animate-slide-in-right transform transition-transform">

                        {/* 1. HISTORY SIDEBAR (Collapsible) */}
                        <div className={`${showChatSidebar ? 'w-64 border-r border-slate-100' : 'w-0'} bg-slate-50 transition-all duration-300 overflow-hidden flex flex-col shrink-0`}>
                            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">History</span>
                                <button onClick={startNewChat} className="p-1.5 bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition-colors">
                                    <Plus size={16} />
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-2 space-y-1">
                                {conversations.map(conv => (
                                    <div
                                        key={conv.id}
                                        onClick={() => loadConversation(conv.id)}
                                        className={`p-3 rounded-xl cursor-pointer group flex items-start justify-between gap-2 ${activeConversationId === conv.id ? 'bg-white shadow-sm border border-slate-100' : 'hover:bg-slate-200/50'}`}
                                    >
                                        <div className="min-w-0">
                                            <p className={`text-sm font-medium truncate ${activeConversationId === conv.id ? 'text-brand-600' : 'text-slate-700'}`}>
                                                {conv.title}
                                            </p>
                                            <p className="text-[10px] text-slate-400 mt-0.5">
                                                {new Date(conv.startedAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                        <button
                                            onClick={(e) => deleteConversation(e, conv.id)}
                                            className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                ))}
                                {conversations.length === 0 && (
                                    <div className="p-4 text-center text-xs text-slate-400 italic">No history yet</div>
                                )}
                            </div>
                        </div>

                        {/* 2. MAIN CHAT AREA */}
                        <div className="flex-1 flex flex-col min-w-0 bg-white">

                            {/* Chat Header */}
                            <div className="h-16 px-6 border-b border-slate-100 flex items-center justify-between shrink-0">
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => setShowChatSidebar(!showChatSidebar)}
                                        className={`p-2 rounded-lg transition-colors ${showChatSidebar ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:bg-slate-50'}`}
                                    >
                                        <Clock size={20} />
                                    </button>
                                    <div>
                                        <h3 className="font-bold text-slate-900 leading-tight">Investment Advisor</h3>
                                        <div className="flex items-center gap-1.5">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Live Support</span>
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsChatOpen(false)}
                                    className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-slate-50 hover:text-slate-700 rounded-full transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            {/* Messages Area */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white scrollbar-thin">
                                {chatMessages.map((msg, idx) => (
                                    <div key={idx} className={`flex gap-4 ${msg.type === 'user' ? 'flex-row-reverse' : ''}`}>
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm ${msg.type === 'user' ? 'bg-slate-100 text-slate-600' : 'bg-brand-600 text-white'}`}>
                                            {msg.type === 'user' ? <User size={14} /> : <Sparkles size={14} />}
                                        </div>
                                        <div className={`max-w-[85%] space-y-2`}>
                                            <div className={`p-4 rounded-2xl text-sm leading-relaxed shadow-sm ${msg.type === 'user'
                                                ? 'bg-slate-900 text-slate-50 rounded-tr-sm'
                                                : 'bg-slate-50 text-slate-800 border border-slate-100 rounded-tl-sm'}`}>
                                                {msg.text}
                                            </div>
                                            {msg.tradeData && (
                                                <div className="animate-fade-in-up">
                                                    <TradeRecommendationCard
                                                        suggestion={msg.tradeData}
                                                        onExecute={() => {
                                                            setPendingTrade({
                                                                type: 'BUY',
                                                                symbol: msg.tradeData.symbol,
                                                                amount: 1000,
                                                                source: 'ai'
                                                            });
                                                            setShowConfirm(true);
                                                        }}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {isTyping && (
                                    <div className="flex gap-4">
                                        <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-sm">
                                            <Sparkles size={14} />
                                        </div>
                                        <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl rounded-tl-sm shadow-sm flex items-center gap-1.5">
                                            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
                                            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-75"></span>
                                            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-150"></span>
                                        </div>
                                    </div>
                                )}
                                <div ref={chatEndRef}></div>
                            </div>

                            {/* Input Area */}
                            <div className="p-4 border-t border-slate-100 bg-white space-y-3">
                                {/* Quick Actions Pills */}
                                {!isTyping && chatMessages.length < 10 && (
                                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none mask-fade-right">
                                        <button onClick={() => handleSendMessage("What are today's top gainers?")} className="shrink-0 px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full hover:bg-emerald-100 border border-emerald-100 transition-colors flex items-center gap-1">
                                            💰 Top Gainers
                                        </button>
                                        <button onClick={() => handleSendMessage("Summarize my portfolio performance.")} className="shrink-0 px-3 py-1.5 bg-blue-50 text-blue-700 text-xs font-bold rounded-full hover:bg-blue-100 border border-blue-100 transition-colors flex items-center gap-1">
                                            📊 Portfolio Summary
                                        </button>
                                        <button onClick={() => handleSendMessage("How can I diversify my risk?")} className="shrink-0 px-3 py-1.5 bg-purple-50 text-purple-700 text-xs font-bold rounded-full hover:bg-purple-100 border border-purple-100 transition-colors flex items-center gap-1">
                                            🛡️ Diversify Risk
                                        </button>
                                    </div>
                                )}

                                <form
                                    onSubmit={(e) => { e.preventDefault(); handleSendMessage(chatInput); }}
                                    className="relative flex items-center gap-2 group"
                                >
                                    <input
                                        type="text"
                                        placeholder="Ask for advice..."
                                        className="w-full pl-4 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 outline-none text-sm font-medium transition-all"
                                        value={chatInput}
                                        onChange={(e) => setChatInput(e.target.value)}
                                    />
                                    <button
                                        type="submit"
                                        disabled={!chatInput.trim()}
                                        className="absolute right-2 p-2 bg-slate-900 text-white rounded-xl hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-slate-900/10"
                                    >
                                        <Send size={16} />
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div >
    );
};

export default Investments;
