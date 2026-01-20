
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import api from '../api/api';
import {
    TrendingUp, TrendingDown, PieChart, DollarSign,
    Activity, Zap, MessageCircle, ArrowUpRight,
    ShieldCheck, Wallet, Globe, Lock
} from 'lucide-react';
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';

const Investments = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [account, setAccount] = useState(null);

    // Static Market Data
    const marketIndices = [
        { name: 'S&P 500', value: '4,783.45', change: '+1.2%', trend: 'up' },
        { name: 'NASDAQ', value: '16,274.91', change: '+0.8%', trend: 'up' },
        { name: 'TA-125', value: '1,982.10', change: '-0.3%', trend: 'down' },
    ];

    // Mock Asset Data (Derived from Balance)
    const [assets, setAssets] = useState([]);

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
                        <button className="w-full py-4 border-2 border-dashed border-slate-300 rounded-[2rem] flex items-center justify-center gap-3 text-slate-500 font-bold hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 transition-all group">
                            <div className="p-2 bg-slate-100 rounded-full group-hover:bg-white transition-colors">
                                <MessageCircle size={20} />
                            </div>
                            Talk to Investment Advisor
                        </button>

                    </div>
                </div>
            )}
        </div>
    );
};

export default Investments;
