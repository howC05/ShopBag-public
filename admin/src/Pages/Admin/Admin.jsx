import React, { useEffect, useState } from 'react';
import "./Admin.css";
import Sidebar from '../../Components/Sidebar/Sidebar';
import Navbar from '../../Components/Navbar/Navbar';
import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from '../../Components/Dashboard/Dashboard';
import AddProduct from '../../Components/AddProduct/AddProduct';
import ProductList from '../../Components/ProductList/ProductList';
import OrderList from '../../Components/OrderList/OrderList';
import OrderDetails from '../../Components/OrderDetails/OrderDetails';
import AddMaterial from '../../Components/AddMaterial/AddMaterial';
import MaterialList from '../../Components/MaterialList/MaterialList';
import EditMaterial from '../../Components/EditMaterial/EditMaterial';
import EditProduct from '../../Components/EditProduct/EditProduct';
import ReviewList from '../../Components/ReviewList/ReviewList';
import { getAuth, onAuthStateChanged } from 'firebase/auth';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    useEffect(() => {
        const auth = getAuth();
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            setIsAuthenticated(!!user);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    if (loading) return null; // or a loading spinner
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }
    return children;
};

const Admin = () => {
    return (
        <div className='admin-container'>
            <Navbar />
            <div className='admin-content'>
                <Sidebar />
                <div className='admin-main'>
                    <Routes>
                        <Route path="/" element={
                            <ProtectedRoute>
                                <Dashboard />
                            </ProtectedRoute>
                        } />
                        <Route path="/add-product" element={
                            <ProtectedRoute>
                                <AddProduct />
                            </ProtectedRoute>
                        } />
                        <Route path="/product-list" element={
                            <ProtectedRoute>
                                <ProductList />
                            </ProtectedRoute>
                        } />
                        <Route path="/edit-product" element={
                            <ProtectedRoute>
                                <EditProduct />
                            </ProtectedRoute>
                        } />
                        <Route path="/add-material" element={
                            <ProtectedRoute>
                                <AddMaterial />
                            </ProtectedRoute>
                        } />
                        <Route path="/material-list" element={
                            <ProtectedRoute>
                                <MaterialList />
                            </ProtectedRoute>
                        } />
                        <Route path="/edit-material" element={
                            <ProtectedRoute>
                                <EditMaterial />
                            </ProtectedRoute>
                        } />
                        <Route path="/order-list" element={
                            <ProtectedRoute>
                                <OrderList />
                            </ProtectedRoute>
                        } />
                        <Route path="/order-details/:orderId" element={
                            <ProtectedRoute>
                                <OrderDetails />
                            </ProtectedRoute>
                        } />
                        <Route path="/review-list" element={
                            <ProtectedRoute>
                                <ReviewList />
                            </ProtectedRoute>
                        } />
                    </Routes>
                </div>
            </div>
        </div>
    );
};

export default Admin;