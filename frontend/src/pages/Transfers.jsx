import React, { useState } from 'react';
import Sidebar from '../components/Sidebar';
import {
    ArrowRight, Building, Globe, RefreshCw, CheckCircle, ShieldCheck,
    CreditCard, User, History, ChevronRight
} from 'lucide-react';

// --- MOCK DATA ---
const MOCK_ACCOUNTS = [
    { id: 'acc_1', name: 'Main Checking', balance: 12450.00, number: '**** 4532' },
    { id: 'acc_2', name: 'Savings Goal', balance: 3200.50, number: '**** 7512' },
    { id: 'acc_3', name: 'Business Expense', balance: 500.00, number: '**** 1111' },
];

const SAVED_RECIPIENTS = [
    { id: 1, name: 'Alice Smith', bank: 'Chase', number: '**** 8899', type: 'external' },
    { id: 2, name: 'Bob Jones', bank: 'Internal', number: '**** 1234', type: 'internal' },
    { id: 3, name: 'Landlord', bank: 'Wells Fargo', number: '**** 5544', type: 'external' },
];

const RECENT_TRANSFERS = [
    { id: 101, to: 'Alice Smith', amount: 50.00, date: 'Today' },
    { id: 102, to: 'Netflix', amount: 15.99, date: 'Yesterday' },
    { id: 103, to: 'Landlord', amount: 1200.00, date: 'Mar 01' },
];

