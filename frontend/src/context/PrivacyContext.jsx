// Privacy mode: a global toggle that masks/blurs sensitive values (balances,
// account numbers) everywhere via the mask() helper and blurClass.
import React, { createContext, useContext, useState } from 'react';

const PrivacyContext = createContext();

export const usePrivacy = () => useContext(PrivacyContext);

export const PrivacyProvider = ({ children }) => {
    const [isPrivacyMode, setIsPrivacyMode] = useState(false);

    const togglePrivacyMode = () => setIsPrivacyMode(prev => !prev);

    // Helper to mask sensitive values
    const mask = (value, visibleChars = 0) => {
        if (!isPrivacyMode) return value;
        if (!value) return '';

        const str = String(value);
        if (visibleChars > 0 && str.length > visibleChars) {
            return '*'.repeat(str.length - visibleChars) + str.slice(-visibleChars);
        }
        return '****'; // Standard blur mask
    };

    // Helper to blur CSS class
    const blurClass = isPrivacyMode ? 'blur-sm select-none' : '';

    return (
        <PrivacyContext.Provider value={{ isPrivacyMode, togglePrivacyMode, mask, blurClass }}>
            {children}
        </PrivacyContext.Provider>
    );
};
