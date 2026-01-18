import React from 'react';
import Sidebar from '../components/Sidebar';
import { User, Bell, Shield, Lock, Smartphone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Settings = () => {
    const { user } = useAuth();

    // Mock user details since we only have partial in context
    const userDetails = {
        name: user?.fullName || 'User',
        email: user?.sub || 'user@bank.com',
        phone: '+1 (555) 000-0000',
        address: '123 Fintech Blvd, New York, NY'
    };

    return (
        <div className="flex bg-slate-50 min-h-screen text-slate-800 font-sans">
            <Sidebar />
            <main className="flex-1 lg:ml-72 p-6 lg:p-12 max-w-7xl mx-auto">
                <header className="mb-10">
                    <h1 className="text-3xl font-bold text-slate-900">Settings</h1>
                    <p className="text-slate-500">Manage security, notifications, and profile details.</p>
                </header>

                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Navigation Tabs (Vertical) */}
                    <div className="lg:col-span-1 space-y-2">
                        <SettingTab icon={User} label="Profile" active />
                        <SettingTab icon={Shield} label="Security" />
                        <SettingTab icon={Bell} label="Notifications" />
                        <SettingTab icon={Smartphone} label="Devices" />
                    </div>

                    {/* Content Area */}
                    <div className="lg:col-span-2 space-y-8">

                        {/* Profile Card */}
                        <div className="card-base p-8">
                            <h3 className="text-xl font-bold mb-6">Personal Information</h3>
                            <div className="space-y-6">
                                <div className="grid sm:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-1">Full Name</label>
                                        <input type="text" value={userDetails.name} readOnly className="input-field bg-slate-100" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-1">Email Address</label>
                                        <input type="text" value={userDetails.email} readOnly className="input-field bg-slate-100" />
                                    </div>
                                </div>
                                <div className="grid sm:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-1">Phone Number</label>
                                        <input type="text" value={userDetails.phone} className="input-field" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-slate-700 mb-1">Address</label>
                                        <input type="text" value={userDetails.address} className="input-field" />
                                    </div>
                                </div>
                                <div className="flex justify-end pt-4">
                                    <button className="btn-primary py-2.5 px-6">Save Changes</button>
                                </div>
                            </div>
                        </div>

                        {/* Security Card */}
                        <div className="card-base p-8">
                            <h3 className="text-xl font-bold mb-6">Security</h3>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between p-4 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer">
                                    <div className="flex items-center gap-4">
                                        <div className="p-2 bg-slate-100 rounded-lg text-slate-600">
                                            <Lock size={20} />
                                        </div>
                                        <div>
                                            <p className="font-semibold text-slate-900">Change Password</p>
                                            <p className="text-xs text-slate-500">Last changed 3 months ago</p>
                                        </div>
                                    </div>
                                    <button className="text-sm font-medium text-brand-600">Update</button>
                                </div>

                                <div className="flex items-center justify-between p-4 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer">
                                    <div className="flex items-center gap-4">
                                        <div className="p-2 bg-slate-100 rounded-lg text-slate-600">
                                            <Shield size={20} />
                                        </div>
                                        <div>
                                            <p className="font-semibold text-slate-900">2-Factor Authentication</p>
                                            <p className="text-xs text-slate-500">Secure your account with OTP</p>
                                        </div>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input type="checkbox" className="sr-only peer" />
                                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

const SettingTab = ({ icon: Icon, label, active }) => (
    <button className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-left ${active
            ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-100'
            : 'text-slate-600 hover:bg-white hover:shadow-sm'
        }`}>
        <Icon size={18} />
        {label}
    </button>
);

export default Settings;
