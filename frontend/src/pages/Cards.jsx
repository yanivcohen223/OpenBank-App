// Cards page: card carousel with freeze/cancel/limit controls, secure
// reveal of card details, and the linked account's recent transactions.
import React, { useState, useEffect } from 'react';
import {
    CreditCard, Plus, Eye, EyeOff, ShieldCheck,
    CheckCircle, Wifi, X, Lock, Unlock,
    Activity, Trash2, Sliders, ShoppingCart, ShoppingBag,
    AlertTriangle, Globe
} from 'lucide-react';
import api from '../api/api';
import { useTheme } from '../context/ThemeContext';

const Cards = () => {
    const { isDark } = useTheme();
    const [activeIndex, setActiveIndex] = useState(0);
    const [showNumber, setShowNumber] = useState(false);
    const [showPIN, setShowPIN] = useState(false);
    const [cards, setCards] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [transactions, setTransactions] = useState([]);
    const [isTxLoading, setIsTxLoading] = useState(false);
    const [isActionProcessing, setIsActionProcessing] = useState(false);

    // Filtering Logic
    const activeCards = cards.filter(c => c.status === 'ACTIVE' || c.status === 'FROZEN');
    const inactiveCards = cards.filter(c => c.status === 'CANCELED' || c.status === 'INACTIVE');

    // Helper to format 16-digit card number with dashes
    const formatCardNumberWithDashes = (number) => {
        if (!number) return '';
        return number.toString().match(/.{1,4}/g).join('-');
    };

    // Modal States
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [pendingRevealType, setPendingRevealType] = useState(null); // 'NUMBER' | 'PIN'

    // Add Card State
    const [step, setStep] = useState(1);
    const [selectedProvider, setSelectedProvider] = useState('VISA');
    const [shippingType, setShippingType] = useState('HOME');
    const [address, setAddress] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    // Limit Update State
    const [newLimit, setNewLimit] = useState('');

    // User Data for Address
    const [userInfo, setUserInfo] = useState(null);

    useEffect(() => {
        fetchCards();
        fetchUserData();
    }, []);

    useEffect(() => {
        if (activeCards.length > 0) {
            // Ensure activeIndex is within bounds after filtering
            if (activeIndex >= activeCards.length) {
                setActiveIndex(0);
            }
            fetchTransactions(activeCards[activeIndex].id);

            // Strict Security: Always reset sensitive views on navigation/update
            setShowNumber(false);
            setShowPIN(false);
            setPendingRevealType(null);
        }
    }, [activeIndex, cards, activeCards.length]);

    const fetchCards = async () => {
        try {
            const res = await api.get('/api/cards');
            setCards(res.data || []);
            setIsLoading(false);
        } catch (err) {
            console.error("Failed to fetch cards", err);
            setCards([]);
            setIsLoading(false);
        }
    };

    const fetchUserData = async () => {
        try {
            const res = await api.get('/api/user/dashboard');
            if (res.data?.user) {
                setUserInfo(res.data.user);
                if (res.data.user.address) {
                    setAddress(res.data.user.address);
                }
            }
        } catch (err) {
            console.error("Failed to fetch user data", err);
        }
    };

    const fetchTransactions = async (cardId) => {
        if (!cardId) return; // Validation
        setIsTxLoading(true);
        try {
            const res = await api.get(`/api/transactions/card/${cardId}`);
            setTransactions(res.data || []);
        } catch (err) {
            console.error("Failed to fetch transactions", err);
            // Graceful Fallback: Set empty array so UI doesn't break
            setTransactions([]);
        } finally {
            setIsTxLoading(false);
        }
    };

    const handleCreateCard = async () => {
        setIsProcessing(true);
        try {
            await api.post('/api/cards', { cardType: selectedProvider });
            await fetchCards();
            setTimeout(() => {
                setIsProcessing(false);
                resetAddModal();
            }, 1000);
        } catch (err) {
            alert(err.response?.data?.message || "Failed to create card");
            setIsProcessing(false);
        }
    };

    const handleFreezeToggle = async (card) => {
        setIsActionProcessing(true);
        try {
            const res = await api.patch(`/api/cards/${card.id}/freeze`);
            const updatedStatus = res.data;

            // Update cards array
            const updatedCards = cards.map(c =>
                c.id === card.id ? { ...c, status: updatedStatus } : c
            );
            setCards(updatedCards);

            // If freezing/unfreezing, re-fetch transactions for safety or trust local state
            // No shift in carousel needed for freeze
        } catch (err) {
            alert(err.response?.data || "Failed to update card status");
            fetchCards();
        } finally {
            setIsActionProcessing(false);
        }
    };

    const handleUpdateLimit = async (e) => {
        e.preventDefault();
        const card = activeCards[activeIndex];
        const limitValue = Number(newLimit);

        if (!newLimit || isNaN(limitValue) || limitValue < 0) {
            return alert("Invalid limit");
        }

        setIsActionProcessing(true);
        try {
            // המפתח שנשלח לשרת הוא 'limit' כפי שה-API מצפה
            await api.patch(`/api/cards/${card.id}/limit`, { limit: limitValue });

            // עדכון השדה 'limit' במערך המקומי כדי שהשינוי יופיע מיד
            setCards(prevCards => prevCards.map(c =>
                c.id === card.id ? { ...c, limit: limitValue } : c
            ));

            setIsLimitModalOpen(false);
            setNewLimit('');
        } catch (err) {
            console.error("Update failed:", err);
            alert("Failed to update limit. Please check if the backend is running.");
        } finally {
            setIsActionProcessing(false);
        }
    };

    const handleCancelCard = async () => {
        const card = cards[activeIndex];
        if (!window.confirm("Are you sure you want to CANCEL this card? It will be permanently disabled.")) return;

        setIsActionProcessing(true);
        try {
            await api.patch(`/api/cards/${card.id}/cancel`);

            // Update local state
            const updatedCards = cards.map(c =>
                c.id === card.id ? { ...c, status: 'CANCELED' } : c
            );
            setCards(updatedCards);

            // Logic Fix: Reset index if the last active card was canceled
            if (activeCards.length <= 1) {
                setActiveIndex(0);
            }
        } catch (err) {
            alert("Failed to cancel card");
            fetchCards();
        } finally {
            setIsActionProcessing(false);
        }
    };

    const handleOpenSecureView = async () => {
        try {
            const res = await api.get(`/api/cards/${activeCard.id}`);
            // Update local state with secure details but keep them hidden initially
            setCards(prevCards => prevCards.map(c => c.id === activeCard.id ? res.data : c));
            setIsDetailModalOpen(true);
            // Ensure strict reset on open
            setShowNumber(false);
            setShowPIN(false);
            setPendingRevealType(null);
        } catch (err) {
            console.error("Failed to fetch details", err);
            alert("Failed to fetch secure card details. Check console for mapping.");
        }
    };

    const handleCloseSecureView = () => {
        setIsDetailModalOpen(false);
        // Strict Security Reset
        setShowNumber(false);
        setShowPIN(false);
        setPendingRevealType(null);
    };

    // Two-step reveal: revealing the card number or PIN first requires confirming in a modal.
    const handleInitiateReveal = (type) => {
        setPendingRevealType(type);
        setIsConfirmModalOpen(true);
    };

    const confirmReveal = () => {
        if (pendingRevealType === 'NUMBER') {
            setShowNumber(true);
            setShowPIN(false);
        } else if (pendingRevealType === 'PIN') {
            setShowPIN(true);
            setShowNumber(false);
        }
        setIsConfirmModalOpen(false);
        setPendingRevealType(null);
    };

    const resetAddModal = () => {
        setIsAddModalOpen(false);
        setTimeout(() => {
            setStep(1);
            setShippingType('HOME');
            setAddress(userInfo?.address || '');
            setSelectedProvider('VISA');
        }, 300);
    };

    const getGradient = (type) => {
        switch (type) {
            case 'VISA':
                return 'linear-gradient(135deg, #1a2a6c, #b21f1f, #fdbb2d)';
            case 'MASTERCARD':
                return 'linear-gradient(135deg, #232526, #414345)';
            case 'AMEX':
                return 'linear-gradient(135deg, #0575E6, #021B79)';
            case 'DINERS':
                return 'linear-gradient(135deg, #757f9a, #d7dde8)';
            default:
                return 'linear-gradient(135deg, #6366f1, #a855f7, #ec4899)';
        }
    };

    const formatCurrency = (amount) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount || 0);

    if (isLoading) return <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-slate-900 text-slate-500' : 'bg-slate-50 text-slate-400'}`}>Loading Cards...</div>;

    const activeCard = activeCards[activeIndex];

    return (
        <div className={`min-h-screen p-8 animate-fade-in pb-24 ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>
            <div className="max-w-6xl mx-auto space-y-8">

                <header className="flex justify-between items-end">
                    <div>
                        <h1 className={`text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>My Cards</h1>
                        <p className={`mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage and track your card operations.</p>
                    </div>
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        disabled={activeCards.length >= 4}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all shadow-md ${activeCards.length >= 4 ? (isDark ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-slate-200 text-slate-400 cursor-not-allowed') : (isDark ? 'bg-brand-600 text-white hover:bg-brand-500' : 'bg-slate-900 text-white hover:bg-slate-800')}`}
                    >
                        {activeCards.length >= 4 ? 'Limit Reached (4/4)' : <><Plus size={20} /> Order New Card</>}
                    </button>
                </header>

                {activeCards.length === 0 ? (
                    <div className={`p-12 rounded-[2.5rem] text-center border-2 border-dashed ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                        <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${isDark ? 'bg-slate-700 text-slate-500' : 'bg-slate-50 text-slate-300'}`}>
                            <CreditCard size={40} />
                        </div>
                        <h2 className={`text-2xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>No Active Cards</h2>
                        <p className={`mb-8 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Order a physical or virtual card to get started.</p>
                        <button onClick={() => setIsAddModalOpen(true)} className={`px-8 py-4 rounded-xl font-bold transition-all shadow-lg hover:-translate-y-1 ${isDark ? 'bg-brand-600 text-white hover:bg-brand-500' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/20'}`}>
                            Order First Card
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        {/* LEFT COLUMN: Carousel & Actions */}
                        <div className="lg:col-span-5 space-y-8">

                            {/* CARD CAROUSEL */}
                            <div className="relative group perspective-1000">
                                <div className="relative h-64 w-full transition-all duration-500 preserve-3d">
                                    {/* Card Face */}
                                    <div
                                        className="absolute inset-0 rounded-[2rem] p-8 text-white shadow-2xl flex flex-col justify-between transition-all duration-500 select-none overflow-hidden"
                                        style={{
                                            background: getGradient(activeCard.provider),
                                            transform: `rotateX(0deg) scale(1)`,
                                            boxShadow: isDark ? '0 20px 50px -12px rgba(0,0,0,0.7)' : '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
                                        }}
                                    >
                                        {/* Texture Overlay */}
                                        <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] mix-blend-overlay"></div>
                                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>

                                        <div className="relative z-10 flex justify-between items-start">
                                            <div className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-lg border border-white/10">
                                                <span className="font-bold text-xs tracking-widest">{activeCard.type || 'DEBIT'}</span>
                                            </div>
                                            <Wifi size={24} className="opacity-80" />
                                        </div>

                                        <div className="relative z-10 text-center scale-110 my-4">
                                            {activeCard.isFrozen && (
                                                <div className="absolute inset-0 flex items-center justify-center z-50 bg-blue-400/30 backdrop-blur-sm transition-all duration-500">
                                                    <div className="bg-white/20 backdrop-blur-md px-6 py-2 rounded-full border border-white/30 flex items-center gap-2 shadow-lg">
                                                        <Lock size={16} /> <span className="text-sm font-bold tracking-widest uppercase">Frozen</span>
                                                    </div>
                                                </div>
                                            )}
                                            <p className={`font-mono text-3xl tracking-[0.2em] drop-shadow-md transition-all duration-300 ${activeCard.isFrozen ? 'opacity-30 blur-sm' : ''}`}>
                                                {showNumber ? formatCardNumberWithDashes(activeCard.cardNumber) : `•••• •••• •••• ${activeCard.cardNumber.slice(-4)}`}
                                            </p>
                                        </div>

                                        <div className="relative z-10 flex justify-between items-end">
                                            <div>
                                                <p className="text-[10px] opacity-70 uppercase tracking-widest mb-1">Card Holder</p>
                                                <p className="font-bold tracking-wide text-lg text-shadow-sm truncate max-w-[180px]">{activeCard.holderName}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-[10px] opacity-70 uppercase tracking-widest mb-1">Expires</p>
                                                <p className="font-mono font-bold">{activeCard.expiryDate}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Navigation Dots */}
                                {activeCards.length > 1 && (
                                    <div className="flex justify-center gap-2 mt-6">
                                        {activeCards.map((_, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => setActiveIndex(idx)}
                                                className={`h-2 rounded-full transition-all duration-300 ${idx === activeIndex ? `w-8 ${isDark ? 'bg-brand-500' : 'bg-slate-800'}` : `w-2 ${isDark ? 'bg-slate-700' : 'bg-slate-300'} hover:bg-slate-400`}`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* SPENDING PROGRESS BAR */}
                            <div className={`p-6 rounded-2xl border mb-6 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                                <div className="flex justify-between items-end mb-4">
                                    <div>
                                        <p className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Card Spending</p>
                                        <div className="flex items-baseline gap-1 mt-1">
                                            <span className={`text-xs font-bold uppercase ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Spent:</span>
                                            <span className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{formatCurrency(activeCard.spent || 0)}</span>
                                            <span className={`text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>/ Limit: {formatCurrency(activeCard.limit)}</span>
                                        </div>
                                    </div>
                                    <span className={`text-sm font-bold ${isDark ? 'text-brand-400' : 'text-brand-600'}`}>
                                        {Math.min(100, Math.round(((activeCard.spent || 0) / activeCard.limit) * 100))}%
                                    </span>
                                </div>
                                <div className={`w-full h-3 rounded-full overflow-hidden ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
                                    <div
                                        className={`h-full rounded-full transition-all duration-1000 ease-out ${isDark ? 'bg-brand-500' : 'bg-brand-600'}`}
                                        style={{ width: `${Math.min(100, ((activeCard.spent || 0) / activeCard.limit) * 100)}%` }}
                                    ></div>
                                </div>
                            </div>

                            {/* ACTIONS GRID */}
                            <div className="grid grid-cols-2 gap-4">
                                <button
                                    onClick={() => handleFreezeToggle(activeCard)} // Logic fix
                                    disabled={isActionProcessing}
                                    className={`p-4 rounded-2xl border transition-all flex flex-col items-center justify-center gap-2 group ${activeCard.isFrozen
                                        ? (isDark ? 'bg-brand-500/20 border-brand-500 text-brand-400' : 'bg-slate-900 text-white border-slate-900') // Active State (Frozen) - Inverted for emphasis
                                        : (isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:shadow-md')
                                        }`}
                                >
                                    {activeCard.isFrozen ? <Unlock size={24} /> : <Lock size={24} />}
                                    <span className="font-bold text-sm">{activeCard.isFrozen ? 'Unfreeze' : 'Freeze'}</span>
                                </button>

                                <button
                                    onClick={activeCard.isFrozen ? null : handleOpenSecureView}
                                    disabled={activeCard.isFrozen || isActionProcessing}
                                    className={`p-4 rounded-2xl border transition-all flex flex-col items-center justify-center gap-2 group ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 disabled:opacity-50' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:shadow-md disabled:bg-slate-50 disabled:text-slate-300'}`}
                                >
                                    <Eye size={24} className={isDark ? 'group-hover:text-brand-400' : 'group-hover:text-slate-900'} />
                                    <span className="font-bold text-sm">Details</span>
                                </button>

                                <button
                                    onClick={activeCard.isFrozen ? null : () => setIsLimitModalOpen(true)}
                                    disabled={activeCard.isFrozen || isActionProcessing}
                                    className={`p-4 rounded-2xl border transition-all flex flex-col items-center justify-center gap-2 group ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 disabled:opacity-50' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:shadow-md disabled:bg-slate-50 disabled:text-slate-300'}`}
                                >
                                    <Sliders size={24} className={isDark ? 'group-hover:text-brand-400' : 'group-hover:text-slate-900'} />
                                    <span className="font-bold text-sm">Limits</span>
                                </button>

                                <button
                                    onClick={handleCancelCard}
                                    disabled={isActionProcessing} // You can cancel a frozen card
                                    className={`p-4 rounded-2xl border transition-all flex flex-col items-center justify-center gap-2 group ${isDark ? 'bg-slate-800 border-slate-700 text-red-500 hover:bg-red-500/10 hover:border-red-500/50' : 'bg-white border-slate-200 text-red-500 hover:bg-red-50 hover:border-red-200'}`}
                                >
                                    <Trash2 size={24} />
                                    <span className="font-bold text-sm">Cancel</span>
                                </button>
                            </div>

                            {/* PREVIOUS CARDS SECTION */}
                            {inactiveCards.length > 0 && (
                                <div className="mt-8 animate-fade-in">
                                    <h3 className={`text-sm font-bold uppercase tracking-widest mb-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Previous Cards</h3>
                                    <div className="space-y-3">
                                        {inactiveCards.map(card => (
                                            <div key={card.id} className={`p-4 rounded-xl border flex justify-between items-center opacity-75 grayscale hover:grayscale-0 transition-all ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-10 h-6 rounded bg-gradient-to-r from-slate-500 to-slate-600 flex items-center justify-center text-[8px] text-white font-mono`}>
                                                        {card.provider}
                                                    </div>
                                                    <div>
                                                        <p className={`font-mono text-sm font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                                            •••• {card.cardNumber.slice(-4)}
                                                        </p>
                                                        <p className="text-[10px] uppercase font-bold text-slate-500">{card.status}</p>
                                                    </div>
                                                </div>
                                                <Lock size={16} className="text-slate-400" />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* RIGHT COLUMN: Transactions */}
                        <div className={`lg:col-span-12 xl:col-span-7 rounded-[2.5rem] p-8 min-h-[500px] flex flex-col shadow-sm border transaction-panel ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                            <div className="flex justify-between items-center mb-8">
                                <h3 className={`font-bold text-xl flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                    <Activity size={20} className={isDark ? 'text-brand-400' : 'text-slate-400'} /> Card Activity
                                </h3>
                                {/* Limit Display Badge */}
                                <div className={`px-3 py-1 rounded-full text-xs font-bold border ${isDark ? 'bg-slate-700 text-slate-300 border-slate-600' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                                    Limit: {formatCurrency(activeCard.limit)}
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
                                {isTxLoading ? (
                                    <div className="space-y-4">
                                        {[1, 2, 3].map(i => (
                                            <div key={i} className={`h-20 rounded-2xl animate-pulse ${isDark ? 'bg-slate-700' : 'bg-slate-50'}`}></div>
                                        ))}
                                    </div>
                                ) : transactions.length === 0 ? (
                                    <div className={`flex flex-col items-center justify-center h-64 text-center ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                        <ShoppingCart size={48} className={`mb-4 ${isDark ? 'text-slate-700' : 'text-slate-100'}`} />
                                        <p>No transactions yet.</p>
                                    </div>
                                ) : (
                                    transactions.map(tx => (
                                        <div key={tx.id} className={`flex items-center justify-between p-4 rounded-2xl transition-all group ${isDark ? 'hover:bg-slate-700/50' : 'hover:bg-slate-50'}`}>
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${isDark ? 'bg-slate-700 text-slate-300 group-hover:bg-brand-500/20 group-hover:text-brand-400' : 'bg-slate-100 text-slate-500 group-hover:bg-brand-50 group-hover:text-brand-600'}`}>
                                                    <ShoppingBag size={20} />
                                                </div>
                                                <div>
                                                    <p className={`font-bold ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>{tx.category || 'Purchase'}</p>
                                                    <p className={`text-xs ${isDark ? 'text-slate-200' : 'text-slate-400'}`}>{new Date(tx.timestamp).toLocaleDateString()} • {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                                </div>
                                            </div>
                                            <span className={`font-bold font-mono ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>{formatCurrency(tx.amount)}</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* --- MODALS --- */}

                {/* ADD CARD MODAL */}
                {isAddModalOpen && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                        <div className={`rounded-[2.5rem] w-full max-w-lg p-8 shadow-2xl animate-fade-in-up relative overflow-hidden ${isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900'}`}>
                            <button onClick={resetAddModal} className={`absolute top-6 right-6 p-2 rounded-full transition-colors ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-700' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}>
                                <X size={24} />
                            </button>

                            <div className="mb-8">
                                <h2 className="text-2xl font-bold">New Card</h2>
                                <p className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Physical or Digital. Always Secure.</p>
                            </div>

                            {step === 1 && (
                                <div className="space-y-6 animate-fade-in">
                                    <div>
                                        <label className={`block text-xs font-bold uppercase tracking-widest mb-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Select Provider</label>
                                        <div className="grid grid-cols-2 gap-3">
                                            {['VISA', 'MASTERCARD', 'AMEX', 'DINERS'].map(p => (
                                                <button
                                                    key={p}
                                                    onClick={() => setSelectedProvider(p)}
                                                    className={`p-4 rounded-xl border-2 font-bold transition-all ${selectedProvider === p
                                                        ? (isDark ? 'border-brand-500 bg-brand-500/10 text-brand-400' : 'border-slate-900 bg-slate-900 text-white')
                                                        : (isDark ? 'border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-600' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200')}`}
                                                >
                                                    {p}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setStep(2)}
                                        className={`w-full py-4 font-bold rounded-xl transition-all shadow-lg hover:translate-y-[-2px] mt-4 ${isDark ? 'bg-white text-slate-900 hover:bg-slate-100' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-slate-900/20'}`}
                                    >
                                        Continue
                                    </button>
                                </div>
                            )}

                            {step === 2 && (
                                <div className="space-y-6 animate-fade-in">
                                    <div>
                                        <label className={`block text-xs font-bold uppercase tracking-widest mb-3 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Delivery Method</label>
                                        <div className="flex gap-3">
                                            <button onClick={() => setShippingType('HOME')} className={`flex-1 p-4 rounded-xl border-2 font-bold text-sm transition-all ${shippingType === 'HOME' ? (isDark ? 'border-brand-500 bg-brand-500/10 text-brand-400' : 'border-slate-900 bg-slate-900 text-white') : (isDark ? 'border-slate-700 bg-slate-800 text-slate-400' : 'border-slate-100 text-slate-400')}`}>
                                                Physical Card
                                            </button>
                                            <button onClick={() => setShippingType('DIGITAL')} className={`flex-1 p-4 rounded-xl border-2 font-bold text-sm transition-all ${shippingType === 'DIGITAL' ? (isDark ? 'border-brand-500 bg-brand-500/10 text-brand-400' : 'border-slate-900 bg-slate-900 text-white') : (isDark ? 'border-slate-700 bg-slate-800 text-slate-400' : 'border-slate-100 text-slate-400')}`}>
                                                Virtual Only
                                            </button>
                                        </div>
                                    </div>

                                    {shippingType === 'HOME' && (
                                        <div>
                                            <label className={`block text-xs font-bold uppercase tracking-widest mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Confirmed Address</label>
                                            <textarea
                                                readOnly
                                                className={`w-full p-4 border rounded-xl font-medium outline-none resize-none h-24 ${isDark ? 'bg-slate-700 border-slate-600 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}
                                                value={address || 'No address on file.'}
                                            ></textarea>
                                            <p className="text-[10px] text-amber-500 mt-2 font-bold flex items-center gap-1">
                                                <AlertTriangle size={12} /> Contact support to update address
                                            </p>
                                        </div>
                                    )}

                                    <button
                                        onClick={handleCreateCard}
                                        disabled={isProcessing}
                                        className={`w-full py-4 font-bold rounded-xl transition-all shadow-lg active:scale-[0.98] ${isDark ? 'bg-brand-600 text-white hover:bg-brand-500' : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/20'}`}
                                    >
                                        {isProcessing ? 'Processing...' : 'Confirm Order'}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* DETAILS MODAL (SECURE VIEW) */}
                {isDetailModalOpen && activeCard && (
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                        <div className={`rounded-[2.5rem] w-full max-w-md p-8 shadow-2xl animate-fade-in-up relative ${isDark ? 'bg-slate-900 text-white border border-slate-700' : 'bg-white text-slate-900'}`}>
                            <button onClick={handleCloseSecureView} className={`absolute top-6 right-6 p-2 rounded-full transition-colors ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}>
                                <X size={24} />
                            </button>

                            <div className="text-center mb-8">
                                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-slate-800 text-brand-400' : 'bg-slate-100 text-slate-600'}`}>
                                    <ShieldCheck size={32} />
                                </div>
                                <h2 className="text-2xl font-bold">Secure Details</h2>
                                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Do not share this screen.</p>
                            </div>

                            <div className="space-y-6">
                                {/* Full Card Number */}
                                <div className={`p-5 rounded-2xl flex justify-between items-center ${isDark ? 'bg-slate-800 border border-slate-700' : 'bg-slate-50 border border-slate-100'}`}>
                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Card Number</p>
                                        <p className={`font-mono text-lg font-bold tracking-wider ${showNumber ? (isDark ? 'text-white' : 'text-slate-900') : 'text-slate-400 blur-sm select-none'}`}>
                                            {showNumber ? formatCardNumberWithDashes(activeCard.cardNumber) : '•••• •••• •••• ••••'}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => showNumber ? setShowNumber(false) : handleInitiateReveal('NUMBER')}
                                        className={`p-2 rounded-xl transition-all ${showNumber ? (isDark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-600') : (isDark ? 'bg-brand-500/10 text-brand-400 hover:bg-brand-500/20' : 'bg-white shadow-sm text-brand-600 hover:text-brand-700')}`}
                                    >
                                        {showNumber ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    {/* CVV */}
                                    <div className={`p-5 rounded-2xl ${isDark ? 'bg-slate-800 border border-slate-700' : 'bg-slate-50 border border-slate-100'}`}>
                                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">CVV</p>
                                        <p className={`font-mono text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{activeCard.cvv}</p>
                                    </div>
                                    {/* PIN */}
                                    <div className={`p-5 rounded-2xl flex justify-between items-center ${isDark ? 'bg-slate-800 border border-slate-700' : 'bg-slate-50 border border-slate-100'}`}>
                                        <div>
                                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">PIN</p>
                                            <p className={`font-mono text-xl font-bold ${showPIN ? (isDark ? 'text-white' : 'text-slate-900') : 'text-slate-400 blur-sm select-none'}`}>
                                                {showPIN ? activeCard.pinCode : '••••'}
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => showPIN ? setShowPIN(false) : handleInitiateReveal('PIN')}
                                            className={`p-2 rounded-xl transition-all ${showPIN ? (isDark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-600') : (isDark ? 'bg-brand-500/10 text-brand-400 hover:bg-brand-500/20' : 'bg-white shadow-sm text-brand-600 hover:text-brand-700')}`}
                                        >
                                            {showPIN ? <EyeOff size={20} /> : <Eye size={20} />}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className={`mt-8 pt-6 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                                <p className="text-xs text-center text-slate-400 flex items-center justify-center gap-2">
                                    <Lock size={12} /> Encrypted End-to-End
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* CONFIRM REVEAL MODAL */}
                {isConfirmModalOpen && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
                        <div className={`rounded-[2rem] w-full max-w-sm p-6 shadow-2xl animate-fade-in-up text-center ${isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900'}`}>
                            <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 ${isDark ? 'bg-amber-500/20 text-amber-500' : 'bg-amber-50 text-amber-500'}`}>
                                <AlertTriangle size={28} />
                            </div>
                            <h3 className="text-lg font-bold">Reveal Sensitive Info?</h3>
                            <p className={`text-sm mt-1 mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Ensure no one is watching.</p>
                            <div className="flex gap-3">
                                <button onClick={() => setIsConfirmModalOpen(false)} className={`flex-1 py-3 font-bold rounded-xl transition-colors ${isDark ? 'bg-slate-700 text-slate-300 hover:bg-slate-600' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>Cancel</button>
                                <button onClick={confirmReveal} className={`flex-1 py-3 font-bold rounded-xl text-white transition-colors ${isDark ? 'bg-white text-slate-900 hover:bg-slate-200' : 'bg-slate-900 hover:bg-slate-800'}`}>Reveal</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* LIMIT MODAL */}
                {isLimitModalOpen && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                        <div className={`rounded-[2.5rem] w-full max-w-sm p-8 shadow-2xl animate-fade-in-up relative overflow-hidden text-center ${isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900'}`}>
                            <button
                                onClick={() => setIsLimitModalOpen(false)}
                                className={`absolute top-6 right-6 p-2 rounded-full transition-colors ${isDark ? 'text-slate-400 hover:text-white hover:bg-slate-700' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}
                            >
                                <X size={24} />
                            </button>
                            <h2 className="text-2xl font-bold mb-6">Update Limit</h2>
                            <form onSubmit={handleUpdateLimit}>
                                <div className="mb-6">
                                    <label className={`block text-xs font-bold uppercase tracking-widest mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>New Monthly Limit</label>
                                    <input
                                        type="number"
                                        autoFocus
                                        className={`w-full p-4 text-center text-2xl font-bold border rounded-2xl outline-none focus:ring-2 ${isDark ? 'bg-slate-700 border-slate-600 text-white focus:ring-brand-500' : 'bg-slate-50 border-slate-200 focus:ring-slate-900'}`}
                                        placeholder="5000"
                                        value={newLimit}
                                        onChange={(e) => setNewLimit(e.target.value)}
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={!newLimit}
                                    className={`w-full py-4 font-bold rounded-xl transition-all ${isDark ? 'bg-white text-slate-900 hover:bg-slate-100' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
                                >
                                    Save Changes
                                </button>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div >
    );
};

export default Cards;
