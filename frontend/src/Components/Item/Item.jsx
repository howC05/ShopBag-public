import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { ShopContext } from '../../Context/ShopContext';
import { toast } from 'react-toastify';
import "./Item.css";

const Item = (props) => {
    const navigate = useNavigate();
    const { cartItems } = useContext(ShopContext);

    const handleCustomize = () => {
        navigate(`/product/${props.id}`);
    }

    // Helper to get current quantity in cart for this product/material combo
    const getCartQuantity = () => {
        const normalizedMaterials = JSON.stringify(
            [...(props.selectedMaterials || [])].map(mat => ({ id: mat.id, name: mat.name, price: mat.price })).sort((a, b) => a.id - b.id)
        );
        const cartItemId = `${props.id}-${btoa(normalizedMaterials)}`;
        const found = cartItems.find(i => i.cartItemId === cartItemId);
        return found ? found.quantity : 0;
    };

    const handleAddToCart = () => {
        const cartQty = getCartQuantity();
        // Check product stock
        if (cartQty + 1 > props.stock) {
            toast.error(`Cannot add more than available stock (${props.stock}) for this product.`);
            return;
        }
        // Check material stock
        if (props.selectedMaterials && props.selectedMaterials.length > 0) {
            for (const mat of props.selectedMaterials) {
                if (cartQty + 1 > mat.quantity) {
                    toast.error(`Cannot add more than available stock (${mat.quantity}) for material: ${mat.name}`);
                    return;
                }
            }
        }
        props.addToCart({ ...props, selectedMaterials: props.selectedMaterials || [] });
        props.onAddSuccess();
    };

    return (
        <div className="shop-item">
            <a href={`/product/${props.id}`} style={{ textDecoration: 'none' }}>
                <img src={props.image} alt="Product" className="item-image" />
                <p>{props.name}</p>
                <div className="item-prices">
                    {props.isDiscounted ? (
                        <>
                            <div className="item-price-original discounted">
                                RM {props.price.toFixed(2)}
                            </div>
                            <div className="item-price-discounted">
                                RM {props.discountedPrice.toFixed(2)}
                            </div>
                        </>
                    ) : (
                        <div className="item-price-original">
                            RM {props.price.toFixed(2)}
                        </div>
                    )}
                </div>
                <div className="item-stock">
                    {props.stock > 0 ? (
                        <span className="in-stock">In Stock</span>
                    ) : (
                        <span className="out-of-stock">Out of Stock</span>
                    )}
                </div>
            </a>
            <div className="buttons">
                {props.customizable === true ? (
                    <button className="customize-btn" onClick={handleCustomize}>Customize</button>
                ) : (
                    props.stock > 0 ? (
                        <button className="add-to-cart-btn" onClick={handleAddToCart}>Add to Cart</button>
                    ) : (
                        <button className="n-a-btn" disabled>Out of Stock</button>
                    )
                )}
            </div>
        </div>
    );
}

Item.defaultProps = {
    onAddSuccess: () => {},
};

export default Item;