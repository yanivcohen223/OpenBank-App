// Register page: multi-field signup form driven by the useRegistration hook
// (validation, identity type toggle, submission).
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Mail, User, ArrowRight, ShieldCheck, Check, Fingerprint, MapPin, Phone } from 'lucide-react';
import useRegistration from '../hooks/useRegistration';
import { useTheme } from '../context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';

// Defined outside Register so React keeps the same component identity across
// re-renders; defining it inside caused the input to remount (and lose focus)
// on every keystroke.
const InputField = ({ label, name, type = "text", icon: Icon, placeholder, required = false, value, onChange, error }) => (
    <div className="relative group">
        <div className="absolute left-3 top-3.5 text-slate-400 group-focus-within:text-brand-600 transition-colors pointer-events-none">
            {Icon && <Icon size={18} />}
        </div>
        <input
            type={type}
            name={name}
            value={value}
            onChange={onChange}
            className={`peer w-full pl-10 pr-4 pt-5 pb-1.5 bg-white border rounded-xl text-sm font-medium text-slate-900 placeholder-transparent focus:outline-none focus:ring-4 focus:ring-brand-500/10 transition-all shadow-sm
            ${error
                    ? 'border-red-300 focus:border-red-500'
                    : 'border-slate-200 focus:border-brand-600 hover:border-slate-300'}`}
            placeholder={placeholder}
            id={name}
        />
        <label
            htmlFor={name}
            className={`absolute left-10 top-1.5 text-[10px] uppercase tracking-wide font-bold text-slate-500 transition-all
            peer-placeholder-shown:text-xs peer-placeholder-shown:top-3.5 peer-placeholder-shown:font-normal peer-placeholder-shown:text-slate-400
            peer-focus:top-1.5 peer-focus:text-[10px] peer-focus:font-bold peer-focus:text-brand-600`}
        >
            {label} {required && <span className="text-red-500">*</span>}
        </label>
        <AnimatePresence>
            {error && (
                <motion.span
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="absolute right-3 top-3.5 text-xs text-red-500 font-bold"
                >
                    !
                </motion.span>
            )}
        </AnimatePresence>
    </div>
);

