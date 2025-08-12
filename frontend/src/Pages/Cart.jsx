import React, { useContext } from "react";
import { ShopContext } from "../Context/ShopContext";
import "./CSS/Cart.css";
import remove_icon from "../Components/Assets/remove-icon.png";
import CartItems from "../Components/CartItems/CartItems";

const Cart = () => {
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    getTotalPrice,
    cartLoaded,
  } = useContext(ShopContext);

  const total = getTotalPrice();

  const handleCheckout = () => {
    alert("Proceeding to checkout. Total: RM " + total.toFixed(2));
  };

  console.log("Cart items in context:", cartItems);

  // Show loading spinner while cart is being loaded
  if (!cartLoaded) {
    return (
      <div className="cart-container">
        <div className="cart-loading">
          <div className="cart-spinner"></div>
          <p>Loading your cart...</p>
        </div>
      </div>
    );
  }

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
      <CartItems cartItems={cartItems} removeFromCart={removeFromCart} updateQuantity={updateQuantity} getTotalPrice={getTotalPrice} total={total} handleCheckout={handleCheckout} />
    </div>
    // <div className="cart-container">
    //   <h1>Your Shopping Cart</h1>
    //   <ul className="cart-list">
    //     {cartItems.map((item) => (
    //       <li key={item.id} className="cart-item">
    //         <img src={item.image} alt={item.title} />
    //         <div className="item-details">
    //           <h2>{item.name}</h2>
    //           <p>
    //             Price: RM {item.price.toFixed(2)}&nbsp;&nbsp;&nbsp;
    //             {/* Check if the item has a discounted price */}
    //             {item.isDiscounted ? (
    //               <span className="original-price">
    //                   RM {item.originalPrice.toFixed(2)}
    //               </span>
    //             ) : null}
    //           </p>
    //           <label>
    //             Qty:{" "}
    //             <input
    //               type="number"
    //               min="1"
    //               value={item.quantity}
    //               onChange={(e) =>
    //                 updateQuantity(item.id, parseInt(e.target.value, 10))
    //               }
    //             />
    //           </label>
    //           <div
    //             className="remove-btn"
    //             onClick={() => removeFromCart(item.id)}
    //           >
    //             <img src={remove_icon} alt="Remove" className="remove-icon" />
    //           </div>
    //         </div>
    //       </li>
    //     ))}
    //   </ul>
    //   <div className="cart-summary">
    //     <h2>Total: RM {total.toFixed(2)}</h2>
    //     <button className="checkout-btn" onClick={handleCheckout}>
    //       Checkout
    //     </button>
    //   </div>
    // </div>
  );
};

export default Cart;