import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    CreditCard, Plus, Snowflake, Lock, Shield,
    Eye, EyeOff, Smartphone, Globe, Wifi, Copy,
    ChevronLeft, ChevronRight
} from 'lucide-react';

// --- FALLBACK DATA (Safety net if Backend is offline) ---
const FALLBACK_CARDS = [
    {
        id: 1,
        cardNumber: '4584123456789012',
        cardHolder: 'YANIV COHEN',
        expiryDate: '12/28',
        balance: 12450.00,
        limit: 20000.00,
        type: 'VISA INFINITE',
        isFrozen: false
    }
];

const FALLBACK_TRANSACTIONS = [
    { id: 1, merchant: 'Netflix Subscription', date: '2024-03-15', amount: 15.99, type: 'expense', icon: Smartphone },
    { id: 2, merchant: 'Uber Rides', date: '2024-03-14', amount: 24.50, type: 'expense', icon: Wifi },
    { id: 3, merchant: 'Salary Deposit', date: '2024-03-01', amount: 5000.00, type: 'income', icon: Globe },
];

const Cards = () => {
    // --- STATE ---
    const [cards, setCards] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    // UI States
    const [showPin, setShowPin] = useState(false);
    const [activeCardIndex, setActiveCardIndex] = useState(0);
    const [securitySettings, setSecuritySettings] = useState({
        online: true,
        international: false,
        contactless: true
    });

    // --- API INTEGRATION ---
    useEffect(() => {
        const fetchData = async () => {
            try {
                const token = localStorage.getItem('token');
                const config = {
                    headers: { Authorization: `Bearer ${token}` }
                };

                // Fetch Cards and Transactions in parallel
                // ADAPTED: Using confirmed backend endpoints
                const [cardsRes, transRes] = await Promise.all([
                    axios.get('http://localhost:9090/api/cards', config).catch(() => null),
                    axios.get('http://localhost:9090/api/user/transactions', config).catch(() => null)
                ]);

                // Handle Cards Response
                if (cardsRes && cardsRes.data && cardsRes.data.length > 0) {
                    setCards(cardsRes.data);
                } else {
                    console.warn('Using Fallback Data for Cards (Server unavailable or empty)');
                    setCards(FALLBACK_CARDS);
                }

                // Handle Transactions Response
                if (transRes && transRes.data) {
                    // Map backend transaction model to UI model if needed
                    // Assuming backend returns { senderAccountNumber, receiverAccountNumber, amount, type, ... }
                    const mappedTxs = transRes.data.map(tx => ({
                        id: tx.id,
                        merchant: tx.receiverAccountNumber ? `Transfer to ${tx.receiverAccountNumber}` : 'Transaction',
                        date: tx.timestamp,
                        amount: tx.amount,
                        type: 'expense', // Simplified logic for demo
                        icon: Globe
                    }));
                    setTransactions(mappedTxs.slice(0, 5)); // Limit to 5
                } else {
                    setTransactions(FALLBACK_TRANSACTIONS);
                }

            } catch (error) {
                console.error("Error fetching data:", error);
                setCards(FALLBACK_CARDS);
                setTransactions(FALLBACK_TRANSACTIONS);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const activeCard = cards[activeCardIndex] || FALLBACK_CARDS[0];

    // Helper to format card number with spaces
    const formatCardNumber = (num) => {
        return num ? num.replace(/(\d{4})(?=\d)/g, '$1 ').trim() : '**** **** **** ****';
    };

    if (loading) {
        return (
            // ADAPTED: Removed lg:pl-[290px] for Collapsible Sidebar support
            <div className="flex-1 p-8 min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        // THE NUCLEAR LAYOUT FIX (Preserved but ADAPTED for Collapsible)
        // removed lg:pl-[290px] to strictly follow current architecture
        <div className="min-h-screen bg-gray-50 p-8 w-full box-border transition-all duration-300">

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 max-w-7xl mx-auto">

                {/* --- LEFT COLUMN (Cards & Actions) --- */}
                <div className="xl:col-span-2 space-y-8">

                    {/* Header */}
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">My Cards</h1>
                        <p className="text-gray-500 mt-1">Manage your cards and spending limits</p>
                    </div>

                    {/* --- CREDIT CARD VISUAL --- */}
                    {/* --- CREDIT CARD VISUAL CAROUSEL --- */}
                    {/* --- CREDIT CARD VISUAL CAROUSEL --- */}
                    <div className="flex flex-col items-center gap-6">
                        <div className="relative w-full max-w-[500px] h-[270px] transition-transform hover:scale-[1.02] duration-300">

                            {/* Glassmorphism Background with Dynamic Gradients */}
                            <div className={`absolute inset-0 rounded-3xl shadow-2xl overflow-hidden border border-white/10 transition-colors duration-500
                                ${activeCard.isFrozen
                                    ? 'bg-gray-400 grayscale'
                                    : activeCardIndex === 1
                                        ? 'bg-gradient-to-br from-yellow-700 to-yellow-900' // Gold/Yellow
                                        : activeCardIndex === 2
                                            ? 'bg-gradient-to-br from-purple-900 to-pink-900' // Purple/Pink
                                            : 'bg-gradient-to-br from-[#1e293b] to-[#0f172a]' // Default Black/Blue
                                }`}>

                                {/* Decorative Circles */}
                                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl"></div>
                                <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl"></div>

                                {/* Card Content */}
                                <div className="relative h-full p-8 flex flex-col justify-between text-white">

                                    {/* Top Row */}
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="font-bold text-lg tracking-wider">OPEN BANK</h3>
                                            <p className="text-white/60 text-xs font-medium tracking-widest mt-1">{activeCard.type || 'VISA INFINITE'}</p>
                                        </div>
                                        <Wifi className="w-10 h-10 text-white/80 rotate-90" />
                                    </div>

                                    {/* Chip & Number */}
                                    <div className="space-y-4">
                                        <div className="w-12 h-9 bg-gradient-to-br from-yellow-200 to-yellow-500 rounded-md shadow-inner flex items-center justify-center">
                                            <div className="w-full h-[1px] bg-black/20"></div>
                                        </div>

                                        <div className="flex items-center justify-between">
                                            <p className="text-xl md:text-2xl font-mono tracking-wider text-white whitespace-nowrap drop-shadow-md">
                                                {/* Security Masking Logic */}
                                                {showPin
                                                    ? formatCardNumber(activeCard.cardNumber)
                                                    : `**** **** **** ${activeCard.cardNumber ? activeCard.cardNumber.slice(-4) : '0000'}`}
                                            </p>
                                            <button onClick={() => setShowPin(!showPin)} className="text-white/70 hover:text-white transition-colors">
                                                {showPin ? <EyeOff size={20} /> : <Eye size={20} />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Bottom Row */}
                                    <div className="flex justify-between items-end">
                                        <div>
                                            <p className="text-[10px] text-white/50 font-bold tracking-widest mb-1">CARD HOLDER</p>
                                            <p className="font-medium tracking-wide uppercase text-sm">{activeCard.cardHolder || 'VALUED CUSTOMER'}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] text-white/50 font-bold tracking-widest mb-1">EXPIRES</p>
                                            <p className="font-medium tracking-wide text-sm">{activeCard.expiryDate || '12/28'}</p>
                                        </div>
                                    </div>

                                    {/* Frozen Overlay */}
                                    {activeCard.isFrozen && (
                                        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center z-10">
                                            <div className="bg-white/10 p-4 rounded-full border border-white/20 shadow-xl">
                                                <Lock className="w-8 h-8 text-white" />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* DOT NAVIGATION */}
                        {cards.length > 1 && (
                            <div className="flex items-center gap-2">
                                {cards.map((_, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => setActiveCardIndex(idx)}
                                        className={`h-2 rounded-full transition-all duration-300 ${idx === activeCardIndex
                                                ? 'w-8 bg-blue-600'
                                                : 'w-2 bg-gray-300 hover:bg-gray-400'
                                            }`}
                                        aria-label={`Show card ${idx + 1}`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* --- LIMIT PROGRESS --- */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 max-w-[500px]">
                        <div className="flex justify-between items-end mb-3">
                            <div>
                                <p className="text-sm text-gray-500 font-medium uppercase tracking-wide">Credit Limit Used</p>
                                <h4 className="text-2xl font-bold text-gray-900 mt-1">
                                    ${activeCard.balance?.toLocaleString()} <span className="text-sm text-gray-400 font-normal">/ ${activeCard.limit?.toLocaleString()}</span>
                                </h4>
                            </div>
                            <span className="text-blue-600 font-bold bg-blue-50 px-3 py-1 rounded-lg text-sm">
                                {activeCard.limit ? Math.round((activeCard.balance / activeCard.limit) * 100) : 0}% Used
                            </span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                            <div
                                className="bg-blue-600 h-full rounded-full transition-all duration-1000 ease-out"
                                style={{ width: `${activeCard.limit ? (activeCard.balance / activeCard.limit) * 100 : 0}%` }}
                            ></div>
                        </div>
                    </div>

                    {/* --- QUICK ACTIONS --- */}
                    <div className="grid grid-cols-4 gap-4 max-w-[500px]">
                        {[
                            { label: 'Freeze', icon: Snowflake, active: activeCard.isFrozen, color: 'text-blue-500' },
                            { label: 'Change PIN', icon: Lock, active: false, color: 'text-gray-600' },
                            { label: 'Limits', icon: Shield, active: false, color: 'text-gray-600' },
                            { label: 'More', icon: Plus, active: false, color: 'text-gray-600' }
                        ].map((action, idx) => (
                            <button key={idx} className={`flex flex-col items-center justify-center p-4 rounded-2xl bg-white border border-gray-100 shadow-sm hover:shadow-md transition-all ${action.active ? 'ring-2 ring-blue-500 bg-blue-50' : ''}`}>
                                <div className={`p-3 rounded-full ${action.active ? 'bg-blue-100' : 'bg-gray-50'} mb-2`}>
                                    <action.icon size={20} className={action.active ? 'text-blue-600' : 'text-gray-600'} />
                                </div>
                                <span className="text-xs font-medium text-gray-600">{action.label}</span>
                            </button>
                        ))}
                    </div>

                    {/* --- SECURITY TOGGLES --- */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-[500px]">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <Shield size={18} className="text-blue-600" /> Security
                            </h3>
                            <div className="space-y-4">
                                {Object.entries(securitySettings).map(([key, value]) => (
                                    <div key={key} className="flex items-center justify-between">
                                        <span className="text-sm text-gray-600 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                                        <button
                                            onClick={() => setSecuritySettings(prev => ({ ...prev, [key]: !prev[key] }))}
                                            className={`w-12 h-6 rounded-full p-1 transition-colors ${value ? 'bg-blue-600' : 'bg-gray-200'}`}
                                        >
                                            <div className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform ${value ? 'translate-x-6' : 'translate-x-0'}`} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Virtual Cards */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold text-gray-900">Virtual Cards</h3>
                                <button className="text-blue-600 hover:bg-blue-50 p-1 rounded-full"><Plus size={18} /></button>
                            </div>
                            <div className="space-y-3">
                                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                                            <Smartphone size={16} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-gray-900">Netflix</p>
                                            <p className="text-[10px] text-gray-500 uppercase">Monthly</p>
                                        </div>
                                    </div>
                                    <span className="text-xs text-red-500 font-medium cursor-pointer hover:underline">Remove</span>
                                </div>
                                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                                            <Smartphone size={16} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-gray-900">Amazon One-Time</p>
                                            <p className="text-[10px] text-gray-500 uppercase">Expiring Soon</p>
                                        </div>
                                    </div>
                                    <span className="text-xs text-red-500 font-medium cursor-pointer hover:underline">Remove</span>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>

                {/* --- RIGHT COLUMN (Activity) --- */}
                <div className="xl:col-span-1">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 h-full max-h-[800px] flex flex-col">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="font-bold text-gray-900">Activity</h3>
                            <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
                                <button className="px-3 py-1 bg-white rounded-md text-xs font-medium shadow-sm">Activity</button>
                                <button className="px-3 py-1 text-gray-500 text-xs font-medium hover:text-gray-900">Insights</button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            <div>
                                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Recent Transactions</h4>
                                <div className="space-y-4">
                                    {transactions.map((tx) => (
                                        <div key={tx.id} className="flex items-center justify-between group cursor-pointer">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.type === 'income' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600 group-hover:bg-blue-100 group-hover:text-blue-600'} transition-colors`}>
                                                    {tx.icon ? <tx.icon size={18} /> : <CreditCard size={18} />}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-gray-900">{tx.merchant}</p>
                                                    <p className="text-xs text-gray-500">{tx.date}</p>
                                                </div>
                                            </div>
                                            <span className={`text-sm font-bold ${tx.type === 'income' ? 'text-green-600' : 'text-gray-900'}`}>
                                                {tx.type === 'income' ? '+' : '-'}${Math.abs(tx.amount).toFixed(2)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <button className="w-full py-3 bg-gray-50 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-100 transition-colors">
                                View All Transactions
                            </button>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default Cards;
