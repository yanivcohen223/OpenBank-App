// Dashboard page: the main overview — balance, spending chart, recent
// transactions, and quick actions, fed by the /api/user/dashboard aggregate.
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePrivacy } from '../context/PrivacyContext';
import { useTheme } from '../context/ThemeContext';
import { Link } from 'react-router-dom';
import {
    ArrowUpRight, ArrowDownLeft, Send, CreditCard,
    History, FileText, TrendingUp, MoreHorizontal,
    DollarSign, Calendar, Bell, X, Wifi
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid,
    Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';

import api from '../api/api';


const COLORS = ['#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'];

const Dashboard = () => {
    const { user } = useAuth();
    const { mask, isPrivacyMode } = usePrivacy();
    const { isDark } = useTheme();
    const [dashboardData, setDashboardData] = useState(null);
    const [spendingData, setSpendingData] = useState(null);
    const [loading, setLoading] = useState(true);

    // Budget Logic
    const [budget, setBudget] = useState(2000);
    const [isEditingBudget, setIsEditingBudget] = useState(false);
    const [newBudget, setNewBudget] = useState('');

    // Notifications
    const [showNotifications, setShowNotifications] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const unreadCount = notifications.filter(n => !n.read).length;

    useEffect(() => {
        // Load budget from local storage
        const savedBudget = localStorage.getItem('monthly_budget');
        if (savedBudget) {
            setBudget(parseFloat(savedBudget));
        }

        const fetchData = async () => {
            try {
                // Fetch Dashboard Data
                const dashboardRes = await api.get('/api/user/dashboard');
                setDashboardData(dashboardRes.data);

                // Fetch Spending Summary
                const summaryRes = await api.get('/api/transactions/summary');
                const chartData = Object.keys(summaryRes.data).map(key => ({
                    name: key,
                    value: summaryRes.data[key]
                }));
                setSpendingData(chartData);

                // Fetch Notifications
                const notifRes = await api.get('/api/notifications');
                setNotifications(notifRes.data);

            } catch (error) {
                console.error("Error fetching data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const handleMarkAsRead = async (id) => {
        try {
            await api.put(`/api/notifications/${id}/read`);
            setNotifications(notifications.map(n =>
                n.id === id ? { ...n, read: true } : n
            ));
        } catch (error) {
            console.error("Failed to mark as read", error);
        }
    };

    const handleSaveBudget = () => {
        if (!newBudget || isNaN(newBudget)) return;
        setBudget(parseFloat(newBudget));
        localStorage.setItem('monthly_budget', newBudget);
        setIsEditingBudget(false);
    };

    const formatCurrency = (amount, currency = 'USD') => {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD' }).format(amount || 0);
    };

    if (loading) {
        return (
            <div className={`w-full h-screen flex items-center justify-center ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
                <div className="w-16 h-16 border-4 border-t-brand-600 rounded-full animate-spin border-slate-200/20"></div>
            </div>
        );
    }

    return (
        <div className={`w-full min-h-screen font-sans p-6 animate-fade-in relative ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header Section */}
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className={`text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Dashboard</h1>
                        <p className={`mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Welcome back, {user?.fullName || 'User'}</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className={`text-sm font-medium px-4 py-2 rounded-xl shadow-sm border flex items-center gap-2 ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-100 text-slate-500'}`}>
                            <Calendar size={16} /> {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                        </span>

                        {/* Notification Bell */}
                        <div className="relative">
                            <button
                                onClick={() => setShowNotifications(!showNotifications)}
                                className={`p-2 rounded-xl shadow-sm border transition-colors relative ${isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-white border-slate-100 text-slate-500 hover:text-slate-900'}`}
                            >
                                <Bell size={20} />
                                {unreadCount > 0 && (
                                    <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
                                )}
                            </button>

                            {/* Popup */}
                            {showNotifications && (
                                <div className={`absolute right-0 top-12 w-80 rounded-2xl shadow-xl border z-50 animate-fade-in-up ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                                    <div className={`p-4 border-b flex justify-between items-center ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                                        <h3 className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Notifications</h3>
                                        <button onClick={() => setShowNotifications(false)} className={`${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-700'}`}>
                                            <X size={16} />
                                        </button>
                                    </div>
                                    <div className="max-h-64 overflow-y-auto custom-scrollbar">
                                        {notifications.length === 0 ? (
                                            <div className={`p-6 text-center text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                                <p>No new notifications</p>
                                                <p className="text-xs mt-1">Everything caught up!</p>
                                            </div>
                                        ) : (
                                            notifications.map(n => (
                                                <div
                                                    key={n.id}
                                                    onClick={() => !n.read && handleMarkAsRead(n.id)}
                                                    className={`p-4 border-b transition-colors cursor-pointer ${isDark
                                                        ? (!n.read ? 'bg-slate-700/50 hover:bg-slate-700' : 'bg-transparent border-slate-700 hover:bg-slate-700/30')
                                                        : (!n.read ? 'bg-blue-50/50 hover:bg-slate-50' : 'bg-transparent border-slate-50 hover:bg-slate-50 opacity-60')
                                                        }`}
                                                >
                                                    <div className="flex justify-between items-start mb-1">
                                                        <h4 className={`font-bold text-sm ${!n.read ? (isDark ? 'text-white' : 'text-slate-900') : (isDark ? 'text-slate-400' : 'text-slate-600')}`}>{n.title}</h4>
                                                        <span className="text-[10px] text-slate-400">
                                                            {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                    </div>
                                                    <p className={`text-xs line-clamp-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{n.message}</p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                    <div className={`p-2 rounded-b-2xl text-center ${isDark ? 'bg-slate-700/50' : 'bg-slate-50'}`}>
                                        <Link to="/settings" className="text-xs font-bold text-brand-600 hover:text-brand-700">View Settings</Link>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                {/* Main Grid Layout */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">

                    {/* LEFT COLUMN (2/3) */}
                    <div className="xl:col-span-2 space-y-8">

                        {/* 1. Hero Balance Card (Premium Dark Gradient) */}
                        <div className="relative overflow-hidden rounded-[2rem] p-8 text-white shadow-2xl bg-gradient-to-br from-slate-900 to-slate-800">
                            {/* Abstract Shapes */}
                            <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
                            <div className="absolute bottom-0 left-0 w-56 h-56 bg-purple-500/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3"></div>

                            <div className="relative z-10 flex flex-col md:flex-row justify-between md:items-end gap-6">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <p className="text-slate-400 font-medium tracking-wide">Total Balance</p>
                                        <span className="flex items-center gap-1 text-[10px] bg-slate-800/50 border border-slate-700 px-2 py-0.5 rounded-full text-emerald-400">
                                            <Wifi size={10} /> Data: Real-time
                                        </span>
                                    </div>
                                    <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-white mb-4">
                                        {/* Safe Access for Currency */}
                                        {isPrivacyMode
                                            ? mask(dashboardData?.account?.balance, 1, 0) // Fully masked
                                            : formatCurrency(dashboardData?.account?.balance, dashboardData?.account?.currency || 'USD')
                                        }
                                    </h2>
                                    <div className="flex items-center gap-2 text-emerald-400 bg-emerald-400/10 w-fit px-3 py-1.5 rounded-full border border-emerald-400/20">
                                        <TrendingUp size={16} />
                                        <span className="text-sm font-bold">+0.0% this month</span>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-2">
                                    <div className="text-right hidden md:block">
                                        <p className="text-xs text-slate-500 uppercase tracking-widest">Account Status</p>
                                        <p className="text-emerald-400 font-bold tracking-wide">ACTIVE • PREMIUM</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 2. Quick Actions Row */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {[
                                { icon: Send, label: 'Transfer', color: 'bg-brand-50 text-brand-600', darkColor: 'bg-brand-500/10 text-brand-400', link: '/transfers' },
                                { icon: CreditCard, label: 'Savings', color: 'bg-purple-50 text-purple-600', darkColor: 'bg-purple-500/10 text-purple-400', link: '/savings' },
                                { icon: History, label: 'History', color: 'bg-orange-50 text-orange-600', darkColor: 'bg-orange-500/10 text-orange-400', link: '/history' },
                                { icon: FileText, label: 'Files', color: 'bg-emerald-50 text-emerald-600', darkColor: 'bg-emerald-500/10 text-emerald-400', link: '/files' },
                            ].map((action, i) => (
                                <Link key={i} to={action.link} className={`group flex flex-col items-center justify-center p-6 rounded-2xl border shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 ${isDark ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-white border-slate-100'}`}>
                                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300 ${isDark ? action.darkColor : action.color}`}>
                                        <action.icon size={26} />
                                    </div>
                                    <span className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-700'}`}>{action.label}</span>
                                </Link>
                            ))}
                        </div>

                        {/* 3. Monthly Expenses (Spending Structure) */}
                        <div className={`p-8 rounded-[2rem] border shadow-sm ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Spending Categories</h3>
                                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Based on recent transactions</p>
                                </div>
                                <button className={`p-2 rounded-lg transition-colors ${isDark ? 'text-slate-400 hover:bg-slate-700' : 'text-slate-400 hover:bg-slate-50'}`}>
                                    <MoreHorizontal size={20} />
                                </button>
                            </div>
                            <div className="h-[300px] w-full flex items-center justify-center">
                                {spendingData && spendingData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={spendingData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={80} // Thinner ring
                                                outerRadius={100}
                                                paddingAngle={5}
                                                dataKey="value"
                                                stroke="none"
                                            >
                                                {spendingData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <RechartsTooltip
                                                formatter={(value) => formatCurrency(value)}
                                                contentStyle={{
                                                    borderRadius: '12px',
                                                    border: 'none',
                                                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                                                    backgroundColor: isDark ? '#1e293b' : '#ffffff',
                                                    color: isDark ? '#ffffff' : '#000000'
                                                }}
                                            />
                                            <Legend verticalAlign="bottom" height={36} iconType="circle" />
                                        </PieChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className={`text-sm flex flex-col items-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                        <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-2 ${isDark ? 'bg-slate-700 text-slate-500' : 'bg-slate-100 text-slate-300'}`}>
                                            <History size={24} />
                                        </div>
                                        No recent spending data
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>

                    {/* RIGHT COLUMN (1/3) */}
                    <div className="xl:col-span-1 space-y-8">

                        {/* Recent Transactions List */}
                        <div className={`p-6 rounded-[2rem] border shadow-sm h-full max-h-[800px] flex flex-col ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                            <div className="flex items-center justify-between mb-6">
                                <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Recent Transactions</h3>
                                <Link to="/history" className={`text-sm font-bold px-3 py-1 rounded-lg transition-colors ${isDark ? 'text-brand-400 hover:text-brand-300 hover:bg-brand-500/10' : 'text-brand-600 hover:text-brand-700 hover:bg-brand-50'}`}>
                                    View All
                                </Link>
                            </div>

                            <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar flex-1">
                                {dashboardData?.recentTransactions && dashboardData.recentTransactions.length > 0 ? (
                                    dashboardData.recentTransactions.map((tx) => (
                                        <div key={tx.id} className={`flex items-center justify-between group p-3 rounded-2xl transition-colors border border-transparent ${isDark ? 'hover:bg-slate-700 hover:border-slate-600' : 'hover:bg-slate-50 hover:border-slate-100'}`}>
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${tx.type === 'DEPOSIT'
                                                    ? (isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600')
                                                    : (isDark ? 'bg-slate-700 text-slate-400' : 'bg-slate-50 text-slate-500')
                                                    }`}>
                                                    {tx.type === 'DEPOSIT' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                                                </div>
                                                <div className="min-w-0">
                                                    <h4 className={`font-bold text-sm truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                                        {tx.receiverAccountNumber === dashboardData.account.accountNumber ? "Received" : "Sent"}
                                                    </h4>
                                                    <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{tx.type} • {tx.category || 'General'}</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className={`font-bold text-sm ${tx.type === 'DEPOSIT' ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : (isDark ? 'text-white' : 'text-slate-900')
                                                    }`}>
                                                    {tx.type === 'DEPOSIT' ? '+' : '-'}{formatCurrency(tx.amount)}
                                                </p>
                                                <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{new Date(tx.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className={`text-center py-8 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>No transactions yet</div>
                                )}
                            </div>

                            <div className={`mt-6 pt-6 border-t ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                                <div className={`rounded-xl p-4 flex flex-col gap-3 ${isDark ? 'bg-slate-700' : 'bg-slate-50'}`}>
                                    <div className="flex items-center gap-3">
                                        <div className={`p-2 rounded-lg shadow-sm ${isDark ? 'bg-slate-800 text-brand-400' : 'bg-white text-brand-600'}`}>
                                            <DollarSign size={20} />
                                        </div>
                                        <div className="flex-1">
                                            <p className={`text-xs font-bold uppercase tracking-wide ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Monthly Budget</p>
                                            {isEditingBudget ? (
                                                <div className="flex items-center gap-2 mt-1">
                                                    <input
                                                        type="number"
                                                        value={newBudget}
                                                        onChange={(e) => setNewBudget(e.target.value)}
                                                        placeholder={budget}
                                                        className={`w-20 px-2 py-1 text-sm border rounded ${isDark ? 'bg-slate-800 border-slate-600 text-white' : 'bg-white text-slate-900'}`}
                                                        autoFocus
                                                    />
                                                    <button onClick={handleSaveBudget} className="text-xs bg-brand-600 text-white px-2 py-1 rounded">Save</button>
                                                </div>
                                            ) : (
                                                <p className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                                    {isPrivacyMode ? mask(budget, 1, 0) : formatCurrency(budget)}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    {!isEditingBudget && (
                                        <button onClick={() => setIsEditingBudget(true)} className={`w-full py-2 border rounded-lg text-xs font-bold transition-colors ${isDark ? 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-600' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                                            Edit Budget
                                        </button>
                                    )}
                                </div>
                            </div>

                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default Dashboard;
