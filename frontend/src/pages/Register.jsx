import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, User, ArrowRight, ShieldCheck, Check, X } from 'lucide-react';

const Register = () => {
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [address, setAddress] = useState('');
    const [error, setError] = useState('');
    const [pwdStrength, setPwdStrength] = useState(0); // 0-4

    // Password Criteria
    const [criteria, setCriteria] = useState({
        length: false, // 8+ chars
        number: false, // has number
        special: false // has special char
    });

    const { register } = useAuth();
    const navigate = useNavigate();

    // Check Password Strength
    useEffect(() => {
        let score = 0;
        const newCriteria = {
            length: password.length >= 8,
            number: /\d/.test(password),
            special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
        };

        setCriteria(newCriteria);

        if (newCriteria.length) score += 1;
        if (newCriteria.number) score += 1;
        if (newCriteria.special) score += 2; // heavier weight for special

        // Clamp
        if (score > 4) score = 4;
        setPwdStrength(score);

    }, [password]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!criteria.length) {
            setError("Password must be at least 8 characters.");
            return;
        }

        try {
            await register(fullName, email, password, phoneNumber, address);
            navigate('/dashboard');
        } catch (err) {
            const msg = err.response?.data || 'Registration failed. Check your details.';
            // If validation error object
            if (typeof msg === 'object') {
                setError(Object.values(msg).join(', '));
            } else {
                setError(msg);
            }
        }
    };

    const getStrengthColor = () => {
        if (password.length === 0) return 'bg-slate-200';
        if (pwdStrength <= 1) return 'bg-red-500';
        if (pwdStrength === 2) return 'bg-yellow-500';
        if (pwdStrength >= 3) return 'bg-emerald-500';
        return 'bg-slate-200';
    };

    const getStrengthLabel = () => {
        if (password.length === 0) return '';
        if (pwdStrength <= 1) return 'Weak';
        if (pwdStrength === 2) return 'Fair';
        if (pwdStrength >= 3) return 'Strong';
    };

    return (
        <div className="min-h-screen flex bg-slate-50 animate-fade-in">
            {/* Left Side - Brand / Value Prop (Hidden on Mobile) */}
            <div className="hidden lg:flex w-1/2 bg-brand-600 relative overflow-hidden justify-center items-center text-white p-12">
                <div className="relative z-10 max-w-lg space-y-8">
                    <div className="h-20 w-20 bg-white/10 backdrop-blur-md rounded-3xl flex items-center justify-center mb-6 border border-white/20 shadow-2xl">
                        <ShieldCheck size={40} className="text-emerald-300" />
                    </div>
                    <h1 className="text-6xl font-bold leading-tight tracking-tight">
                        Experience <br /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-cyan-300">Next-Gen</span> Banking.
                    </h1>
                    <p className="text-brand-100 text-xl leading-relaxed max-w-md">
                        Join over 2 million users who trust Open Bank for their financial journey. Secure, fast, and built for you.
                    </p>

                    <div className="grid grid-cols-2 gap-4 mt-8">
                        <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10">
                            <span className="text-3xl font-bold block mb-1">0%</span>
                            <span className="text-sm text-brand-100 font-medium">Monthly Fees</span>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10">
                            <span className="text-3xl font-bold block mb-1">4.5%</span>
                            <span className="text-sm text-brand-100 font-medium">APY Savings</span>
                        </div>
                    </div>
                </div>

                {/* Decorative Elements */}
                <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-900/30 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>
            </div>

            {/* Right Side - Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 overflow-y-auto">
                <div className="w-full max-w-md">
                    <div className="mb-10 text-center lg:text-left">
                        <Link to="/login" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-brand-600 transition-colors mb-6 bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100">
                            <ArrowRight size={14} className="rotate-180" /> Back to login
                        </Link>
                        <h2 className="text-4xl font-bold text-slate-900 tracking-tight">Create Account</h2>
                        <p className="text-slate-500 mt-3 text-lg">Enter your details to get started.</p>
                    </div>

                    {error && (
                        <div className="mb-6 p-4 rounded-2xl bg-red-50 text-red-600 text-sm font-bold border border-red-100 flex items-start gap-3 animate-shake">
                            <div className="min-w-[20px]"><X size={20} /></div>
                            <p>{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <label className="block text-sm font-bold text-slate-700 ml-1">Full Name</label>
                            <div className="relative group">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-600 transition-colors" size={20} />
                                <input
                                    type="text"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl text-slate-900 font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm group-hover:border-slate-300"
                                    placeholder="e.g. John Doe"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-sm font-bold text-slate-700 ml-1">Email Address</label>
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-600 transition-colors" size={20} />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl text-slate-900 font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm group-hover:border-slate-300"
                                    placeholder="name@company.com"
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="block text-sm font-bold text-slate-700 ml-1">Phone Number</label>
                                <input
                                    type="tel"
                                    value={phoneNumber}
                                    onChange={(e) => setPhoneNumber(e.target.value)}
                                    className="w-full px-4 py-4 bg-white border border-slate-200 rounded-2xl text-slate-900 font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm group-hover:border-slate-300"
                                    placeholder="+1 (555) 000-0000"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="block text-sm font-bold text-slate-700 ml-1">Address</label>
                                <input
                                    type="text"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    className="w-full px-4 py-4 bg-white border border-slate-200 rounded-2xl text-slate-900 font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm group-hover:border-slate-300"
                                    placeholder="123 Main St, City"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-sm font-bold text-slate-700 ml-1">Password</label>
                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-600 transition-colors" size={20} />
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl text-slate-900 font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm group-hover:border-slate-300"
                                    placeholder="Create a strong password"
                                    required
                                />
                            </div>

                            {/* Strength Indicator */}
                            {password && (
                                <div className="pt-2 px-1">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className={`text-xs font-bold transition-colors ${pwdStrength <= 1 ? 'text-red-500' :
                                            pwdStrength === 2 ? 'text-yellow-500' : 'text-emerald-500'
                                            }`}>
                                            Strength: {getStrengthLabel()}
                                        </span>
                                    </div>
                                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full transition-all duration-300 ${getStrengthColor()}`}
                                            style={{ width: `${(pwdStrength / 4) * 100}%` }}
                                        ></div>
                                    </div>

                                    <div className="flex gap-4 mt-3">
                                        <div className={`flex items-center gap-1.5 text-xs font-medium ${criteria.length ? 'text-emerald-600' : 'text-slate-400'}`}>
                                            {criteria.length ? <Check size={12} strokeWidth={3} /> : <div className="w-3 h-3 rounded-full border border-slate-300"></div>}
                                            8+ Characters
                                        </div>
                                        <div className={`flex items-center gap-1.5 text-xs font-medium ${criteria.number ? 'text-emerald-600' : 'text-slate-400'}`}>
                                            {criteria.number ? <Check size={12} strokeWidth={3} /> : <div className="w-3 h-3 rounded-full border border-slate-300"></div>}
                                            Number
                                        </div>
                                        <div className={`flex items-center gap-1.5 text-xs font-medium ${criteria.special ? 'text-emerald-600' : 'text-slate-400'}`}>
                                            {criteria.special ? <Check size={12} strokeWidth={3} /> : <div className="w-3 h-3 rounded-full border border-slate-300"></div>}
                                            Symbol
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <button
                            type="submit"
                            className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl shadow-lg shadow-slate-200 hover:shadow-xl hover:-translate-y-0.5 transition-all flex justify-center items-center gap-2 mt-4"
                        >
                            Create Account <ArrowRight size={20} />
                        </button>
                    </form>

                    <p className="mt-8 text-center text-sm text-slate-500">
                        By registering, you agree to our <a href="#" className="text-brand-600 font-bold hover:underline">Terms</a> and <a href="#" className="text-brand-600 font-bold hover:underline">Privacy Policy</a>.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Register;
