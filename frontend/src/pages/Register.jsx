import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, User, ArrowRight, ShieldCheck } from 'lucide-react';

const Register = () => {
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            await register(fullName, email, password);
            navigate('/dashboard');
        } catch (err) {
            setError('Registration failed. Check your details.');
        }
    };

    return (
        <div className="min-h-screen flex bg-slate-50">
            {/* Left Side - Values */}
            <div className="hidden lg:flex w-1/2 bg-brand-600 relative overflow-hidden justify-center items-center text-white p-12">
                <div className="relative z-10 max-w-lg space-y-8">
                    <div className="h-16 w-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-6">
                        <ShieldCheck size={32} />
                    </div>
                    <h1 className="text-5xl font-bold leading-tight">
                        Start your journey <br /> with confidence.
                    </h1>
                    <ul className="space-y-4 text-brand-100 text-lg">
                        <li className="flex items-center gap-3">
                            <div className="h-6 w-6 rounded-full bg-brand-500 flex items-center justify-center">✓</div>
                            <span>Instant account opening</span>
                        </li>
                        <li className="flex items-center gap-3">
                            <div className="h-6 w-6 rounded-full bg-brand-500 flex items-center justify-center">✓</div>
                            <span>Zero monthly fees</span>
                        </li>
                        <li className="flex items-center gap-3">
                            <div className="h-6 w-6 rounded-full bg-brand-500 flex items-center justify-center">✓</div>
                            <span>Global spending</span>
                        </li>
                    </ul>
                </div>

                {/* Patterns */}
                <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-brand-900/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>
            </div>

            {/* Right Side - Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12">
                <div className="w-full max-w-md bg-white lg:bg-transparent rounded-3xl lg:rounded-none shadow-soft lg:shadow-none p-8 lg:p-0">
                    <div className="mb-8">
                        <Link to="/login" className="text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors mb-6 block">
                            ← Back to login
                        </Link>
                        <h2 className="text-3xl font-bold text-slate-900">Create Account</h2>
                        <p className="text-slate-500 mt-2">Join us and verify your identity in minutes.</p>
                    </div>

                    {error && (
                        <div className="mb-6 p-4 rounded-xl bg-red-50 text-red-600 text-sm font-medium border border-red-100">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
                            <div className="relative">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <input
                                    type="text"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    className="input-field pl-11"
                                    placeholder="John Doe"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="input-field pl-11"
                                    placeholder="name@company.com"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="input-field pl-11"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                            <p className="text-xs text-slate-500 mt-2">Must contain at least 8 characters.</p>
                        </div>

                        <button type="submit" className="w-full btn-primary flex justify-center items-center gap-2 mt-4">
                            Get Started <ArrowRight size={18} />
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Register;
