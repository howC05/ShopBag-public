import React, {useContext, useState} from 'react';
import { useNavigate } from 'react-router-dom';
import './CartItems.css';
import {ShopContext} from '../../Context/ShopContext';
import remove_icon from '../Assets/remove-icon.png';
import { toast } from 'react-toastify';

const CartItems = ({ items, onRemove }) => {

    const navigate = useNavigate();
    const [loadingItem, setLoadingItem] = useState(null);
    const [loading, setLoading] = useState(false);

    const {
        cartItems,
        removeFromCart,
        updateQuantity,
        getTotalPrice,
      } = useContext(ShopContext);
    
      const total = getTotalPrice();
      const shippingFee = total < 50 && total > 0 ? 5 : 0;
      const grandTotal = total + shippingFee;
    
      const handleCheckout = () => {
        setLoading(true);
        navigate(`/checkout`);
        setLoading(false);
      };

      // Helper to get product and material stock for a cart item
      // const getProductStock = (item) => item.stock;
      // const getMaterialStocks = (item) => item.selectedMaterials || [];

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
          {loading && (
            <div className="cart-spinner-container">
              <div className="cart-spinner"></div>
            </div>
          )}
          <h1>Your Shopping Cart</h1>
          <ul className="cart-list">
            {cartItems.map((item) => (
              <li key={item.cartItemId} className="cart-item">
                <img src={item.image} alt={item.title} />
                <div className="item-details">
                  <h2>{item.name}</h2>
                  <p>
                    Price: RM {item.price.toFixed(2)}&nbsp;&nbsp;&nbsp;
                    {/* Check if the item has a discounted price */}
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
                    Qty:{" "}
                    <div className="quantity-controls">
                        <button 
                        className="decrease-btn" 
                        onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                        disabled={item.quantity <= 1 || loadingItem === item.cartItemId}
                        >
                        -
                        </button>
                        <span className="quantity-value">{item.quantity}</span>
                        <button 
                        className="increase-btn" 
                        onClick={async () => {
                            if (loadingItem === item.cartItemId) return;
                            setLoadingItem(item.cartItemId);
                            const newQty = item.quantity + 1;
                            try {
                                // Fetch product and materials in parallel
                                const [productRes, ...materialRes] = await Promise.all([
                                    fetch(`${process.env.REACT_APP_API_BASE_URL}/product-details/${item.id}`),
                                    ...(item.selectedMaterials?.map(mat => 
                                        fetch(`${process.env.REACT_APP_API_BASE_URL}/material-details`, {
                                            method: 'POST',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({ id: mat.id })
                                        })
                                    ) || [])
                                ]);

                                // Process product response
                                let latestProductStock = item.stock;
                                if (productRes.ok) {
                                    const productData = await productRes.json();
                                    latestProductStock = productData.product.quantity;
                                }

                                // Process material responses
                                let latestMaterialStocks = item.selectedMaterials || [];
                                if (item.selectedMaterials?.length > 0) {
                                    const updatedMats = await Promise.all(
                                        materialRes.map(async (res, index) => {
                                            if (res.ok) {
                                                const matData = await res.json();
                                                return { 
                                                    ...item.selectedMaterials[index], 
                                                    quantity: matData.material.quantity 
                                                };
                                            }
                                            return item.selectedMaterials[index];
                                        })
                                    );
                                    latestMaterialStocks = updatedMats;
                                }

                                // Validate stock
                                if (newQty > latestProductStock) {
                                    toast.error(`Cannot add more than available stock (${latestProductStock}) for this product.`);
                                    return;
                                }

                                for (const mat of latestMaterialStocks) {
                                    if (newQty > mat.quantity) {
                                        toast.error(`Cannot add more than available stock (${mat.quantity}) for material: ${mat.name}`);
                                        return;
                                    }
                                }

                                updateQuantity(item.cartItemId, newQty);
                            } catch (err) {
                                console.error('Error updating quantity:', err);
                                toast.error('Failed to update quantity');
                            } finally {
                                setLoadingItem(null);
                            }
                        }}
                        disabled={loadingItem === item.cartItemId}
                        >
                        {loadingItem === item.cartItemId ? '...' : '+'}
                        </button>
                    </div>
                  </label>
                  <div
                    className="remove-btn"
                    onClick={async () => {
                      try {
                        await removeFromCart(item.cartItemId);
                      } catch (err) {
                        console.error('Error removing item:', err);
                        toast.error('Failed to remove item from cart');
                      }
                    }}
                  >
                    <img src={remove_icon} alt="Remove" className="remove-icon" />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="cart-summary">
            <h2>Subtotal: RM {total.toFixed(2)}</h2>
            <button className="checkout-btn" onClick={handleCheckout}>
              Checkout
            </button>
          </div>
        </div>
      );
};

export default CartItems;