const Register = () => {
    const { isDark } = useTheme();
    const {
        formData,
        errors,
        isSubmitting,
        handleChange,
        handleSelectChange,
        submitRegistration
    } = useRegistration();

    const [pwdStrength, setPwdStrength] = useState(0);

    // Password criteria check for UI
    const [criteria, setCriteria] = useState({
        length: false,
        uppercase: false,
        number: false,
        special: false
    });

    useEffect(() => {
        let score = 0;
        const pass = formData.password;
        // Mirrors the registration rules (frontend zod schema + backend pattern)
        const newCriteria = {
            length: pass.length >= 8,
            uppercase: /[A-Z]/.test(pass),
            number: /\d/.test(pass),
            special: /[!@#$&*]/.test(pass)
        };
        setCriteria(newCriteria);
        if (newCriteria.length) score += 1;
        if (newCriteria.uppercase) score += 1;
        if (newCriteria.number) score += 1;
        if (newCriteria.special) score += 1;
        setPwdStrength(score);
    }, [formData.password]);

    const getStrengthColor = () => {
        if (!formData.password) return 'bg-slate-200';
        if (pwdStrength <= 1) return 'bg-red-500';
        if (pwdStrength === 2) return 'bg-yellow-500';
        if (pwdStrength >= 3) return 'bg-emerald-500';
        return 'bg-slate-200';
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        submitRegistration();
    };

    const fieldProps = (name) => ({
        name,
        value: formData[name],
        onChange: handleChange,
        error: errors[name]
    });

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[#FDFDFD] font-sans transition-colors duration-300 p-4 lg:p-8">

            {/* Centered Container */}
            <div className="w-full max-w-[1100px] h-[85vh] bg-white rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] overflow-hidden flex border border-white/50">

                {/* Left Side - Brand / Value Prop */}
                <div className="hidden lg:flex w-5/12 bg-brand-600 relative flex-col justify-center p-12 text-white overflow-hidden">
                    <div className="relative z-10 pl-2 space-y-8">
                        <div className="h-14 w-14 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20 shadow-xl">
                            <ShieldCheck size={28} className="text-emerald-300" />
                        </div>

                        <div>
                            <h1 className="text-4xl font-bold leading-tight tracking-tight mb-4 drop-shadow-sm text-white">
                                Experience <br /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-cyan-300">Next-Gen</span> Banking.
                            </h1>
                            <p className="text-brand-100 text-base leading-relaxed max-w-sm mb-8">
                                Join over 2 million users who trust Open Bank. Secure, fast, and built for your financial journey.
                            </p>
                        </div>

                        {/* Moved Stats here for vertical flow */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-lg group hover:bg-white/15 transition-colors">
                                <span className="text-2xl font-bold block mb-1">0%</span>
                                <span className="text-[10px] text-brand-100 font-bold uppercase tracking-wider group-hover:text-white transition-colors">Monthly Fees</span>
                            </div>
                            <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-lg group hover:bg-white/15 transition-colors">
                                <span className="text-2xl font-bold block mb-1">4.5%</span>
                                <span className="text-[10px] text-brand-100 font-bold uppercase tracking-wider group-hover:text-white transition-colors">APY Savings</span>
                            </div>
                        </div>
                    </div>

                    {/* Decorative Elements */}
                    <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
                    <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-indigo-900/40 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>
                </div>

                {/* Right Side - Form */}
                <div className="flex-1 relative flex flex-col items-center justify-center p-8 lg:p-12 bg-white">

                    <div className="w-full max-w-sm space-y-6">
                        <div className="text-center lg:text-left mb-6">
                            <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Create Account</h2>
                            <p className="text-slate-500 text-sm mt-1">Enter your details to get started.</p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">

                            <InputField
                                label="Full Name"
                                {...fieldProps('fullName')}
                                icon={User}
                                placeholder="John Doe"
                                required
                            />

                            <InputField
                                label="Email Address"
                                {...fieldProps('email')}
                                type="email"
                                icon={Mail}
                                placeholder="name@company.com"
                                required
                            />

                            {/* Identity Toggle - Segmented Control */}
                            <div className="p-1 bg-blue-600 rounded-xl flex">
                                <button
                                    type="button"
                                    onClick={() => handleSelectChange('identityType', 'id')}
                                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${formData.identityType === 'id' ? 'bg-white text-blue-600 shadow-sm' : 'text-white/80 hover:text-white'}`}
                                >
                                    National ID
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleSelectChange('identityType', 'passport')}
                                    className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${formData.identityType === 'passport' ? 'bg-white text-blue-600 shadow-sm' : 'text-white/80 hover:text-white'}`}
                                >
                                    Passport
                                </button>
                            </div>
                            <div className="-mt-2">
                                <InputField
                                    label={formData.identityType === 'id' ? "ID Number" : "Passport Number"}
                                    {...fieldProps('identityNumber')}
                                    icon={Fingerprint}
                                    placeholder={formData.identityType === 'id' ? "000000000" : "A12345678"}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <InputField
                                    label="Phone"
                                    {...fieldProps('phoneNumber')}
                                    type="tel"
                                    icon={Phone}
                                    placeholder="+1 555 000"
                                />
                                <InputField
                                    label="Address"
                                    {...fieldProps('address')}
                                    icon={MapPin}
                                    placeholder="City, Street"
                                />
                            </div>

                            <div>
                                <InputField
                                    label="Password"
                                    {...fieldProps('password')}
                                    type="password"
                                    icon={Lock}
                                    placeholder="Create password"
                                    required
                                />
                                {/* Slim Strength Meter */}
                                {formData.password && (
                                    <div className="mt-2 flex gap-1 h-1">
                                        <div className={`flex-1 rounded-full transition-all duration-300 ${pwdStrength >= 1 ? getStrengthColor() : 'bg-slate-100 dark:bg-slate-800'}`}></div>
                                        <div className={`flex-1 rounded-full transition-all duration-300 ${pwdStrength >= 2 ? getStrengthColor() : 'bg-slate-100 dark:bg-slate-800'}`}></div>
                                        <div className={`flex-1 rounded-full transition-all duration-300 ${pwdStrength >= 3 ? getStrengthColor() : 'bg-slate-100 dark:bg-slate-800'}`}></div>
                                        <div className={`flex-1 rounded-full transition-all duration-300 ${pwdStrength >= 4 ? getStrengthColor() : 'bg-slate-100 dark:bg-slate-800'}`}></div>
                                    </div>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full py-3.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-xl shadow-brand-500/20 hover:shadow-brand-500/30 hover:-translate-y-0.5 transition-all flex justify-center items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-4"
                            >
                                {isSubmitting ? 'Creating...' : <>Create Account <ArrowRight size={18} /></>}
                            </button>
                        </form>

                        <div className="text-center mt-6">
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                Already have an account? <Link to="/login" className="text-brand-600 dark:text-brand-400 font-bold hover:text-brand-700 hover:underline">Log In</Link>
                            </p>
                        </div>
                    </div>

                    <p className="absolute bottom-6 w-full text-center text-[10px] text-slate-400 dark:text-slate-600">
                        By registering, you agree to our <a href="#" className="font-bold hover:text-slate-600 dark:hover:text-slate-400">Terms</a> & <a href="#" className="font-bold hover:text-slate-600 dark:hover:text-slate-400">Privacy</a>.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Register;
