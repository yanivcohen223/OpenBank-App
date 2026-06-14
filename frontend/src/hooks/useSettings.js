// Aggregates everything the Settings page needs: profile data and pending
// change requests, security toggles and score, theme/privacy switches, and
// online status.
import { useState, useEffect, useCallback } from 'react';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { usePrivacy } from '../context/PrivacyContext';
import { toast } from 'react-toastify';

export const useSettings = () => {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const { isPrivacyMode, togglePrivacyMode } = usePrivacy();

    // Profile State
    const [profile, setProfile] = useState({
        fullName: '',
        email: '',
        phone: '',
        address: '',
        identityNumber: '987654321' // Mocked masked ID
    });

    // Request Change State
    const [pendingChanges, setPendingChanges] = useState({});

    // Security State
    const [mfaEnabled, setMfaEnabled] = useState(false);
    const [biometricsEnabled, setBiometricsEnabled] = useState(true);
    const [loginHistory, setLoginHistory] = useState([]);
    const [securityScore, setSecurityScore] = useState(0);

    // Network Status
    const [isOnline, setIsOnline] = useState(navigator.onLine);

    useEffect(() => {
        // Network Listeners
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    // Calculate Security Score
    useEffect(() => {
        let score = 40;
        if (mfaEnabled) score += 30;
        if (biometricsEnabled) score += 30;
        setSecurityScore(score);
    }, [mfaEnabled, biometricsEnabled]);

    // Fetch Data
    useEffect(() => {
        const fetchSettings = async () => {
            try {
                // Simulate fetching profile
                const res = await api.get('/api/user/dashboard');
                if (res.data?.user) {
                    setProfile(prev => ({
                        ...prev,
                        fullName: res.data.user.fullName,
                        email: res.data.user.email,
                        phone: res.data.user.phoneNumber,
                        address: res.data.user.address
                    }));
                }

                // Fetch User Sessions (Mock)
                fetchUserSessions();

            } catch (error) {
                console.error("Error loading settings", error);
            }
        };

        if (user) fetchSettings();
    }, [user]);

    const fetchUserSessions = async () => {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 500));
        setLoginHistory([
            { id: 1, device: 'iPhone 14 Pro', location: 'Tel Aviv, IL', time: 'Just now', active: true },
            { id: 2, device: 'MacBook Pro', location: 'Relhovot, IL', time: '2 days ago', active: false },
            { id: 3, device: 'Chrome / Windows', location: 'Haifa, IL', time: '1 week ago', active: false },
        ]);
    };

    // Optimistic Toggle Handler
    const handleToggle = async (settingType) => {
        if (!isOnline && settingType !== 'theme') {
            toast.error("You are offline. Cannot change security settings.");
            return;
        }

        switch (settingType) {
            case 'mfa':
                setMfaEnabled(prev => !prev);
                toast.success(`MFA ${!mfaEnabled ? 'Enabled' : 'Disabled'}`);
                break;
            case 'biometrics':
                setBiometricsEnabled(prev => !prev);
                toast.success(`Biometrics ${!biometricsEnabled ? 'Enabled' : 'Disabled'}`);
                break;
            case 'privacy':
                togglePrivacyMode();
                break;
            case 'theme':
                toggleTheme();
                break;
            default:
                break;
        }
    };

    const requestProfileChange = (field, newValue) => {
        setPendingChanges(prev => ({ ...prev, [field]: newValue }));
        toast.info(`Request to change ${field} submitted for approval.`);
    };

    const revokeSession = (sessionId) => {
        setLoginHistory(prev => prev.filter(s => s.id !== sessionId));
        toast.success("Session revoked successfully.");
    };

    const revokeAllSessions = () => {
        if (window.confirm("Are you sure? You will be logged out of all devices.")) {
            // Keep only current session or none logic
            setLoginHistory(prev => prev.filter(s => s.active));
            toast.success("All other sessions revoked.");
            // logout(); // Optional: logout user immediately
        }
    };

    const changePassword = async (currentPwd, newPwd) => {
        if (!isOnline) {
            toast.error("Offline: Cannot change password.");
            return false;
        }

        // Simulate API
        await new Promise(resolve => setTimeout(resolve, 1000));

        if (currentPwd === newPwd) {
            toast.error("New password cannot be the same as current.");
            throw new Error("Same password");
        }

        toast.success("Password changed successfully!");
        return true;
    };

    return {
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
    };
};
