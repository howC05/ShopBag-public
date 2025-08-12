import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { auth } from '../../firebase';
import { toast } from 'react-toastify';
import './OrderDetails.css';

const OrderDetails = () => {
    const { orderId } = useParams();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [rating, setRating] = useState(0);
    const [review, setReview] = useState('');
    const [itemReviews, setItemReviews] = useState({});
    const [submittingReview, setSubmittingReview] = useState(false);
    const [reviewedItems, setReviewedItems] = useState(new Set());
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [receivedItems, setReceivedItems] = useState(new Set());
    const [cancelling, setCancelling] = useState(false);

    useEffect(() => {
        const fetchOrderDetails = async () => {
            try {
                const idToken = await auth.currentUser.getIdToken();
                const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/order-details/${orderId}`, {
                    headers: {
                        'Authorization': `Bearer ${idToken}`
                    }
                });

                if (!response.ok) {
                    throw new Error('Failed to fetch order details');
                }

                const data = await response.json();
                if (data.success) {
                    setOrder(data.order);
                    // If order status is received, set all items as received
                    if (data.order.status === 'received') {
                        setReceivedItems(new Set(data.order.items.map((_, index) => index)));
                    }
                    // Fetch existing reviews for this order
                    await fetchOrderReviews(data.order.orderId);
                } else {
                    throw new Error(data.error || 'Failed to fetch order details');
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchOrderDetails();
    }, [orderId]);

    const fetchOrderReviews = async (orderId) => {
        try {
            const idToken = await auth.currentUser.getIdToken();
            
            // Fetch reviews for this specific order
            const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/order-reviews/${orderId}`, {
                headers: {
                    'Authorization': `Bearer ${idToken}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    // Create a Set of item indices that have been reviewed in this order
                    const reviewedIndices = new Set(data.reviews.map(review => review.itemIndex));
                    setReviewedItems(reviewedIndices);
                }
            }
        } catch (error) {
            console.error('Error fetching order reviews:', error);
        }
    };

    const handleRatingChange = (itemIndex, value) => {
        setItemReviews(prev => ({
            ...prev,
            [itemIndex]: {
                ...prev[itemIndex],
                rating: value
            }
        }));
    };

    const handleReviewChange = (itemIndex, value) => {
        setItemReviews(prev => ({
            ...prev,
            [itemIndex]: {
                ...prev[itemIndex],
                review: value
            }
        }));
    };

    const handleReviewSubmit = async (e, itemIndex, item) => {
        e.preventDefault();
        const { rating = 0, review = '' } = itemReviews[itemIndex] || {};

        // Check if item has already been reviewed in this order
        if (reviewedItems.has(itemIndex)) {
            toast.error('You have already reviewed this item for this order');
            return;
        }

        // Validate review
        if (rating === 0) {
            toast.error('Please select a rating');
            return;
        }
        if (!review.trim()) {
            toast.error('Please write a review');
            return;
        }

        // Validate user data
        if (!auth.currentUser) {
            toast.error('You must be logged in to submit a review');
            return;
        }

        // Validate item ID
        if (!item || !item.id) {
            toast.error('Invalid product information');
            return;
        }

        setSubmittingReview(true);
        try {
            const idToken = await auth.currentUser.getIdToken();
            const reviewData = {
                productId: item.id,
                productName: item.name,
                userId: auth.currentUser.uid,
                userName: auth.currentUser.displayName || order.username,
                rating: parseInt(rating),
                comment: review.trim(),
                orderId: order.orderId,
                itemIndex: itemIndex
            };

            console.log('Sending review data:', reviewData);

            const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/product-reviews`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`
                },
                body: JSON.stringify(reviewData)
            });

            const data = await response.json();
            console.log('Response from server:', data);

            if (data.success) {
                toast.success('Review submitted successfully!');
                // Add the item to reviewed items for this order
                setReviewedItems(prev => new Set([...prev, itemIndex]));
                // Clear the review form for this item
                setItemReviews(prev => {
                    const newReviews = { ...prev };
                    delete newReviews[itemIndex];
                    return newReviews;
                });
            } else {
                throw new Error(data.error || 'Failed to submit review');
            }
        } catch (error) {
            console.error('Error submitting review:', error);
            toast.error(error.message || 'Failed to submit review. Please try again.');
        } finally {
            setSubmittingReview(false);
        }
    };

    const handleOrderReceived = async () => {
        if (!auth.currentUser) {
            toast.error('You must be logged in to update order status');
            return;
        }

        setUpdatingStatus(true);
        try {
            const idToken = await auth.currentUser.getIdToken();
            const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/received-order/${orderId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`
                }
            });

            const data = await response.json();
            if (data.success) {
                setOrder(prev => ({
                    ...prev,
                    status: 'received',
                    receivedAt: data.order?.receivedAt || new Date().toISOString()
                }));
                // Add all items to receivedItems when order is marked as received
                setReceivedItems(new Set(order.items.map((_, index) => index)));
                toast.success('Order marked as received successfully!');
            } else {
                throw new Error(data.error || 'Failed to update order status');
            }
        } catch (error) {
            console.error('Error updating order status:', error);
            toast.error(error.message || 'Failed to update order status');
        } finally {
            setUpdatingStatus(false);
        }
    };

    const handleCancelOrder = async () => {
        if (!auth.currentUser) {
            toast.error('You must be logged in to cancel the order');
            return;
        }
        setCancelling(true);
        try {
            const idToken = await auth.currentUser.getIdToken();
            const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/cancel-order/${orderId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${idToken}`,
                    'Content-Type': 'application/json'
                }
            });
            const data = await response.json();
            if (data.success) {
                setOrder(prev => ({ ...prev, status: 'cancelled' }));
                toast.success('Order cancelled successfully!');
            } else {
                throw new Error(data.error || 'Failed to cancel order');
            }
        } catch (error) {
            toast.error(error.message || 'Failed to cancel order');
        } finally {
            setCancelling(false);
        }
    };

    if (loading) {
        return (
            <div className="order-details-spinner-container">
                <div className="order-details-spinner"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="order-details-container">
                <div className="error">Error: {error}</div>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="order-details-container">
                <div className="error">Order not found</div>
            </div>
        );
    }

    return (
        <div className="order-details-container">
            <div className="order-header">
                <h1>Order Details</h1>
                <div className="order-status">
                    <span className={`status-badge ${order.status}`}>
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </span>
                </div>
            </div>

            <div className="order-info">
                <div className="info-section">
                    <h2>Order Information</h2>
                    <p><strong>Order ID:</strong> {order.orderId}</p>
                    <p><strong>Order Date:</strong> {new Date(order.createdAt).toLocaleDateString() + " " + new Date(order.createdAt).toLocaleTimeString()}</p>
                    {order.receivedAt && (
                        <p><strong>Received on:</strong> {new Date(order.receivedAt).toLocaleDateString() + " " + new Date(order.receivedAt).toLocaleTimeString()}</p>
                    )}
                    <p><strong>Total Amount:</strong> RM {order.totalAmount.toFixed(2)}</p>
                    <p><strong>Payment ID:</strong> {order.paymentIntentId}</p>
                    {order.status === 'delivered' && (
                        <button 
                            className="order-received-btn"
                            onClick={handleOrderReceived}
                            disabled={updatingStatus}
                        >
                            {updatingStatus ? 'Updating...' : 'Order Received'}
                        </button>
                    )}
                </div>

                <div className="info-section">
                    <h2>Customer Information</h2>
                    <p><strong>Email:</strong> {order.userEmail}</p>
                    <p><strong>Username:</strong> {order.username}</p>
                    <p><strong>Phone:</strong> {order.phone}</p>
                    <p><strong>Address:</strong> {order.address}</p>
                </div>
            </div>

            <div className="order-items-section">
                <h2>Order Items</h2>
                <div className="order-items-list">
                    {order.items.map((item, index) => (
                        <div key={index} className="order-item-card">
                            <div className="order-item-main">
                                <div className={`product-status ${item.status}`}>
                                    {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                                </div>
                                <div className="order-item-image">
                                    <img src={item.image} alt={item.name} />
                                </div>
                                <div className="order-item-details">
                                    <h3>{item.name}</h3>
                                    <p><strong>Quantity:</strong> {item.quantity}</p>
                                    <p><strong>Price:</strong> RM {item.price.toFixed(2)}</p>
                                    {item.selectedMaterials && item.selectedMaterials.length > 0 && (
                                        <div className="customizations">
                                            <h4>Customizations:</h4>
                                            <ul>
                                                {item.selectedMaterials.map((mat, idx) => (
                                                    <li key={idx}>
                                                        {mat.name} - RM {mat.price.toFixed(2)}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="review-section">
                                <h4>Rate & Review</h4>
                                {reviewedItems.has(index) ? (
                                    <div className="review-submitted">
                                        <p>You have already reviewed this item for this order</p>
                                    </div>
                                ) : receivedItems.has(index) ? (
                                    <form onSubmit={e => handleReviewSubmit(e, index, item)} className="review-form">
                                        <div className="rating-input">
                                            <label>Rating:</label>
                                            <div className="star-rating">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <span
                                                        key={star}
                                                        className={`star ${(itemReviews[index]?.rating || 0) >= star ? 'filled' : ''}`}
                                                        onClick={() => handleRatingChange(index, star)}
                                                    >
                                                        ★
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="review-input">
                                            <label htmlFor={`review-${index}`}>Your Review:</label>
                                            <textarea
                                                id={`review-${index}`}
                                                value={itemReviews[index]?.review || ''}
                                                onChange={e => handleReviewChange(index, e.target.value)}
                                                placeholder="Share your experience with this product..."
                                                rows="3"
                                                disabled={submittingReview}
                                            />
                                        </div>
                                        <button 
                                            type="submit" 
                                            className="submit-review"
                                            disabled={submittingReview}
                                        >
                                            {submittingReview ? 'Submitting...' : 'Submit Review'}
                                        </button>
                                    </form>
                                ) : (
                                    <div className="review-submitted">
                                        <p>Please mark the order as received to leave a review</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Cancel Order Button at the bottom */}
            {(order.status === 'placed' || order.status === 'in progress') && (
                <div className="cancel-order-btn-container">
                    <button
                        className="cancel-order-btn"
                        onClick={handleCancelOrder}
                        disabled={cancelling}
                    >
                        {cancelling ? 'Cancelling...' : 'Cancel Order'}
                    </button>
                </div>
            )}
        </div>
    );
};

export default OrderDetails;
