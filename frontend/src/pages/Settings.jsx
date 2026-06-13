// Settings page: profile editing (with OTP-verified change requests),
// security options, theme/privacy toggles, and session info.
import React, { useState } from 'react';
import {
    Bell, Shield, User, Smartphone, Moon, Sun, LogOut, ChevronRight, Check,
    Globe, Eye, EyeOff, Key, Activity, WifiOff, Edit2, X, Trash2, Smartphone as MobileIcon, Monitor
} from 'lucide-react';
import { useSettings } from '../hooks/useSettings';
import { useTheme } from '../context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePrivacy } from '../context/PrivacyContext';
import useOTP from '../hooks/useOTP';
import OTPVerificationModal from '../components/OTPVerificationModal';
import ThemeToggle from '../components/ThemeToggle';

// Schemas for inline editing
const phoneSchema = z.object({ phone: z.string().min(9, "Invalid phone number") });
const addressSchema = z.object({ address: z.string().min(5, "Address too short") });
const emailSchema = z.object({ email: z.string().email("Invalid email") });

// Schema for password change
const passwordSchema = z.object({
    currentPassword: z.string().min(1, "Current password required"),
    newPassword: z.string().min(8, "Must be at least 8 characters").regex(/\d/, "Must contain a number"),
    confirmPassword: z.string()
}).refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
});

