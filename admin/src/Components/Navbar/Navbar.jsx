import React from 'react';
import './Navbar.css';
import navlogo from '../../assets/ShopBag.png';
import { signOut } from 'firebase/auth';
import { auth } from '../../firebase';
import { useNavigate } from 'react-router-dom';

const Navbar = () => {
    const navigate = useNavigate();

    const handleSignOut = async () => {
        await signOut(auth);
        navigate('/login');
    };

    return (
        <div className="navbar">
            <img src={navlogo} alt="Logo" className="navbar-logo" />
            <div className="navbar-center">
                <div className='title'>Admin Panel</div>
            </div>
            <button className="signout-btn" onClick={handleSignOut}>Sign Out</button>
        </div>
    );
};

export default Navbar;