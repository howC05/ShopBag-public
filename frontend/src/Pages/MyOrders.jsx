import React, { useEffect, useState, useContext } from 'react';
import { auth } from '../firebase';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ShopContext } from '../Context/ShopContext';
import '../Pages/CSS/MyOrders.css';

const MyOrders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [addingToCart, setAddingToCart] = useState(false);
    const { addToCart } = useContext(ShopContext);

    useEffect(() => {
        const fetchOrders = async () => {
            try {
                const idToken = await auth.currentUser.getIdToken();
                const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/my-orders`, {
                    headers: {
                        'Authorization': `Bearer ${idToken}`
                    }
                });

                if (!response.ok) {
                    throw new Error('Failed to fetch orders');
                }

                const data = await response.json();
                if (data.success) {
                    setOrders(data.orders);
                } else {
                    throw new Error(data.error || 'Failed to fetch orders');
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, []);

    const handleBuyAgain = async (order) => {
        if (!auth.currentUser) {
            toast.error('You must be logged in to add items to cart');
            return;
        }

        setAddingToCart(true);
        try {
            const idToken = await auth.currentUser.getIdToken();
            
            // Get current cart data
            const cartResponse = await fetch(`${process.env.REACT_APP_API_BASE_URL}/user-profile`, {
                headers: {
                    'Authorization': `Bearer ${idToken}`
                }
            });
            
            const cartData = await cartResponse.json();
            if (!cartData.success) {
                throw new Error('Failed to fetch cart data');
            }

            // Process each item in the order
            for (const item of order.items) {
                // First, check if the product still exists
                try {
                    const productResponse = await fetch(`${process.env.REACT_APP_API_BASE_URL}/product-details/${item.id}`);
                    const productData = await productResponse.json();
                    
                    if (!productData.success) {
                        toast.warning(`Product "${item.name}" is no longer available and was skipped.`);
                        continue; // Skip this product
                    }
                    
                    const currentProduct = productData.product;
                    
                    // Check if product is available and has stock
                    if (currentProduct.quantity <= 0) {
                        toast.warning(`Product "${item.name}" is currently out of stock and was skipped.`);
                        continue; // Skip this product
                    }
                    
                    // Create a product object that matches the expected format
                    const product = {
                        id: currentProduct.id,
                        name: currentProduct.name,
                        price: currentProduct.price,
                        image: currentProduct.image,
                        customizable: currentProduct.customizable || false,
                        quantity: 1, // Always add 1 at a time, quantity will be handled by the loop
                        selectedMaterials: [] // Initialize empty array
                    };

                    // If the item has materials, fetch their current IDs
                    if (item.selectedMaterials && item.selectedMaterials.length > 0) {
                        const updatedMaterials = [];
                        for (const material of item.selectedMaterials) {
                            // Handle custom text materials
                            if (material.name && material.name.startsWith('Custom Text')) {
                                updatedMaterials.push({
                                    ...material, // copy all properties (fontStyle, fontColor, etc.)
                                    isCustomText: true
                                });
                                continue;
                            }
                            
                            try {
                                // Fetch all materials to find the matching one by name
                                const materialsResponse = await fetch(`${process.env.REACT_APP_API_BASE_URL}/all-materials`, {
                                    headers: {
                                        'Authorization': `Bearer ${idToken}`
                                    }
                                });
                                const materialsData = await materialsResponse.json();
                                
                                if (materialsData.success) {
                                    // Find the material with matching name
                                    const currentMaterial = materialsData.materials.find(
                                        m => m.name === material.name
                                    );
                                    
                                    if (currentMaterial) {
                                        // Check if material is available and has stock
                                        if (currentMaterial.quantity > 0) {
                                            updatedMaterials.push({
                                                id: currentMaterial.id,
                                                name: material.name,
                                                price: material.price
                                            });
                                        } else {
                                            toast.warning(`Material "${material.name}" is out of stock and was skipped.`);
                                        }
                                    } else {
                                        toast.warning(`Material "${material.name}" is no longer available and was skipped.`);
                                    }
                                }
                            } catch (error) {
                                console.error('Error fetching material:', error);
                                toast.warning(`Could not verify material "${material.name}" availability.`);
                            }
                        }
                        product.selectedMaterials = updatedMaterials;
                    }
                    // Calculate total price including materials
                    const materialsTotal = product.selectedMaterials.reduce((sum, mat) => sum + (mat.price || 0), 0);
                    product.price = (currentProduct.price || 0) + materialsTotal;

                    console.log('Adding product to cart:', product);
                    
                    // Add the item multiple times based on its original quantity
                    for (let i = 0; i < item.quantity; i++) {
                        // Create a unique cartItemId for each item
                        const uniqueProduct = {
                            ...product,
                            cartItemId: `${product.id}-${Date.now()}-${i}`
                        };
                        addToCart(uniqueProduct);
                    }
                    
                } catch (error) {
                    console.error('Error checking product availability:', error);
                    toast.warning(`Could not verify availability of "${item.name}" and it was skipped.`);
                }
            }

            toast.success('Available items added to cart successfully!');
        } catch (error) {
            console.error('Error adding items to cart:', error);
            toast.error(error.message || 'Failed to add items to cart');
        } finally {
            setAddingToCart(false);
        }
    };

    if (loading) {
        return (
            <div className="orders-container">
                <h1>Order History</h1>
                <div className="order-spinner-container">
                    <div className="order-spinner"></div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="orders-container">
                <h1>Orders History</h1>
                <div className="error">Error: {error}</div>
            </div>
        );
    }

    return (
        <div className="orders-container">
            <h1>Order History</h1>
            {addingToCart && (
                <div className="spinner-container">
                    <div className="spinner"></div>
                </div>
            )}
            {orders.length === 0 ? (
                <div className="no-orders">You haven't placed any orders yet.</div>
            ) : (
                <div className="orders-list">
                    {orders
                        .slice()
                        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                        .map((order) => (
                            <div className="order-card" key={order._id}>
                                <Link to={`/order-details/${order.orderId}`} className="order-content">
                                    <div className="order-header">
                                        <h2>Order #{order.orderId}</h2>
                                        <span className={`order-status ${order.status}`}>
                                            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                                        </span>
                                    </div>
                                    <div className="order-details">
                                        <p className="order-date">
                                            Placed on: {new Date(order.createdAt).toLocaleDateString() + " " + new Date(order.createdAt).toLocaleTimeString()}
                                        </p>
                                        <p className="order-total">
                                            Total: RM {order.totalAmount.toFixed(2)}
                                        </p>
                                    </div>
                                    <div className="order-items">
                                        <h3>Item(s):</h3>
                                        <ul>
                                            {order.items.map((item, index) => (
                                                <li key={index} className="order-item">
                                                    <img src={item.image} alt={item.name} />
                                                    <div className="item-details">
                                                        <h4>{item.name}</h4>
                                                        <p>Quantity: {item.quantity}</p>
                                                        <p>Price: RM {item.price.toFixed(2)}</p>
                                                        {item.selectedMaterials && item.selectedMaterials.length > 0 && (
                                                            <div className="customizations">
                                                                <p>Customizations:</p>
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
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </Link>
                                {order.status === 'received' && (
                                    <button 
                                        className="buy-again-btn"
                                        onClick={() => handleBuyAgain(order)}
                                        disabled={addingToCart}
                                    >
                                        {'Buy Again'}
                                    </button>
                                )}
                            </div>
                        ))}
                </div>
            )}
        </div>
    );
};

export default MyOrders;