const Settings = () => {
    const {
        user,
        profile,
        pendingChanges,
        securityScore,
        mfaEnabled,
        biometricsEnabled,
        loginHistory,
        isOnline,
        theme,
        isPrivacyMode,
        handleToggle,
        requestProfileChange,
        revokeSession,
        revokeAllSessions,
        changePassword
    } = useSettings();

    const { isDark, toggleTheme } = useTheme();
    const { mask } = usePrivacy();
    const otp = useOTP();

    const [activeTab, setActiveTab] = useState('profile');

    // OTP State
    const [isOtpOpen, setIsOtpOpen] = useState(false);
    const [pendingUpdate, setPendingUpdate] = useState(null); // { field, value }

    const tabs = [
        { id: 'profile', label: 'Profile' },
        { id: 'security', label: 'Security' },
        { id: 'preferences', label: 'Preferences' }
    ];

    // -- OTP Flow Handlers --
    const initiateUpdate = (fieldName, value) => {
        // Validation already passed in EditableField
        setPendingUpdate({ fieldName, value });
        otp.sendOTP(); // Send code immediately
        setIsOtpOpen(true);
    };

    // After OTP success, routes the queued change to the right handler: password change vs. profile-field request.
    const handleVerifyUpdate = async (code) => {
        const isValid = await otp.verifyOTP(code);
        if (isValid && pendingUpdate) {
            if (pendingUpdate.type === 'PASSWORD') {
                await changePassword(pendingUpdate.currentPassword, pendingUpdate.newPassword);
            } else {
                await requestProfileChange(pendingUpdate.fieldName, pendingUpdate.value);
            }
            setIsOtpOpen(false);
            setPendingUpdate(null);
        }
    };

    // -- Sub-Components --

    const EditableField = ({ label, value, fieldName, schema, isMasked = false }) => {
        const [isEditing, setIsEditing] = useState(false);
        const { register, handleSubmit, formState: { errors } } = useForm({
            resolver: zodResolver(schema),
            defaultValues: { [fieldName]: value }
        });

        const onSubmit = (data) => {
            initiateUpdate(fieldName, data[fieldName]);
            setIsEditing(false);
        };

        return (
            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700">
                <div className="flex-1">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{label}</p>
                    {isEditing ? (
                        <form onSubmit={handleSubmit(onSubmit)} className="flex items-center gap-2">
                            <input
                                {...register(fieldName)}
                                className="bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-1 text-sm w-full max-w-[200px] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                                autoFocus
                            />
                            <button type="submit" className="p-1.5 bg-emerald-100 text-emerald-600 rounded-lg hover:bg-emerald-200">
                                <Check size={16} />
                            </button>
                            <button type="button" onClick={() => setIsEditing(false)} className="p-1.5 bg-slate-100 text-slate-500 rounded-lg hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-400">
                                <X size={16} />
                            </button>
                        </form>
                    ) : (
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white">
                                {isMasked ? mask(value, 4) : value || 'Not set'}
                            </span>
                        </div>
                    )}
                    {errors[fieldName] && <p className="text-xs text-red-500 mt-1">{errors[fieldName].message}</p>}
                </div>
                {!isEditing && (
                    <button onClick={() => setIsEditing(true)} className="p-2 text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-slate-700 rounded-xl transition-colors">
                        <Edit2 size={18} />
                    </button>
                )}
            </div>
        );
    };

    const PasswordChangeForm = () => {
        const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
            resolver: zodResolver(passwordSchema)
        });

        const onSubmit = async (data) => {
            // For password, we might want OTP too, but standard is often just auth
            // Let's assume sensitive = OTP.
            setPendingUpdate({ type: 'PASSWORD', ...data });
            otp.sendOTP('email');
            setIsOtpOpen(true);
            reset();
        };

        // Special verify for Password which calls different API
        // This requires the main handleVerifyUpdate to handle 'PASSWORD' logic or separate.
        // For simplicity, we'll route it.

        return (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-100 dark:border-slate-700">
                <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-4">Change Password</h3>
                <div className="space-y-3">
                    <div>
                        <input
                            type="password"
                            {...register('currentPassword')}
                            placeholder="Current Password"
                            className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all"
                        />
                        {errors.currentPassword && <p className="text-xs text-red-500 mt-1 ml-1">{errors.currentPassword.message}</p>}
                    </div>
                    <div>
                        <input
                            type="password"
                            {...register('newPassword')}
                            placeholder="New Password"
                            className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all"
                        />
                        {errors.newPassword && <p className="text-xs text-red-500 mt-1 ml-1">{errors.newPassword.message}</p>}
                    </div>
                    <div>
                        <input
                            type="password"
                            {...register('confirmPassword')}
                            placeholder="Confirm New Password"
                            className="w-full p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all"
                        />
                        {errors.confirmPassword && <p className="text-xs text-red-500 mt-1 ml-1">{errors.confirmPassword.message}</p>}
                    </div>
                </div>
                <div className="flex justify-end pt-2">
                    <button
                        type="submit"
                        disabled={isSubmitting || !isOnline}
                        className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold px-6 py-2 rounded-xl text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                        {isSubmitting ? 'Updating...' : 'Update Password'}
                    </button>
                </div>
            </form>
        );
    };

    const ToggleSwitch = ({ value, onChange, colorClass = "bg-brand-600", disabled }) => (
        <button
            onClick={() => !disabled && onChange(!value)}
            disabled={disabled}
            className={`w-12 h-6 rounded-full p-1 transition-all duration-300 relative ${disabled
                ? (isDark ? 'opacity-50 cursor-not-allowed bg-slate-600' : 'opacity-50 cursor-not-allowed bg-slate-200')
                : value ? `${colorClass} shadow-lg shadow-${colorClass.split('-')[1]}-500/40` : (isDark ? 'bg-slate-600' : 'bg-slate-300')}`}
        >
            <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-300 ${value ? 'translate-x-6' : 'translate-x-0'}`} />
        </button>
    );

    const SettingsCard = ({ icon: Icon, title, subtitle, color, bgColor, children }) => (
        <div className={`group rounded-3xl p-6 border shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
            <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-2xl ${bgColor} ${color} group-hover:scale-110 transition-transform duration-300`}>
                    <Icon size={24} />
                </div>
                {children}
            </div>
            <div>
                <h3 className={`font-bold group-hover:text-brand-600 transition-colors ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
                <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{subtitle}</p>
            </div>
        </div>
    );

    return (
        <div className={`min-h-screen p-6 md:p-12 font-sans animate-fade-in transition-colors duration-300 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
            <div className="max-w-6xl mx-auto space-y-10">
                {/* Header */}
                <div className="flex justify-between items-end">
                    <div>
                        <h1 className={`text-4xl font-extrabold tracking-tight mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Settings</h1>
                        <p className={`text-lg ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage your account and preferences.</p>
                    </div>
                    {!isOnline && (
                        <div className="bg-red-100 text-red-600 px-4 py-2 rounded-full flex items-center gap-2 font-bold text-sm animate-pulse">
                            <WifiOff size={18} /> Offline Mode
                        </div>
                    )}
                </div>

                {/* Tabs */}
                <div className={`flex gap-2 p-1 rounded-2xl w-fit border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-6 py-2 rounded-xl font-bold transition-all ${activeTab === tab.id
                                ? (isDark ? 'bg-white text-slate-900 shadow-md' : 'bg-slate-900 text-white shadow-md')
                                : (isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-700')
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <AnimatePresence mode="wait">
                    {activeTab === 'profile' && (
                        <motion.div
                            key="profile"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
                        >
                            {/* Left Col: Avatar */}
                            <div className="space-y-6">
                                <div className={`rounded-[2.5rem] p-8 border text-center shadow-lg relative overflow-hidden ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                                    <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-r from-brand-500 to-indigo-600 opacity-10"></div>
                                    <div className="relative z-10">
                                        <div className={`w-32 h-32 mx-auto rounded-full p-1 mb-4 ${isDark ? 'bg-slate-700' : 'bg-slate-100'}`}>
                                            <div className="w-full h-full rounded-full bg-gradient-to-tr from-brand-500 to-indigo-600 flex items-center justify-center text-5xl font-bold text-white shadow-xl">
                                                {user?.fullName?.charAt(0) || 'U'}
                                            </div>
                                        </div>
                                        <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{profile.fullName || user?.fullName}</h2>
                                        <p className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Premium Member</p>
                                    </div>
                                </div>
                            </div>

                            {/* Right Col: Personal Details */}
                            <div className="lg:col-span-2 space-y-4">
                                <div className={`rounded-3xl p-8 border shadow-sm ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                                    <h3 className={`text-xl font-bold mb-6 flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                        <User className="text-brand-500" /> Personal Details
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className={`p-4 rounded-2xl border ${isDark ? 'bg-slate-800/50 border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
                                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Full Name</p>
                                            <p className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{profile.fullName || user?.fullName}</p>
                                        </div>
                                        <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-700">
                                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">National ID</p>
                                            <p className="font-bold text-slate-900 dark:text-white">{mask(profile.identityNumber, 2)}</p>
                                        </div>
                                        <EditableField
                                            label="Email Address"
                                            value={profile.email || user?.email}
                                            fieldName="email"
                                            schema={emailSchema}
                                        />
                                        <EditableField
                                            label="Phone Number"
                                            value={profile.phone}
                                            fieldName="phone"
                                            schema={phoneSchema}
                                        />
                                        <div className="md:col-span-2">
                                            <EditableField
                                                label="Home Address"
                                                value={profile.address}
                                                fieldName="address"
                                                schema={addressSchema}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {activeTab === 'security' && (
                        <motion.div
                            key="security"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
                        >
                            {/* Left: Security Score & Password */}
                            <div className="space-y-6">
                                <div className="bg-indigo-900 rounded-3xl p-6 text-white relative overflow-hidden shadow-xl shadow-indigo-900/20">
                                    <div className="absolute top-0 right-0 p-24 bg-white opacity-5 blur-3xl rounded-full translate-x-1/3 -translate-y-1/3"></div>
                                    <div className="relative z-10">
                                        <p className="text-indigo-200 text-sm font-bold uppercase tracking-wider mb-2">Security Score</p>
                                        <div className="flex items-baseline gap-1 mb-4">
                                            <span className="text-5xl font-bold">{securityScore}</span>
                                            <span className="text-xl text-indigo-300">/100</span>
                                        </div>
                                        <div className="h-2 bg-black/20 rounded-full overflow-hidden">
                                            <div className="h-full bg-emerald-400 transition-all duration-1000" style={{ width: `${securityScore}%` }}></div>
                                        </div>
                                    </div>
                                </div>
                                <PasswordChangeForm />
                            </div>

                            {/* Center/Right: 2FA & Sessions */}
                            <div className="lg:col-span-2 space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <SettingsCard
                                        icon={Shield}
                                        title="2FA Methods"
                                        subtitle="Manage verification steps"
                                        color="text-indigo-500"
                                        bgColor="bg-indigo-100"
                                    >
                                        <div className="flex flex-col gap-2">
                                            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                                                <span>Authenticator App</span>
                                                <ToggleSwitch value={mfaEnabled} onChange={() => handleToggle('mfa')} colorClass="bg-indigo-500" disabled={!isOnline} />
                                            </div>
                                            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                                                <span>SMS Backup</span>
                                                <ToggleSwitch value={false} onChange={() => { }} colorClass="bg-indigo-500" disabled={true} />
                                            </div>
                                        </div>
                                    </SettingsCard>

                                    <SettingsCard
                                        icon={Smartphone}
                                        title="Biometric Login"
                                        subtitle={biometricsEnabled ? "FaceID Active" : "Disabled"}
                                        color="text-emerald-500"
                                        bgColor="bg-emerald-100"
                                    >
                                        <ToggleSwitch value={biometricsEnabled} onChange={() => handleToggle('biometrics')} colorClass="bg-emerald-500" />
                                    </SettingsCard>
                                </div>

                                <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-100 dark:border-slate-700 shadow-sm">
                                    <div className="flex justify-between items-center mb-6">
                                        <div>
                                            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Active Sessions</h3>
                                            <p className="text-sm text-slate-500 dark:text-slate-400">Manage devices logged into your account.</p>
                                        </div>
                                        <button onClick={revokeAllSessions} className="text-red-500 text-sm font-bold hover:bg-red-50 dark:hover:bg-red-900/20 px-4 py-2 rounded-lg transition-colors">
                                            Revoke All
                                        </button>
                                    </div>

                                    <div className="space-y-4">
                                        {loginHistory.map((session) => (
                                            <div key={session.id} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                                                <div className="flex items-center gap-4">
                                                    <div className={`p-3 rounded-xl ${session.active ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200 text-slate-500'}`}>
                                                        {session.device.toLowerCase().includes('phone') ? <MobileIcon size={20} /> : <Monitor size={20} />}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-900 dark:text-white text-sm">{session.device}</p>
                                                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                                            <span>{session.location}</span>
                                                            <span>•</span>
                                                            <span>{session.time}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {session.active ? (
                                                    <span className="text-xs bg-emerald-100 text-emerald-600 px-3 py-1 rounded-full font-bold">Current</span>
                                                ) : (
                                                    <button
                                                        onClick={() => revokeSession(session.id)}
                                                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                        title="Revoke Session"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {activeTab === 'preferences' && (
                        <motion.div
                            key="preferences"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                        >
                            <SettingsCard
                                icon={isPrivacyMode ? EyeOff : Eye}
                                title="Privacy Mode"
                                subtitle="Blur sensitive values"
                                color="text-slate-600"
                                bgColor="bg-slate-200"
                            >
                                <ToggleSwitch value={isPrivacyMode} onChange={() => handleToggle('privacy')} colorClass="bg-slate-900" />
                            </SettingsCard>

                            <SettingsCard
                                icon={isDark ? Moon : Sun}
                                title="Appearance"
                                subtitle={isDark ? "Dark mode active" : "Light mode active"}
                                color="text-violet-600"
                                bgColor="bg-violet-100"
                            >
                                <div className="w-full md:w-auto flex justify-end">
                                    <ToggleSwitch value={isDark} onChange={toggleTheme} colorClass="bg-violet-600" />
                                </div>
                            </SettingsCard>

                            <SettingsCard
                                icon={Bell}
                                title="Notifications"
                                subtitle="Manage alerts"
                                color="text-amber-500"
                                bgColor="bg-amber-100"
                            >
                                <div className="flex flex-col gap-2 mt-2 w-full">
                                    <div className="flex justify-between items-center w-full">
                                        <span className="text-xs font-bold text-slate-500">Push</span>
                                        <ToggleSwitch value={true} onChange={() => { }} colorClass="bg-amber-500" />
                                    </div>
                                    <div className="flex justify-between items-center w-full">
                                        <span className="text-xs font-bold text-slate-500">Email</span>
                                        <ToggleSwitch value={true} onChange={() => { }} colorClass="bg-amber-500" />
                                    </div>
                                </div>
                            </SettingsCard>

                            <SettingsCard
                                icon={Globe}
                                title="Language"
                                subtitle="English (US)"
                                color="text-cyan-600"
                                bgColor="bg-cyan-100"
                            >
                                <span className="text-xs font-bold text-slate-400 border border-slate-200 dark:border-slate-600 px-2 py-1 rounded-lg">EN</span>
                            </SettingsCard>

                            <div className="group bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer">
                                <div className="flex items-start justify-between mb-4">
                                    <div className="p-3 rounded-2xl bg-blue-100 text-blue-500 group-hover:scale-110 transition-transform duration-300">
                                        <User size={24} />
                                    </div>
                                    <ChevronRight className="text-slate-300 group-hover:text-blue-500 transition-colors" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">Account Limits</h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Adjust daily spending caps</p>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Footer */}
                <div className="flex justify-center pt-8 pb-12">
                    <button
                        onClick={() => {
                            if (window.confirm("Sign out?")) {
                                window.location.href = '/login';
                            }
                        }}
                        className="text-slate-400 hover:text-red-500 font-medium text-sm flex items-center gap-2 transition-colors px-6 py-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full"
                    >
                        <LogOut size={16} /> Sign Out of Banking App
                    </button>
                </div>
            </div>

            {/* OTP Modal */}
            <OTPVerificationModal
                isOpen={isOtpOpen}
                onClose={() => setIsOtpOpen(false)}
                onVerify={handleVerifyUpdate}
                onResend={otp.sendOTP}
                timeLeft={otp.timeLeft}
                isLoading={otp.isVerifying}
            />
        </div>
    );
};

export default Settings;