import React, { useEffect, useState } from "react";
import { useContext } from "react";
import { ShopContext } from "../../Context/ShopContext";
import { toast } from 'react-toastify';
import Item from "../Item/Item";
import "./Offers.css";
import { Link } from "react-router-dom";

const Offers = () => {
    const { addToCart } = useContext(ShopContext);
    const [offers, setOffers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [categories, setCategories] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [isFilterOpen, setIsFilterOpen] = useState(false);

    useEffect(() => {
        fetch(`${process.env.REACT_APP_API_BASE_URL}/promotions`)
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setOffers(data.products);
                }
            })
            .catch(err => console.error("Failed to load offers:", err))
            .finally(() => setLoading(false));
        // Fetch categories
        fetch(`${process.env.REACT_APP_API_BASE_URL}/product-categories`)
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setCategories(data.categories);
                }
            })
            .catch(err => console.error("Failed to load categories:", err));
    }, []);

    const handleCategoryChange = (category) => {
        setSelectedCategories(prev => {
            if (prev.includes(category)) {
                return prev.filter(c => c !== category);
            } else {
                return [...prev, category];
            }
        });
    };

    const toggleFilter = () => {
        setIsFilterOpen(!isFilterOpen);
    };

    const filteredOffers = offers.filter(product => {
        if (selectedCategories.length === 0) return true;
        return selectedCategories.includes(product.category);
    });

    if (loading) {
        return (
            <div className="promotion-spinner-container">
                <div className="promotion-spinner"></div>
            </div>
        );
    }

    return (
        <div className="new-arrivals">
            <h1>EXCLUSIVE DEALS</h1>
            <hr />
            <div className="category-filter">
                <button className="filter-btn" onClick={toggleFilter}>
                    Filter by Category {selectedCategories.length > 0 ? `(${selectedCategories.length})` : ''}
                </button>
                <div className={`category-dropdown ${isFilterOpen ? 'show' : ''}`}>
                    {categories.map((category, index) => (
                        <div key={index} className="category-option">
                            <label>
                                {category}
                                <input
                                    type="checkbox"
                                    checked={selectedCategories.includes(category)}
                                    onChange={() => handleCategoryChange(category)}
                                />
                            </label>
                        </div>
                    ))}
                </div>
            </div>
            <div className="new-arrivals-items">
                {filteredOffers.length === 0 ? (
                    <p className="no-promotion-message">No exclusive offers available in selected categories.<br />Please check back later for exciting deals!</p>
                ) : (
                    filteredOffers.map((item, index) => (
                        <Item key={index} id={item.id} name={item.name} image={item.image} 
                        price={item.price} isDiscounted={item.isDiscounted} 
                        discountedPrice={item.discountedPrice} stock={item.quantity} addToCart={addToCart}
                        onAddSuccess={() => {
                            toast.success('Added to cart');
                        }}
                        />
                    ))
                )}
            </div>
        </div>
    );
};

export default Offers;
