import React, { useState, useContext, useEffect } from 'react';
import { ShopContext } from '../Context/ShopContext';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import './CSS/Shop.css';
import Item from '../Components/Item/Item';

const Shop = () => {
    const { allProducts, addToCart, productsLoading } = useContext(ShopContext);
    const [categories, setCategories] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    // Fetch categories when component mounts
    useEffect(() => {
        fetch(`${process.env.REACT_APP_API_BASE_URL}/product-categories`)
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setCategories(data.categories);
                }
            })
            .catch(err => console.error("Failed to load categories:", err))
            .finally(() => setLoading(false));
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

    const filteredProducts = allProducts.filter(product => {
        if (selectedCategories.length === 0) return true;
        return selectedCategories.includes(product.category);
    });

    if (loading || productsLoading) {
        return (
            <div className="shop-spinner-container">
                <div className="shop-spinner"></div>
            </div>
        );
    }

    return (
        <div className="shop">
            <h1>SHOP ALL PRODUCTS</h1>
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
            <div className="shop-items">
                {filteredProducts.length === 0 ? (
                    <p className="no-products-message">No products found in selected categories.</p>
                ) : (
                    filteredProducts.map((item, index) => (
                        <Item key={index} id={item.id} name={item.name} image={item.image} 
                            price={item.price} isDiscounted={item.isDiscounted} customizable={item.customizable}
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

export default Shop;