const Transfers = () => {
    // --- STATE ---
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [transferType, setTransferType] = useState(null);
    const [formData, setFormData] = useState({
        fromAccount: MOCK_ACCOUNTS[0].id,
        toAccount: '',
        amount: '',
        recipientName: '',
        bankName: '',
        iban: '',
        swift: '',
        date: 'now', // 'now' or 'schedule'
        scheduleDate: ''
    });

    // --- HANDLERS ---
    const handleNext = () => {
        if (step === 2) {
            // Validate step 2
            if (!formData.amount || parseFloat(formData.amount) <= 0) {
                alert("Please enter a valid amount");
                return;
            }
        }
        setStep(prev => prev + 1);
    };

    const handleBack = () => setStep(prev => prev - 1);

    const handleConfirm = () => {
        setLoading(true);
        // Simulate Security Check
        setTimeout(() => {
            setLoading(false);
            setStep(4);
        }, 2000);
    };

    const handleTypeSelect = (type) => {
        setTransferType(type);
        setStep(2);
    };

    const handleRecipientSelect = (e) => {
        const recipientId = parseInt(e.target.value);
        if (!recipientId) return;
        const recipient = SAVED_RECIPIENTS.find(r => r.id === recipientId);
        if (recipient) {
            setFormData(prev => ({
                ...prev,
                recipientName: recipient.name,
                bankName: recipient.bank,
                toAccount: recipient.number
            }));
        }
    };

    // --- RENDER HELPERS ---
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    };

    const getSelectedAccount = () => MOCK_ACCOUNTS.find(a => a.id === formData.fromAccount);

    // --- STEPS COMPONENTS ---

    // STEP 1: TRANSFER TYPE
    const StepOne = () => (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <button onClick={() => handleTypeSelect('internal')} className="group p-6 bg-white border border-slate-200 rounded-2xl hover:border-brand-500 hover:shadow-lg transition-all text-left">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <RefreshCw size={24} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">My Accounts</h3>
                <p className="text-sm text-slate-500 mt-1">Transfer between your balances instantly.</p>
            </button>
            <button onClick={() => handleTypeSelect('person')} className="group p-6 bg-white border border-slate-200 rounded-2xl hover:border-brand-500 hover:shadow-lg transition-all text-left">
                <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center mb-4 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                    <User size={24} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Another Person</h3>
                <p className="text-sm text-slate-500 mt-1">Send to another Open Bank user.</p>
            </button>
            <button onClick={() => handleTypeSelect('external')} className="group p-6 bg-white border border-slate-200 rounded-2xl hover:border-brand-500 hover:shadow-lg transition-all text-left">
                <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center mb-4 group-hover:bg-orange-600 group-hover:text-white transition-colors">
                    <Building size={24} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">To Another Bank</h3>
                <p className="text-sm text-slate-500 mt-1">Transfer via Account Number & Routing.</p>
            </button>
            <button onClick={() => handleTypeSelect('international')} className="group p-6 bg-white border border-slate-200 rounded-2xl hover:border-brand-500 hover:shadow-lg transition-all text-left">
                <div className="w-12 h-12 bg-pink-50 text-pink-600 rounded-xl flex items-center justify-center mb-4 group-hover:bg-pink-600 group-hover:text-white transition-colors">
                    <Globe size={24} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">International</h3>
                <p className="text-sm text-slate-500 mt-1">SWIFT / IBAN wire transfers.</p>
            </button>
        </div>
    );

    // STEP 2: DETAILS FORM
    const StepTwo = () => (
        <div className="space-y-6">
            {/* Source Account */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-2">From</label>
                <select
                    value={formData.fromAccount}
                    onChange={(e) => setFormData({ ...formData, fromAccount: e.target.value })}
                    className="w-full bg-white p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
                >
                    {MOCK_ACCOUNTS.map(acc => (
                        <option key={acc.id} value={acc.id}>
                            {acc.name} ({formatCurrency(acc.balance)})
                        </option>
                    ))}
                </select>
                {formData.amount && parseFloat(formData.amount) > getSelectedAccount()?.balance && (
                    <p className="text-xs text-red-500 mt-2 font-medium">Warning: Insufficient balance</p>
                )}
            </div>

            {/* Dynamic Destination Fields */}
            <div>
                <div className="flex justify-between items-center mb-2">
                    <label className="block text-xs font-semibold uppercase text-slate-500">To</label>
                    <select className="text-xs bg-slate-100 p-1 rounded border-none text-slate-600" onChange={handleRecipientSelect}>
                        <option value="">Select Saved Recipient...</option>
                        {SAVED_RECIPIENTS.map(r => (
                            <option key={r.id} value={r.id}>{r.name} - {r.bank}</option>
                        ))}
                    </select>
                </div>

                {transferType === 'internal' ? (
                    <select className="w-full bg-white p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none mt-1">
                        <option>Savings Goal (**** 7512)</option>
                        <option>Business (**** 1111)</option>
                    </select>
                ) : (
                    <div className="space-y-4">
                        <input
                            type="text"
                            placeholder="Recipient Name"
                            value={formData.recipientName}
                            onChange={(e) => setFormData({ ...formData, recipientName: e.target.value })}
                            className="w-full p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
                        />
                        {(transferType === 'external' || transferType === 'person') && (
                            <>
                                <input
                                    type="text"
                                    placeholder="Bank Name"
                                    value={formData.bankName}
                                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                                    className="w-full p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
                                />
                                <input
                                    type="text"
                                    placeholder="Account Number"
                                    value={formData.toAccount}
                                    onChange={(e) => setFormData({ ...formData, toAccount: e.target.value })}
                                    className="w-full p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
                                />
                            </>
                        )}
                        {transferType === 'international' && (
                            <>
                                <input type="text" placeholder="IBAN" className="w-full p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none" />
                                <input type="text" placeholder="SWIFT / BIC Code" className="w-full p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none" />
                            </>
                        )}
                    </div>
                )}
            </div>

            {/* Amount & Date */}
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-semibold uppercase text-slate-500 mb-2">Amount</label>
                    <div className="relative">
                        <span className="absolute left-3 top-3 text-slate-400">$</span>
                        <input
                            type="number"
                            value={formData.amount}
                            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                            className="w-full pl-8 p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none font-bold text-lg"
                            placeholder="0.00"
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-semibold uppercase text-slate-500 mb-2">When</label>
                    <select
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        className="w-full p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
                    >
                        <option value="now">Send Immediately</option>
                        <option value="schedule">Schedule for Later</option>
                    </select>
                </div>
            </div>
            {formData.date === 'schedule' && (
                <input type="date" className="w-full p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none" />
            )}
        </div>
    );

    // STEP 3: REVIEW
    const StepThree = () => (
        <div className="space-y-6">
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200">
                <h3 className="font-bold text-slate-900 mb-4 border-b pb-2">Transaction Summary</h3>
                <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                        <span className="text-slate-500">From</span>
                        <span className="font-medium">{getSelectedAccount()?.name}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">To</span>
                        <span className="font-medium">{formData.recipientName || 'Savings Goal'}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">Bank</span>
                        <span className="font-medium">{formData.bankName || 'Open Bank'}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">Date</span>
                        <span className="font-medium">{formData.date === 'now' ? 'Instant' : 'Scheduled'}</span>
                    </div>
                    <div className="h-px bg-slate-200 my-2"></div>
                    <div className="flex justify-between items-center text-lg">
                        <span className="font-bold text-slate-700">Total Amount</span>
                        <span className="font-bold text-brand-600">{formatCurrency(formData.amount)}</span>
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center p-8 space-y-4">
                    <div className="w-12 h-12 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin"></div>
                    <p className="text-sm font-semibold text-slate-600 flex items-center gap-2">
                        <ShieldCheck size={18} className="text-emerald-500" /> Verifying Security...
                    </p>
                </div>
            ) : (
                <div className="flex items-start gap-3 p-4 bg-blue-50 text-blue-700 rounded-xl text-sm">
                    <ShieldCheck size={18} className="mt-0.5 shrink-0" />
                    <p>By confirming, you agree to the Transfer Terms. Transfers are usually instant but may take up to 24 hours.</p>
                </div>
            )}
        </div>
    );

    // STEP 4: SUCCESS
    const StepFour = () => (
        <div className="flex flex-col items-center justify-center py-10 space-y-6 text-center">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-2">
                <CheckCircle size={40} />
            </div>
            <div>
                <h2 className="text-2xl font-bold text-slate-900">Transfer Successful!</h2>
                <p className="text-slate-500 mt-1">Your money is on its way.</p>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 w-full border border-slate-200">
                <p className="text-xs uppercase text-slate-500 font-semibold mb-1">Transaction ID</p>
                <p className="font-mono font-medium text-slate-900">TRX-{Math.random().toString(36).substr(2, 9).toUpperCase()}</p>
            </div>

            <div className="flex gap-4 w-full">
                <button className="flex-1 py-3 border border-slate-300 rounded-xl font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
                    Download Receipt
                </button>
                <button onClick={() => { setStep(1); setFormData({ ...formData, amount: '' }) }} className="flex-1 py-3 bg-brand-600 text-white rounded-xl font-semibold hover:bg-brand-700 transition-colors">
                    New Transfer
                </button>
            </div>
        </div>
    );

    return (
        <div className="flex bg-slate-50 min-h-screen font-sans text-slate-900">
            <Sidebar />

            <main className="flex-1 p-8 ml-0 lg:ml-64 max-w-[100vw] overflow-x-hidden min-h-screen">
                <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-8">

                    {/* LEFT: WIZARD */}
                    <div className="flex-1">
                        <header className="mb-8">
                            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Smart Transfers</h1>
                            <p className="text-slate-500 mt-1">Send money securely to anyone, anywhere.</p>
                        </header>

                        {/* WIZARD CARD */}
                        <div className="bg-white rounded-3xl shadow-lg border border-slate-100 overflow-hidden">
                            {/* Progress Header */}
                            {step < 4 && (
                                <div className="bg-slate-50 p-6 border-b border-slate-100">
                                    <div className="flex items-center justify-between text-sm font-semibold text-slate-500 mb-2">
                                        <span>Step {step} of 3</span>
                                        <span className="text-brand-600">{step === 1 ? 'Select Type' : step === 2 ? 'Details' : 'Review'}</span>
                                    </div>
                                    <div className="w-full bg-slate-200 rounded-full h-1.5">
                                        <div className="bg-brand-600 h-1.5 rounded-full transition-all duration-300" style={{ width: `${(step / 3) * 100}%` }}></div>
                                    </div>
                                </div>
                            )}

                            <div className="p-6 md:p-8">
                                {step === 1 && <StepOne />}
                                {step === 2 && <StepTwo />}
                                {step === 3 && <StepThree />}
                                {step === 4 && <StepFour />}

                                {/* Navigation Actions */}
                                {step < 4 && (
                                    <div className="mt-8 flex justify-between pt-6 border-t border-slate-50">
                                        {step > 1 ? (
                                            <button onClick={handleBack} className="text-slate-500 hover:text-slate-800 font-semibold px-4 py-2">
                                                Back
                                            </button>
                                        ) : <div></div>}

                                        {step === 3 ? (
                                            !loading && (
                                                <button onClick={handleConfirm} className="bg-brand-600 hover:bg-brand-700 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-brand-500/30 transition-all flex items-center gap-2">
                                                    Confirm Transfer <ArrowRight size={18} />
                                                </button>
                                            )
                                        ) : (
                                            <button onClick={handleNext} className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2">
                                                Continue <ArrowRight size={18} />
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT: QUICK ACTIONS SIDEBAR (Hidden on mobile) */}
                    <div className="hidden lg:block w-80 space-y-6">

                        {/* Recent Transfers */}
                        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                                <History size={18} className="text-slate-400" /> Recent Transfers
                            </h3>
                            <div className="space-y-4">
                                {RECENT_TRANSFERS.map(tx => (
                                    <div key={tx.id} className="flex items-center justify-between group">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-xs font-bold">
                                                {tx.to.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold text-slate-900">{tx.to}</p>
                                                <p className="text-xs text-slate-500">{tx.date}</p>
                                            </div>
                                        </div>
                                        <button className="text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-lg transition-colors opacity-0 group-hover:opacity-100">
                                            Repeat
                                        </button>
                                    </div>
                                ))}
                            </div>
                            <button className="w-full mt-4 text-xs font-semibold text-slate-500 hover:text-brand-600">View All History</button>
                        </div>

                        {/* Quick Recipient */}
                        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-6 rounded-2xl text-white shadow-lg">
                            <h3 className="font-bold text-lg mb-2">Invite Friends</h3>
                            <p className="text-indigo-100 text-sm mb-4">Send $50 to a friend and you both get a $10 bonus.</p>
                            <button className="w-full py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-lg font-semibold text-sm transition-colors">
                                Send Invite
                            </button>
                        </div>

                    </div>

                </div>
            </main>
        </div>
    );
};

export default Transfers;
