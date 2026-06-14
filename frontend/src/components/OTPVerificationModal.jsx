// Reusable 6-digit OTP entry modal: per-digit inputs with auto-advance,
// backspace navigation, paste-to-distribute, and a resend timer.
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck, Timer, ArrowRight, Loader } from 'lucide-react';

const OTPVerificationModal = ({ isOpen, onClose, onResend, onVerify, timeLeft, isLoading, title = "Security Verification", subtitle = "Enter the 6-digit code sent to your device." }) => {
    const [code, setCode] = useState(['', '', '', '', '', '']);
    const inputs = useRef([]);

    // Focus first input on open
    useEffect(() => {
        if (isOpen && inputs.current[0]) {
            setTimeout(() => inputs.current[0].focus(), 100);
        }
        if (!isOpen) {
            setCode(['', '', '', '', '', '']);
        }
    }, [isOpen]);

    const handleChange = (index, value) => {
        if (isNaN(value)) return;

        const newCode = [...code];
        newCode[index] = value;
        setCode(newCode);

        // Auto-focus next
        if (value && index < 5) {
            inputs.current[index + 1].focus();
        }

        // Auto-submit if full? Optional.
    };

    const handleKeyDown = (index, e) => {
        // Backspace functionality
        if (e.key === 'Backspace' && !code[index] && index > 0) {
            inputs.current[index - 1].focus();
        }
    };

    // Spread a pasted code across the six boxes and focus the next empty one.
    const handlePaste = (e) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').slice(0, 6).split('');
        if (pastedData.every(char => !isNaN(char))) {
            const newCode = [...code];
            pastedData.forEach((val, i) => {
                if (i < 6) newCode[i] = val;
            });
            setCode(newCode);
            // Focus last filled or next empty
            const nextFocus = Math.min(pastedData.length, 5);
            inputs.current[nextFocus].focus();
        }
    };

    const handleConfirm = () => {
        const fullCode = code.join('');
        if (fullCode.length === 6) {
            onVerify(fullCode);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white dark:bg-slate-900 rounded-[2rem] w-full max-w-md p-8 shadow-2xl relative overflow-hidden border border-slate-100 dark:border-slate-800"
            >
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                >
                    <X size={24} />
                </button>

                <div className="text-center mb-8">
                    <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                        <ShieldCheck size={40} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">{title}</h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm max-w-xs mx-auto">
                        {subtitle}
                    </p>
                </div>

                {/* Input Grid */}
                <div className="flex justify-between gap-2 mb-8">
                    {code.map((digit, index) => (
                        <input
                            key={index}
                            ref={el => inputs.current[index] = el}
                            type="text"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => handleChange(index, e.target.value)}
                            onKeyDown={(e) => handleKeyDown(index, e)}
                            onPaste={handlePaste}
                            className="w-12 h-14 text-center text-2xl font-bold bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl focus:border-brand-500 dark:focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20 outline-none transition-all text-slate-900 dark:text-white caret-brand-500 selection:bg-brand-100"
                        />
                    ))}
                </div>

                {/* Confirm Button */}
                <button
                    onClick={handleConfirm}
                    disabled={isLoading || code.some(d => !d)}
                    className="w-full py-4 bg-slate-900 dark:bg-brand-600 hover:bg-slate-800 dark:hover:bg-brand-500 text-white font-bold rounded-2xl shadow-lg shadow-brand-900/10 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {isLoading ? <Loader size={20} className="animate-spin" /> : <>Verify Identity <ArrowRight size={20} /></>}
                </button>

                {/* Resend Timer */}
                <div className="mt-6 text-center">
                    {timeLeft > 0 ? (
                        <p className="text-sm font-medium text-slate-400 flex items-center justify-center gap-2">
                            <Timer size={16} /> Resend code in <span className="text-slate-900 dark:text-white font-bold">{timeLeft}s</span>
                        </p>
                    ) : (
                        <button
                            onClick={onResend}
                            className="text-sm font-bold text-brand-600 dark:text-brand-400 hover:underline"
                        >
                            Resend Verification Code
                        </button>
                    )}
                </div>

            </motion.div>
        </div>
    );
};

export default OTPVerificationModal;
