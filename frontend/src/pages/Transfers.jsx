import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
    Send, User, ArrowRight, CheckCircle, Shield,
    Lock, Smartphone, AlertCircle, X, ChevronLeft
} from 'lucide-react';
import api from '../api/api';

const Transfers = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    // Steps: 1=Select, 2=Details, 3=Review, 4=PIN, 5=Success
    const [step, setStep] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        recipient: '',
        amount: '',
        note: '',
        type: 'INTERNAL' // INTERNAL | EXTERNAL | PEER
    });

    const [pin, setPin] = useState(['', '', '', '']);

    // PIN Handling
    const handlePinChange = (index, value) => {
        if (value.length > 1) return;
        const newPin = [...pin];
        newPin[index] = value;
        setPin(newPin);

        // Auto-focus next
        if (value && index < 3) {
            document.getElementById(`pin-${index + 1}`).focus();
        }
    };

    const handleTransfer = async () => {
        setIsLoading(true);
        setError('');

        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1500));

        // Mock Success
        // In real implementation: await api.post('/transfers', ...)
        if (pin.join('') === '1234') { // Mock PIN validation
            setStep(5);
        } else {
            setError('Incorrect Security PIN. Please try again.');
        }
        setIsLoading(false);
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    };

    const StepOne = () => (
        <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-slate-900">Who are you sending money to?</h2>
                <p className="text-slate-500">Select a recipient type to continue.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                    { id: 'INTERNAL', label: 'My Accounts', icon: User, desc: 'Transfer between your accounts' },
                    { id: 'PEER', label: 'Another Person', icon: Smartphone, desc: 'Send to a friend or family' },
                    { id: 'EXTERNAL', label: 'Bank Account', icon: ArrowRight, desc: 'External bank transfer' },
                ].map((type) => (
                    <button
                        key={type.id}
                        onClick={() => { setFormData({ ...formData, type: type.id }); setStep(2); }}
                        className="p-6 rounded-[2rem] bg-white border border-slate-100 shadow-sm hover:shadow-md hover:border-brand-200 hover:bg-brand-50/30 transition-all text-left group"
                    >
                        <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4 group-hover:bg-brand-100 group-hover:text-brand-600 transition-colors">
                            <type.icon size={24} />
                        </div>
                        <h3 className="font-bold text-slate-900 mb-1">{type.label}</h3>
                        <p className="text-xs text-slate-500">{type.desc}</p>
                    </button>
                ))}
            </div>
        </div>
    );

    const StepTwo = () => (
        <div className="max-w-md mx-auto space-y-6 animate-fade-in">
            <div className="text-center mb-4">
                <h2 className="text-2xl font-bold text-slate-900">Enter Details</h2>
                <p className="text-slate-500">How much would you like to send?</p>
            </div>

            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2 pl-1">Recipient</label>
                    <input
                        type="text"
                        value={formData.recipient}
                        onChange={(e) => setFormData({ ...formData, recipient: e.target.value })}
                        className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-medium focus:ring-2 focus:ring-brand-500 outline-none"
                        placeholder={formData.type === 'PEER' ? "Email or Phone" : "Account Number"}
                    />
                </div>

                <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2 pl-1">Amount</label>
                    <div className="relative">
                        <span className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                        <input
                            type="number"
                            step="0.01"
                            value={formData.amount}
                            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                            className="w-full p-4 pl-10 bg-white border border-slate-200 rounded-2xl font-bold text-lg text-slate-900 focus:ring-2 focus:ring-brand-500 outline-none"
                            placeholder="0.00"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2 pl-1">Note (Optional)</label>
                    <input
                        type="text"
                        value={formData.note}
                        onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                        className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-medium focus:ring-2 focus:ring-brand-500 outline-none"
                        placeholder="What is this for?"
                    />
                </div>
            </div>

            <button
                onClick={() => setStep(3)}
                disabled={!formData.recipient || !formData.amount}
                className="w-full py-4 bg-slate-900 text-white font-bold rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-800 transition-colors shadow-lg shadow-slate-200"
            >
                Review Transfer
            </button>

            <button onClick={() => setStep(1)} className="w-full text-slate-500 font-bold text-sm hover:text-slate-700">Cancel</button>
        </div>
    );

    const StepThree = () => (
        <div className="max-w-md mx-auto space-y-6 animate-fade-in">
            <div className="text-center mb-6">
                <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Send size={32} />
                </div>
                <h2 className="text-2xl font-bold text-slate-900">Review Transfer</h2>
                <p className="text-slate-500">Please confirm the details below.</p>
            </div>

            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 space-y-4">
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                    <span className="text-slate-500">Amount</span>
                    <span className="text-2xl font-bold text-slate-900">{formatCurrency(formData.amount)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                    <span className="text-slate-500">To</span>
                    <span className="font-bold text-slate-900 text-right">{formData.recipient}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-50">
                    <span className="text-slate-500">Note</span>
                    <span className="font-medium text-slate-900">{formData.note || '-'}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                    <span className="text-slate-500">Fee</span>
                    <span className="font-bold text-emerald-600">Free</span>
                </div>
            </div>

            <button
                onClick={() => setStep(4)}
                className="w-full py-4 bg-brand-600 text-white font-bold rounded-2xl hover:bg-brand-700 transition-colors shadow-lg shadow-brand-500/30 flex justify-center items-center gap-2"
            >
                Confirm & Send <ArrowRight size={20} />
            </button>
            <button onClick={() => setStep(2)} className="w-full text-slate-500 font-bold text-sm hover:text-slate-700">Edit Details</button>
        </div>
    );

    const StepFour = () => (
        <div className="max-w-md mx-auto space-y-6 animate-fade-in text-center">
            <div className="mb-8">
                <div className="w-16 h-16 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Lock size={32} />
                </div>
                <h2 className="text-xl font-bold text-slate-900">Enter Security PIN</h2>
                <p className="text-slate-500">Enter your 4-digit PIN to confirm.</p>
            </div>

            <div className="flex justify-center gap-4 mb-6">
                {pin.map((digit, index) => (
                    <input
                        key={index}
                        id={`pin-${index}`}
                        type="password"
                        maxLength="1"
                        value={digit}
                        onChange={(e) => handlePinChange(index, e.target.value)}
                        className="w-14 h-14 rounded-xl border-2 border-slate-200 text-center text-2xl font-bold focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 outline-none transition-all"
                    />
                ))}
            </div>

            {error && <p className="text-red-500 text-sm font-bold animate-shake">{error}</p>}

            <button
                onClick={handleTransfer}
                disabled={isLoading || pin.join('').length !== 4}
                className="w-full py-4 bg-slate-900 text-white font-bold rounded-2xl disabled:opacity-50 hover:bg-slate-800 transition-colors shadow-lg flex justify-center items-center gap-2"
            >
                {isLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <ShieldCheck size={20} />}
                {isLoading ? 'Verifying...' : 'Verify & Send'}
            </button>
            <button onClick={() => setStep(3)} className="w-full text-slate-500 font-bold text-sm hover:text-slate-700">Back</button>

            <p className="text-xs text-slate-400 mt-4">Hint: Use '1234' for demo.</p>
        </div>
    );

    const StepFive = () => (
        <div className="max-w-md mx-auto space-y-8 animate-fade-in text-center py-12">
            <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl shadow-emerald-500/20 animate-bounce">
                <CheckCircle size={48} />
            </div>

            <div>
                <h2 className="text-3xl font-bold text-slate-900 mb-2">Transfer Successful!</h2>
                <p className="text-slate-500">You successfully sent <span className="text-slate-900 font-bold">{formatCurrency(formData.amount)}</span> to {formData.recipient}.</p>
            </div>

            <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">TRANSACTION ID</p>
                <p className="font-mono text-slate-600">#TRX-{Math.floor(Math.random() * 1000000)}</p>
            </div>

            <button
                onClick={() => {
                    setStep(1);
                    setFormData({ recipient: '', amount: '', note: '', type: 'INTERNAL' });
                    setPin(['', '', '', '']);
                }}
                className="w-full py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-colors shadow-lg"
            >
                Make Another Transfer
            </button>
            <button onClick={() => navigate('/dashboard')} className="w-full text-slate-500 font-bold text-sm hover:text-slate-700">Back to Dashboard</button>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 p-8 animate-fade-in">
            <div className="max-w-7xl mx-auto space-y-8">
                <header className="flex items-center gap-4">
                    {step > 1 && step < 5 && (
                        <button onClick={() => setStep(step - 1)} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors">
                            <ChevronLeft size={24} />
                        </button>
                    )}
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Transfers</h1>
                        <p className="text-slate-500 mt-1">Send money securely and instantly.</p>
                    </div>
                </header>

                <div className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-sm border border-slate-100 min-h-[500px] flex items-center justify-center relative overflow-hidden">
                    {/* Background decoration */}
                    <div className="absolute top-0 right-0 w-96 h-96 bg-brand-50 rounded-full blur-3xl opacity-50 -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
                    <div className="relative z-10 w-full">
                        {step === 1 && <StepOne />}
                        {step === 2 && <StepTwo />}
                        {step === 3 && <StepThree />}
                        {step === 4 && <StepFour />}
                        {step === 5 && <StepFive />}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Transfers;
