import React, { useState, useEffect } from 'react';
import {
    CreditCard, Plus, Eye, EyeOff, ShieldCheck, MapPin, Truck,
    CheckCircle, Wifi, X, Lock, Flame, Info, ChevronRight,
    Activity, Trash2, Snowflake, Store, CornerDownRight,
    ArrowUpRight, ArrowDownLeft, Clock
} from 'lucide-react';
import api from '../api/api';

const Cards = () => {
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
    const inactiveCards = cards.filter(c => c.status === 'CANCELED' || c.status === 'EXPIRED');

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

    if (isLoading) return <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-400">Loading Cards...</div>;

    const activeCard = activeCards[activeIndex];

    return (
        <div className="min-h-screen bg-slate-50 p-8 animate-fade-in pb-24">
            <div className="max-w-6xl mx-auto space-y-8">

                <header className="flex justify-between items-end">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">My Cards</h1>
                        <p className="text-slate-500 mt-1">Manage and track your card operations.</p>
                    </div>
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        disabled={activeCards.length >= 4}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all shadow-md ${activeCards.length >= 4 ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
                    >
                        {activeCards.length >= 4 ? 'Limit Reached (4/4)' : <><Plus size={20} /> Order New Card</>}
                    </button>
                </header>

                {activeCards.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-[2rem] border-2 border-dashed border-slate-200">
                        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-400"><CreditCard size={32} /></div>
                        <h3 className="text-xl font-bold text-slate-900">No Active Cards</h3>
                        <p className="text-slate-500 mb-8 max-w-sm mx-auto mt-2">Order your first physical or virtual card to start managing your funds.</p>
                        <button onClick={() => setIsAddModalOpen(true)} className="px-8 py-3 bg-slate-900 text-white font-bold rounded-xl shadow-lg hover:transform hover:-translate-y-1 transition-all">Order New Card</button>
                    </div>
                ) : (
                    <div className="grid lg:grid-cols-12 gap-8 items-start">

                        {/* --- LEFT: CARD & ACTIONS --- */}
                        <div className="lg:col-span-12 xl:col-span-5 space-y-8">

                            {/* Card Visualizer */}
                            <div className="flex flex-col items-center">
                                <div className="relative w-full max-w-[400px] aspect-[1.586/1] transition-transform duration-500 hover:scale-[1.01]">
                                    <div
                                        className={`absolute inset-0 rounded-[22px] shadow-2xl overflow-hidden transition-all duration-500 border border-white/10 ${activeCard.status === 'CANCELED' ? 'grayscale opacity-80' : ''}`}
                                        style={{ background: getGradient(activeCard.type) }}
                                    >
                                        <div className="absolute inset-0 bg-noise opacity-[0.08] pointer-events-none"></div>

                                        {/* Status Overlays */}
                                        {activeCard.status === 'FROZEN' && (
                                            <div className="absolute inset-0 bg-blue-500/30 backdrop-blur-[2px] z-20 flex items-center justify-center flex-col text-white animate-fade-in">
                                                <Snowflake size={48} className="mb-2 opacity-90 animate-pulse" />
                                                <span className="font-bold tracking-widest text-lg">FROZEN</span>
                                            </div>
                                        )}
                                        {activeCard.status === 'CANCELED' && (
                                            <div className="absolute inset-0 bg-black/40 z-20 flex items-center justify-center flex-col text-white">
                                                <X size={48} className="mb-2 opacity-90" />
                                                <span className="font-bold tracking-widest text-lg">CANCELED</span>
                                            </div>
                                        )}

                                        <div className="relative z-10 h-full flex flex-col justify-between p-6 text-white">
                                            <div className="flex justify-between items-start">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center backdrop-blur-md"><Wifi size={18} className="rotate-90" /></div>
                                                    <span className="font-bold tracking-wider text-xs opacity-80">OpenBank Premium</span>
                                                </div>
                                                <span className="font-black italic text-lg opacity-80">{activeCard.type}</span>
                                            </div>

                                            <div className="pl-1">
                                                <div className="w-10 h-7 rounded-sm bg-gradient-to-br from-yellow-200 to-yellow-500 border border-yellow-600/30 relative mb-4 shadow-sm overflow-hidden">
                                                    <div className="absolute inset-0 opacity-20 bg-[linear-gradient(45deg,transparent_25%,rgba(0,0,0,0.5)_50%,transparent_75%)] bg-[length:5px_5px]"></div>
                                                </div>
                                                <div className="font-mono text-xl tracking-[0.2em] h-8 flex items-center gap-4 transition-all duration-300">
                                                    {showPIN ? (
                                                        <span className="tracking-[0.5em]">{activeCard.pin}</span>
                                                    ) : showNumber ? (
                                                        activeCard.cardNumber.match(/.{1,4}/g).join(' ')
                                                    ) : (
                                                        <span className="flex gap-2"><span>****</span><span>****</span><span>****</span><span>{activeCard.cardNumber.slice(-4)}</span></span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex justify-between items-end">
                                                <div className="max-w-[180px]">
                                                    <div className="text-[8px] uppercase tracking-widest opacity-50 mb-0.5 font-bold">Card Holder</div>
                                                    <div className="font-medium tracking-wide text-xs md:text-sm uppercase truncate">{activeCard.cardHolder}</div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-[8px] uppercase tracking-widest opacity-50 mb-0.5 font-bold">Expires</div>
                                                    <div className="font-medium tracking-wide text-xs md:text-sm">{activeCard.expiryDate}</div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Dots Nav */}
                                <div className="flex gap-2 mt-6">
                                    {activeCards.map((_, i) => (
                                        <button key={i} onClick={() => { setActiveIndex(i); setShowNumber(false); setShowPIN(false); }} className={`h-1.5 transition-all duration-300 rounded-full ${i === activeIndex ? 'w-8 bg-slate-900' : 'w-1.5 bg-slate-300 hover:bg-slate-400'}`} />
                                    ))}
                                </div>
                            </div>

                            {/* Actions & Spending Directly Below */}
                            <div className={`bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 space-y-8 transition-all ${activeCard.status === 'CANCELED' ? 'opacity-60 pointer-events-none select-none grayscale-[0.5]' : ''}`}>
                                <div>
                                    <div className="flex justify-between items-end mb-4">
                                        <div>
                                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Monthly Spent</p>
                                            <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(activeCard.monthlySpending)}</h3>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Monthly Limit</p>
                                            <p className="font-bold text-slate-700">{formatCurrency(activeCard.limit)}</p>
                                        </div>
                                    </div>
                                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden relative">
                                        <div
                                            className={`h-full transition-all duration-1000 ${activeCard.status === 'CANCELED' ? 'bg-slate-300' :
                                                (activeCard.monthlySpending >= activeCard.limit && activeCard.limit > 0) ? 'bg-red-500 animate-pulse' :
                                                    activeCard.monthlySpending === 0 || activeCard.monthlySpending === null ? 'bg-slate-300' : 'bg-slate-900'
                                                }`}
                                            style={{ width: `${activeCard.limit > 0 ? Math.min((activeCard.monthlySpending / activeCard.limit) * 100, 100) : 0}%` }}
                                        />
                                    </div>
                                    <p className="mt-2 text-[10px] text-slate-400 font-bold uppercase text-right">
                                        {Math.round(((activeCard.monthlySpending || 0) / (activeCard.limit || 1)) * 100)}% of limit reached
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        onClick={() => handleFreezeToggle(activeCard)}
                                        disabled={activeCard.status === 'CANCELED' || isActionProcessing}
                                        className={`p-4 rounded-xl border flex flex-col items-center gap-2 font-bold text-xs transition-all ${activeCard.status === 'FROZEN' ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300 disabled:opacity-50'}`}
                                    >
                                        <Snowflake size={20} className={activeCard.status === 'FROZEN' ? 'text-blue-500' : 'text-slate-400'} />
                                        {isActionProcessing ? '...' : (activeCard.status === 'FROZEN' ? 'Unfreeze' : 'Freeze')}
                                    </button>

                                    <button
                                        onClick={handleOpenSecureView}
                                        disabled={isActionProcessing}
                                        className="p-4 bg-white rounded-xl border border-slate-100 hover:border-slate-300 transition-all flex flex-col items-center gap-2 font-bold text-xs text-slate-600 disabled:opacity-50"
                                    >
                                        <Eye size={20} className="text-slate-400" />
                                        Show Details
                                    </button>

                                    <button
                                        onClick={() => setIsLimitModalOpen(true)}
                                        disabled={activeCard.status === 'CANCELED' || activeCard.status === 'FROZEN' || isActionProcessing}
                                        className="p-4 bg-white rounded-xl border border-slate-100 hover:border-slate-300 transition-all flex flex-col items-center gap-2 font-bold text-xs text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Activity size={20} className="text-slate-400" />
                                        Limits
                                    </button>

                                    <button
                                        onClick={handleCancelCard}
                                        disabled={activeCard.status === 'CANCELED' || isActionProcessing}
                                        className="p-4 bg-white rounded-xl border border-slate-100 hover:bg-red-50 hover:border-red-100 hover:text-red-600 transition-all flex flex-col items-center gap-2 font-bold text-xs text-slate-600 disabled:opacity-30 disabled:border-slate-50"
                                    >
                                        <Trash2 size={20} className="text-slate-400" />
                                        {isActionProcessing ? '...' : 'Cancel'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* --- RIGHT: RECENT TRANSACTIONS --- */}
                        <div className="lg:col-span-12 xl:col-span-7 space-y-6">
                            <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden flex flex-col min-h-[500px]">
                                <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-slate-900 text-white rounded-xl flex items-center justify-center font-bold text-xs">TX</div>
                                        <h3 className="font-bold text-slate-900">Recent Activity</h3>
                                    </div>
                                    <Clock size={18} className="text-slate-300" />
                                </div>

                                <div className="flex-1 overflow-y-auto max-h-[600px] p-6">
                                    {isTxLoading ? (
                                        <div className="flex flex-col items-center justify-center h-full text-slate-400 animate-pulse">
                                            <Activity size={32} className="mb-2" />
                                            <p className="text-sm font-medium tracking-wide">Syncing Transactions...</p>
                                        </div>
                                    ) : transactions.length > 0 ? (
                                        <div className="space-y-6">
                                            {transactions.map((tx, idx) => {
                                                if (!tx) return null;
                                                const isOutcome = tx.senderAccountNumber === activeCard?.accountNumber;
                                                return (
                                                    <div key={tx.id} className="flex items-center justify-between group">
                                                        <div className="flex items-center gap-4">
                                                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-sm transition-transform group-hover:scale-105 ${isOutcome ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                                                {isOutcome ? <ArrowUpRight size={20} /> : <ArrowDownLeft size={20} />}
                                                            </div>
                                                            <div>
                                                                <p className="font-bold text-slate-900 text-sm">{tx.receiverAccountNumber === activeCard.accountNumber ? 'Deposit' : tx.receiverAccountNumber}</p>
                                                                <div className="flex items-center gap-2 mt-0.5">
                                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{tx.category}</span>
                                                                    <span className="w-1 h-1 bg-slate-200 rounded-full" />
                                                                    <span className="text-[10px] font-medium text-slate-400">{new Date(tx.timestamp).toLocaleDateString()}</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className={`text-right font-black ${isOutcome ? 'text-slate-900' : 'text-emerald-600'}`}>
                                                            {isOutcome ? '-' : '+'}{formatCurrency(tx.amount)}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center justify-center h-full text-slate-300 py-20">
                                            <Info size={40} className="mb-3 opacity-20" />
                                            <p className="text-sm font-bold tracking-widest uppercase">No transactions yet</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* --- INACTIVE CARDS LIST --- */}
                            {inactiveCards.length > 0 && (
                                <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden flex flex-col mt-6">
                                    <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-slate-200 text-slate-500 rounded-xl flex items-center justify-center font-bold text-xs">
                                                <Lock size={18} />
                                            </div>
                                            <h3 className="font-bold text-slate-900">Inactive Cards</h3>
                                        </div>
                                        <span className="text-[10px] font-black bg-slate-200 text-slate-500 px-2 py-1 rounded-full uppercase tracking-tighter">History</span>
                                    </div>
                                    <div className="p-6 overflow-x-auto">
                                        <table className="w-full text-left text-sm">
                                            <thead>
                                                <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50">
                                                    <th className="pb-3 pl-2">Card Number</th>
                                                    <th className="pb-3">Expiry</th>
                                                    <th className="pb-3">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-50">
                                                {inactiveCards.map(card => (
                                                    <tr key={card.id} className="group hover:bg-slate-50/50 transition-colors">
                                                        <td className="py-4 pl-2 font-mono text-slate-600 font-medium">
                                                            {formatCardNumberWithDashes(card.cardNumber)}
                                                        </td>
                                                        <td className="py-4 text-slate-500 font-medium">
                                                            {card.expiryDate}
                                                        </td>
                                                        <td className="py-4">
                                                            <span className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider ${card.status === 'CANCELED' ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-500'}`}>
                                                                {card.status}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* --- MODALS --- */}

            {/* ORDER CARD MODAL */}
            {isAddModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-lg p-10 shadow-3xl animate-fade-in-up relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-12 bg-slate-50 rounded-bl-[100px] -z-10 opacity-50"></div>
                        <button onClick={resetAddModal} className="absolute top-8 right-8 p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-colors"><X size={24} /></button>

                        <div className="flex items-center gap-4 mb-10">
                            <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center"><Plus size={24} /></div>
                            <div>
                                <h2 className="text-2xl font-black text-slate-900">Custom Order</h2>
                                <p className="text-sm text-slate-500 font-medium">Step {step} of 3</p>
                            </div>
                        </div>

                        {step === 1 && (
                            <div className="space-y-8 animate-fade-in">
                                <div className="space-y-4">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Select Provider</label>
                                    <div className="grid grid-cols-2 gap-4">
                                        {['VISA', 'MASTERCARD', 'AMEX', 'DINERS'].map(p => (
                                            <button
                                                key={p} onClick={() => setSelectedProvider(p)}
                                                className={`p-6 rounded-[2rem] border-2 transition-all group relative overflow-hidden ${selectedProvider === p ? 'border-slate-900 bg-slate-900 text-white shadow-xl scale-[1.02]' : 'border-slate-100 hover:border-slate-200 text-slate-500'}`}
                                            >
                                                <CreditCard size={32} className={`mb-4 transition-transform group-hover:scale-110 ${selectedProvider === p ? 'text-white' : 'text-slate-300'}`} />
                                                <div className="font-bold text-sm tracking-widest uppercase">{p}</div>
                                                {selectedProvider === p && <CheckCircle size={18} className="absolute top-4 right-4 text-white" />}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <button onClick={() => setStep(2)} className="w-full py-5 bg-slate-900 text-white font-black rounded-2xl shadow-xl hover:translate-y-[-2px] active:translate-y-0 transition-all tracking-[0.2em] uppercase text-sm">Next Step</button>
                            </div>
                        )}

                        {step === 2 && (
                            <div className="space-y-8 animate-fade-in">
                                <div className="space-y-4">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Delivery Method</label>
                                    <div className="grid grid-cols-1 gap-3">
                                        <button onClick={() => setShippingType('HOME')} className={`p-5 rounded-2xl border-2 text-left flex items-center gap-5 transition-all ${shippingType === 'HOME' ? 'border-slate-900 bg-slate-50' : 'border-slate-100'}`}>
                                            <div className={`p-4 rounded-xl ${shippingType === 'HOME' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'}`}><Truck size={24} /></div>
                                            <div><p className="font-black text-slate-900 text-sm uppercase tracking-wide">Ship to Home</p><p className="text-xs text-slate-500 mt-0.5 font-medium">3-5 business days delivery</p></div>
                                        </button>
                                        <button onClick={() => setShippingType('BRANCH')} className={`p-5 rounded-2xl border-2 text-left flex items-center gap-5 transition-all ${shippingType === 'BRANCH' ? 'border-slate-900 bg-slate-50' : 'border-slate-100'}`}>
                                            <div className={`p-4 rounded-xl ${shippingType === 'BRANCH' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'}`}><Store size={24} /></div>
                                            <div><p className="font-black text-slate-900 text-sm uppercase tracking-wide">Branch Pickup</p><p className="text-xs text-slate-500 mt-0.5 font-medium">Ready in 24 hours at city center</p></div>
                                        </button>
                                    </div>
                                </div>
                                {shippingType === 'HOME' && (
                                    <div className="space-y-3">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Shipping Address</label>
                                        <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-900 focus:ring-2 focus:ring-slate-900 outline-none" placeholder="Street, City, Zip" />
                                    </div>
                                )}
                                <div className="space-y-3 pt-6">
                                    <button onClick={() => setStep(3)} disabled={shippingType === 'HOME' && !address} className="w-full py-5 bg-slate-900 text-white font-black rounded-2xl shadow-xl hover:translate-y-[-2px] active:translate-y-0 transition-all tracking-[0.2em] uppercase text-sm disabled:opacity-30">Review Order</button>
                                    <button onClick={() => setStep(1)} className="w-full py-5 text-slate-400 font-bold hover:text-slate-600 transition-all text-xs tracking-widest">BACK</button>
                                </div>
                            </div>
                        )}

                        {step === 3 && (
                            <div className="text-center space-y-8 animate-fade-in">
                                <div className="w-24 h-24 bg-slate-900 text-white rounded-3xl flex items-center justify-center mx-auto shadow-2xl rotate-12 transition-transform hover:rotate-0"><CheckCircle size={48} /></div>
                                <div>
                                    <h2 className="text-2xl font-black text-slate-900 uppercase">Confirm Order</h2>
                                    <p className="text-slate-500 mt-2 font-medium">Ordering a premium <span className="font-black text-slate-900 underline">{selectedProvider}</span> card.</p>
                                </div>
                                <div className="p-8 bg-slate-50 rounded-3xl text-left border border-slate-100 relative overflow-hidden">
                                    <div className="relative z-10 flex justify-between items-center">
                                        <div>
                                            <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Destination</p>
                                            <p className="text-sm font-black text-slate-900 uppercase">{shippingType === 'HOME' ? address : 'Main Branch'}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Charge</p>
                                            <p className="text-sm font-black text-emerald-600 uppercase">FREE</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-3 pt-6">
                                    <button onClick={handleCreateCard} disabled={isProcessing} className="w-full py-5 bg-slate-900 text-white font-black rounded-2xl shadow-xl hover:translate-y-[-2px] active:translate-y-0 transition-all tracking-[0.2em] uppercase text-sm disabled:opacity-50">{isProcessing ? 'Processing...' : 'Place Order'}</button>
                                    <button onClick={() => setStep(2)} className="w-full py-5 text-slate-400 font-bold hover:text-slate-600 transition-all text-xs tracking-widest">BACK</button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* DETAILS MODAL (SECURE VIEWER) */}
            {isDetailModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-sm p-10 shadow-3xl text-center relative">
                        <button onClick={handleCloseSecureView} className="absolute top-6 right-6 text-slate-300 hover:text-slate-900 transition-colors"><X size={24} /></button>
                        <div className="w-20 h-20 bg-slate-50 text-slate-900 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-sm border border-slate-100"><ShieldCheck size={36} /></div>
                        <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-2">Secure Viewer</h3>
                        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-8">Accessing sensitive details</p>

                        <div className="space-y-3 mb-8">
                            <button onClick={() => showNumber ? setShowNumber(false) : handleInitiateReveal('NUMBER')} className={`w-full py-4 rounded-xl border-2 font-bold text-xs uppercase tracking-widest transition-all ${showNumber ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'}`}>
                                {showNumber ? 'Hide Card Number' : 'Reveal Card Number'}
                            </button>
                            <button onClick={() => showPIN ? setShowPIN(false) : handleInitiateReveal('PIN')} className={`w-full py-4 rounded-xl border-2 font-bold text-xs uppercase tracking-widest transition-all ${showPIN ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'}`}>
                                {showPIN ? 'Hide PIN Code' : 'Reveal PIN Code'}
                            </button>
                        </div>

                        {(showNumber || showPIN) && (
                            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-6 animate-fade-in text-left">
                                {showNumber && (
                                    <div className="space-y-4 text-center">
                                        <div>
                                            <p className="text-[10px] font-black text-slate-400 uppercase mb-1 tracking-widest">Card Number</p>
                                            <p className="text-sm font-black text-slate-900 font-mono tracking-widest">{activeCard.cardNumber.match(/.{1,4}/g).join(' ')}</p>
                                        </div>
                                        {activeCard.cvv && (
                                            <div>
                                                <p className="text-[10px] font-black text-slate-400 uppercase mb-1 tracking-widest">CVV Security Code</p>
                                                <p className="text-sm font-black text-slate-900 font-mono tracking-[0.5em]">{activeCard.cvv}</p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {showPIN && (
                                    <div className={`${showNumber ? 'pt-6 border-t border-slate-200' : ''}`}>
                                        <p className="text-xs font-black text-slate-900 uppercase mb-2 tracking-widest text-center">PIN Card</p>
                                        <p className="text-sm font-black text-slate-900 font-mono tracking-[0.5em] text-center w-full mx-auto mr-[-0.5em]">{activeCard.pin}</p>

                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* CONFIRMATION MODAL */}
            {isConfirmModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[120] flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-sm p-10 shadow-3xl text-center">
                        <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-6 animate-pulse"><Lock size={32} /></div>
                        <h3 className="text-xl font-black text-slate-900 uppercase mb-2">
                            {pendingRevealType === 'NUMBER' ? 'Reveal Card Number & CVV?' : 'Reveal PIN Code?'}
                        </h3>
                        <p className="text-sm text-slate-500 font-medium mb-8">
                            Ensure no one is looking at your screen. Viewing {pendingRevealType === 'NUMBER' ? 'card details' : 'the PIN'} is a major security risk if done in public.
                        </p>
                        <div className="flex flex-col gap-3">
                            <button onClick={confirmReveal} className="w-full py-4 bg-slate-900 text-white font-black rounded-xl uppercase text-xs tracking-widest shadow-xl">Confirm & Show</button>
                            <button onClick={() => { setIsConfirmModalOpen(false); setPendingRevealType(null); }} className="w-full py-4 text-slate-400 font-bold text-xs uppercase tracking-widest">Cancel</button>
                        </div>
                    </div>
                </div>
            )}

            {/* LIMIT MODAL */}
            {isLimitModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2.5rem] w-full max-w-sm p-10 shadow-3xl animate-fade-in-up">
                        <div className="flex justify-between items-start mb-8">
                            <div>
                                <h3 className="text-xl font-black text-slate-900 uppercase">Change Limit</h3>
                                <p className="text-xs text-slate-500 font-medium mt-1">Updates in real-time</p>
                            </div>
                            <button onClick={() => setIsLimitModalOpen(false)} className="p-2 text-slate-300 hover:text-slate-900 transition-colors"><X size={20} /></button>
                        </div>
                        <div className="space-y-6">
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">New Monthly Limit</label>
                                <div className="relative">
                                    <span className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 font-black">$</span>
                                    <input
                                        type="number" value={newLimit} onChange={(e) => setNewLimit(e.target.value)}
                                        className="w-full p-5 pl-10 bg-slate-50 border border-slate-100 rounded-2xl font-black text-xl text-slate-900 focus:ring-2 focus:ring-slate-900 outline-none"
                                        placeholder="0.00"
                                    />
                                </div>
                            </div>
                            <button onClick={handleUpdateLimit} className="w-full py-5 bg-slate-900 text-white font-black rounded-2xl shadow-xl hover:translate-y-[-2px] tracking-[0.2em] uppercase text-xs">Update Limit</button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default Cards;
