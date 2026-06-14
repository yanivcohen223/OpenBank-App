// Shared axios instance for all backend calls: attaches the JWT from
// localStorage to every request and centralizes error handling/toasts.
import axios from 'axios';
import { toast } from 'react-toastify';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:9090',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request Interceptor
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response Interceptor
// On 401 the stored token is dropped (no refresh endpoint yet); other errors surface as a toast
// unless the caller opts out with config.showToast = false.
api.interceptors.response.use(
    (response) => {
        return response;
    },
    async (error) => {
        const originalRequest = error.config;

        if (error.response) {
            // 401 Unauthorized - Attempt Refresh (Mocked logic for now as endpoint needs readiness)
            if (error.response.status === 401 && !originalRequest._retry) {
                // Logic for refreshing token would go here
                // For now, simpler handling:
                localStorage.removeItem('token');
                // window.location.href = '/login'; // Optional: Redirect
            }

            // Global Error Toast
            const message = error.response.data?.message || 'Something went wrong';
            if (error.config?.showToast !== false) {
                // Prevent duplicate toasts could be implemented here
                toast.error(message);
            }
        } else if (error.request) {
            // Network Error
            toast.error('Network error. Please check your connection.');
        }

        return Promise.reject(error);
    }
);

export default api;
