// Light/dark theme state persisted in localStorage. Public routes (home,
// login, register) are always forced light regardless of the saved theme.
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ThemeContext = createContext();

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
    // 1. Initialize State
    const [theme, setTheme] = useState(() => {
        const savedTheme = localStorage.getItem('theme');
        return savedTheme || 'light';
    });

    const location = useLocation();

    // 2. The Logic strictly controlling the HTML root
    useEffect(() => {
        const root = document.documentElement;
        const path = location.pathname;

        // Forced Light Routes
        const EXCLUDED_ROUTES = ['/', '/home', '/login', '/register'];
        // Use exact match or startsWith depending on needs. specific pages should be exact usually
        const isForcedLight = EXCLUDED_ROUTES.some(route => path === route);

        // Debugging logs
        console.log('ThemeContext Debug:', { path, isForcedLight, theme, localStorage: localStorage.getItem('theme'), classList: root.classList.value });

        if (isForcedLight) {
            root.classList.remove('dark');
            root.classList.add('light'); // Optional if you use 'light' class
        } else {
            if (theme === 'dark') {
                root.classList.add('dark');
                root.classList.remove('light');
            } else {
                root.classList.remove('dark');
                root.classList.add('light');
            }
        }

    }, [theme, location.pathname]);

    const toggleTheme = () => {
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
    };

    // 3. Helper to expose dark mode state ONLY if not forced light
    const isDark = theme === 'dark' && !['/', '/home', '/login', '/register'].some(route => location.pathname === route);

    return (
        <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, isDark }}>
            {children}
        </ThemeContext.Provider>
    );
};

// Deprecated in favor of direct integration in ThemeProvider since we fix App.jsx structure
export const ThemeController = () => {
    return null;
};
