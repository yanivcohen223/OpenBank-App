// Transfers page: multi-step money transfer flow (recipient, amount, OTP
// verification, confirmation) plus frequent payees and recent transfers.
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, Mail } from 'lucide-react';
import {
    Send, User, ArrowRight, CheckCircle, Shield,
    Lock, Smartphone, AlertCircle, X, ChevronLeft,
    Globe, Landmark, History, Plus, ArrowUpRight, ArrowDownLeft
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import api from '../api/api';

// --- HELPER COMPONENTS ---

const ActionGrid = ({ formData, setFormData, setStep, resetForm }) => {
    const { isDark } = useTheme();
    const actions = [
        { id: 'INTERNAL', label: 'Internal Transfer', icon: User, color: 'bg-emerald-100 text-emerald-600', darkColor: 'bg-emerald-500/10 text-emerald-400', desc: 'Between your accounts' },
        { id: 'INTERNATIONAL', label: 'International', icon: Globe, color: 'bg-purple-100 text-purple-600', darkColor: 'bg-purple-500/10 text-purple-400', desc: 'SWIFT / IBAN' },
        { id: 'EXTERNAL', label: 'Bank Transfer', icon: Landmark, color: 'bg-blue-100 text-blue-600', darkColor: 'bg-blue-500/10 text-blue-400', desc: 'To local banks' },
        { id: 'P2P', label: 'P2P Transfer', icon: Smartphone, color: 'bg-orange-100 text-orange-600', darkColor: 'bg-orange-500/10 text-orange-400', desc: 'To phone or email' }
    ];

    const handleSelect = (type) => {
        resetForm();
        setFormData(prev => ({ ...prev, type }));
        setStep(2);
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
            {actions.map(action => (
                <button
                    key={action.id}
                    onClick={() => handleSelect(action.id)}
                    className={`flex flex-col items-center justify-center p-6 rounded-2xl border hover:shadow-md transition-all text-center group h-full ${isDark ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-white border-slate-200 hover:border-slate-300'}`}
                >
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform ${isDark ? action.darkColor : action.color}`}>
                        <action.icon size={24} />
                    </div>
                    <h3 className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{action.label}</h3>
                    <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{action.desc}</p>
                </button>
            ))}
        </div>
    );
};

const SmartPayees = ({ frequentPayees, setFormData, setStep, resetForm, onAddClick }) => {
    const { isDark } = useTheme();
    const handleSelect = (payee) => {
        resetForm();
        setFormData(prev => ({
            ...prev,
            type: payee.type || 'EXTERNAL',
            recipient: payee.name,
            accountNumber: payee.accountNumber,
            bankNumber: payee.bankNumber || '',
            branchNumber: payee.branchNumber || '',
            note: 'Transfer to ' + payee.name
        }));
        setStep(2);
    };

    return (
        <div className={`p-4 rounded-[2rem] shadow-sm border h-full flex flex-col justify-center ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
            <div className="flex justify-between items-center mb-4">
                <h3 className={`font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    <History size={18} className={isDark ? 'text-slate-400' : 'text-slate-400'} /> Frequent Payees
                </h3>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
                <button
                    onClick={onAddClick}
                    className="flex flex-col items-center min-w-[80px] group"
                >
                    <div className={`w-14 h-14 rounded-full border-2 border-dashed flex items-center justify-center transition-all ${isDark ? 'bg-slate-900 border-slate-600 text-slate-500 group-hover:border-emerald-500 group-hover:text-emerald-400' : 'bg-slate-100 border-slate-300 text-slate-400 group-hover:border-emerald-500 group-hover:text-emerald-500'}`}>
                        <Plus size={24} />
                    </div>
                    <span className={`text-xs font-bold mt-2 group-hover:text-emerald-500 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>New</span>
                </button>
                {frequentPayees.map(payee => (
                    <button
                        key={payee.id}
                        onClick={() => handleSelect(payee)}
                        className="flex flex-col items-center min-w-[80px] group"
                    >
                        <div className={`w-14 h-14 rounded-full border flex items-center justify-center font-bold text-lg transition-all ${isDark ? 'bg-slate-700 border-slate-600 text-slate-300 group-hover:bg-emerald-500/20 group-hover:text-emerald-400 group-hover:border-emerald-500/50' : 'bg-slate-50 border-slate-100 text-slate-600 group-hover:bg-emerald-50 group-hover:text-emerald-600 group-hover:border-emerald-200'}`}>
                            {payee.name.charAt(0)}
                        </div>
                        <span className={`text-xs font-medium mt-2 truncate max-w-[80px] ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{payee.name}</span>
                    </button>
                ))}
            </div>
        </div>
    );
};

const AddPayeeModal = ({ isOpen, onClose, onSave }) => {
    const { isDark } = useTheme();
    const [form, setForm] = useState({ name: '', bankNumber: '', branchNumber: '', accountNumber: '' });

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(form);
        onClose();
        setForm({ name: '', bankNumber: '', branchNumber: '', accountNumber: '' });
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
            <div className={`rounded-2xl w-full max-w-md p-6 shadow-2xl relative ${isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900'}`}>
                <button onClick={onClose} className={`absolute top-4 right-4 ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-600'}`}>
                    <X size={20} />
                </button>
                <h3 className="text-xl font-bold mb-6">Add New Contact</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Full Name</label>
                        <input
                            required
                            type="text"
                            placeholder="e.g. John Doe"
                            className={`w-full p-3 border rounded-xl outline-none focus:border-emerald-500 font-medium ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200'}`}
                            value={form.name}
                            onChange={e => setForm({ ...form, name: e.target.value })}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Bank No.</label>
                            <input
                                required
                                type="text"
                                placeholder="e.g. 12"
                                className={`w-full p-3 border rounded-xl outline-none focus:border-emerald-500 font-medium ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200'}`}
                                value={form.bankNumber}
                                onChange={e => setForm({ ...form, bankNumber: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Branch No.</label>
                            <input
                                required
                                type="text"
                                placeholder="e.g. 345"
                                className={`w-full p-3 border rounded-xl outline-none focus:border-emerald-500 font-medium ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200'}`}
                                value={form.branchNumber}
                                onChange={e => setForm({ ...form, branchNumber: e.target.value })}
                            />
                        </div>
                    </div>
                    <div>
                        <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Account Number</label>
                        <input
                            required
                            type="text"
                            placeholder="e.g. 987654321"
                            className={`w-full p-3 border rounded-xl outline-none focus:border-emerald-500 font-medium ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200'}`}
                            value={form.accountNumber}
                            onChange={e => setForm({ ...form, accountNumber: e.target.value })}
                        />
                    </div>
                    <button type="submit" className={`w-full py-3 font-bold rounded-xl mt-2 hover:bg-emerald-700 ${isDark ? 'bg-emerald-600 text-white' : 'bg-emerald-600 text-white'}`}>
                        Save Contact
                    </button>
                </form>
            </div>
        </div>
    );
};

const WizardSteps = ({
    step, setStep, formData, setFormData, activeAccount, pin, setPin,
    handlePinChange, isFundsInsufficient, handleTransfer, isLoading, error,
    availableAccounts, otpChannel, setOtpChannel, otpCode, setOtpCode,
    handleRequestOtp, isRequestingOtp, user
}) => {
    const { isDark } = useTheme();

    const renderFormFields = () => {
        const inputClasses = `w-full p-4 border rounded-xl font-medium outline-none focus:border-emerald-500 ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`;
        const labelClasses = `block text-xs font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`;

        switch (formData.type) {
            case 'INTERNAL':
                return (
                    <>
                        <div>
                            <label className={labelClasses}>To Account</label>
                            <select
                                value={formData.recipient}
                                onChange={e => setFormData({ ...formData, recipient: e.target.value })}
                                className={inputClasses}
                            >
                                <option value="">Select Account</option>
                                {availableAccounts?.filter(acc => acc.id !== activeAccount?.id).map(acc => (
                                    <option key={acc.id} value={acc.accountNumber}>
                                        {acc.name} (...{acc.accountNumber.slice(-4)})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className={labelClasses}>Amount</label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                                <input
                                    type="number"
                                    autoFocus
                                    value={formData.amount}
                                    onChange={e => setFormData({ ...formData, amount: e.target.value })}
                                    className={`w-full p-4 pl-10 border rounded-xl text-xl font-bold focus:ring-2 focus:ring-emerald-500 outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                                    placeholder="0.00"
                                />
                            </div>
                            {isFundsInsufficient() && (
                                <p className="text-red-500 text-xs mt-1 font-bold flex items-center gap-1">
                                    <AlertCircle size={12} /> Insufficient funds
                                </p>
                            )}
                        </div>
                    </>
                );

            case 'EXTERNAL': // Domestic
                return (
                    <>
                        <div>
                            <label className={labelClasses}>Account Holder Full Name</label>
                            <input
                                type="text"
                                placeholder="e.g. John Doe"
                                value={formData.recipient}
                                onChange={e => setFormData({ ...formData, recipient: e.target.value })}
                                className={inputClasses}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className={labelClasses}>Bank No.</label>
                                <input
                                    type="text"
                                    placeholder="e.g. 12"
                                    value={formData.bankNumber}
                                    onChange={e => setFormData({ ...formData, bankNumber: e.target.value })}
                                    className={inputClasses}
                                />
                            </div>
                            <div>
                                <label className={labelClasses}>Branch No.</label>
                                <input
                                    type="text"
                                    placeholder="e.g. 345"
                                    value={formData.branchNumber}
                                    onChange={e => setFormData({ ...formData, branchNumber: e.target.value })}
                                    className={inputClasses}
                                />
                            </div>
                        </div>
                        <div>
                            <label className={labelClasses}>Account Number</label>
                            <input
                                type="text"
                                placeholder="e.g. 987654321"
                                value={formData.accountNumber}
                                onChange={e => setFormData({ ...formData, accountNumber: e.target.value })}
                                className={inputClasses}
                            />
                        </div>
                        <div>
                            <label className={labelClasses}>Amount</label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                                <input
                                    type="number"
                                    value={formData.amount}
                                    onChange={e => setFormData({ ...formData, amount: e.target.value })}
                                    className={`w-full p-4 pl-10 border rounded-xl text-xl font-bold focus:ring-2 focus:ring-emerald-500 outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                                    placeholder="0.00"
                                />
                            </div>
                            {isFundsInsufficient() && (
                                <p className="text-red-500 text-xs mt-1 font-bold flex items-center gap-1">
                                    <AlertCircle size={12} /> Insufficient funds
                                </p>
                            )}
                        </div>
                    </>
                );

            case 'INTERNATIONAL':
                return (
                    <>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className={labelClasses}>Account Holder Full Name</label>
                                <input
                                    type="text"
                                    placeholder="e.g. John Doe"
                                    value={formData.recipient}
                                    onChange={e => setFormData({ ...formData, recipient: e.target.value })}
                                    className={inputClasses}
                                />
                            </div>
                            <div>
                                <label className={labelClasses}>Country</label>
                                <input
                                    type="text"
                                    placeholder="e.g. USA"
                                    value={formData.country}
                                    onChange={e => setFormData({ ...formData, country: e.target.value })}
                                    className={inputClasses}
                                />
                            </div>
                        </div>
                        <div>
                            <label className={labelClasses}>IBAN</label>
                            <input
                                type="text"
                                placeholder="e.g. GB29 0000..."
                                value={formData.iban}
                                onChange={e => setFormData({ ...formData, iban: e.target.value })}
                                className={`${inputClasses} font-mono`}
                            />
                        </div>
                        <div>
                            <label className={labelClasses}>SWIFT / BIC</label>
                            <input
                                type="text"
                                placeholder="e.g. CHASUS33"
                                value={formData.swift}
                                onChange={e => setFormData({ ...formData, swift: e.target.value })}
                                className={`${inputClasses} font-mono`}
                            />
                        </div>
                        <div>
                            <label className={labelClasses}>Amount</label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                                <input
                                    type="number"
                                    value={formData.amount}
                                    onChange={e => setFormData({ ...formData, amount: e.target.value })}
                                    className={`w-full p-4 pl-10 border rounded-xl text-xl font-bold focus:ring-2 focus:ring-emerald-500 outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                                    placeholder="0.00"
                                />
                            </div>
                            {isFundsInsufficient() && (
                                <p className="text-red-500 text-xs mt-1 font-bold flex items-center gap-1">
                                    <AlertCircle size={12} /> Insufficient funds
                                </p>
                            )}
                        </div>
                    </>
                );

            case 'P2P':
                return (
                    <>
                        <div>
                            <label className={labelClasses}>Email or Phone Number</label>
                            <input
                                type="text"
                                placeholder="Enter phone or email"
                                value={formData.recipient}
                                onChange={e => setFormData({ ...formData, recipient: e.target.value })}
                                className={inputClasses}
                            />
                        </div>
                        <div>
                            <label className={labelClasses}>Amount</label>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                                <input
                                    type="number"
                                    value={formData.amount}
                                    onChange={e => setFormData({ ...formData, amount: e.target.value })}
                                    className={`w-full p-4 pl-10 border rounded-xl text-xl font-bold focus:ring-2 focus:ring-emerald-500 outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                                    placeholder="0.00"
                                />
                            </div>
                            {isFundsInsufficient() && (
                                <p className="text-red-500 text-xs mt-1 font-bold flex items-center gap-1">
                                    <AlertCircle size={12} /> Insufficient funds
                                </p>
                            )}
                        </div>
                    </>
                );

            default:
                return null;
        }
    };

    // --- STEP 2: DETAILS ---
    if (step === 2) {
        const isFormIncomplete = () => {
            if (!formData.amount || isFundsInsufficient()) return true;

            if (formData.type === 'INTERNAL') {
                return !formData.recipient; // חייב לבחור חשבון מה-Select
            }
            if (formData.type === 'EXTERNAL') {
                return !formData.accountNumber || !formData.recipient;
            }
            if (formData.type === 'INTERNATIONAL') {
                return !formData.iban || !formData.recipient;
            }
            if (formData.type === 'P2P') {
                return !formData.recipient; // חייב להזין מייל/טלפון
            }
            return false;
        };
        return (
            <div className={`p-8 rounded-[2rem] shadow-sm border animate-fade-in-up ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                <h2 className={`text-xl font-bold mb-6 ${isDark ? 'text-white' : 'text-slate-900'}`}>Transfer Details</h2>

                <div className="space-y-6">
                    {renderFormFields()}

                    {/* Common Note Field */}
                    <div>
                        <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Note / Reason</label>
                        <input
                            type="text"
                            placeholder="e.g. Monthly Rent"
                            value={formData.note}
                            onChange={e => setFormData({ ...formData, note: e.target.value })}
                            className={`w-full p-4 border rounded-xl font-medium outline-none focus:border-emerald-500 ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                        />
                    </div>

                    <button
                        onClick={() => setStep(3)}

                        disabled={isFormIncomplete()}
                        className={`w-full py-4 font-bold rounded-xl transition-all disabled:opacity-50 mt-4 flex items-center justify-center gap-2 ${isDark ? 'bg-emerald-600 text-white hover:bg-emerald-500 disabled:bg-slate-700' : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-500/20 disabled:bg-slate-300'}`}>
                        Continue <ArrowRight size={18} />
                    </button>
                </div>
            </div>
        );
    }

    // --- STEP 3: REVIEW ---
    if (step === 3) {
        return (
            <div className={`p-8 rounded-[2rem] shadow-sm border animate-fade-in-up ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                <h2 className={`text-xl font-bold mb-6 ${isDark ? 'text-white' : 'text-slate-900'}`}>Review Transfer</h2>
                <div className="space-y-4 text-sm">
                    <div className={`flex justify-between py-2 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                        <span className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>From</span>
                        <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{activeAccount?.name}</span>
                    </div>
                    <div className={`flex justify-between py-2 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                        <span className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>To</span>
                        <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{formData.recipient || formData.iban || formData.accountNumber}</span>
                    </div>
                    <div className={`flex justify-between py-2 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                        <span className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Amount</span>
                        <span className={`font-bold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>${formData.amount}</span>
                    </div>
                    <div className={`flex justify-between py-2 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                        <span className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Type</span>
                        <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{formData.type}</span>
                    </div>
                    {formData.note && (
                        <div className={`flex justify-between py-2 border-b ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                            <span className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Note</span>
                            <span className={`font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{formData.note}</span>
                        </div>
                    )}
                </div>
                <button
                    onClick={() => setStep(4)}
                    className={`w-full py-4 font-bold rounded-xl transition-all mt-8 flex items-center justify-center gap-2 ${isDark ? 'bg-emerald-600 text-white hover:bg-emerald-500' : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-500/20'}`}
                >
                    Confirm & Pay <Shield size={18} />
                </button>
            </div>
        );
    }

    // --- STEP 4: PIN ---
    if (step === 4) {
        // שלב א': בחירת ערוץ (מייל או טלפון)
        if (!otpChannel) {
            return (
                <div className={`p-8 rounded-[2rem] shadow-sm border text-center animate-in fade-in duration-500 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'}`}>
                        <ShieldCheck size={32} className="text-blue-600" />
                    </div>
                    <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Security Verification</h2>
                    <p className={`text-sm mb-8 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Choose how you'd like to receive your code</p>

                    <div className="grid grid-cols-2 gap-4">
                        <button
                            onClick={() => handleRequestOtp('email')}
                            disabled={isRequestingOtp}
                            className={`p-6 border-2 rounded-2xl transition-all group ${isDark ? 'border-slate-700 hover:border-emerald-500 hover:bg-emerald-500/10' : 'border-slate-100 hover:border-emerald-500 hover:bg-emerald-50'}`}
                        >
                            <Mail className="mx-auto mb-3 text-slate-400 group-hover:text-emerald-600" size={28} />
                            <span className={`block font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Email</span>
                            <span className="text-[10px] text-slate-400 truncate block mt-1">{user?.email}</span>
                        </button>

                        <button
                            onClick={() => handleRequestOtp('sms')}
                            disabled={isRequestingOtp}
                            className={`p-6 border-2 rounded-2xl transition-all group ${isDark ? 'border-slate-700 hover:border-blue-500 hover:bg-blue-500/10' : 'border-slate-100 hover:border-blue-500 hover:bg-blue-50'}`}
                        >
                            <Smartphone className="mx-auto mb-3 text-slate-400 group-hover:text-blue-600" size={28} />
                            <span className={`block font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>SMS</span>
                            <span className="text-[10px] text-slate-400 block mt-1">{user?.phoneNumber || 'Not linked'}</span>
                        </button>
                    </div>
                    {isRequestingOtp && <p className="mt-4 text-sm text-emerald-600 animate-pulse">Sending code...</p>}
                </div>
            );
        }

        // שלב ב': הזנת הקוד שהתקבל
        return (
            <div className={`p-8 rounded-[2rem] shadow-sm border text-center animate-in zoom-in-95 duration-300 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Enter Verification Code</h2>
                <p className={`text-sm mb-8 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>We sent a 6-digit code to your {otpChannel}</p>

                <input
                    type="text"
                    maxLength="6"
                    placeholder="000000"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className={`w-full p-4 text-center text-4xl font-mono font-bold tracking-[0.5em] border-2 rounded-xl focus:border-emerald-500 outline-none mb-6 ${isDark ? 'bg-slate-900 border-slate-600 text-white' : 'border-slate-200 text-slate-900'}`}
                />

                <button
                    onClick={handleTransfer}
                    disabled={otpCode.length < 6 || isLoading}
                    className={`w-full py-4 font-bold rounded-xl hover:bg-emerald-600 transition-all shadow-lg flex items-center justify-center gap-2 ${isDark ? 'bg-white text-slate-900' : 'bg-slate-900 text-white'}`}
                >
                    {isLoading ? 'Processing...' : 'Verify & Send Money'}
                </button>

                <button
                    onClick={() => { setOtpChannel(''); setOtpCode(''); }}
                    className="mt-6 text-sm text-slate-400 hover:text-slate-600 underline"
                >
                    Back to verification options
                </button>
            </div>
        );
    }

    // --- STEP 5: SUCCESS ---
    if (step === 5) {
        return (
            <div className={`p-8 rounded-[2rem] shadow-sm border animate-fade-in-up text-center ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${isDark ? 'bg-emerald-500/10' : 'bg-emerald-100'}`}>
                    <CheckCircle size={40} className="text-emerald-600" />
                </div>
                <h2 className={`text-2xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Transfer Successful!</h2>
                <p className={`mb-8 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Your money is on its way.</p>
                <button
                    onClick={() => { setStep(1); setFormData({ amount: '', recipient: '', type: 'INTERNAL', note: '' }); }}
                    className={`w-full py-4 font-bold rounded-xl transition-colors ${isDark ? 'bg-slate-700 text-white hover:bg-slate-600' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
                >
                    Make Another Transfer
                </button>
            </div>
        );
    }

    return null;
};

const InviteWidget = () => (
    <div className="bg-gradient-to-br from-purple-600 to-indigo-700 rounded-[2rem] p-5 text-white shadow-lg relative overflow-hidden group hover:shadow-xl transition-all h-full flex flex-col justify-center">
        <div className="relative z-10">
            <h3 className="font-bold text-lg mb-1 flex items-center gap-2">
                <Smartphone size={18} className="text-purple-200" /> Invite a Friend
            </h3>
            <p className="text-purple-100 text-xs mb-3 font-medium opacity-90">Get <span className="text-white font-bold">$50</span> when they sign up.</p>
            <button className="bg-white text-purple-700 px-4 py-2 rounded-xl text-[10px] font-bold hover:bg-purple-50 transition-colors shadow-sm w-fit">
                Invite Now
            </button>
        </div>
        <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-500"></div>
    </div>
);

const RecentActivitySidebar = ({ recentTransactions }) => {
    const { isDark } = useTheme();
    return (
        <div className={`rounded-[2rem] p-6 shadow-sm border h-full flex flex-col ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
            <h3 className={`font-bold mb-6 flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                <History size={20} className="text-slate-400" /> Recent Activity
            </h3>
            <div className="space-y-4 flex-1 overflow-y-auto">
                {recentTransactions.length === 0 ? (
                    <div className={`text-center py-10 text-sm ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>No recent transactions</div>
                ) : (
                    recentTransactions.slice(0, 5).map(tx => (
                        <div key={tx.id} className={`flex items-center justify-between p-3 rounded-xl transition-colors ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-50'}`}>
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tx.type === 'DEPOSIT'
                                    ? (isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-100 text-emerald-600')
                                    : (isDark ? 'bg-slate-700 text-slate-400' : 'bg-slate-100 text-slate-500')
                                    }`}>
                                    {tx.type === 'DEPOSIT' ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                                </div>
                                <div className="text-left">
                                    <p className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>{tx.category || 'Transfer'}</p>
                                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>{new Date(tx.timestamp).toLocaleDateString()}</p>
                                </div>
                            </div>
                            <span className={`font-bold text-sm ${tx.type === 'DEPOSIT' ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : (isDark ? 'text-white' : 'text-slate-900')}`}>
                                {tx.type === 'DEPOSIT' ? '+' : '-'}${tx.amount}
                            </span>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

// --- MAIN COMPONENT ---

const Transfers = () => {
    const { isDark } = useTheme();
    const [otpChannel, setOtpChannel] = useState(''); // 'email' או 'sms'
    const [otpCode, setOtpCode] = useState(''); // הקוד שהמשתמש מקליד
    const [isRequestingOtp, setIsRequestingOtp] = useState(false);
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    // Steps: 1=Dashboard/Select, 2=Details, 3=Review, 4=PIN, 5=Success
    const [step, setStep] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [activeAccount, setActiveAccount] = useState(null);
    const [availableAccounts, setAvailableAccounts] = useState([]); // Store all accounts for internal transfer
    const [recentTransactions, setRecentTransactions] = useState([]);
    const [frequentPayees, setFrequentPayees] = useState([]);

    // New State for Payee Logic
    const [manualPayees, setManualPayees] = useState([]);
    const [isAddPayeeOpen, setIsAddPayeeOpen] = useState(false);

    const initialFormState = {
        recipient: '',
        amount: '',
        note: '',
        type: 'INTERNAL',
        iban: '',
        swift: '',
        bankName: '',
        country: '',
        bankNumber: '',
        branchNumber: '',
        accountNumber: ''
    };

    const [formData, setFormData] = useState(initialFormState);
    const [pin, setPin] = useState(['', '', '', '']);

    // Fetch Payees on Mount
    useEffect(() => {
        const fetchPayees = async () => {
            try {
                const res = await api.get('/api/payees');
                if (res.data) {
                    setManualPayees(res.data.map(p => ({
                        id: p.id,
                        name: p.name,
                        type: 'EXTERNAL', // Default to external for saved payees
                        bankNumber: p.bankNumber,
                        branchNumber: p.branchNumber,
                        accountNumber: p.accountNumber,
                        count: 50 // Priority over generic history, under pinned
                    })));
                }
            } catch (err) {
                console.error("Failed to fetch payees", err);
            }
        };
        fetchPayees();
        fetchAccountData();
        fetchHistory();
    }, []);

    // Handle Pre-fill from Navigation State (e.g. Deposit to specific account)
    useEffect(() => {
        if (location.state?.transferType || location.state?.type) {
            // Support both old 'type' and new 'transferType' keys for backward compatibility/robustness
            const type = location.state.transferType || location.state.type;
            const targetId = location.state.targetAccountId;
            const recipientAccountObj = location.state.recipientAccount; // Legacy support

            // If we have a target ID, we need to find the account number from availableAccounts
            // But availableAccounts might not be loaded yet. 
            // However, we call fetchAccountData on mount. 
            // We can rely on a check inside the render or a separate effect, but simplification:

            let recipientNum = '';
            let noteText = '';

            if (targetId && availableAccounts.length > 0) {
                const targetAcc = availableAccounts.find(a => a.id === targetId);
                if (targetAcc) {
                    recipientNum = targetAcc.accountNumber;
                    noteText = `Deposit to ${targetAcc.name}`;
                }
            } else if (recipientAccountObj) {
                recipientNum = recipientAccountObj.accountNumber;
                noteText = `Deposit to ${recipientAccountObj.name}`;
            }

            setFormData(prev => ({
                ...prev,
                type: type === 'internal' ? 'INTERNAL' : type, // Normalize case
                recipient: recipientNum,
                note: noteText
            }));

            setStep(2); // Jump to Details step

            // Clear state only if we actually handled it to prevent loop or persistent state issues
            window.history.replaceState({}, document.title);
        }
    }, [location.state, availableAccounts]); // Add availableAccounts dependency so it runs when they load

    // Reset form when going back to step 1
    useEffect(() => {
        if (step === 1) {
            resetForm();
        }
    }, [step]);

    const resetForm = () => {
        setFormData(initialFormState);
        setPin(['', '', '', '']);
        setError('');
    };

    const fetchAccountData = async () => {
        try {
            const accRes = await api.get('/api/accounts');
            if (accRes.data && accRes.data.length > 0) {
                setAvailableAccounts(accRes.data);
                // If checking account logic is preferred:
                const checking = accRes.data.find(a => a.type === 'CHECKING');
                setActiveAccount(checking || accRes.data[0]);
            }
        } catch (err) {
            console.error("Failed to fetch accounts", err);
        }
    };

    const fetchHistory = async () => {
        try {
            const res = await api.get('/api/user/dashboard');
            if (res.data && res.data.recentTransactions) {
                setRecentTransactions(res.data.recentTransactions);
                processFrequentPayees(res.data.recentTransactions);
            }
        } catch (err) {
            console.error("Failed to fetch history", err);
            setRecentTransactions([]); // Graceful fallback
        }
    };

    // Derives the "frequent payees" list by grouping past outgoing transfers per receiver account.
    const processFrequentPayees = (txs) => {
        const payees = {};
        txs.forEach(tx => {
            if (tx.type === 'TRANSFER' && tx.receiverAccountNumber) {
                const key = tx.receiverAccountNumber;

                let bankNum = '';
                let branchNum = '';
                let name = tx.category;
                let type = 'INTERNAL';

                if (tx.category && tx.category.includes('Bank:')) {
                    type = 'EXTERNAL';
                    const bankMatch = tx.category.match(/Bank:\s*(\d+)/);
                    const branchMatch = tx.category.match(/Branch:\s*(\d+)/);
                    const nameMatch = tx.category.match(/Name:\s*([^,]+)/);
                    if (bankMatch) bankNum = bankMatch[1];
                    if (branchMatch) branchNum = branchMatch[1];
                    if (nameMatch) name = nameMatch[1].trim();
                } else if (tx.category === 'Transfer') {
                    name = `Account ${key}`;
                }

                if (!payees[key]) {
                    payees[key] = {
                        id: key,
                        name: name,
                        count: 0,
                        type: type,
                        bankNumber: bankNum,
                        branchNumber: branchNum,
                        accountNumber: key
                    };
                }
                payees[key].count++;
            }
        });
        setFrequentPayees(Object.values(payees).sort((a, b) => b.count - a.count).slice(0, 5));
    };

    const handlePinChange = (index, value) => {
        if (value.length > 1) return;
        const newPin = [...pin];
        newPin[index] = value;
        setPin(newPin);
        if (value && index < 3) {
            document.getElementById(`pin-${index + 1}`).focus();
        }
    };

    // בתוך קומפוננטת Transfers
    const handleRequestOtp = async (channel) => {
        let phoneToUpdate = null;

        // שלב 1: רק אם בחרת SMS וחסר טלפון - נבקש אותו
        if (channel === 'sms' && !user?.phoneNumber) {
            const inputPhone = prompt("No phone number on file. Please enter your mobile number:");
            if (!inputPhone) return;
            phoneToUpdate = inputPhone;
        }

        try {
            setIsRequestingOtp(true);
            setError('');

            // שלב 2: שליחה לשרת. 
            // אם בחרת 'email', ה-URL יהיה פשוט: /api/transactions/request-otp?channel=email
            // אם בחרת 'sms', ה-URL יכלול גם את הטלפון אם הוא חדש.
            const url = `/api/transactions/request-otp?channel=${channel}${phoneToUpdate ? `&phoneNumber=${phoneToUpdate}` : ''}`;

            await api.post(url);

            if (phoneToUpdate && user) {
                user.phoneNumber = phoneToUpdate;
            }

            setOtpChannel(channel);

            // שלב 3: חיווי למשתמש לפי הערוץ שנבחר
            if (channel === 'email') {
                alert(`A verification code has been sent to your email: ${user?.email}`);
            } else if (channel === 'sms') {
                const displayPhone = phoneToUpdate || user?.phoneNumber;
                alert(`Code processed for ${displayPhone}. For the demo, check your Java terminal.`);
                window.open(`https://wa.me/${displayPhone}?text=Verifying%20Horizon%20Bank%20Transfer`, '_blank');
            }

        } catch (err) {
            setError(err.response?.data || "Failed to process security code.");
        } finally {
            setIsRequestingOtp(false);
        }
    };

    const handleTransfer = async () => {
        setIsLoading(true);
        setError('');

        try {
            let receiver = '';

            // לוגיקה לבחירת מספר החשבון/מזהה המקבל לפי סוג ההעברה
            if (formData.type === 'INTERNAL') {
                receiver = formData.recipient; // מספר החשבון שנבחר ב-Select
            } else if (formData.type === 'INTERNATIONAL') {
                receiver = formData.iban;
            } else if (formData.type === 'EXTERNAL') {
                receiver = formData.accountNumber;
            } else if (formData.type === 'P2P') {
                receiver = formData.recipient; // אימייל או טלפון
            }

            // הגנה: אם אין מקבל, אל תשלח בקשה לשרת
            if (!receiver) {
                setError("Recipient information is missing.");
                setIsLoading(false);
                return;
            }

            // בניית ה-Note
            let finalNote = formData.note || '';
            if (formData.type === 'EXTERNAL') {
                const domesticDetails = `Bank: ${formData.bankNumber}, Branch: ${formData.branchNumber}, Name: ${formData.recipient}`;
                finalNote = finalNote ? `${finalNote} | ${domesticDetails}` : domesticDetails;
            } else if (formData.type === 'INTERNATIONAL') {
                const swiftInfo = `SWIFT: ${formData.swift}`;
                finalNote = finalNote ? `${finalNote} | ${swiftInfo}` : swiftInfo;
            }

            const payload = {
                senderAccountNumber: activeAccount?.accountNumber, // הוספה חשובה לזיהוי חשבון המקור
                receiverAccountNumber: receiver,
                amount: parseFloat(formData.amount),
                note: finalNote || 'Transfer',
                otpCode: otpCode
            };

            await api.post('/api/transactions/transfer', payload);

            setStep(5);
            fetchHistory();
            fetchAccountData();
        } catch (err) {
            console.error("Transfer Error:", err);
            setError(err.response?.data || 'Transfer failed. Please check your details.');
        } finally {
            setIsLoading(false);
        }
    };

    // Add Manual Payee with Backend Persistence
    const handleSavePayee = async (newPayee) => {
        try {
            const payload = {
                name: newPayee.name,
                bankNumber: newPayee.bankNumber,
                branchNumber: newPayee.branchNumber,
                accountNumber: newPayee.accountNumber
            };

            const res = await api.post('/api/payees', payload);
            if (res.data) {
                const payeeObj = {
                    id: res.data.id,
                    name: res.data.name,
                    type: 'EXTERNAL',
                    bankNumber: res.data.bankNumber,
                    branchNumber: res.data.branchNumber,
                    accountNumber: res.data.accountNumber,
                    count: 100 // High visibility
                };
                setManualPayees(prev => [payeeObj, ...prev]);
            }
        } catch (err) {
            console.error("Failed to save payee", err);
            // Optional: Show error toast
        }
    };

    const isFundsInsufficient = () => {
        if (!activeAccount || !formData.amount) return false;
        const amount = parseFloat(formData.amount);
        if (isNaN(amount)) return false;
        return amount > activeAccount.balance;
    };

    // Merge Payees for Display (Manual/Saved take precedence)
    const displayedPayees = [...manualPayees, ...frequentPayees.filter(fp => !manualPayees.find(mp => mp.accountNumber === fp.accountNumber))].slice(0, 10);

    return (
        <div className={`min-h-screen p-6 md:p-8 animate-fade-in pb-24 lg:pb-8 ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>
            <AddPayeeModal
                isOpen={isAddPayeeOpen}
                onClose={() => setIsAddPayeeOpen(false)}
                onSave={handleSavePayee}
            />

            <div className="max-w-7xl mx-auto space-y-8">
                <header className="flex items-center gap-4">
                    {step > 1 && step < 5 && (
                        <button onClick={() => setStep(step - 1)} className={`p-2 rounded-full transition-colors ${isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-200'}`}>
                            <ChevronLeft size={24} />
                        </button>
                    )}
                    <div>
                        <h1 className={`text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Transfers</h1>
                        <p className={`mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Send money securely and instantly.</p>
                    </div>
                </header>

                <div className="layout-container">
                    <div className="flex flex-col lg:flex-row gap-8 items-start w-full">
                        {/* Left Column - Main Content (2/3) */}
                        <div className="w-full lg:w-2/3 flex flex-col gap-12">
                            {step === 1 ? (
                                <>
                                    <div className="h-[360px] flex flex-col">
                                        <h2 className={`text-xl font-bold mb-4 px-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>Quick Actions</h2>
                                        <div className="flex-1">
                                            <ActionGrid
                                                formData={formData}
                                                setFormData={setFormData}
                                                setStep={setStep}
                                                resetForm={resetForm}
                                            />
                                        </div>
                                    </div>
                                    <div className="h-[152px] shrink-0">
                                        <SmartPayees
                                            frequentPayees={displayedPayees}
                                            setFormData={setFormData}
                                            setStep={setStep}
                                            resetForm={resetForm}
                                            onAddClick={() => setIsAddPayeeOpen(true)}
                                        />
                                    </div>
                                </>
                            ) : (
                                <WizardSteps
                                    step={step}
                                    setStep={setStep}
                                    formData={formData}
                                    setFormData={setFormData}
                                    activeAccount={activeAccount}
                                    pin={pin}
                                    setPin={setPin}
                                    handlePinChange={handlePinChange}
                                    isFundsInsufficient={isFundsInsufficient}
                                    handleTransfer={handleTransfer}
                                    isLoading={isLoading}
                                    error={error}
                                    availableAccounts={availableAccounts}
                                    otpChannel={otpChannel}
                                    setOtpChannel={setOtpChannel}
                                    otpCode={otpCode}
                                    setOtpCode={setOtpCode}
                                    handleRequestOtp={handleRequestOtp}
                                    isRequestingOtp={isRequestingOtp}
                                    user={user}
                                />
                            )}
                        </div>

                        {/* Right Column - Sidebar (1/3) */}
                        <div className="w-full lg:w-1/3 flex flex-col sticky top-8">

                            <div className="flex flex-col h-[360px]">
                                <div className="h-[44px] shrink-0"></div>
                                <div className="flex-1 min-h-0">
                                    <RecentActivitySidebar recentTransactions={recentTransactions} />
                                </div>
                            </div>
                            <div className="h-12 shrink-0"></div>
                            <div className="h-[152px] shrink-0">
                                <InviteWidget />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Transfers;
