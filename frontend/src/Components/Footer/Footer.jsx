import React from 'react';
import './Footer.css';
import shopbagLogo from '../Assets/shopbag_logo.png';
import facebookIcon from '../Assets/facebook_icon.png';
import instagramIcon from '../Assets/instagram_icon.png';
import whatsappIcon from '../Assets/whatsapp_icon.jpg';

const Footer = () => {
    return (
        <footer className="footer">
            <div className="container">
                <div className="row">
                    <div className="footer-col">
                        <h4>Company</h4>
                        <ul className="footer-links">
                            <li><a href="/about-us#about-us">About Us</a></li>
                            <li><a href="/about-us#our-services">Our Services</a></li>
                            <li><a href="/about-us#privacy-policy">Privacy Policy</a></li>
                        </ul>
                    </div>
                    <div className="footer-col">
                        <h4>Get Help</h4>
                        <ul className="footer-links">
                            <li><a href="/get-help#faq">FAQ</a></li>
                            <li><a href="/get-help#shipping">Shipping</a></li>
                            <li><a href="/get-help#returns">Returns</a></li>
                            <li><a href="/get-help#payment-options">Payment Options</a></li>
                        </ul>
                    </div>
                    <div className="footer-col">
                        <h4>Follow Us</h4>
                        <div className="social-links">
                            <a href="https://www.facebook.com"><img src={facebookIcon} alt="Facebook" /></a>
                            <a href="https://www.instagram.com"><img src={instagramIcon} alt="Instagram" /></a>
                            <a href="https://www.whatsapp.com"><img src={whatsappIcon} alt="WhatsApp" /></a>
                        </div>
                    </div>
                </div>
            </div>
            <div className="footer-copyright">
                <hr className="divider" />
                <p>Copyright @ 2025 ShopBag. All rights reserved.</p>
            </div>
        </footer>
    );
};

export default Footer;