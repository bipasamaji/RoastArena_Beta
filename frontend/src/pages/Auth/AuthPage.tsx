import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './AuthPage.css';

const AuthPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();

    // check if user opened /signup
    const isSignupRoute = location.pathname === "/signup";

    const [isLogin, setIsLogin] = useState(!isSignupRoute);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        setIsLogin(!isSignupRoute);
    }, [isSignupRoute]);

    useEffect(() => {
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = "auto";
        };
    }, []);

    const handlePhoneAuth = () => {
        console.log('Phone auth initiated');
        // Add your phone authentication logic here
    };

    const handleGoogleAuth = () => {
        console.log('Google auth initiated');
        // Add your Google authentication logic here
    };

    const toggleMode = () => {
        if (isLogin) {
            navigate("/signup");
        } else {
            navigate("/login");
        }
    };

    return (
        <div className="auth-overlay">
            {/* Blurred Background */}
            <div className="auth-blur-layer" />

            <div className="auth-container">
                <div className={`auth-wrapper ${mounted ? 'mounted' : ''}`}>
                    {/* Logo/Brand */}
                    <div className="brand-section">
                        <h1 className="brand-title">
                            <span className="brand-text-white">ROAST </span>
                            <span className="brand-text-coral">ARENA</span>
                        </h1>
                        <p className="brand-subtitle">
                            Words only. No consequences.
                        </p>
                    </div>

                    {/* Auth Card */}
                    <div className="auth-card">
                        {/* <div className="auth-header">
                            <h2 className="auth-title">
                                {isLogin ? 'ROAST ARENA ON BROWSER' : 'SIGN UP TO ROAST ARENA'}
                            </h2>
                            {isLogin && (
                                <p className="auth-subtitle">
                                    OUR BEST EXPERIENCE IS ON MOBILE
                                </p>
                            )}
                        </div> */}

                        <div className="auth-buttons">
                            {/* Phone Number Button */}
                            <button type="button" className="phone-btn" onClick={handlePhoneAuth}>
                                <svg className="phone-icon" width="24" height="24" viewBox="0 0 24 24" fill="none">
                                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                                </svg>
                                <span className="phone-text">CONTINUE WITH <span className="phone-highlight">PHONE NUMBER</span></span>
                                <svg className="btn-arrow" width="20" height="20" viewBox="0 0 20 20" fill="none">
                                    <path d="M4 10H16M16 10L11 5M16 10L11 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </button>

                            {/* Google Button */}
                            <button type="button" className="google-btn" onClick={handleGoogleAuth}>
                                <svg className="google-icon" viewBox="0 0 24 24" width="24" height="24">
                                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                                </svg>
                                <span className="google-text">CONTINUE WITH GOOGLE</span>
                                <svg className="btn-arrow" width="20" height="20" viewBox="0 0 20 20" fill="none">
                                    <path d="M4 10H16M16 10L11 5M16 10L11 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </button>
                        </div>

                        {/* Toggle between login and signup */}
                        {!isLogin && (
                            <div className="toggle-section">
                                <p className="toggle-text">
                                    Already have an account?{' '}
                                    <button
                                        type="button"
                                        onClick={toggleMode}
                                        className="toggle-btn"
                                    >
                                        Sign In
                                    </button>
                                </p>
                            </div>
                        )}

                        {isLogin && (
                            <div className="toggle-section">
                                <button
                                    type="button"
                                    onClick={toggleMode}
                                    className="secondary-btn"
                                >
                                    I ALREADY HAVE AN ACCOUNT
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AuthPage;