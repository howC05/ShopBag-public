import React, { useEffect, useState, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Sidebar.css';
import addProductIcon from '../../assets/add-product.png';
import productListIcon from '../../assets/product-list.png';
import orderListIcon from '../../assets/order-list.png';
import dashboardIcon from '../../assets/dashboard.png';
import addMaterialIcon from '../../assets/add-material.png';
import reviewIcon from '../../assets/review-list.png';
import { getAuth, onAuthStateChanged } from 'firebase/auth';

const Sidebar = () => {
    const location = useLocation();
    const [lowStock, setLowStock] = useState({ products: 0, materials: 0 });
    const intervalRef = useRef(null);

    const fetchLowStock = async () => {
        try {
            const auth = getAuth();
            const user = auth.currentUser;
            if (!user) return;
            const idToken = await user.getIdToken();
            const res = await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/low-stock`, {
                headers: { 'Authorization': `Bearer ${idToken}` }
            });
            const data = await res.json();
            if (data.success) {
                setLowStock({
                    products: data.products.length,
                    materials: data.materials.length
                });
            }
        } catch {
            // Optionally handle error
        }
    };

    useEffect(() => {
        const auth = getAuth();
        
        // Listen for auth state changes
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                // User is signed in, fetch data
                fetchLowStock();
                
                // Set up polling every 30 seconds
                intervalRef.current = setInterval(fetchLowStock, 30000);
            } else {
                // User is signed out, clear interval
                if (intervalRef.current) {
                    clearInterval(intervalRef.current);
                    intervalRef.current = null;
                }
                setLowStock({ products: 0, materials: 0 });
            }
        });

        // Set up visibility change listener to refresh when user becomes active
        const handleVisibilityChange = () => {
            if (!document.hidden && auth.currentUser) {
                fetchLowStock();
            }
        };

        // Listen for custom refresh event from edit forms
        const handleRefreshLowStock = () => {
            if (auth.currentUser) {
                fetchLowStock();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('refreshLowStock', handleRefreshLowStock);

        // Cleanup function
        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('refreshLowStock', handleRefreshLowStock);
            unsubscribe();
        };
    }, []);

    return (
        <div className="sidebar">
            <Link to={"/"} style={{textDecoration:"none"}}>
                <div className={`sidebar-item ${location.pathname === '/' ? 'active' : ''}`}>
                    <img src={dashboardIcon} alt="Dashboard" className="sidebar-icon" />
                    <p>Dashboard</p>
                </div>
            </Link>            
            <Link to={"/add-product"} style={{textDecoration:"none"}}>
                <div className={`sidebar-item ${location.pathname === '/add-product' ? 'active' : ''}`}>
                    <img src={addProductIcon} alt="Add Product" className="sidebar-icon" />
                    <p>Add Product</p>
                </div>
            </Link>
            <Link to={"/product-list"} style={{textDecoration:"none"}}>
                <div className={`sidebar-item ${location.pathname === '/product-list' ? 'active' : ''}`}>
                    <img src={productListIcon} alt="Product List" className="sidebar-icon" />
                    <p>Product List {lowStock.products > 0 && <span className="sidebar-badge">{lowStock.products}</span>}</p>
                </div>
            </Link>
            <Link to={"/add-material"} style={{textDecoration:"none"}}>
                <div className={`sidebar-item ${location.pathname === '/add-material' ? 'active' : ''}`}>
                    <img src={addMaterialIcon} alt="Add Material" className="sidebar-icon" />
                    <p>Add Material</p>
                </div>
            </Link>
            <Link to={"/material-list"} style={{textDecoration:"none"}}>
                <div className={`sidebar-item ${location.pathname === '/material-list' ? 'active' : ''}`}>
                    <img src={productListIcon} alt="Material List" className="sidebar-icon" />
                    <p>Material List {lowStock.materials > 0 && <span className="sidebar-badge">{lowStock.materials}</span>}</p>
                </div>
            </Link>
            <Link to={"/order-list"} style={{textDecoration:"none"}}>
                <div className={`sidebar-item ${location.pathname === '/order-list' ? 'active' : ''}`}>
                    <img src={orderListIcon} alt="Order List" className="sidebar-icon" />
                    <p>Order List</p>
                </div>
            </Link>
            <Link to={"/review-list"} style={{textDecoration:"none"}}>
                <div className={`sidebar-item ${location.pathname === '/review-list' ? 'active' : ''}`}>
                    <img src={reviewIcon} alt="Review List" className="sidebar-icon" />
                    <p>Review List</p>
                </div>
            </Link>
        </div>
    );
};

export default Sidebar;