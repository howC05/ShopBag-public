import React, { useEffect, useState } from 'react';
import './ProtectedRoute.css';
import { Navigate, useLocation } from 'react-router-dom';
import { auth } from '../../firebase'; // Import Firebase auth instance

const ProtectedRoute = ({ component: Component, ...rest }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(null); // Track authentication state
    const location = useLocation();

    useEffect(() => {
        // Listen for changes in the authentication state
        const unsubscribe = auth.onAuthStateChanged((user) => {
            setIsAuthenticated(!!user); // Set `isAuthenticated` to true if a user is logged in
        });

        // Cleanup the listener on component unmount
        return () => unsubscribe();
    }, []);

    // Show a loading state while checking authentication
    if (isAuthenticated === null) {
        return (
            <div className="spinner-container">
                <div className="spinner"></div>
            </div>
        );
    }

    return isAuthenticated ? (
        <Component {...rest} />
    ) : (
        <Navigate to="/sign-up" replace state={{ from: location }} />
    );
};

export default ProtectedRoute;
