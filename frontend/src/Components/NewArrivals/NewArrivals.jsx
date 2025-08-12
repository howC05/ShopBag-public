import React, { useEffect, useState, useContext } from 'react';
import { ShopContext } from '../../Context/ShopContext';
import { toast } from 'react-toastify';
import Item from '../Item/Item';
import './NewArrivals.css';
import { Link } from 'react-router-dom';

const NewArrivals = () => {
    const { addToCart } = useContext(ShopContext);
    const [newArrivals, setNewArrivals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [categories, setCategories] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [isFilterOpen, setIsFilterOpen] = useState(false);

    useEffect(() => {
        fetch(`${process.env.REACT_APP_API_BASE_URL}/new-arrivals`)
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setNewArrivals(data.products);
                }
            })
            .catch(err => console.error("Failed to load new arrivals:", err))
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

    const filteredArrivals = newArrivals.filter(product => {
        if (selectedCategories.length === 0) return true;
        return selectedCategories.includes(product.category);
    });

    if (loading) {
        return (
            <div className="newarrivals-spinner-container">
                <div className="newarrivals-spinner"></div>
            </div>
        );
    }

    return (
        <div className="new-arrivals">
            <h1>NEW ARRIVALS</h1>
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
                {filteredArrivals.length === 0 ? (
                    <p className="no-promotion-message">No new arrivals in selected categories.<br />Please check back later!</p>
                ) : (
                    filteredArrivals.map((item, index) => (
                        <Item
                            key={index}
                            id={item.id}
                            name={item.name}
                            image={item.image}
                            price={item.price}
                            isDiscounted={item.isDiscounted}
                            discountedPrice={item.discountedPrice}
                            stock={item.quantity}
                            customizable={item.customizable}
                            addToCart={addToCart}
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

export default NewArrivals;