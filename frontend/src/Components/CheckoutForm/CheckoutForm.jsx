import React, {useContext, useEffect, useState} from 'react';
import { auth } from '../../firebase';
import { useNavigate } from 'react-router-dom';
import './CheckoutForm.css';
import {ShopContext} from '../../Context/ShopContext';
import { loadStripe } from '@stripe/stripe-js';

const CartItems = ({ items, onRemove }) => {
    const navigate = useNavigate();
    const [shippingInfo, setShippingInfo] = useState({});
    const [validationError, setValidationError] = useState('');
    const [loadingShipping, setLoadingShipping] = useState(true);
    const [loadingCheckout, setLoadingCheckout] = useState(false);

    useEffect(() => {
        const fetchUserData = async () => {
            setLoadingShipping(true);
            const idToken = await auth.currentUser.getIdToken();
            const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/user-profile`, {
                method: "GET",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${idToken}`,
                },
            });
            const data = await response.json();
            setShippingInfo(data.user);
            setLoadingShipping(false);
        };

        fetchUserData();
    }, []);

    const {
        cartItems,
        getTotalPrice,
    } = useContext(ShopContext);
    
    const total = getTotalPrice();
    const shippingFee = total < 50 && total > 0 ? 5 : 0;
    const grandTotal = total + shippingFee;
    
    const handleBack = () => {
        navigate('/cart');
    };

    const stripePromise = loadStripe('pk_test_51RQV7ZQQuNeDiFEsj9nnk2n8vIZ1XR0D2DonKbTfEUtXCkIjCxAAv8Znl5SZtC6wF2LVyH5LYmEck5Dk1qXq9Pyr00pLAPpVeh');

    const validateShippingInfo = () => {
        if (!shippingInfo.address) {
            setValidationError('Please add your shipping address in your profile before proceeding.');
            return false;
        }
        if (!shippingInfo.phone) {
            setValidationError('Please add your phone number in your profile before proceeding.');
            return false;
        }
        setValidationError('');
        return true;
    };

    const handleCheckout = async () => {
        setLoadingCheckout(true);
        try {
            // Validate shipping information first
            if (!validateShippingInfo()) {
                setLoadingCheckout(false);
                return;
            }

            const idToken = await auth.currentUser.getIdToken();
      
            console.log('Starting checkout process with cart items:', {
                items: cartItems,
                total: total,
                userId: auth.currentUser.uid,
                email: auth.currentUser.email
            });
      
            // Validate stock before proceeding
            const validateRes = await fetch(`${process.env.REACT_APP_API_BASE_URL}/validate-cart`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({ cartData: cartItems }),
            });
            if (!validateRes.ok) {
                const errorData = await validateRes.json();
                alert(errorData.error || 'Some items are out of stock. Please review your cart.');
                setLoadingCheckout(false);
                return;
            }
      
            // Create the checkout session
            const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/create-checkout-session`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                    cartItems,
                    successUrl: window.location.origin + '/payment-success',
                    cancelUrl: window.location.origin + '/cart',
                }),
            });
      
            if (!response.ok) {
                const errorData = await response.json();
                console.error('Checkout session creation failed:', errorData);
                setLoadingCheckout(false);
                throw new Error('Failed to create checkout session');
            }
      
            const data = await response.json();
            console.log('Checkout session created:', {
                sessionId: data.id,
                userId: auth.currentUser.uid
            });
            
            const stripe = await stripePromise;
            
            // Set a timeout for the redirect
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error('Payment redirect timed out')), 30000);
            });
      
            // Race between the redirect and timeout
            await Promise.race([
                stripe.redirectToCheckout({ sessionId: data.id }),
                timeoutPromise
            ]);
        } catch (error) {
            console.error('Checkout error:', error);
            if (error.message.includes('timed out')) {
                alert('Payment process timed out. Please try again.');
            } else if (error.message.includes('Failed to create checkout session')) {
                alert('Failed to start payment process. Please try again.');
            } else {
                alert('An error occurred during checkout. Please try again.');
            }
        } finally {
            setLoadingCheckout(false);
        }
    };
    
    if (cartItems.length === 0) {
        return (
            <div className="cart-container">
                <h1>Your Shopping Cart</h1>
                <p>Your cart is empty.</p>
            </div>
        );
    }
    
    return (
        <div className="cart-container">
            {loadingCheckout && (
                <div className="checkout-spinner-container">
                    <div className="checkout-spinner"></div>
                </div>
            )}
            <h1>Checkout</h1>
            <ul className="cart-list">
                {cartItems.map((item) => (
                    <li key={item.cartItemId} className="cart-item">
                        <img src={item.image} alt={item.title} />
                        <div className="item-details">
                            <h2>{item.name}</h2>
                            <p>
                                Price: RM {item.price.toFixed(2)}&nbsp;&nbsp;&nbsp;
                                {item.isDiscounted ? (
                                    <span className="original-price">
                                        RM {item.originalPrice.toFixed(2)}
                                    </span>
                                ) : null}
                            </p>
                            {item.selectedMaterials && item.selectedMaterials.length > 0 && (
                                <div className="customization-list">
                                    <p><strong>Customizations:</strong></p>
                                    <ul>
                                        {item.selectedMaterials.map((mat, index) => (
                                            <li key={index}> {mat.name}: RM{mat.price.toFixed(2)}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            <label className='quantity-label'>
                                Qty:{item.quantity}
                            </label>
                        </div>
                    </li>
                ))}
            </ul>
            <div className='shipping-info'>
                <h2>Shipping Information</h2>
                {loadingShipping ? (
                    <div className="shippping-spinner-container">
                        <div className="shippping-spinner"></div>
                    </div>
                ) : (
                    <>
                        <p>Email: {shippingInfo.email}</p>
                        <p>Phone: {shippingInfo.phone || 'Not provided'}</p>
                        <p>Address: {shippingInfo.address || 'Not provided'}</p>
                        {validationError && (
                            <p className="validation-error">{validationError}</p>
                        )}
                        {(!shippingInfo.address || !shippingInfo.phone) && (
                            <button 
                                className="update-profile-btn"
                                onClick={() => navigate('/user-profile')}
                            >
                                Update Profile
                            </button>
                        )}
                    </>
                )}
            </div>
            <div className="cart-summary">
                <h2>Subtotal: RM {total.toFixed(2)}</h2>
                {shippingFee > 0 ? (
                    <h2>Shipping Fee: RM {shippingFee.toFixed(2)}</h2>
                ) : (
                    <h2 className='free-shipping'>Free shipping</h2>
                )}
                <h2>Total: RM {grandTotal.toFixed(2)}</h2>
                <button className="back-btn" onClick={handleBack}>
                    Back
                </button>
                <button 
                    className="checkout-btn" 
                    onClick={handleCheckout}
                    disabled={!shippingInfo.address || !shippingInfo.phone}
                >
                    Proceed to payment
                </button>
            </div>
        </div>
    );
};

export default CartItems;