import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../api/api';
import {
    PieChart, MessageCircle, ShieldCheck, Globe, Lock, Unlock, Eye, EyeOff, Bot, X
} from 'lucide-react';
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';

// New Modular Components
import PriceBadge from '../components/investments/PriceBadge';
import TrustComp from '../components/investments/TrustComp';
import OrderForm from '../components/investments/OrderForm';
import PortfolioStats from '../components/investments/PortfolioStats';
import ActiveChart from '../components/investments/ActiveChart';
import TradeRecommendationCard from '../components/TradeRecommendationCard';
import AiChat from '../components/investments/AiChat';
import ErrorBoundary from '../components/common/ErrorBoundary';

const Investments = () => {
    const { user } = useAuth();
    const { isDark } = useTheme();
    const [loading, setLoading] = useState(true);
    const [portfolio, setPortfolio] = useState({
        assets: [],
        buyingPower: 0,
        totalInvested: 0,
        totalPnlPercent: 0
    });

    // UI State
    const [activeTab, setActiveTab] = useState('overview'); // overview, trade
    const [privacyMode, setPrivacyMode] = useState(false);
    const [selectedAsset, setSelectedAsset] = useState(null); // For Trade/Stats context
    const [activeSide, setActiveSide] = useState('BUY'); // Lifted state for OrderForm

    // Market Data (Mocked/Referenced)
    const [marketIndices, setMarketIndices] = useState([
        { name: 'S&P 500', value: '4,783.45', change: '+1.2%', trend: 'up' },
        { name: 'NASDAQ', value: '16,274.91', change: '+0.8%', trend: 'up' },
    ]);

    // Chat State (Simplified for brevity as focus is on Trading UI)
    const [isChatOpen, setIsChatOpen] = useState(false);

    useEffect(() => {
        fetchPortfolioData();
    }, []);

    const fetchPortfolioData = async () => {
        setLoading(true);
        try {
            const res = await api.get('/api/portfolio/summary');
            setPortfolio(res.data);
            if (res.data.assets && res.data.assets.length > 0) {
                // Determine if we should keep the selected asset or default to the first one
                if (!selectedAsset) {
                    setSelectedAsset(res.data.assets[0]);
                } else {
                    // Update selected asset data if it exists in new data
                    const updated = res.data.assets.find(a => a.symbol === selectedAsset.symbol);
                    if (updated) setSelectedAsset(updated);
                }
            }
        } catch (error) {
            console.error("Failed to fetch portfolio", error);
        } finally {
            setLoading(false);
        }
    };

    // Handler for "Sell" Quick Action from Asset List
    const handleSellContext = (e, asset) => {
        e.stopPropagation(); // Prevent parent click which might just select the asset
        setSelectedAsset(asset);
        setActiveSide('SELL');
        // Optional: scroll to order form if needed, but layout is side-by-side
    };

    // Handler for selecting an asset normally (defaults to BUY or stays on current side?)
    // Let's reset to BUY if switching assets unless we explicitly clicked Sell?
    // User didn't specify, but "Contextual Selling" implies Sell matches the asset. 
    // If I just click an asset, maybe I want to see stats. 
    const handleAssetSelect = (asset) => {
        setSelectedAsset(asset);
        // If we switch assets, we might want to reset to BUY unless we were already selling?
        // To be safe and prevent accidental selling of new asset, let's default back to BUY or keep as is?
        // User: "When a user clicks on a specific asset... it should open the trading interface pre-configured to 'Sell' mode"
        // Wait, "When a user clicks on a specific asset... it should open... pre-configured to 'Sell'". 
        // This likely refers to a specific "Sell" button/trigger on the asset, not just general selection.
        // My plan said: "Implement 'Sell' trigger in 'Your Assets' card".
        // So general click -> Selects asset (keep current side or reset to BUY?). defaulting to BUY for safety is standard.
        setActiveSide('BUY');
    };

    const handleExecuteTrade = async (tradeData) => {
        try {
            let payload = { symbol: tradeData.symbol };

            if (tradeData.type === 'BUY') {
                payload.amount = parseFloat(tradeData.amount);
                payload.assetType = 'STOCK';
                // Note: limit price/orderType would go here if backend supported it
                await api.post('/api/portfolio/buy', payload);
            } else {
                payload.quantity = parseFloat(tradeData.quantity);
                await api.post('/api/portfolio/sell', payload);
            }

            alert(`Order Executed: ${tradeData.side} ${tradeData.symbol}`);
            fetchPortfolioData();
        } catch (error) {
            alert("Trade Failed: " + (error.response?.data?.message || error.message));
        }
    };

    const formatCurrency = (val) => {
        if (privacyMode) return '••••••';
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(val) || 0);
    };

    // Chat Open Handler with Error Prevention
    const handleOpenChat = () => {
        try {
            console.log("Attempting to open AI Chat...");
            setIsChatOpen(true);
        } catch (error) {
            console.error("Failed to open AI Chat:", error);
            alert("Unable to open AI Assistant at this time. Please try again.");
        }
    };

    if (loading) {
        return (
            <div className="w-full h-screen flex items-center justify-center bg-slate-50">
                <div className="w-16 h-16 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin"></div>
            </div>
        );
    }

    const totalValue = (portfolio.buyingPower || 0) + (portfolio.totalInvested || 0);
    const chartAssets = portfolio.assets.map((a, idx) => ({
        name: a.symbol,
        value: a.currentValue,
        color: ['#10b981', '#3b82f6', '#6366f1', '#a855f7', '#f43f5e', '#f59e0b'][idx % 6]
    }));

    return (
        <div className={`h-screen overflow-hidden p-6 md:p-8 animate-fade-in flex flex-col relative ${privacyMode ? 'privacy-active' : ''} ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>

            {/* Header & Controls */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className={`text-3xl font-bold tracking-tight flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        Investments <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-widest font-bold">Pro</span>
                    </h1>
                    <p className="text-slate-500 mt-1">Institutional Trading Dashboard</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setPrivacyMode(!privacyMode)}
                        className={`p-2 rounded-xl border transition-all ${privacyMode ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-400 border-slate-200 hover:border-slate-300'}`}
                        title="Toggle Privacy Mode"
                    >
                        {privacyMode ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                    <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-slate-100 shadow-sm">
                        <ShieldCheck size={18} className="text-emerald-500" />
                        <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">Encrypted Only</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">

                {/* LEFT_COL: Assets List & Portfolio Summary (4 Columns) */}
                <div className="lg:col-span-4 space-y-6 flex flex-col h-full overflow-hidden">

                    {/* Portfolio Summary Card */}
                    <div className={`p-6 rounded-[2rem] shadow-sm border relative overflow-hidden flex-shrink-0 group ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                        <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-emerald-50 to-blue-50 rounded-bl-[100px] -z-0 opacity-50"></div>
                        <div className="relative z-10">
                            <p className="text-slate-500 font-medium mb-1">Total Net Equity</p>
                            <h2 className={`text-4xl font-bold tracking-tighter mb-4 ${isDark ? 'text-white' : 'text-slate-900'} ${privacyMode ? 'blur-sm select-none' : ''}`}>
                                {formatCurrency(totalValue)}
                            </h2>

                            <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-slate-400">Buying Power</p>
                                    <p className="text-lg font-bold text-slate-700">{formatCurrency(portfolio.buyingPower)}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-slate-400">Day's P&L</p>
                                    <p className={`text-lg font-bold ${portfolio.totalPnlPercent >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                        {portfolio.totalPnlPercent >= 0 ? '+' : ''}{portfolio.totalPnlPercent?.toFixed(2)}%
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Assets List */}
                    <div className={`rounded-[2rem] shadow-sm border flex-1 min-h-0 flex flex-col overflow-hidden ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                        <div className={`p-6 border-b flex-shrink-0 ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                            <h3 className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Your Assets</h3>
                        </div>
                        <div className="overflow-y-auto flex-1 p-4 space-y-3 custom-scrollbar">
                            {portfolio.assets.map(asset => (
                                <div
                                    key={asset.symbol}
                                    onClick={() => handleAssetSelect(asset)}
                                    className={`p-4 rounded-2xl cursor-pointer transition-all border flex-shrink-0 group relative
                                    ${selectedAsset?.symbol === asset.symbol
                                            ? (isDark ? 'bg-slate-700 text-white border-slate-600 shadow-md transform scale-[1.02]' : 'bg-slate-900 text-white border-slate-900 shadow-md transform scale-[1.02]')
                                            : (isDark ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200' : 'bg-white hover:bg-slate-50 border-slate-100 text-slate-900')}`}
                                >
                                    <div className="flex justify-between items-center mb-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-lg">{asset.symbol}</span>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-mono font-bold">{formatCurrency(asset.currentValue)}</p>
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-end">
                                        <div>
                                            <p className={`text-xs mb-1 ${selectedAsset?.symbol === asset.symbol ? 'text-slate-400' : 'text-slate-500'}`}>
                                                {asset.quantity} units
                                            </p>
                                            {/* Contextual Sell Trigger */}
                                            <button
                                                onClick={(e) => handleSellContext(e, asset)}
                                                className={`text-[10px] uppercase font-bold px-2 py-1 rounded-md border transition-colors z-10 relative
                                                ${selectedAsset?.symbol === asset.symbol
                                                        ? 'bg-red-500 text-white border-red-500 hover:bg-red-600'
                                                        : 'bg-transparent text-slate-400 border-slate-200 hover:border-red-500 hover:text-red-500'}`}
                                            >
                                                Sell Position
                                            </button>
                                        </div>

                                        <p className={`text-xs font-bold ${asset.pnlPercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                            {asset.pnlPercent >= 0 ? '+' : ''}{asset.pnlPercent?.toFixed(2)}%
                                        </p>
                                    </div>
                                </div>
                            ))}
                            {portfolio.assets.length === 0 && (
                                <p className="text-center text-slate-400 text-sm py-10">No assets. Start trading!</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* MIDDLE_COL: Chart & Stats (5 Columns) */}
                <div className="lg:col-span-5 space-y-6 flex flex-col h-full overflow-hidden">
                    {/* Active Chart */}
                    <div className={`rounded-[2rem] shadow-sm border overflow-hidden relative flex-1 min-h-[300px] flex flex-col ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                        {/* Price Header inside Chart Area */}
                        <div className="absolute top-6 left-6 z-10">
                            {selectedAsset ? (
                                <>
                                    <div className="flex items-center gap-2 mb-1">
                                        <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedAsset.symbol}</h2>
                                        <span className="text-xs font-bold text-slate-400">NASDAQ</span>
                                    </div>
                                    <PriceBadge
                                        symbol={selectedAsset.symbol}
                                        price={selectedAsset.currentValue / selectedAsset.quantity} // Approx price
                                        timestamp={new Date().toISOString()}
                                    />
                                    <TrustComp symbol={selectedAsset.symbol} price={selectedAsset.currentValue / selectedAsset.quantity} />
                                </>
                            ) : (
                                <h2 className="text-xl font-bold text-slate-900">Market Overview</h2>
                            )}
                        </div>

                        <div className="pt-24 h-full flex-1">
                            <ActiveChart symbol={selectedAsset?.symbol} currentPrice={selectedAsset ? (selectedAsset.currentValue / selectedAsset.quantity) : 0} />
                        </div>
                    </div>

                    {/* Stats & Context */}
                    {selectedAsset && (
                        <div className="flex-shrink-0">
                            <PortfolioStats asset={selectedAsset} portfolioTotal={totalValue} />
                        </div>
                    )}
                </div>

                {/* RIGHT_COL: Trade Execution & AI Chat (3 Columns) */}
                <div className="lg:col-span-3 flex flex-col gap-6 h-full overflow-y-auto pb-24 custom-scrollbar">
                    <div className="flex-shrink-0">
                        <ErrorBoundary>
                            <OrderForm
                                symbol={selectedAsset?.symbol || 'AAPL'} // Default if none selected
                                price={selectedAsset ? (selectedAsset.currentValue / selectedAsset.quantity) : 150}
                                buyingPower={portfolio.buyingPower}
                                onExecute={handleExecuteTrade}
                                side={activeSide}
                                setSide={setActiveSide}
                                ownedQuantity={selectedAsset ? selectedAsset.quantity : 0}
                            />
                        </ErrorBoundary>
                    </div>

                    {/* Market Hours & Status */}
                    <div className={`rounded-[2rem] p-6 shadow-sm border flex-shrink-0 min-h-[180px] flex flex-col justify-center relative transition-all ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                        <h3 className={`font-bold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Market Components</h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-slate-500">Market Status</span>
                                <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full uppercase tracking-wider">Open</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-slate-500">Next Holiday</span>
                                <span className={`text-sm font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>None</span>
                            </div>
                        </div>
                    </div>
                </div>

            </div>

            {/* AI CHAT FAB TRIGGER */}
            <div className="fixed bottom-6 right-6 z-40">
                <button
                    onClick={handleOpenChat}
                    className="group flex items-center gap-0 hover:gap-3 bg-gradient-to-tr from-indigo-600 to-purple-600 text-white p-4 rounded-full shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 hover:scale-105 transition-all duration-300 ease-out overflow-hidden"
                >
                    <Bot size={24} className="group-hover:animate-bounce-short" />
                    <span className="max-w-0 group-hover:max-w-xs transition-all duration-300 ease-out font-bold whitespace-nowrap opacity-0 group-hover:opacity-100">
                        Ask AI Advisor
                    </span>
                </button>
            </div>

            {/* AI CHAT SIDEBAR DRAWER */}
            <AiChat
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                onMinimize={() => setIsChatOpen(false)} // Simply close for now, state persists
                selectedAsset={selectedAsset}
                privacyMode={privacyMode}
            />

            {/* CHAT OVERLAY (Simplified retention of existing chat logic) */}


        </div>
    );
};

export default Investments;
