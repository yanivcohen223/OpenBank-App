import React, { useState, useEffect } from 'react';
import {
    Search, Filter, Calendar, ArrowUpRight, ArrowDownLeft,
    Download, ChevronLeft, ChevronRight, SlidersHorizontal
} from 'lucide-react';

const History = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('All');
    const [filterType, setFilterType] = useState('All'); // Income/Expense

    useEffect(() => {
        const fetchTransactions = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch('http://localhost:9090/api/user/transactions', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });

                if (response.ok) {
                    const data = await response.json();
                    setTransactions(data);
                }
            } catch (error) {
                console.error("Error fetching transactions:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchTransactions();
    }, []);

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    // Filter Logic
    const filteredTransactions = transactions.filter(tx => {
        const matchSearch = (tx.senderAccountNumber && tx.senderAccountNumber.includes(searchTerm)) ||
            (tx.receiverAccountNumber && tx.receiverAccountNumber.includes(searchTerm)) ||
            (tx.category && tx.category.toLowerCase().includes(searchTerm.toLowerCase()));

        const matchCategory = filterCategory === 'All' || tx.category === filterCategory;
        const matchType = filterType === 'All' ||
            (filterType === 'Income' && tx.type === 'DEPOSIT') ||
            (filterType === 'Expense' && tx.type === 'TRANSFER'); // Simplified

        return matchSearch && matchCategory && matchType;
    });

    const categories = ['All', 'Food', 'Transport', 'Shopping', 'Entertainment', 'Salary', 'Transfer', 'Uncategorized'];

    if (loading) {
        return (
            <div className="flex-1 min-h-screen flex items-center justify-center bg-slate-50">
                <div className="w-16 h-16 border-4 border-slate-200 border-t-brand-600 rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 p-8 animate-fade-in">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Transaction History</h1>
                        <p className="text-slate-500 mt-1">View and manage your financial records.</p>
                    </div>
                    <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-slate-600 font-bold hover:bg-slate-50 transition-colors shadow-sm">
                        <Download size={18} />
                        Export CSV
                    </button>
                </div>

                {/* Filters Bar */}
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col xl:flex-row gap-4 items-center justify-between">
                    <div className="relative w-full xl:w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                        <input
                            type="text"
                            placeholder="Search by account or category..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-brand-500"
                        />
                    </div>

                    <div className="flex items-center gap-3 w-full xl:w-auto overflow-x-auto pb-2 xl:pb-0 custom-scrollbar">
                        <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl text-slate-600 whitespace-nowrap">
                            <Filter size={18} />
                            <span className="font-bold text-sm">Filters:</span>
                        </div>

                        {/* Date Range Filter (Visual Only for Demo) */}
                        <div className="relative group">
                            <div className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-slate-600 font-medium cursor-pointer hover:border-brand-500 transition-colors">
                                <Calendar size={18} />
                                <span className="text-sm">Last 30 Days</span>
                            </div>
                        </div>

                        {/* Card Filter (Visual Only for Demo) */}
                        <select
                            className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-slate-600 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                        >
                            <option value="All">All Cards</option>
                            <option value="Visa">Visa **** 4580</option>
                            <option value="Mastercard">Mastercard **** 9921</option>
                        </select>

                        <select
                            value={filterCategory}
                            onChange={(e) => setFilterCategory(e.target.value)}
                            className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-slate-600 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                        >
                            {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                        </select>

                        <select
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                            className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-slate-600 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
                        >
                            <option value="All">All Types</option>
                            <option value="Income">Income</option>
                            <option value="Expense">Expense</option>
                        </select>
                    </div>
                </div>

                {/* Transactions Table */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-200">
                                <tr>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Transaction</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Category</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Date & Time</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest text-right">Amount</th>
                                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest text-center">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredTransactions.length > 0 ? (
                                    filteredTransactions.map((tx) => (
                                        <tr key={tx.id} className="hover:bg-slate-50 transition-colors group">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tx.type === 'DEPOSIT' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-600'
                                                        }`}>
                                                        {tx.type === 'DEPOSIT' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-900 text-sm">
                                                            {tx.type === 'DEPOSIT' ? 'Deposit from ' + tx.senderAccountNumber : 'Transfer to ' + tx.receiverAccountNumber}
                                                        </p>
                                                        <p className="text-xs text-slate-500">{tx.type}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                                    {tx.category || 'Uncategorized'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-slate-600">
                                                {formatDate(tx.timestamp)}
                                            </td>
                                            <td className={`px-6 py-4 text-right font-bold text-sm ${tx.type === 'DEPOSIT' ? 'text-emerald-600' : 'text-slate-900'
                                                }`}>
                                                {tx.type === 'DEPOSIT' ? '+' : '-'}{formatCurrency(tx.amount)}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                                    Completed
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colspan="5" className="px-6 py-12 text-center text-slate-400">
                                            No transactions found matching your filters.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination (Visual Only for now) */}
                    <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between">
                        <p className="text-sm text-slate-500">Showing <span className="font-bold text-slate-900">{filteredTransactions.length}</span> results</p>
                        <div className="flex gap-2">
                            <button className="p-2 border border-slate-200 rounded-lg text-slate-400 hover:bg-slate-50 disabled:opacity-50" disabled>
                                <ChevronLeft size={20} />
                            </button>
                            <button className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-bold">
                                1
                            </button>
                            <button className="p-2 border border-slate-200 rounded-lg text-slate-400 hover:bg-slate-50">
                                <ChevronRight size={20} />
                            </button>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default History;
