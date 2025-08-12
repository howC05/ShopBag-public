import React from "react";
import { useParams } from "react-router-dom";
import { useContext } from "react";
import { ShopContext } from "../Context/ShopContext";
import ProductDetails from "../Components/ProductDetails/ProductDetails";

const Product = () => {
    const { id } = useParams();
    const { allProducts } = useContext(ShopContext);
    const product = allProducts.find((item) => item.id === parseInt(id)); // Find the product by ID

    return (
        <div className="product-page">
            <ProductDetails product={product} />
        </div>
    );
}

export default Product;