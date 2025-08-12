import React from 'react';
import { useNavigate } from 'react-router-dom';

const PaymentSuccess = () => {
  const navigate = useNavigate();

  return (
    <div style={{ maxWidth: 600, margin: '60px auto', padding: 32, background: '#f7fff7', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>
      <h1 style={{ color: '#00b300', fontSize: 32, marginBottom: 16 }}>Payment Successful!</h1>
      <p style={{ fontSize: 18, color: '#333', marginBottom: 32 }}>
        Thank you for your purchase. Your payment has been processed successfully.<br/>
        Kindly contact us if you have any issue with your order.
      </p>
      <button
        style={{
          background: '#007bff',
          color: 'white',
          padding: '12px 28px',
          border: 'none',
          borderRadius: 6,
          fontSize: 18,
          cursor: 'pointer',
        }}
        onClick={() => navigate('/')}
      >
        Back to Home
      </button>
    </div>
  );
};

export default PaymentSuccess; 