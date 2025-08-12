import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './ProductList.css';
import { getAuth } from 'firebase/auth';

const ProductList = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
    const [selectedProductId, setSelectedProductId] = useState(null);
    const [selectedProductName, setSelectedProductName] = useState(null);
    const navigate = useNavigate();
    const [allProducts, setAllProducts] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const fetchProducts = async () => {
        setIsLoading(true);
        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) return;
        const idToken = await user.getIdToken();
        await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/all-products`, {
            headers: {
                'Authorization': `Bearer ${idToken}`
            }
        })
            .then((res) => res.json())
            .then((data) => {
                setAllProducts(data.products);
            })
            .catch((error) => {
                console.error("Error fetching products:", error);
            })
            .finally(() => {
                setIsLoading(false);
            });
    }

    useEffect(() => {
        fetchProducts();
    }, []);

    const deleteProduct = async (id) => {
        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) return;
        const idToken = await user.getIdToken();
        await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/delete-product/`, {
            method: 'DELETE',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${idToken}`
            },
            body: JSON.stringify({ id:id }),
        }).then((res) => res.json()).then((data) => {
            const message = data.success ? "Product deleted successfully" : "Error deleting product";
            console.log(message);
            fetchProducts(); // Refresh the product list after deletion
        });
    }

    const handleConfirmDelete = async () => {
        if (selectedProductId !== null) {
            await deleteProduct(selectedProductId);
            setSelectedProductId(null);
            setIsModalOpen(false);
            setIsSuccessModalOpen(true);
        }
    };
    
    const handleCancelDelete = () => {
        setSelectedProductId(null);
        setIsModalOpen(false);
    };

    const handleEditClick = (product) => {
        // Redirect to edit product page
        navigate("/edit-product", { state: { id: product.id } });
        console.log("Edit button clicked");
    };

    const handleSearchChange = (e) => {
        setSearchQuery(e.target.value);
    };

    const filteredProducts = allProducts.filter(product => {
        return product.name.toLowerCase().includes(searchQuery.toLowerCase());
    });

    return (
        <div className="product-list-container">
            {isLoading ? (
                <div className="spinner-container">
                    <div className="spinner"></div>
                </div>
            ) : (
                <>
                    <div className="search-container">
                        <label htmlFor="productSearch">Search by Name:</label>
                        <input 
                            type="text" 
                            id="productSearch" 
                            placeholder="Enter product name..." 
                            value={searchQuery} 
                            onChange={handleSearchChange}
                            className="product-search-input"
                        />
                    </div>
                    <div className="listproduct-allproducts">
                        {filteredProducts.length === 0 ? (
                            <p className="no-products-message">No products found.</p>
                        ) : (
                            <table className="product-table">
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Name</th>
                                        <th>Price</th>
                                        <th>Quantity</th>
                                        <th>Category</th>
                                        <th>Customizable</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredProducts.map((product, index) => (
                                        <tr key={index} className={product.quantity <= product.threshold ? 'low-stock-row' : ''}>
                                            <td><img src={product.image} alt="" className="listproduct-product-icon" /></td>
                                            <td className='listproduct-name'>{product.name}</td>
                                            <td className='listproduct-price'>RM {product.price}</td>
                                            <td className='listproduct-quantity'>{product.quantity}</td>
                                            <td className='listproduct-category'>{product.category}</td>
                                            <td className='listproduct-customizable'>{product.customizable ? "Yes" : "No"}</td>
                                            <td>
                                                <button
                                                    className='edit-button'
                                                    onClick={() => handleEditClick(product)}
                                                >
                                                    Edit
                                                </button>
                                                {product.id !== 1 && product.id !== 2 && product.id !== 3 && (
                                                    <button
                                                        className='delete-button'
                                                        onClick={() => {
                                                            setSelectedProductId(product.id);
                                                            setSelectedProductName(product.name);
                                                            setIsModalOpen(true);
                                                        }}
                                                    >
                                                        Delete
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                    {isModalOpen && (
                        <div className="modal-overlay">
                            <div className="modal">
                                <h2>Delete Product</h2>
                                <p>Are you sure you want to delete this product ({selectedProductName})?</p>
                                <button className="confirm-btn" onClick={handleConfirmDelete} >Yes</button>
                                <button className="cancel-btn" onClick={handleCancelDelete}>No</button>
                            </div>
                        </div>
                    )}
                    {isSuccessModalOpen && (
                        <div className="modal-overlay">
                            <div className="modal">
                                <h2>Product Deleted Successfully</h2>
                                <p>Product ({selectedProductName}) has been deleted successfully</p>
                                <button className="confirm-btn" onClick={() => { setIsSuccessModalOpen(false); setSelectedProductName(null); }}>OK</button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default ProductList;