import React, { useState, useContext, useEffect } from "react";
import { Link } from "react-router-dom";
import "./Navbar.css";
import ProfileDropdown from "../ProfileDropdown/ProfileDropdown";
import logo from "../Assets/shopbag_logo.png";
import cart from "../Assets/cart.svg";
import { ShopContext } from "../../Context/ShopContext";
import { auth } from "../../firebase"; // Import Firebase auth

const Navbar = () => {
    const [menu, setMenu] = useState("Home");
    const { cartItems } = useContext(ShopContext);
    const [isVerified, setIsVerified] = useState(false); // Track verified login status

    const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);

    useEffect(() => {
        // Listen for changes in the user's authentication state
        const unsubscribe = auth.onAuthStateChanged((user) => {
            // Only set as verified if user exists and email is verified
            setIsVerified(!!user && user.emailVerified);
        });

        // Cleanup the listener on component unmount
        return () => unsubscribe();
    }, []);

    return (
        <div className="navbar">
            <div className="nav-logo">
                <img src={logo} alt="logo" />
            </div>
            <ul className="nav-menu">
                <li onClick={() => setMenu("Home")}> 
                    <Link style={{ textDecoration: "none" }} to="/">Home</Link>
                    {menu === "Home" ? <hr /> : null}
                </li>
                <li onClick={() => setMenu("Shop")}> 
                    <Link style={{ textDecoration: "none" }} to="/products">Shop</Link>
                    {menu === "Shop" ? <hr /> : null}
                </li>
                <li onClick={() => setMenu("Promotion")}> 
                    <Link style={{ textDecoration: "none" }} to="/promotions">Promotions</Link>
                    {menu === "Promotion" ? <hr /> : null}
                </li>
                <li onClick={() => setMenu("New Arrivals")}> 
                    <Link style={{ textDecoration: "none" }} to="/new-arrivals">New Arrivals</Link>
                    {menu === "New Arrivals" ? <hr /> : null}
                </li>
            </ul>
            <div className="nav-cart-login">
                <Link to="/cart"><img src={cart} alt="cart" /></Link>
                <div className="nav-cart-count">
                    {totalItems}
                </div>
                {isVerified ? (
                    <ProfileDropdown />
                ) : (
                    <Link to="/sign-up"><button>Sign Up</button></Link>
                )}
            </div>
        </div>
    );
};

export default Navbar;