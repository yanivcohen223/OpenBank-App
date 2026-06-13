// Public landing page: static marketing content with links into login/register.
import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Globe, Smartphone, ArrowRight } from 'lucide-react';

const Home = () => {
    return (
        <div className="min-h-screen flex flex-col bg-slate-50">

            {/* Navbar */}
            <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
                <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 bg-brand-600 rounded-lg flex items-center justify-center">
                            <Globe className="text-white" size={20} />
                        </div>
                        <span className="text-xl font-bold text-slate-900 tracking-tight">Open Bank</span>
                    </div>
                    <div className="flex items-center gap-4">
                        <Link to="/login" className="text-slate-600 font-medium hover:text-brand-600 transition-colors">Log In</Link>
                        <Link to="/register" className="btn-primary py-2.5 px-5 text-sm">Open Account</Link>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section className="flex-1 flex flex-col justify-center items-center text-center px-6 py-20 lg:py-32 relative overflow-hidden">

                {/* Abstract Background Blobs */}
                <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-brand-100/50 rounded-full blur-[100px] -z-10"></div>
                <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-purple-100/50 rounded-full blur-[100px] -z-10"></div>

                <div className="max-w-4xl mx-auto space-y-8 animate-fade-in-up">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-50 border border-brand-100 text-brand-700 text-sm font-medium">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-500"></span>
                        </span>
                        The Future of Banking is Here
                    </div>

                    <h1 className="text-5xl lg:text-7xl font-bold text-slate-900 leading-[1.1]">
                        Banking simplified. <br />
                        <span className="text-transparent bg-clip-text bg-gradient-brand">Life amplified.</span>
                    </h1>

                    <p className="text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
                        Manage your accounts, track spending, and send money globally with zero friction.
                        Join over 2 million users trusting Open Bank today.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                        <Link to="/register" className="btn-primary flex items-center gap-2">
                            Get Started <ArrowRight size={18} />
                        </Link>
                        <Link to="/login" className="btn-outline">
                            View Demo
                        </Link>
                    </div>
                </div>
            </section>

            {/* Features Grid */}
            <section className="py-24 bg-white border-t border-slate-100">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="grid md:grid-cols-3 gap-12">
                        <FeatureCard
                            icon={<ShieldCheck size={32} className="text-brand-600" />}
                            title="Bank-Grade Security"
                            desc="Your funds are protected by industry-leading encryption and biometric authentication."
                        />
                        <FeatureCard
                            icon={<Globe size={32} className="text-brand-600" />}
                            title="Global Access"
                            desc="Access your money from anywhere in the world with our borderless accounts."
                        />
                        <FeatureCard
                            icon={<Smartphone size={32} className="text-brand-600" />}
                            title="Mobile First"
                            desc="A seamless experience on every device. Manage your finances on the go."
                        />
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-12 bg-slate-50 border-t border-slate-200 text-center text-slate-500 text-sm">
                <p>© 2024 Open Bank Inc. All rights reserved.</p>
            </footer>
        </div>
    );
};

const FeatureCard = ({ icon, title, desc }) => (
    <div className="space-y-4 p-8 rounded-3xl bg-slate-50 hover:bg-slate-100 transition-colors">
        <div className="h-14 w-14 bg-white rounded-2xl shadow-sm flex items-center justify-center">
            {icon}
        </div>
        <h3 className="text-xl font-bold">{title}</h3>
        <p className="text-slate-600 leading-relaxed">{desc}</p>
    </div>
);

export default Home;
