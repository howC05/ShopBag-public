import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { auth } from '../../firebase';

const ProtectedRoute = ({ component, ...rest }) => {
    const isAuthenticated = !!auth.currentUser;
    const location = useLocation();

    return isAuthenticated ? (
        React.createElement(component, rest)
    ) : (
        <Navigate to="/login" replace state={{ from: location }} />
    );
};

export default ProtectedRoute;
