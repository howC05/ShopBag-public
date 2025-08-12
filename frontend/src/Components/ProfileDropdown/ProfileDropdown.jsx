import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { auth } from '../../firebase';
import './ProfileDropdown.css';

const ProfileDropdown = () => {
    const [isOpen, setIsOpen] = useState(false);

    const toggleDropdown = () => {
        setIsOpen(!isOpen);
    };

    const handleSignOut = async () => {
        try {
            await auth.signOut(); // Sign out the user using Firebase
            window.location.replace("/"); // Redirect to the home page after sign-out
        } catch (error) {
            console.error("Error signing out:", error);
        }
    };

    return (
        <div className="profile-dropdown">
            <button onClick={toggleDropdown} className="dropdown-button">Menu</button>
            {isOpen && (
                <div className="dropdown-content">
                    <Link to="/user-profile">My Profile</Link>
                    <Link to="/my-orders">My Orders</Link>
                    <Link to="/" onClick={handleSignOut}>Sign Out</Link>
                </div>
            )}
        </div>
    );
};

export default ProfileDropdown;