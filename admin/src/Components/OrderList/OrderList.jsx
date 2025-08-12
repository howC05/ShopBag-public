import React from 'react';
import { useState, useEffect } from 'react';
import { auth } from '../../firebase';
import { useNavigate } from 'react-router-dom';
import './OrderList.css';

const OrderList = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedOrderId, setSelectedOrderId] = useState(null);
    const [statusFilter, setStatusFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState('');
    const navigate = useNavigate();
    const [allOrders, setAllOrders] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const fetchOrders = async () => {
        setIsLoading(true);
        const idToken = await auth.currentUser.getIdToken();
        await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/all-orders`, {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${idToken}`,
            },
        })
            .then((res) => res.json())
            .then((data) => {
                // Sort orders by latest date first
                const sortedOrders = data.orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                setAllOrders(sortedOrders);
            })
            .catch((error) => {
                console.error("Error fetching orders:", error);
            })
            .finally(() => {
                setIsLoading(false);
            });
    }

    useEffect(() => {
        fetchOrders();
    }, []);

    const deleteOrder = async (orderId) => {
        const idToken = await auth.currentUser.getIdToken();
        await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/delete-order/`, {
            method: 'DELETE',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${idToken}`,
            },
            body: JSON.stringify({ orderId }),
        }).then((res) => res.json()).then((data) => {
            const message = data.success ? "Order deleted successfully" : "Error deleting order";
            console.log(message);
            fetchOrders(); // Refresh the order list after deletion
        });
    }

    const handleConfirmDelete = async () => {
        if (selectedOrderId !== null) {
            await deleteOrder(selectedOrderId);
            setSelectedOrderId(null);
            setIsModalOpen(false);
        }
    };
    
    const handleCancelDelete = () => {
        setSelectedOrderId(null);
        setIsModalOpen(false);
    };

    const handleViewOrder = (orderId) => {
        navigate(`/order-details/${orderId}`);
    };

    const handleStatusFilterChange = (e) => {
        setStatusFilter(e.target.value);
    };

    const handleDateFilterChange = (e) => {
        setDateFilter(e.target.value);
    };

    const handleSearchChange = (e) => {
        setSearchQuery(e.target.value);
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const filteredOrders = allOrders.filter(order => {
        const matchesStatus = (statusFilter === 'all' || order.status === statusFilter);
        const matchesSearch = order.orderId.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesDate = !dateFilter || (new Date(order.createdAt).toISOString().slice(0, 10) === dateFilter);
        return matchesStatus && matchesSearch && matchesDate;
    });

    return (
        <div className="order-list-container">
            {isLoading ? (
                <div className="spinner-container">
                    <div className="spinner"></div>
                </div>
            ) : (
                <>
                    <div className="filters-and-search">
                        <div className="filter-container">
                            <label htmlFor="statusFilter">Filter by Status:</label>
                            <select 
                                id="statusFilter" 
                                value={statusFilter} 
                                onChange={handleStatusFilterChange}
                                className="status-filter"
                            >
                                <option value="all">All Orders</option>
                                <option value="placed">Placed</option>
                                <option value="in progress">In progress</option>
                                <option value="completed">Completed</option>
                                <option value="shipped">Shipped</option>
                                <option value="on-delivery">On-delivery</option>
                                <option value="delivered">Delivered</option>
                                <option value="received">Received</option>
                                <option value="cancelled">Cancelled</option>
                                <option value="refunded">Refunded</option>
                            </select>
                            <label htmlFor="dateFilter">Filter by Date:</label>
                            <input
                                type="date"
                                id="dateFilter"
                                value={dateFilter}
                                onChange={handleDateFilterChange}
                                className="date-filter"
                            />
                        </div>
                        <div className="search-order-container">
                            <label htmlFor="orderSearch">Search by Order ID:</label>
                            <input 
                                type="text" 
                                id="orderSearch" 
                                placeholder="Enter Order ID..." 
                                value={searchQuery} 
                                onChange={handleSearchChange}
                                className="order-search-input"
                            />
                        </div>
                    </div>
                    {filteredOrders.length === 0 ? (
                        <p>No orders found.</p>
                    ) : (
                        <table className="order-table">
                            <thead>
                                <tr>
                                    <th>Order ID</th>
                                    <th>Date</th>
                                    <th>User Email</th>
                                    <th>Total Amount (RM)</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredOrders.map((order) => (
                                    <tr key={order.orderId}>
                                        <td className="order-id">{order.orderId}</td>
                                        <td className="order-date">{formatDate(order.createdAt)}</td>
                                        <td className="user-email">{order.userEmail}</td>
                                        <td className="total-amount">{order.totalAmount}</td>
                                        <td className="status-cell">{order.status.charAt(0).toUpperCase() + order.status.slice(1)}</td>
                                        <td className="actions-cell">
                                            <button className="view-btn" onClick={() => handleViewOrder(order.orderId)}>View</button>
                                            <button className="delete-btn" onClick={() => { setSelectedOrderId(order.orderId); setIsModalOpen(true); }}>Delete</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </>
            )}
            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h2>Delete Order</h2>
                        <p>Are you sure you want to delete this order ({selectedOrderId})?</p>
                        <button className="confirm-btn" onClick={handleConfirmDelete}>Yes</button>
                        <button className="cancel-btn" onClick={handleCancelDelete}>No</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrderList;