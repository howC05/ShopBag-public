import React, { useState } from 'react';
import './GetHelp.css';

const GetHelp = () => {
  const [activeFaq, setActiveFaq] = useState(null);

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  return (
    <div className="gethelp-container">
      {/* FAQ Section */}
      <section id="faq" className="gethelp-section">
        <div className="section-container">
          <div className="section-header">
            <h2>Frequently Asked Questions</h2>
            <div className="underline"></div>
          </div>
          <div className="faq-content">
            <div className="faq-item">
              <button 
                className={`faq-question ${activeFaq === 0 ? 'active' : ''}`}
                onClick={() => toggleFaq(0)}
              >
                How do I track my order?
                <span className="faq-icon">{activeFaq === 0 ? '−' : '+'}</span>
              </button>
              <div className={`faq-answer ${activeFaq === 0 ? 'active' : ''}`}>
                <p>You can track your order by logging into your account and visiting the 'My Orders' section. Simply click on your order to view real-time tracking information.</p>
              </div>
            </div>
            <div className="faq-item">
              <button 
                className={`faq-question ${activeFaq === 1 ? 'active' : ''}`}
                onClick={() => toggleFaq(1)}
              >
                What payment methods do you accept?
                <span className="faq-icon">{activeFaq === 1 ? '−' : '+'}</span>
              </button>
              <div className={`faq-answer ${activeFaq === 1 ? 'active' : ''}`}>
                <p>We accept all major credit cards (Visa, MasterCard, American Express, Discover) and debit cards. All payments are processed securely through Stripe, ensuring your financial information is protected.</p>
              </div>
            </div>
            <div className="faq-item">
              <button 
                className={`faq-question ${activeFaq === 2 ? 'active' : ''}`}
                onClick={() => toggleFaq(2)}
              >
                How long does shipping take?
                <span className="faq-icon">{activeFaq === 2 ? '−' : '+'}</span>
              </button>
              <div className={`faq-answer ${activeFaq === 2 ? 'active' : ''}`}>
                <p>Standard shipping typically takes 3-5 business days, while express shipping takes 1-2 business days. International shipping may take 7-14 business days depending on your location. You'll receive tracking information once your order ships.</p>
              </div>
            </div>
            <div className="faq-item">
              <button 
                className={`faq-question ${activeFaq === 3 ? 'active' : ''}`}
                onClick={() => toggleFaq(3)}
              >
                What is your return policy?
                <span className="faq-icon">{activeFaq === 3 ? '−' : '+'}</span>
              </button>
              <div className={`faq-answer ${activeFaq === 3 ? 'active' : ''}`}>
                <p>We offer a 30-day return policy for all items in their original condition. Returns are free and can be initiated through your account. Simply select the item you want to return, print a shipping label, and drop it off at any authorized location.</p>
              </div>
            </div>
            <div className="faq-item">
              <button 
                className={`faq-question ${activeFaq === 4 ? 'active' : ''}`}
                onClick={() => toggleFaq(4)}
              >
                Are your products authentic?
                <span className="faq-icon">{activeFaq === 4 ? '−' : '+'}</span>
              </button>
              <div className={`faq-answer ${activeFaq === 4 ? 'active' : ''}`}>
                <p>Yes, all our products are 100% authentic. We source directly from authorized dealers and brands to ensure authenticity. Each item comes with a certificate of authenticity and our quality guarantee.</p>
              </div>
            </div>
            <div className="faq-item">
              <button 
                className={`faq-question ${activeFaq === 5 ? 'active' : ''}`}
                onClick={() => toggleFaq(5)}
              >
                Do you ship internationally?
                <span className="faq-icon">{activeFaq === 5 ? '−' : '+'}</span>
              </button>
              <div className={`faq-answer ${activeFaq === 5 ? 'active' : ''}`}>
                <p>Yes, we ship to most countries worldwide. International shipping rates and delivery times vary by location. You can check shipping options and costs during checkout by entering your shipping address.</p>
              </div>
            </div>
            <div className="faq-item">
              <button 
                className={`faq-question ${activeFaq === 6 ? 'active' : ''}`}
                onClick={() => toggleFaq(6)}
              >
                How can I contact customer support?
                <span className="faq-icon">{activeFaq === 6 ? '−' : '+'}</span>
              </button>
              <div className={`faq-answer ${activeFaq === 6 ? 'active' : ''}`}>
                <p>Our customer support team is available 24/7. You can reach us via live chat on our website, email at shopbag2025sdnbhd@gmail.com, or phone at +1 (555) 123-4567. We typically respond within 2 hours.</p>
              </div>
            </div>
            <div className="faq-item">
              <button 
                className={`faq-question ${activeFaq === 7 ? 'active' : ''}`}
                onClick={() => toggleFaq(7)}
              >
                What if my item arrives damaged?
                <span className="faq-icon">{activeFaq === 7 ? '−' : '+'}</span>
              </button>
              <div className={`faq-answer ${activeFaq === 7 ? 'active' : ''}`}>
                <p>If your item arrives damaged, please contact us immediately with photos of the damage. We'll arrange for a replacement or refund at no additional cost. Your satisfaction is our top priority.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shipping Section */}
      <section id="shipping" className="gethelp-section shipping-section">
        <div className="section-container">
          <div className="section-header">
            <h2>Shipping Information</h2>
            <div className="underline"></div>
          </div>
          <div className="shipping-content">
            <div className="shipping-card">
              <div className="shipping-icon">🚚</div>
              <h3>Standard Shipping</h3>
              <p>3-5 business days</p>
              <ul>
                <li>RM5 for orders below RM50</li>
                <li>Free for orders RM50 and above</li>
                <li>Real-time tracking included</li>
              </ul>
            </div>
          </div>
          <div className="shipping-info">
            <h3>Important Shipping Notes</h3>
            <ul>
              <li>Orders placed before 2 PM Malaysia time ship the same day</li>
              <li>Weekend and holiday orders ship the next business day</li>
              <li>You'll receive tracking information via email once your order ships</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Returns Section */}
      <section id="returns" className="gethelp-section">
        <div className="section-container">
          <div className="section-header">
            <h2>Returns & Exchanges</h2>
            <div className="underline"></div>
          </div>
          <div className="returns-content">
            <div className="returns-policy">
              <h3>Our Return Policy</h3>
              <div className="policy-details">
                <div className="policy-item">
                  <h4>30-Day Return Window</h4>
                  <p>You have 30 days from the date of delivery to return your item for a full refund or exchange.</p>
                </div>
                <div className="policy-item">
                  <h4>Condition Requirements</h4>
                  <p>Items must be in their original condition with all tags attached and packaging intact.</p>
                </div>
                <div className="policy-item">
                  <h4>Free Returns</h4>
                  <p>We provide free return shipping labels for all returns within the United States.</p>
                </div>
                <div className="policy-item">
                  <h4>Refund Processing</h4>
                  <p>Refunds are processed within 3-5 business days after we receive your return.</p>
                </div>
              </div>
            </div>
            <div className="returns-process">
              <h3>How to Return</h3>
              <div className="process-steps">
                <div className="step">
                  <div className="step-number">1</div>
                  <h4>Initiate Return</h4>
                  <p>Log into your account and go to "My Orders" to start your return.</p>
                </div>
                <div className="step">
                  <div className="step-number">2</div>
                  <h4>Select Items</h4>
                  <p>Choose the items you want to return and provide a reason for the return.</p>
                </div>
                <div className="step">
                  <div className="step-number">3</div>
                  <h4>Print Label</h4>
                  <p>Print your free return shipping label and pack your items securely.</p>
                </div>
                <div className="step">
                  <div className="step-number">4</div>
                  <h4>Ship Back</h4>
                  <p>Drop off your package at any authorized shipping location.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Payment Options Section */}
      <section id="payment-options" className="gethelp-section payment-section">
        <div className="section-container">
          <div className="section-header">
            <h2>Payment Options</h2>
            <div className="underline"></div>
          </div>
          <div className="payment-content">
            <div className="payment-methods">
              <div className="payment-method">
                <div className="payment-icon">💳</div>
                <h3>Credit Cards</h3>
                <p>We accept all major credit cards:</p>
                <ul>
                  <li>Visa</li>
                  <li>MasterCard</li>
                  <li>American Express</li>
                  <li>Discover</li>
                </ul>
              </div>
              <div className="payment-method">
                <div className="payment-icon">🏦</div>
                <h3>Debit Cards</h3>
                <p>Use your debit card for instant payment:</p>
                <ul>
                  <li>Visa Debit</li>
                  <li>MasterCard Debit</li>
                  <li>Direct bank transfers</li>
                  <li>ACH payments</li>
                </ul>
              </div>
              <div className="payment-method">
                <div className="payment-icon">🔒</div>
                <h3>Secure Processing</h3>
                <p>Your payment information is protected:</p>
                <ul>
                  <li>SSL encryption</li>
                  <li>PCI DSS compliance</li>
                  <li>Fraud protection</li>
                  <li>Secure servers</li>
                </ul>
              </div>
            </div>
            <div className="payment-security">
              <h3>Payment Security</h3>
              <p>
                We use industry-standard security measures to protect your payment information. 
                All transactions are processed through Stripe, a trusted payment processor that 
                meets the highest security standards. Your credit card information is never 
                stored on our servers and is encrypted during transmission.
              </p>
              <div className="security-features">
                <div className="security-item">
                  <span className="security-icon">🔐</span>
                  <span>256-bit SSL encryption</span>
                </div>
                <div className="security-item">
                  <span className="security-icon">🛡️</span>
                  <span>PCI DSS Level 1 compliance</span>
                </div>
                <div className="security-item">
                  <span className="security-icon">✅</span>
                  <span>Fraud detection systems</span>
                </div>
                <div className="security-item">
                  <span className="security-icon">🔒</span>
                  <span>Secure data centers</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default GetHelp;
