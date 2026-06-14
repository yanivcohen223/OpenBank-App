// Light/dark mode toggle switch wired to ThemeContext.
import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const ThemeToggle = () => {
    const { theme, toggleTheme } = useTheme();

    return (
        <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center gap-3 transition-all w-full md:w-auto justify-between group"
        >
            <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg transition-colors ${theme === 'dark' ? 'text-indigo-400' : 'text-amber-600'}`}>
                    {theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
                </div>
                <span className={`font-medium text-sm transition-colors ${theme === 'dark' ? 'text-slate-300' : 'text-slate-600'}`}>
                    {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                </span>
            </div>

            {/* Switch UI */}
            <div className={`w-11 h-6 rounded-full relative transition-colors ${theme === 'dark' ? 'bg-indigo-600' : 'bg-slate-300'}`}>
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${theme === 'dark' ? 'left-6' : 'left-1'}`}></div>
            </div>
        </button>
    );
};

export default ThemeToggle;
