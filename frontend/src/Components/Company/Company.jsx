import React from 'react';
import './Company.css';
import aboutImage from '../Assets/bags-image.jpg';

const Company = () => {
  return (
    <div className="company-container">
      {/* About Us Section */}
      <section id="about-us" className="company-section">
        <div className="section-container">
          <div className="section-header">
            <h2>About Us</h2>
            <div className="underline"></div>
          </div>
          <div className="about-content">
            <div className="about-text">
              <p>
                Founded in 2025, ShopBag has been at the forefront of the fashion industry, 
                providing customers with the finest selection of handbags, purses, and accessories. 
                Our journey began with a simple mission: to make luxury accessible without compromising 
                on quality or style.
              </p>
              <p>
                Today, we're proud to serve thousands of satisfied customers worldwide, offering 
                a curated collection that combines timeless elegance with contemporary design. 
                Our team of fashion experts carefully selects each product, ensuring that every 
                item meets our high standards for craftsmanship and style.
              </p>
              {/* <div className="stats">
                <div className="stat-item">
                  <h3>10K+</h3>
                  <p>Happy Customers</p>
                </div>
                <div className="stat-item">
                  <h3>500+</h3>
                  <p>Products</p>
                </div>
                <div className="stat-item">
                  <h3>50+</h3>
                  <p>Brands</p>
                </div>
              </div> */}
            </div>
            <div className="about-image">
              <div className="image-placeholder" >
                <img src={aboutImage} alt="ShopBag" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Services Section */}
      <section id="our-services" className="company-section">
        <div className="section-container">
          <div className="section-header">
            <h2>Our Services</h2>
            <div className="underline"></div>
          </div>
          <div className="services-content">
            <div className="service-card">
              <div className="service-icon">🛍️</div>
              <h3>Premium Handbag Collection</h3>
              <p>
                Browse our extensive collection of premium handbags, purses, and accessories 
                from renowned brands. We carefully curate each item to ensure quality, style, 
                and authenticity for our customers.
              </p>
              <ul className="service-features">
                <li>Authentic designer bags</li>
                <li>Quality assurance guarantee</li>
                <li>Wide range of styles</li>
                <li>Competitive pricing</li>
              </ul>
            </div>
            <div className="service-card">
              <div className="service-icon">🚚</div>
              <h3>Fast & Secure Shipping</h3>
              <p>
                Enjoy reliable shipping services with real-time tracking and secure packaging. 
                We ensure your precious items arrive safely and on time, with insurance coverage 
                for added peace of mind.
              </p>
              <ul className="service-features">
                <li>Real-time tracking</li>
                <li>Secure packaging</li>
                <li>Insurance coverage</li>
              </ul>
            </div>
            <div className="service-card">
              <div className="service-icon">💳</div>
              <h3>Secure Payment Options</h3>
              <p>
                Shop with confidence using our secure payment gateway with Stripe. We accept 
                payment methods including credit cards and debit cards, 
                all protected with industry-standard encryption.
              </p>
              <ul className="service-features">
                <li>Multiple payment methods</li>
                <li>SSL encryption</li>
                <li>PCI compliance</li>
                <li>Fraud protection</li>
              </ul>
            </div>
            <div className="service-card">
              <div className="service-icon">🔄</div>
              <h3>Easy Returns & Exchanges</h3>
              <p>
                Not satisfied with your purchase? Our hassle-free return policy allows you 
                to return or exchange items within 30 days. We make the process simple and 
                convenient for our customers.
              </p>
              <ul className="service-features">
                <li>30-day return window</li>
                <li>Free return shipping</li>
                <li>Easy exchange process</li>
                <li>Full refund guarantee</li>
              </ul>
            </div>
            <div className="service-card">
              <div className="service-icon">🎯</div>
              <h3>Personalized Shopping Experience</h3>
              <p>
                Get personalized recommendations based on your preferences and shopping history. 
                Our AI-powered system helps you discover the perfect handbag that matches your 
                style and needs.
              </p>
              <ul className="service-features">
                <li>Smart recommendations</li>
                <li>Style matching</li>
                <li>Wishlist features</li>
                <li>Size guides</li>
              </ul>
            </div>
            <div className="service-card">
              <div className="service-icon">🛡️</div>
              <h3>Customer Support</h3>
              <p>
                Our dedicated customer support team is here to help you with any questions 
                or concerns. We provide 24/7 assistance through multiple channels to ensure 
                you have the best shopping experience.
              </p>
              <ul className="service-features">
                <li>24/7 support</li>
                <li>Live chat available</li>
                <li>Email support</li>
                <li>Phone assistance</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy Policy Section */}
      <section id="privacy-policy" className="company-section privacy-section">
        <div className="section-container">
          <div className="section-header">
            <h2>Privacy Policy</h2>
            <div className="underline"></div>
          </div>
          <div className="privacy-content">
            <div className="privacy-section-item">
              <h3>Information We Collect</h3>
              <p>
                We collect information you provide directly to us, such as when you create an account, 
                make a purchase, or contact our customer service. This may include your name, email 
                address, shipping address, phone number, and payment information.
              </p>
              <p>
                We also automatically collect certain information when you visit our website, including 
                your IP address, browser type, operating system, referring URLs, and pages viewed.
              </p>
            </div>
            
            <div className="privacy-section-item">
              <h3>How We Use Your Information</h3>
              <p>
                We use the information we collect to process your orders, communicate with you about 
                your purchases, provide customer support, and improve our services. We may also use 
                your information to send you promotional offers and updates about new products.
              </p>
              <p>
                Your information helps us personalize your shopping experience, prevent fraud, and 
                comply with legal obligations.
              </p>
            </div>
            
            <div className="privacy-section-item">
              <h3>Information Sharing</h3>
              <p>
                We do not sell, trade, or otherwise transfer your personal information to third parties 
                without your consent, except as described in this policy. We may share your information 
                with trusted third-party service providers who assist us in operating our website, 
                processing payments, and delivering orders.
              </p>
              <p>
                We may also disclose your information when required by law or to protect our rights 
                and safety.
              </p>
            </div>
            
            <div className="privacy-section-item">
              <h3>Data Security</h3>
              <p>
                We implement appropriate security measures to protect your personal information against 
                unauthorized access, alteration, disclosure, or destruction. We use industry-standard 
                encryption technologies and secure servers to safeguard your data.
              </p>
              <p>
                However, no method of transmission over the internet or electronic storage is 100% 
                secure, and we cannot guarantee absolute security.
              </p>
            </div>
            
            <div className="privacy-section-item">
              <h3>Your Rights</h3>
              <p>
                You have the right to access, update, or delete your personal information at any time. 
                You can also opt out of receiving promotional communications from us. To exercise these 
                rights, please contact our customer service team.
              </p>
              <p>
                We will respond to your request within a reasonable timeframe and may require 
                verification of your identity before processing certain requests.
              </p>
            </div>
            
            <div className="privacy-section-item">
              <h3>Cookies and Tracking</h3>
              <p>
                We use cookies and similar tracking technologies to enhance your browsing experience, 
                analyze website traffic, and understand where our visitors are coming from. You can 
                control cookie settings through your browser preferences.
              </p>
              <p>
                Our website may also use third-party analytics services that collect information 
                about your use of our site to help us improve our services.
              </p>
            </div>
            
            <div className="privacy-section-item">
              <h3>Updates to This Policy</h3>
              <p>
                We may update this privacy policy from time to time to reflect changes in our practices 
                or for other operational, legal, or regulatory reasons. We will notify you of any 
                material changes by posting the new policy on our website and updating the effective date.
              </p>
              <p>
                Your continued use of our website after any changes indicates your acceptance of the 
                updated policy.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Company;
