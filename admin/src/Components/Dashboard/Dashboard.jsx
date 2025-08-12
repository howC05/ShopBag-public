import React, { useEffect, useState } from 'react';
import { getAuth } from 'firebase/auth';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './Dashboard.css';

const Dashboard = () => {
    const [summary, setSummary] = useState({
        totalProducts: 0,
        totalOrders: 0,
        totalCustomers: 0,
        totalRevenue: 0,
    });
    const [recentOrders, setRecentOrders] = useState([]);
    const [salesData, setSalesData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [lowStock, setLowStock] = useState({ products: [], materials: [] });

    const fetchDashboardData = async () => {
        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) {
            setError('User not authenticated');
            setLoading(false);
            return;
        }
        const idToken = await user.getIdToken();

        try {
            // Fetch summary data
            const summaryRes = await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/dashboard-summary`, {
                headers: { 'Authorization': `Bearer ${idToken}` }
            });
            const summaryData = await summaryRes.json();
            if (summaryData.success) {
                setSummary(summaryData.data);
            } else {
                throw new Error(summaryData.error || 'Failed to fetch summary data');
            }

            // Fetch low stock data
            const lowStockRes = await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/low-stock`, {
                headers: { 'Authorization': `Bearer ${idToken}` }
            });
            const lowStockData = await lowStockRes.json();
            if (lowStockData.success) {
                setLowStock({
                    products: lowStockData.products,
                    materials: lowStockData.materials
                });
            } else {
                throw new Error(lowStockData.error || 'Failed to fetch low stock data');
            }

            // Fetch recent orders
            const ordersRes = await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/recent-orders`, {
                headers: { 'Authorization': `Bearer ${idToken}` }
            });
            const ordersData = await ordersRes.json();
            if (ordersData.success) {
                setRecentOrders(ordersData.orders);
            } else {
                throw new Error(ordersData.error || 'Failed to fetch recent orders');
            }

            // Fetch sales data (for chart)
            const salesRes = await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/sales-data`, {
                headers: { 'Authorization': `Bearer ${idToken}` }
            });
            const salesDataRes = await salesRes.json();
            if (salesDataRes.success) {
                // Format sales data for Recharts if needed (e.g., parse date)
                const formattedSalesData = salesDataRes.data.map(item => ({
                    date: item._id, // Assuming _id is the date string from backend
                    Sales: item.totalSales,
                }));
                setSalesData(formattedSalesData);
            } else {
                throw new Error(salesDataRes.error || 'Failed to fetch sales data');
            }

        } catch (err) {
            console.error("Dashboard data fetch error:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    if (loading) {
        return (
            <div className="dashboard-container">
                <div className="spinner-container">
                    <p>Loading dashboard data...</p>
                    <div className="spinner"></div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="dashboard-container">
                <p className="error-message">Error: {error}</p>
            </div>
        );
    }

    return (
        <div className="dashboard-container">
            {/* Low Stock Section */}
            <div className="dashboard-section low-stock-section">
                <h2>Low Stock Alerts</h2>
                <div className="low-stock-lists">
                    <div className="low-stock-list">
                        <h4>Products</h4>
                        {lowStock.products.length === 0 ? (
                            <p>All products sufficiently stocked.</p>
                        ) : (
                            <ul>
                                {lowStock.products.map(product => (
                                    <li key={product.id}>
                                        {product.name} (Stock: {product.quantity})
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <div className="low-stock-list">
                        <h4>Materials</h4>
                        {lowStock.materials.length === 0 ? (
                            <p>All materials sufficiently stocked.</p>
                        ) : (
                            <ul>
                                {lowStock.materials.map(material => (
                                    <li key={material.id}>
                                        {material.name} (Stock: {material.quantity})
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
            <div className="summary-cards">
                <div className="card">
                    <h3>Total Products</h3>
                    <p>{summary.totalProducts}</p>
                </div>
                <div className="card">
                    <h3>Total Orders</h3>
                    <p>{summary.totalOrders}</p>
                </div>
                <div className="card">
                    <h3>Total Customers</h3>
                    <p>{summary.totalCustomers}</p>
                </div>
                <div className="card revenue-card">
                    <h3>Total Revenue</h3>
                    <p>RM {summary.totalRevenue.toFixed(2)}</p>
                </div>
            </div>

            <div className="dashboard-section">
                <h2>Recent Orders</h2>
                {recentOrders.length === 0 ? (
                    <p>No recent orders found.</p>
                ) : (
                    <table className="recent-orders-table">
                        <thead>
                            <tr>
                                <th>Order ID</th>
                                <th>Customer Email</th>
                                <th>Amount (RM)</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {recentOrders.map(order => (
                                <tr key={order.orderId}>
                                    <td>{order.orderId}</td>
                                    <td>{order.userEmail}</td>
                                    <td>{order.totalAmount.toFixed(2)}</td>
                                    <td>{order.status}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <div className="dashboard-section">
                <h2>Sales Overview</h2>
                {salesData.length === 0 ? (
                    <p>No sales data available.</p>
                ) : (
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart
                            data={salesData}
                            margin={{
                                top: 5, right: 30, left: 20, bottom: 5,
                            }}
                        >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="date" />
                            <YAxis label={{ value: 'Revenue (RM)', angle: -90, position: 'insideLeft' }} />
                            <Tooltip formatter={(value) => `RM ${value.toFixed(2)}`} />
                            <Legend />
                            <Line type="monotone" dataKey="Sales" stroke="#8884d8" activeDot={{ r: 8 }} />
                        </LineChart>
                    </ResponsiveContainer>
                )}
            </div>
        </div>
    );
};

export default Dashboard;