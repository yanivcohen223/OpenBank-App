
// Invisible session guard: logs the user out after 15 minutes of inactivity.
// Any mouse/key/scroll/touch activity resets the idle timer.
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const TIMEOUT_MS = 15 * 60 * 1000; // 15 Minutes

const AutoLogoutHandler = () => {
    const navigate = useNavigate();
    const timerRef = useRef(null);

    const logoutUser = () => {
        console.log("Session timed out due to inactivity.");
        localStorage.removeItem('token'); // Clear auth data
        localStorage.removeItem('user');  // Clear user data if exists
        navigate('/'); // Redirect to Home Page
    };

    const resetTimer = () => {
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(logoutUser, TIMEOUT_MS);
    };

    useEffect(() => {
        // Only activate listener if user is logged in
        const token = localStorage.getItem('token');
        if (!token) return;

        // Events to track activity
        const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart'];

        // Initial start
        resetTimer();

        // Attach listeners
        events.forEach(event => {
            window.addEventListener(event, resetTimer);
        });

        // Cleanup
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
            events.forEach(event => {
                window.removeEventListener(event, resetTimer);
            });
        };
    }, [navigate]); // Re-run if navigation changes

    return null; // This component renders nothing visually
};

export default AutoLogoutHandler;
