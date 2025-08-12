import React, { useState, useEffect } from 'react';
import { auth } from '../../firebase';
import './ReviewList.css';

const ReviewList = () => {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
    const [selectedReviewId, setSelectedReviewId] = useState(null);
    const [selectedReviewComment, setSelectedReviewComment] = useState(null);
    const [deletedReviewComment, setDeletedReviewComment] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        fetchReviews();
    }, []);

    const fetchReviews = async () => {
        setLoading(true);
        try {
            const idToken = await auth.currentUser.getIdToken();
            const response = await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/all-reviews`, {
                headers: {
                    'Authorization': `Bearer ${idToken}`
                }
            });
            const data = await response.json();
            if (data.success) {
                setReviews(data.reviews);
            } else {
                console.error("Error fetching reviews:", data.error);
            }
        } catch (error) {
            console.error("Error fetching reviews:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (selectedReviewId !== null) {
            try {
                const idToken = await auth.currentUser.getIdToken();
                const response = await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/delete-review/${selectedReviewId}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${idToken}`
                    }
                });
                const data = await response.json();
                if (data.success) {
                    setReviews(reviews.filter(review => review._id !== selectedReviewId));
                    setDeletedReviewComment(selectedReviewComment);
                    setIsSuccessModalOpen(true);
                } else {
                    console.error("Error deleting review:", data.error);
                }
            } catch (error) {
                console.error("Error deleting review:", error);
            }
            setSelectedReviewId(null);
            setSelectedReviewComment(null);
            setIsModalOpen(false);
        }
    };
    
    const handleCancelDelete = () => {
        setSelectedReviewId(null);
        setSelectedReviewComment(null);
        setIsModalOpen(false);
    };

    const handleSearchChange = (e) => {
        setSearchQuery(e.target.value);
    };

    const filteredReviews = reviews.filter(review => {
        return (
            review.productName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            review.userName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            review.comment?.toLowerCase().includes(searchQuery.toLowerCase())
        );
    });

    if (loading) {
        return (
            <div className='spinner-container'>
                <div className='spinner'></div>
            </div>
        )
    };

    return (
        <div className="review-list-container">
            <div className="search-container">
                <label htmlFor="reviewSearch">Search:</label>
                <input 
                    type="text" 
                    id="reviewSearch" 
                    placeholder="Search by product name, username, or comment..." 
                    value={searchQuery} 
                    onChange={handleSearchChange}
                    className="review-search-input"
                />
            </div>
            <div className="reviews-table">
                <table>
                    <thead>
                        <tr>
                            <th>Product Name</th>
                            <th>Username</th>
                            <th>Rating</th>
                            <th>Comment</th>
                            <th>Date</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredReviews.length === 0 ? (
                            <tr>
                                <td colSpan="6">No reviews found</td>
                            </tr>
                        ) : (
                            filteredReviews.map((review) => (
                                <tr key={review._id}>
                                    <td>{review.productName}</td>
                                    <td>{review.userName}</td>
                                    <td>
                                        <div className="review-rating">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <span key={star} className={`star ${star <= review.rating ? 'filled' : ''}`}>
                                                    ★
                                                </span>
                                            ))}
                                        </div>
                                    </td>
                                    <td>{review.comment}</td>
                                    <td>{new Date(review.date).toLocaleDateString()}</td>
                                    <td>
                                        <button 
                                            className="delete-btn"
                                            onClick={() => {
                                                setSelectedReviewId(review._id);
                                                setSelectedReviewComment(review.comment);
                                                setIsModalOpen(true);
                                            }}
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
            {isModalOpen && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h2>Delete Review</h2>
                        <p>Are you sure you want to delete this review?</p>
                        <p className="review-comment">{selectedReviewComment}</p>
                        <button className="confirm-btn" onClick={handleConfirmDelete}>Yes</button>
                        <button className="cancel-btn" onClick={handleCancelDelete}>No</button>
                    </div>
                </div>
            )}
            {isSuccessModalOpen && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h2>Review Deleted Successfully</h2>
                        <p>Review has been deleted successfully:</p>
                        <p className="review-comment">{deletedReviewComment}</p>
                        <button className="confirm-btn" onClick={() => { setIsSuccessModalOpen(false); setDeletedReviewComment(null); }}>OK</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReviewList;
