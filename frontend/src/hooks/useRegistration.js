// Registration form logic: Zod validation (incl. Israeli ID checksum and the
// backend-matching password rule), field state, and submission via AuthContext.
import { useState, useCallback } from 'react';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

// Israeli ID Validator (Luhn Algorithm)
const isValidIsraeliID = (id) => {
    id = String(id).trim();
    if (id.length > 9 || isNaN(id)) return false;
    id = id.padStart(9, '0');
    let sum = 0;
    for (let i = 0; i < 9; i++) {
        let num = Number(id.charAt(i));
        let step = num * ((i % 2) + 1);
        if (step > 9) step -= 9;
        sum += step;
    }
    return sum % 10 === 0;
};

// Zod Schema Definition
// Zod Schema Definition
const registrationSchema = z.object({
    fullName: z.string().min(2, "Full Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    // Must stay in sync with the backend rule in RegisterRequest.java:
    // ^(?=.*[A-Z])(?=.*[!@#$&*])(?=.*[0-9]).{8,}$
    password: z.string()
        .min(8, "Password must be at least 8 characters")
        .regex(/[A-Z]/, "Password must contain an uppercase letter")
        .regex(/\d/, "Password must contain a number")
        .regex(/[!@#$&*]/, "Password must contain a special character (!@#$&*)"),
    phoneNumber: z.string().min(9, "Phone number is too short"),
    address: z.string().min(5, "Address is too short"),
    identityType: z.enum(['id', 'passport']),
    identityNumber: z.string()
}).superRefine((data, ctx) => {
    if (data.identityType === 'id') {
        if (!isValidIsraeliID(data.identityNumber)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Invalid Israeli ID Number (9 digits required)",
                path: ['identityNumber'],
            });
        }
    } else {
        if (data.identityNumber.length < 6 || data.identityNumber.length > 9 || !/^[A-Za-z0-9]+$/.test(data.identityNumber)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Passport must be 6-9 alphanumeric characters",
                path: ['identityNumber'],
            });
        }
    }
});


const useRegistration = () => {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        password: '',
        phoneNumber: '',
        address: '',
        identityType: 'id',
        identityNumber: ''
    });

    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = useCallback((e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        // Clear error for this field
        if (errors[name]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    }, [errors]);

    const handleSelectChange = (name, value) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const validate = () => {
        try {
            registrationSchema.parse(formData);
            setErrors({});
            return true;
        } catch (err) {
            if (err instanceof z.ZodError) {
                const fieldErrors = {};
                err.errors.forEach(error => {
                    // path[0] is the field name
                    fieldErrors[error.path[0]] = error.message;
                });
                setErrors(fieldErrors);
                return false;
            }
            return false;
        }
    };

    const submitRegistration = async () => {
        if (!validate()) {
            toast.error("Please fix the errors in the form.");
            return;
        }

        setIsSubmitting(true);
        try {
            // Note: The backend register method might need to support identityType/Number 
            // if we are actually saving them. Assuming the existing AuthContext passes all args 
            // or we add them. 
            // For now, extending the register call to include extra fields if supported, 
            // or just the standard ones.
            await register(
                formData.fullName,
                formData.email,
                formData.password,
                formData.phoneNumber,
                formData.address,
                // Passing extra fields potentially ignored by current implementation but useful for future
                formData.identityNumber
            );
            toast.success("Registration successful! Welcome aboard.");
            navigate('/dashboard');
        } catch (err) {
            console.error(err);
            const data = err.response?.data;
            if (err.response?.status === 400 && data && typeof data === 'object') {
                // Backend validation returns a {field: message} map - show it on the form
                setErrors(prev => ({ ...prev, ...data }));
                toast.error(Object.values(data)[0] || "Please fix the errors in the form.");
            } else {
                toast.error(data?.message || "Registration failed.");
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return {
        formData,
        errors,
        isSubmitting,
        handleChange,
        handleSelectChange,
        submitRegistration
    };
};

export default useRegistration;
