import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './AuthPage.css';

const AuthPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();

    // check if user opened /signup
    const isSignupRoute = location.pathname === "/signup";

    const [isLogin, setIsLogin] = useState(!isSignupRoute);
    const [animating, setAnimating] = useState(false);
    const [direction, setDirection] = useState<"left" | "right">("left");
    const [mounted, setMounted] = useState(false);

    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        username: ''
    });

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


    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Add your authentication logic here
        console.log('Form submitted:', formData);
    };

    const toggleMode = () => {
        setAnimating(true);

        if (isLogin) {
            setDirection("left");   // login → signup
            setTimeout(() => navigate("/signup"), 250);
        } else {
            setDirection("right");  // signup → login
            setTimeout(() => navigate("/login"), 250);
        }

        setTimeout(() => setAnimating(false), 500);
        setFormData({
            email: '',
            password: '',
            confirmPassword: '',
            username: ''
        });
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
                    <div className="auth-header">
                        <h2 className="auth-title">
                            {isLogin ? 'Welcome Back' : 'Join the Arena'}
                        </h2>
                        <p className="auth-subtitle">
                            {isLogin
                                ? 'Enter your credentials to continue'
                                : 'Create an account to start roasting'}
                        </p>
                    </div>

                    <div className={`form-transition ${animating ? `slide-${direction}` : ""}`}>
                        <form onSubmit={handleSubmit} className="auth-form">

                            {!isLogin && (
                                <div className="form-group">
                                    <label htmlFor="username" className="form-label">
                                        Username
                                    </label>
                                    <input
                                        type="text"
                                        id="username"
                                        name="username"
                                        value={formData.username}
                                        onChange={handleInputChange}
                                        className="form-input"
                                        placeholder="Choose a username"
                                        required={!isLogin}
                                    />
                                </div>
                            )}

                            <div className="form-group">
                                <label htmlFor="email" className="form-label">
                                    Email
                                </label>
                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    className="form-input"
                                    placeholder="your@email.com"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="password" className="form-label">
                                    Password
                                </label>
                                <input
                                    type="password"
                                    id="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleInputChange}
                                    className="form-input"
                                    placeholder="Enter your password"
                                    required
                                />
                            </div>

                            {!isLogin && (
                                <div className="form-group">
                                    <label htmlFor="confirmPassword" className="form-label">
                                        Confirm Password
                                    </label>
                                    <input
                                        type="password"
                                        id="confirmPassword"
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={handleInputChange}
                                        className="form-input"
                                        placeholder="Confirm your password"
                                        required={!isLogin}
                                    />
                                </div>
                            )}

                            {isLogin && (
                                <div className="form-options">
                                    <label className="remember-label">
                                        <input
                                            type="checkbox"
                                            className="remember-checkbox"
                                        />
                                        Remember me
                                    </label>
                                    <a href="#" className="forgot-link">
                                        Forgot password?
                                    </a>
                                </div>
                            )}

                            <button type="submit" className="submit-btn">
                                <span>{isLogin ? 'Sign In' : 'Create Account'}</span>
                                <svg className="btn-arrow" width="20" height="20" viewBox="0 0 20 20" fill="none">
                                    <path d="M4 10H16M16 10L11 5M16 10L11 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </button>
                        </form>
                    </div>

                    {/* Divider */}
                    <div className="divider">
                        <div className="divider-line"></div>
                        <span className="divider-text">OR</span>
                        <div className="divider-line"></div>
                    </div>

                    {/* Social Login */}
                    <div className="social-buttons">
                        <button className="social-btn">
                            <svg className="social-icon" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                            </svg>
                            Continue with Google
                        </button>

                        <button className="social-btn">
                            <svg className="social-icon" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                            </svg>
                            Continue with GitHub
                        </button>
                    </div>

                    {/* Toggle between login and signup */}
                    <div className="toggle-section">
                        <p className="toggle-text">
                            {isLogin ? "Don't have an account? " : "Already have an account? "}
                            <button
                                type="button"
                                onClick={toggleMode}
                                className="toggle-btn"
                            >
                                {isLogin ? 'Sign Up' : 'Sign In'}
                            </button>
                        </p>
                    </div>

                    {/* Anonymous note */}
                    <div className="footer-note">
                        <p className="footer-text">
                            Anonymous. Live. No accounts required for spectating.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    </div>
    );
};

export default AuthPage;
