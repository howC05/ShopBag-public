import React, { useState, useEffect } from "react";
import {
    signInWithEmailAndPassword,
    sendEmailVerification,
    sendPasswordResetEmail,
} from "firebase/auth";
import { auth } from "../firebase";
import "./CSS/SignInSignUp.css";

const SignInSignUp = () => {
    const [state, setState] = useState("Sign Up");
    const [formData, setFormData] = useState({
        username: "",
        email: "",
        password: "",
    });
    const [isAgreed, setIsAgreed] = useState(false);
    const [isModalVisible, setIsModalVisible] = useState(false); // Modal visibility state
    const [isResetModalVisible, setIsResetModalVisible] = useState(false);
    const [resetEmail, setResetEmail] = useState("");
    const [resetError, setResetError] = useState("");
    const [resetSuccess, setResetSuccess] = useState(false);
    const [resendDisabled, setResendDisabled] = useState(false);
    const [resendCountdown, setResendCountdown] = useState(0);
    const [isLoading, setIsLoading] = useState(false); // Loading state

    const handleCheckboxChange = (e) => {
        setIsAgreed(e.target.checked);
    };

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const startResendTimer = () => {
        setResendDisabled(true);
        setResendCountdown(60);
        const timer = setInterval(() => {
            setResendCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    setResendDisabled(false);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const signUp = async (e) => {
        e.preventDefault();
        setIsLoading(true); // Start loading
        try {
            const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/sign-up`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: formData.email,
                    password: formData.password,
                    username: formData.username,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                const errorElement = document.getElementById("signup-error");
                if (errorElement) {
                    // Handle specific backend errors
                    if (data.errors.includes("The email address is already in use by another account.")) {
                        errorElement.textContent = "The email address is already in use by another account.";
                    } else if (data.errors.includes("improperly formatted")) {
                        errorElement.textContent = "Please enter a valid email address.";
                    } else if (data.errors.includes("6 characters")) {
                        errorElement.textContent = "Password should be at least 6 characters long.";
                    } else {
                        errorElement.textContent = data.errors || "An error occurred during sign-up. Please try again.";
                    }
                }
                return;
            }

            // Sign in temporarily to send verification email
            const userCredential = await signInWithEmailAndPassword(auth, formData.email, formData.password);
            await sendEmailVerification(userCredential.user);
            await auth.signOut();

            // Start resend timer after first email is sent
            startResendTimer();

            // Show success modal
            setIsModalVisible(true);
        } catch (error) {
            console.error("Error signing up:", error.message);
            const errorElement = document.getElementById("signup-error");
            if (errorElement) {
                // Handle Firebase specific errors
                if (error.message.includes("auth/email-already-in-use")) {
                    errorElement.textContent = "This email is already registered. Please sign in instead.";
                } else if (error.message.includes("auth/invalid-email")) {
                    errorElement.textContent = "Please enter a valid email address.";
                } else if (error.message.includes("auth/weak-password")) {
                    errorElement.textContent = "Password should be at least 6 characters long.";
                } else if (error.message.includes("auth/network-request-failed")) {
                    errorElement.textContent = "Network error. Please check your internet connection.";
                } else {
                    errorElement.textContent = "An unexpected error occurred. Please try again.";
                }
            }
        } finally {
            setIsLoading(false); // Stop loading
        }
    };

    const signIn = async (e) => {
        e.preventDefault();
        setIsLoading(true); // Start loading
        try {
            // Authenticate the user with Firebase
            const userCredential = await signInWithEmailAndPassword(auth, formData.email, formData.password);
            const user = userCredential.user;
            // Check if the email is verified
            if (!user.emailVerified) {
                // Send verification email again
                await sendEmailVerification(user);
                await auth.signOut(); // Sign out after sending verification
                
                const errorElement = document.getElementById("signin-error");
                if (errorElement) {
                    errorElement.textContent = "Email not verified. A new verification email has been sent. Please check your inbox and verify your email before signing in.";
                }
                return;
            }

            // Get the Firebase ID token dynamically
            const idToken = await user.getIdToken();

            // Save the user to MongoDB
            const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/save-user`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    uid: user.uid,
                    email: user.email,
                    username: formData.username,
                    idToken: idToken,
                }),
            });

            if (!response.ok) {
                const errorElement = document.getElementById("signin-error");
                if (errorElement) {
                    errorElement.textContent = "Error saving user data. Please try again.";
                }
                return;
            }

            // Redirect the user to the homepage or dashboard
            console.log("User signed in and saved to MongoDB.");
            window.location.replace("/");
        } catch (error) {
            console.error("Error signing in:", error.message);
            const errorElement = document.getElementById("signin-error");
            if (errorElement) {
                // Handle specific Firebase auth errors
                if (error.message.includes("auth/invalid-credential")) {
                    errorElement.textContent = "Invalid email or password. Please try again.";
                } else if (error.message.includes("auth/user-not-found")) {
                    errorElement.textContent = "No account found with this email. Please sign up first.";
                } else if (error.message.includes("auth/wrong-password")) {
                    errorElement.textContent = "Incorrect password. Please try again.";
                } else if (error.message.includes("auth/too-many-requests")) {
                    errorElement.textContent = "Too many failed attempts. Please try again later.";
                } else if (error.message.includes("auth/network-request-failed")) {
                    errorElement.textContent = "Network error. Please check your internet connection.";
                } else if (error.message.includes("auth/user-disabled")) {
                    errorElement.textContent = "This account has been disabled. Please contact support.";
                } else {
                    errorElement.textContent = "An unexpected error occurred. Please try again.";
                }
            }
        } finally {
            setIsLoading(false); // Stop loading
        }
    };

    // Add resend verification email function
    const resendVerificationEmail = async () => {
        try {
            const userCredential = await signInWithEmailAndPassword(auth, formData.email, formData.password);
            await sendEmailVerification(userCredential.user);
            await auth.signOut();
            
            // Start countdown (60 seconds)
            startResendTimer();

            alert("Verification email has been resent. Please check your inbox and spam folder.");
        } catch (error) {
            console.error("Error resending verification email:", error.message);
            if (error.message.includes("auth/too-many-requests")) {
                alert("Too many attempts. Please wait a while before trying again.");
            } else if (error.message.includes("auth/network-request-failed")) {
                alert("Network error. Please check your internet connection and try again.");
            } else {
                alert("Failed to resend verification email. Please try again.");
            }
        }
    };

    const handlePasswordReset = async (e) => {
        e.preventDefault();
        setResetError("");
        setResetSuccess(false);

        try {
            await sendPasswordResetEmail(auth, resetEmail);
            setResetSuccess(true);
            setResetError("");
        } catch (error) {
            console.error("Error sending password reset email:", error);
            if (error.message.includes("auth/user-not-found")) {
                setResetError("No account found with this email address.");
            } else if (error.message.includes("auth/invalid-email")) {
                setResetError("Please enter a valid email address.");
            } else if (error.message.includes("auth/too-many-requests")) {
                setResetError("Too many attempts. Please try again later.");
            } else if (error.message.includes("auth/network-request-failed")) {
                setResetError("Network error. Please check your internet connection.");
            } else {
                setResetError("An error occurred. Please try again.");
            }
        }
    };

    useEffect(() => {
        // Clear error messages when switching between forms
        const signupErrorElement = document.getElementById("signup-error");
        const signinErrorElement = document.getElementById("signin-error");
        if (signupErrorElement) {
            signupErrorElement.textContent = "";
        }
        if (signinErrorElement) {
            signinErrorElement.textContent = "";
        }
    }, [state]);

    return (
        <div className="signin-signup">
            <div className="form-container">
                    <form
                        className="form"
                        onSubmit={(e) =>
                            state === "Sign Up" ? signUp(e) : signIn(e)
                        }
                    >
                        <h2>{state}</h2>
                        {state === "Sign Up" && (
                            <>
                                <input
                                    name="username"
                                    value={formData.username}
                                    onChange={handleChange}
                                    type="text"
                                    placeholder="Username"
                                    required
                                />
                            </>
                        )}
                        <input
                            name="email"
                            value={formData.email}
                            onChange={(e) => {
                                handleChange(e);
                                const signupErrorElement =
                                    document.getElementById("signup-error");
                                const signinErrorElement =
                                    document.getElementById("signin-error");
                                if (signupErrorElement) {
                                    signupErrorElement.textContent = "";
                                }
                                if (signinErrorElement) {
                                    signinErrorElement.textContent = "";
                                }
                            }}
                            type="email"
                            placeholder="Email"
                            required
                        />
                        <div
                            id="signup-error"
                            className="error-message"
                        ></div>
                        <div
                            id="signin-error"
                            className="error-message"
                        ></div>
                        <input
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            type="password"
                            placeholder="Password"
                            required
                        />
                        <button type="submit" disabled={isLoading}>
                            {isLoading ? "Loading..." : state}
                        </button>

                        {state === "Sign In" && (
                            <p className="forgot-password">
                                <span onClick={() => setIsResetModalVisible(true)}>
                                    Forgot Password?
                                </span>
                            </p>
                        )}

                        <div className="toggleForm">
                            {state === "Sign Up" ? (
                                <p>
                                    Already have an account?{" "}
                                    <span onClick={() => setState("Sign In")}>
                                        Sign In
                                    </span>
                                </p>
                            ) : (
                                <p>
                                    Don't have an account?{" "}
                                    <span onClick={() => setState("Sign Up")}>
                                        Sign Up
                                    </span>
                                </p>
                            )}
                        </div>

                        {state === "Sign Up" && (
                            <div className="tnc">
                                <input
                                    checked={isAgreed}
                                    onChange={handleCheckboxChange}
                                    type="checkbox"
                                    required
                                />
                                By signing up, I agree to the{" "}
                                <a href="https://www.google.com">
                                    Terms of Use and Conditions
                                </a>
                            </div>
                        )}
                    </form>
            </div>

            {/* Verification Modal */}
            {isModalVisible && (
                <div className="modal">
                    <div className="modal-content">
                        <h3>Sign Up Successful!</h3>
                        <p>Please check your email to verify your account.</p>
                        <button
                            onClick={resendVerificationEmail}
                            disabled={resendDisabled}
                            className="resend-verification-btn"
                        >
                            {resendDisabled 
                                ? `Resend in ${resendCountdown}s` 
                                : 'Resend Verification Email'}
                        </button>
                        <button
                            onClick={() => {
                                setIsModalVisible(false);
                                setState("Sign In");
                            }}
                            className="modal-close-button"
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

            {/* Password Reset Modal */}
            {isResetModalVisible && (
                <div className="modal">
                    <div className="modal-content">
                        <h3>Reset Password</h3>
                        {!resetSuccess ? (
                            <>
                                <p>Enter your email address to receive a password reset link.</p>
                                <form onSubmit={handlePasswordReset}>
                                    <input
                                        type="email"
                                        value={resetEmail}
                                        onChange={(e) => setResetEmail(e.target.value)}
                                        placeholder="Enter your email"
                                        required
                                    />
                                    {resetError && (
                                        <p className="error-message">
                                            {resetError}
                                        </p>
                                    )}
                                    <button type="submit">Send Reset Link</button>
                                </form>
                            </>
                        ) : (
                            <>
                                <p className="success-message">
                                    Password reset link has been sent to your email.
                                </p>
                                <p className="success-submessage">
                                    Please check your inbox and spam folder.
                                </p>
                            </>
                        )}
                        <button
                            onClick={() => {
                                setIsResetModalVisible(false);
                                setResetEmail("");
                                setResetError("");
                                setResetSuccess(false);
                            }}
                            className="modal-close-button"
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

            {/* Loading Modal */}
            {isLoading && (
                <div className="modal loading-modal">
                    <div className="modal-content">
                        <div className="loading-spinner"></div>
                        <p>Please wait...</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SignInSignUp;