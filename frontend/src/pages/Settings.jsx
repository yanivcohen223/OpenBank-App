import React, { useState, useEffect } from 'react';
import { Bell, Shield, User, Smartphone, Moon, LogOut, ChevronRight, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';

const Settings = () => {
    const { logout, user } = useAuth();
    const navigate = useNavigate();

    // Toggles
    const [notifications, setNotifications] = useState(true);
    const [darkMode, setDarkMode] = useState(false);
    const [biometrics, setBiometrics] = useState(true);

    // Profile State
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [fullUser, setFullUser] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        // Fetch full profile info
        const fetchProfile = async () => {
            try {
                const res = await api.get('/api/user/dashboard'); // Re-using dashboard endpoint which returns user object
                if (res.data && res.data.user) {
                    setFullUser(res.data.user);
                    setPhone(res.data.user.phoneNumber || '');
                    setAddress(res.data.user.address || '');
                }
            } catch (err) {
                console.error("Failed to fetch profile", err);
            }
        };
        fetchProfile();
    }, []);

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const handleSaveProfile = async () => {
        setLoading(true);
        try {
            await api.put('/api/user/profile', {
                phoneNumber: phone,
                address: address
            });
            setIsEditing(false);
            // Ideally re-fetch user or update context, but specific implementation depends on AuthContext.
        } catch (err) {
            console.error("Failed to update profile", err);
            alert("Failed to update profile");
        } finally {
            setLoading(false);
        }
    };

    const SettingItem = ({ icon: Icon, label, desc, type = 'toggle', value, onChange, color = 'text-slate-600', bgColor = 'bg-slate-100' }) => (
        <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center gap-4">
                <div className={`p-3 rounded-xl ${bgColor} ${color}`}>
                    <Icon size={24} />
                </div>
                <div>
                    <h3 className="font-bold text-slate-900">{label}</h3>
                    {desc && <p className="text-xs text-slate-500">{desc}</p>}
                </div>
            </div>

            {type === 'toggle' && (
                <button
                    onClick={() => onChange(!value)}
                    className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 ${value ? 'bg-brand-600' : 'bg-slate-300'}`}
                >
                    <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-300 ${value ? 'translate-x-6' : 'translate-x-0'}`} />
                </button>
            )}

            {type === 'arrow' && (
                <ChevronRight className="text-slate-400" />
            )}
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 p-8 animate-fade-in">
            <div className="max-w-3xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Settings</h1>
                    <p className="text-slate-500 mt-1">Manage your app preferences and security.</p>
                </div>

                {/* Profile Section */}
                <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
                    <div className="flex items-center gap-6 mb-6">
                        <div className="w-20 h-20 bg-brand-100 rounded-full flex items-center justify-center text-brand-600 text-2xl font-bold">
                            {user?.fullName?.charAt(0) || 'U'}
                        </div>
                        <div className="flex-1">
                            <h2 className="text-xl font-bold text-slate-900">{user?.fullName || 'User Name'}</h2>
                            <p className="text-slate-500">{user?.email || 'user@email.com'}</p>
                        </div>
                        <button
                            onClick={() => isEditing ? handleSaveProfile() : setIsEditing(true)}
                            className={`px-4 py-2 rounded-xl font-bold text-sm transition-all ${isEditing ? 'bg-brand-600 text-white shadow-lg shadow-brand-500/30' : 'text-brand-600 bg-brand-50 hover:bg-brand-100'}`}
                        >
                            {loading ? 'Saving...' : (isEditing ? 'Save Changes' : 'Edit Profile')}
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">Phone</label>
                            {isEditing ? (
                                <input
                                    className="w-full bg-white p-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-brand-500"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="+1..."
                                />
                            ) : (
                                <p className="font-medium text-slate-900">{phone || 'Not set'}</p>
                            )}
                        </div>
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">Address</label>
                            {isEditing ? (
                                <input
                                    className="w-full bg-white p-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-brand-500"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    placeholder="123 Main St..."
                                />
                            ) : (
                                <p className="font-medium text-slate-900">{address || 'Not set'}</p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="space-y-6">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest pl-2">Preferences</h3>
                    <div className="space-y-3">
                        <SettingItem
                            icon={Bell}
                            label="Notifications"
                            desc="Receive alerts for transactions"
                            value={notifications}
                            onChange={setNotifications}
                            color="text-blue-600"
                            bgColor="bg-blue-50"
                        />
                        <SettingItem
                            icon={Moon}
                            label="Dark Mode"
                            desc="Switch to dark theme"
                            value={darkMode}
                            onChange={setDarkMode}
                            color="text-purple-600"
                            bgColor="bg-purple-50"
                        />
                    </div>

                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest pl-2 pt-4">Security</h3>
                    <div className="space-y-3">
                        <SettingItem
                            icon={Smartphone}
                            label="Biometric Login"
                            desc="Use FaceID or TouchID"
                            value={biometrics}
                            onChange={setBiometrics}
                            color="text-emerald-600"
                            bgColor="bg-emerald-50"
                        />
                        <SettingItem
                            icon={Shield}
                            label="Change PIN"
                            type="arrow"
                            color="text-slate-600"
                            bgColor="bg-slate-100"
                        />
                    </div>
                </div>

                <button
                    onClick={handleLogout}
                    className="w-full p-4 mt-8 bg-red-50 text-red-600 font-bold rounded-2xl border border-red-100 hover:bg-red-100 transition-colors flex justify-center items-center gap-2"
                >
                    <LogOut size={20} /> Sign Out
                </button>

            </div>
        </div>
    );
};

export default Settings;
