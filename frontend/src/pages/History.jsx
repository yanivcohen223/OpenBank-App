// History page: full transaction list with search, filters, and pagination.
import React, { useState, useEffect } from 'react';
import {
    Search, Filter, Calendar, ArrowUpRight, ArrowDownLeft,
    Download, ChevronLeft, ChevronRight, SlidersHorizontal
} from 'lucide-react';

import api from '../api/api';
import { useTheme } from '../context/ThemeContext';
import CategoryLabel from '../security/CategoryLabel';

const History = () => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('All');
    const [filterType, setFilterType] = useState('All');

    const [cards, setCards] = useState([]);
    const [dateRange, setDateRange] = useState('30'); // Default 30 days
    const [selectedCard, setSelectedCard] = useState('All');

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Parallel fetch for speed
                const [txRes, cardRes] = await Promise.all([
                    api.get('/api/user/transactions'),
                    api.get('/api/cards')
                ]);

                setTransactions(txRes.data || []);
                setCards(cardRes.data || []);
            } catch (error) {
                console.error("Failed to load history data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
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

    const { isDark } = useTheme();

    // ... (existing state and effects)

    // Filter Logic
    const filteredTransactions = transactions.filter(tx => {
        // 1. Search (Account or Category)
        const matchSearch = (tx.senderAccountNumber && tx.senderAccountNumber.includes(searchTerm)) ||
            (tx.receiverAccountNumber && tx.receiverAccountNumber.includes(searchTerm)) ||
            (tx.category && tx.category.toLowerCase().includes(searchTerm.toLowerCase()));

        // 2. Category Filter
        const matchCategory = filterCategory === 'All' || tx.category === filterCategory;

        // 3. Type Filter
        const matchType = filterType === 'All' ||
            (filterType === 'Income' && tx.type === 'DEPOSIT') ||
            (filterType === 'Expense' && tx.type === 'TRANSFER');

        // 4. Date Range Filter
        let matchDate = true;
        if (dateRange !== 'all') {
            const txDate = new Date(tx.timestamp);
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - parseInt(dateRange));
            matchDate = txDate >= cutoffDate;
        }

        // 5. Card Filter
        const matchCard = selectedCard === 'All' || (tx.cardId && tx.cardId.toString() === selectedCard);

        return matchSearch && matchCategory && matchType && matchDate && matchCard;
    });

    const categories = ['All', 'Food', 'Transport', 'Shopping', 'Entertainment', 'Salary', 'Transfer', 'Uncategorized'];

    if (loading) {
        return (
            <div className={`flex-1 min-h-screen flex items-center justify-center ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
                <div className="w-16 h-16 border-4 border-t-brand-600 rounded-full animate-spin border-slate-200/20"></div>
            </div>
        );
    }

    return (
        <div className={`min-h-screen p-8 animate-fade-in ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className={`text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Transaction History</h1>
                        <p className={`mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>View and manage your financial records.</p>
                    </div>
                    <button className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-colors shadow-sm ${isDark ? 'bg-slate-800 border border-slate-700 text-white hover:bg-slate-700' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                        <Download size={18} />
                        Export CSV
                    </button>
                </div>

                {/* Filters Bar */}
                <div className={`p-4 rounded-2xl shadow-sm border flex flex-col xl:flex-row gap-4 items-center justify-between ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                    <div className="relative w-full xl:w-96">
                        <Search className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} size={20} />
                        <input
                            type="text"
                            placeholder="Search by account or category..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className={`w-full pl-10 pr-4 py-2 border-none rounded-xl placeholder-slate-400 focus:ring-2 focus:ring-brand-500 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-50 text-slate-900'}`}
                        />
                    </div>

                    <div className="flex items-center gap-3 w-full xl:w-auto overflow-x-auto pb-2 xl:pb-0 custom-scrollbar">
                        <div className={`flex items-center gap-2 px-3 py-2 rounded-xl whitespace-nowrap ${isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-50 text-slate-600'}`}>
                            <Filter size={18} />
                            <span className="font-bold text-sm">Filters:</span>
                        </div>

                        {/* Date Range Filter */}
                        <div className="relative">
                            <Calendar size={18} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${isDark ? 'text-slate-400' : 'text-slate-600'}`} />
                            <select
                                value={dateRange}
                                onChange={(e) => setDateRange(e.target.value)}
                                className={`pl-10 pr-4 py-2 border rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer appearance-none min-w-[140px] ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-200 text-slate-600'}`}
                            >
                                <option value="7">Last 7 Days</option>
                                <option value="30">Last 30 Days</option>
                                <option value="90">Last 90 Days</option>
                                <option value="365">Last Year</option>
                                <option value="all">All Time</option>
                            </select>
                        </div>

                        {/* Card Filter - Real Data */}
                        <select
                            value={selectedCard}
                            onChange={(e) => setSelectedCard(e.target.value)}
                            className={`px-4 py-2 border rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer max-w-[150px] truncate ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-200 text-slate-600'}`}
                        >
                            <option value="All">All Cards</option>
                            {cards.map(card => (
                                <option key={card.id} value={card.id}>
                                    {card.cardType || 'Card'} ....{card.cardNumber?.slice(-4) || 'XXXX'}
                                    {card.status === 'CANCELED' ? ' (Inactive)' : ''}
                                </option>
                            ))}
                        </select>

                        <select
                            value={filterCategory}
                            onChange={(e) => setFilterCategory(e.target.value)}
                            className={`px-4 py-2 border rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-200 text-slate-600'}`}
                        >
                            {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                        </select>

                        <select
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                            className={`px-4 py-2 border rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-200 text-slate-600'}`}
                        >
                            <option value="All">All Types</option>
                            <option value="Income">Income</option>
                            <option value="Expense">Expense</option>
                        </select>
                    </div>
                </div>

                {/* Transactions Table */}
                <div className={`rounded-2xl shadow-sm border overflow-hidden ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className={`border-b ${isDark ? 'bg-slate-700/50 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                                <tr>
                                    <th className={`px-6 py-4 text-xs font-bold uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Transaction</th>
                                    <th className={`px-6 py-4 text-xs font-bold uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Category</th>
                                    <th className={`px-6 py-4 text-xs font-bold uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Date & Time</th>
                                    <th className={`px-6 py-4 text-xs font-bold uppercase tracking-widest text-right ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Amount</th>
                                    <th className={`px-6 py-4 text-xs font-bold uppercase tracking-widest text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Status</th>
                                </tr>
                            </thead>
                            <tbody className={`divide-y ${isDark ? 'divide-slate-700' : 'divide-slate-100'}`}>
                                {filteredTransactions.length > 0 ? (
                                    filteredTransactions.map((tx) => (
                                        <tr key={tx.id} className={`transition-colors group ${isDark ? 'hover:bg-slate-700/50' : 'hover:bg-slate-50'}`}>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tx.type === 'DEPOSIT'
                                                        ? (isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-100 text-emerald-600')
                                                        : (isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-600')
                                                        }`}>
                                                        {tx.type === 'DEPOSIT' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                                                    </div>
                                                    <div>
                                                        <p className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                                            {tx.type === 'DEPOSIT' ? 'Deposit from ' + tx.senderAccountNumber : 'Transfer to ' + tx.receiverAccountNumber}
                                                        </p>
                                                        <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{tx.type}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <CategoryLabel
                                                    value={tx.category}
                                                    className={`px-3 py-1 rounded-full text-xs font-bold border inline-block ${isDark ? 'bg-slate-700 text-slate-300 border-slate-600' : 'bg-slate-100 text-slate-600 border-slate-200'}`}
                                                />
                                            </td>
                                            <td className={`px-6 py-4 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                                {formatDate(tx.timestamp)}
                                            </td>
                                            <td className={`px-6 py-4 text-right font-bold text-sm ${tx.type === 'DEPOSIT' ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : (isDark ? 'text-white' : 'text-slate-900')}`}>
                                                {tx.type === 'DEPOSIT' ? '+' : '-'}{formatCurrency(tx.amount)}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-100 text-emerald-700'}`}>
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                                    Completed
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="5" className={`px-6 py-12 text-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                            No transactions found matching your filters.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination (Visual Only for now) */}
                    <div className={`px-6 py-4 border-t flex items-center justify-between ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                        <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Showing <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{filteredTransactions.length}</span> results</p>
                        <div className="flex gap-2">
                            <button className={`p-2 border rounded-lg disabled:opacity-50 ${isDark ? 'border-slate-700 text-slate-400 hover:bg-slate-700' : 'border-slate-200 text-slate-400 hover:bg-slate-50'}`} disabled>
                                <ChevronLeft size={20} />
                            </button>
                            <button className={`p-2 border rounded-lg font-bold ${isDark ? 'border-brand-500 bg-brand-500/20 text-brand-400' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                                1
                            </button>
                            <button className={`p-2 border rounded-lg ${isDark ? 'border-slate-700 text-slate-400 hover:bg-slate-700' : 'border-slate-200 text-slate-400 hover:bg-slate-50'}`}>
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
