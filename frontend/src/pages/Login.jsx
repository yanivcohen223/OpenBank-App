// Login page: email/password form that authenticates via AuthContext and
// routes to the dashboard on success.
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, ArrowRight, Wallet, X } from 'lucide-react';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            await login(email, password);
            navigate('/dashboard');
        } catch (err) {
            console.error("Login Error:", err.response?.data); // Add debug log
            const errorMessage = err.response?.data?.message || err.response?.data || 'Invalid credentials. Please try again.';
            setError(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 animate-fade-in">
            <div className="max-w-md w-full bg-white rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-100 p-8 sm:p-12">

                <div className="text-center mb-10">
                    <div className="mx-auto h-16 w-16 bg-brand-50 rounded-2xl flex items-center justify-center mb-6 text-brand-600 shadow-sm">
                        <Wallet size={32} />
                    </div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Welcome back</h1>
                    <p className="text-slate-500 mt-2 font-medium">Enter your credentials to access your account</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 rounded-2xl bg-red-50 text-red-600 text-sm font-bold border border-red-100 flex items-center justify-center gap-2 animate-shake">
                        <X size={18} />
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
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

                    <div className="space-y-2">
                        <div className="flex justify-between items-center ml-1">
                            <label className="block text-sm font-bold text-slate-700">Password</label>
                            <Link to="#" className="text-sm font-bold text-brand-600 hover:text-brand-700 hover:underline">Forgot password?</Link>
                        </div>
                        <div className="relative group">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-600 transition-colors" size={20} />
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl text-slate-900 font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm group-hover:border-slate-300"
                                placeholder="••••••••"
                                required
                            />
                        </div>
                    </div>

                    <button type="submit" className="w-full py-4 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-2xl shadow-lg shadow-brand-500/30 hover:shadow-xl hover:-translate-y-0.5 transition-all flex justify-center items-center gap-2 mt-2">
                        Sign In <ArrowRight size={20} />
                    </button>
                </form>

                <p className="mt-8 text-center text-slate-600 text-sm">
                    Don't have an account?{' '}
                    <Link to="/register" className="text-brand-600 font-bold hover:text-brand-700 hover:underline">
                        Create account
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Login;
