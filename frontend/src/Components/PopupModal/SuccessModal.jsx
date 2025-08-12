import React from 'react';
import './SuccessModal.css';
import greenTick from "../Assets/green-tick.png";

const SuccessModal = ({ message }) => {
    return (
        <div className="success-modal-overlay">
            <div className="success-modal">
                <img src={greenTick} alt="Success" className="success-icon" />
                {/* <h1>Success</h1> */}
                <p className='message'>{message}</p>
            </div>
        </div>
    );
};

export default SuccessModal;