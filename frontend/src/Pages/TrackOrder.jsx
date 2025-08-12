import React from "react";

const TrackOrder = () => {
    return (
        <div>
            <h1>Track Your Order</h1>
            <form>
                <label htmlFor="orderId">Order ID:</label>
                <input type="text" id="orderId" name="orderId" required />
                <button type="submit">Track</button>
            </form>
        </div>
    );
};

export default TrackOrder;