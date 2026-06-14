// OTP flow state for client-side verification steps: send with a 60s resend
// cooldown, verify, and reset. Note: this hook's verify is a demo/mock —
// transfer OTPs are validated for real by the backend.
import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import api from '../api/api';

const useOTP = () => {
    const [isOtpSent, setIsOtpSent] = useState(false);
    const [timeLeft, setTimeLeft] = useState(0);
    const [isVerifying, setIsVerifying] = useState(false);

    // Timer Logic
    useEffect(() => {
        if (timeLeft <= 0) return;

        const timer = setInterval(() => {
            setTimeLeft(prev => prev - 1);
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeft]);

    // Send Logic (Mock for now, or real API endpoint)
    const sendOTP = async (channel = 'email') => {
        try {
            // await api.post('/api/auth/send-otp', { channel });
            console.log(`Sending OTP via ${channel}...`);

            // Mock simulation
            setIsOtpSent(true);
            setTimeLeft(60); // 60 seconds cooldown
            toast.info(`Verification code sent to your ${channel}.`);
            return true;
        } catch (error) {
            console.error("Failed to send OTP", error);
            toast.error("Failed to send verification code.");
            return false;
        }
    };

    // Verify Logic
    const verifyOTP = async (code) => {
        if (!code || code.length !== 6) {
            toast.warning("Please enter a valid 6-digit code.");
            return false;
        }

        setIsVerifying(true);
        try {
            // await api.post('/api/auth/verify-otp', { code });

            // Mock Validation: Allow '123456' or any code for demo if needed
            // For proper security, this must verify against backend.
            await new Promise(r => setTimeout(r, 1000)); // Simulate delay

            // Assume success for demo flow if backend not fully ready
            // If backend rejects, throw error.
            if (code === '000000') throw new Error("Invalid code test");

            toast.success("Identity verified successfully.");
            setIsOtpSent(false); // Reset
            return true;
        } catch (error) {
            console.error("OTP Verification Failed", error);
            toast.error("Invalid verification code. Please try again.");
            return false;
        } finally {
            setIsVerifying(false);
        }
    };

    const resetOTP = () => {
        setIsOtpSent(false);
        setTimeLeft(0);
    };

    return {
        isOtpSent,
        timeLeft,
        isVerifying,
        sendOTP,
        verifyOTP,
        resetOTP
    };
};

export default useOTP;
