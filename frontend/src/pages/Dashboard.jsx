import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
    ArrowUpRight, ArrowDownLeft, Send, CreditCard,
    History, FileText, TrendingUp, MoreHorizontal,
    DollarSign, Calendar
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid,
    Tooltip as RechartsTooltip, ResponsiveContainer
} from 'recharts';

const Dashboard = () => {
    const { user } = useAuth();
    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch('http://localhost:9090/api/user/dashboard', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (response.ok) {
                    const data = await response.json();
                    setDashboardData(data);
                }
            } catch (error) {
                console.error("Error fetching dashboard data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount || 0);
    };

    if (loading) {
        return (
            <div className="w-full h-screen flex items-center justify-center bg-slate-50">
                <div className="w-16 h-16 border-4 border-slate-200 border-t-brand-600 rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen bg-slate-50 text-slate-900 font-sans p-6 animate-fade-in">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header Section */}
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
                        <p className="text-slate-500 mt-1">Welcome back, {user?.fullName || 'User'}</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-slate-500 bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-100 flex items-center gap-2">
                            <Calendar size={16} /> {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                        </span>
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
                                    <p className="text-slate-400 font-medium mb-1 tracking-wide">Total Balance</p>
                                    <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-white mb-4">
                                        {formatCurrency(dashboardData?.account?.balance)}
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
                                { icon: Send, label: 'Transfer', color: 'bg-brand-50 text-brand-600' },
                                { icon: CreditCard, label: 'Pay Bills', color: 'bg-purple-50 text-purple-600' },
                                { icon: History, label: 'History', color: 'bg-orange-50 text-orange-600' },
                                { icon: FileText, label: 'Statements', color: 'bg-emerald-50 text-emerald-600' },
                            ].map((action, i) => (
                                <button key={i} className="group flex flex-col items-center justify-center p-6 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
                                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 ${action.color} group-hover:scale-110 transition-transform duration-300`}>
                                        <action.icon size={26} />
                                    </div>
                                    <span className="text-sm font-bold text-slate-700">{action.label}</span>
                                </button>
                            ))}
                        </div>

                        {/* 3. Monthly Expense Chart */}
                        <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-lg font-bold text-slate-900">Monthly Expenses</h3>
                                <button className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 transition-colors">
                                    <MoreHorizontal size={20} />
                                </button>
                            </div>
                            <div className="h-[300px] w-full flex items-center justify-center text-slate-400">
                                Chart Data Not Available
                            </div>
                        </div>

                    </div>

                    {/* RIGHT COLUMN (1/3) */}
                    <div className="xl:col-span-1 space-y-8">

                        {/* Recent Transactions List */}
                        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm h-full max-h-[800px] flex flex-col">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-lg font-bold text-slate-900">Recent Transactions</h3>
                                <button className="text-sm font-bold text-brand-600 hover:text-brand-700 hover:bg-brand-50 px-3 py-1 rounded-lg transition-colors">
                                    View All
                                </button>
                            </div>

                            <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar flex-1">
                                {dashboardData?.recentTransactions && dashboardData.recentTransactions.length > 0 ? (
                                    dashboardData.recentTransactions.map((tx) => (
                                        <div key={tx.id} className="flex items-center justify-between group p-3 hover:bg-slate-50 rounded-2xl transition-colors border border-transparent hover:border-slate-100">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${tx.type === 'DEPOSIT'
                                                    ? 'bg-emerald-50 text-emerald-600'
                                                    : 'bg-slate-50 text-slate-500' // Neutral for expenses
                                                    }`}>
                                                    {tx.type === 'DEPOSIT' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                                                </div>
                                                <div className="min-w-0">
                                                    <h4 className="font-bold text-slate-900 text-sm truncate">
                                                        {tx.receiverAccountNumber === dashboardData.account.accountNumber ? "Received" : "Sent"}
                                                    </h4>
                                                    <p className="text-xs text-slate-500 truncate">{tx.type}</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className={`font-bold text-sm ${tx.type === 'DEPOSIT' ? 'text-emerald-600' : 'text-slate-900'
                                                    }`}>
                                                    {tx.type === 'DEPOSIT' ? '+' : '-'}{formatCurrency(tx.amount)}
                                                </p>
                                                <p className="text-xs text-slate-400">{new Date(tx.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center text-slate-500 py-8">No transactions yet</div>
                                )}
                            </div>

                            <div className="mt-6 pt-6 border-t border-slate-100">
                                <div className="bg-slate-50 rounded-xl p-4 flex items-center gap-3">
                                    <div className="p-2 bg-white rounded-lg shadow-sm text-brand-600">
                                        <DollarSign size={20} />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Monthly Limit</p>
                                        <div className="w-full h-1.5 bg-slate-200 rounded-full mt-2 w-32">
                                            <div className="bg-brand-500 h-1.5 rounded-full w-[65%]"></div>
                                        </div>
                                    </div>
                                    <span className="ml-auto text-xs font-bold text-slate-700">65%</span>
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
