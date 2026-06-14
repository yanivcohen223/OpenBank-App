// Auth state for the whole app: login/register/logout against the backend,
// with the JWT and user info persisted in localStorage across reloads.
import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../api/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (token) {
            // Decode token or just trust it until 401?
            // Let's just persist the simple state. Ideally check /api/user/me if exists
            // But we decode role from response on login. 
            // Let's just store the auth info in localStorage fully for simplicity or re-fetch.
            // Re-fetching dashboard will fail if token invalid.
            const role = localStorage.getItem('role');
            const fullName = localStorage.getItem('fullName');
            setUser({ token, role, fullName });
        }
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        try {
            const response = await api.post('/api/auth/login', { email, password });
            const { token, role, fullName } = response.data;

            localStorage.setItem('token', token);
            localStorage.setItem('role', role);
            localStorage.setItem('fullName', fullName);

            setToken(token);
            setUser({ token, role, fullName });
            return true;
        } catch (error) {
            console.error("Login failed", error);
            localStorage.removeItem('token'); // Clear any stale token
            setToken(null);
            throw error.response?.data?.message || (typeof error.response?.data === 'string' ? error.response.data : "Login failed");
        }
    };

    const register = async (fullName, email, password, phoneNumber, address) => {
        try {
            const response = await api.post('/api/auth/register', { fullName, email, password, phoneNumber, address });
            const { token, role, fullName: name } = response.data;

            localStorage.setItem('token', token);
            localStorage.setItem('role', role);
            localStorage.setItem('fullName', name);

            setToken(token);
            setUser({ token, role, fullName: name });
            return true;
        } catch (error) {
            console.error("Registration failed", error);
            localStorage.removeItem('token');
            setToken(null);
            throw error.response?.data?.message || (typeof error.response?.data === 'string' ? error.response.data : "Registration failed");
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('fullName');
        setUser(null);
        setToken(null);
    };

    return (
        <AuthContext.Provider value={{ user, login, register, logout, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
