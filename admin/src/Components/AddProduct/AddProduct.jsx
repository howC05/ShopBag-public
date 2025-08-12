import React, { useEffect } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './AddProduct.css';
import uploadIcon from '../../assets/upload-image.png';
import { getAuth } from 'firebase/auth';

const AddProduct = () => {

    const navigate = useNavigate();
    const [image, setImage] = useState(false);

    const [allMaterials, setAllMaterials] = useState([]);
    const [selectedMaterials, setSelectedMaterials] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const [productDetails, setProductDetails] = useState({
        name: "",
        image: "",
        old_price: "",
        new_price: "",
        category: "",
        description: "",
        customizable: "",
        isDiscounted: "",
        discountedPrice: "",
        threshold: "",
    });

    const imageHandler = (e) => {
        setImage(e.target.files[0]);
    }

    const changeHandler = (e) => {
        setProductDetails({...productDetails, [e.target.name]:e.target.value})
    };

    const handleOKClick = () => {
        setIsModalOpen(false);
        navigate("/product-list");
    };

    useEffect(() => {
        const fetchMaterials = async () => {
            const auth = getAuth();
            const user = auth.currentUser;
            if (user) {
                const idToken = await user.getIdToken();
                fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/all-materials`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${idToken}`
                    }
                })
                .then(res => res.json())
                .then(data => setAllMaterials(data.materials))
                .catch(err => console.error('Error fetching materials:', err));
            }
        };
        fetchMaterials();
    }, []);

    const handleMaterialCheckbox = (material) => {
        setSelectedMaterials((prev) => {
            const exists = prev.find((m) => m.id === material.id);
            if (exists) {
                return prev.filter((m) => m.id !== material.id);
            } else {
                return [...prev, { id: material.id, name: material.name }];
            }
        });
    };

    const addProduct = async () => {
        setLoading(true);
        setErrorMessage('');
        console.log(productDetails);
        let responseData;
        let product = productDetails;

        let formData = new FormData();
        formData.append('product', image);

        await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/upload-product-image`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
            },
            body: formData,
        }).then((res) => res.json()).then((data) => {responseData=data});

        if(!responseData.success) {
            setErrorMessage(responseData.message || 'Error uploading product image');
            setLoading(false);
            return;
        }

        if(responseData.success)
        {
            product.image = responseData.image_url;
            product.materials = selectedMaterials;
            product.isDiscounted = productDetails.isDiscounted === "yes";
            product.discountedPrice = product.isDiscounted ? Number(productDetails.discountedPrice) : null;

            console.log(product);
            const auth = getAuth();
            const user = auth.currentUser;
            if (user) {
                const idToken = await user.getIdToken();
                await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/add-product`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${idToken}`
                    },
                    body: JSON.stringify(product)
                }).then((res) => res.json()).then((data) => {
                    const message = data.success ? "Product added successfully" : "Error adding product";
                    if (data.success) {
                        // Refresh sidebar low stock data
                        refreshSidebarLowStock();
                        setIsModalOpen(true);
                    } else {
                        setErrorMessage(data.message || message);
                    }
                }).catch(() => {
                    setErrorMessage('Network error while adding product');
                });
            }
        }
        setLoading(false);
    }

    // Function to refresh sidebar low stock data
    const refreshSidebarLowStock = () => {
        // Dispatch a custom event that the sidebar can listen to
        window.dispatchEvent(new CustomEvent('refreshLowStock'));
    };

    return (
        <div className='add-product'>
            {loading ? (
                <div className="spinner-container">
                    <div className="spinner"></div>
                </div>
            ) : (
                <form
                    onSubmit={e => {
                        e.preventDefault();
                        addProduct();
                    }}
                >
                    {errorMessage && <div className="error-message">{errorMessage}</div>}
                    <div className="form-row">
                        <div className="form-column">
                            <div className="add-product-item-field">
                                <p>Product Name</p>
                                <input value={productDetails.name} onChange={changeHandler} type="text" name="name" placeholder='Enter product name' required />
                            </div>
                        </div>
                        <div className="form-column">
                            <div className="add-product-item-field">
                                <p>Price</p>
                                <input value={productDetails.price} onChange={changeHandler} type="text" name='price' placeholder='Enter product price' required />
                            </div>
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="add-product-item-field">
                                <p>Quantity</p>
                                <input value={productDetails.quantity} onChange={changeHandler} type="text" name='quantity' placeholder='Enter product quantity' required />
                            </div>
                        </div>
                        <div className="form-column">
                            <div className="add-product-item-field">
                                <p>Product Category</p>
                                <select value={productDetails.category} onChange={changeHandler} name="category" className='add-product-selector' required>
                                    <option value="">Select a category</option>
                                    <option value="tote-bag">Tote Bag</option>
                                    <option value="cross-body">Cross Body</option>
                                    <option value="envelope bag">Envelope bag</option>
                                    <option value="pouch">Pouch</option>
                                    <option value="purse">Purse</option>
                                </select>
                            </div>
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="add-product-item-field">
                                <p>Low Stock Threshold</p>
                                <input value={productDetails.threshold} onChange={changeHandler} type="number" name='threshold' placeholder='Enter low stock threshold' min="0" required />
                            </div>
                        </div>
                        <div className="form-column">
                            <div className="add-product-item-field">
                                <p>Is Discounted?</p>
                                <div className="radio-group">
                                    <input
                                        type="radio"
                                        id="discounted-yes"
                                        name="isDiscounted"
                                        value="yes"
                                        checked={productDetails.isDiscounted === "yes"}
                                        onChange={changeHandler}
                                        required
                                    />
                                    <label htmlFor="discounted-yes">Yes</label>
                                    <input
                                        type="radio"
                                        id="discounted-no"
                                        name="isDiscounted"
                                        value="no"
                                        checked={productDetails.isDiscounted === "no"}
                                        onChange={changeHandler}
                                        required
                                    />
                                    <label htmlFor="discounted-no">No</label>
                                </div>
                                </div>
                            </div>
                        </div>
                        {productDetails.isDiscounted === "yes" && (
                        <div className="form-row">
                            <div className="form-column">
                                <div className="add-product-item-field">
                                    <p>Discounted Price</p>
                                    <input
                                        type="text"
                                        name="discountedPrice"
                                        placeholder="Enter discounted price"
                                        value={productDetails.discountedPrice}
                                        onChange={changeHandler}
                                        required
                                    />
                                </div>
                                </div>
                            </div>
                        )}
                    <div className="form-row">
                        <div className="form-column">
                            <div className="add-product-item-field">
                                <p>Product Description</p>
                                <textarea value={productDetails.description} onChange={changeHandler} name="description" id="" cols="30" rows="10" placeholder='Enter product description' required></textarea>
                            </div>
                        </div>
                        <div className="form-column">
                            <div className="add-product-item-field">
                                <p>Upload Product Image</p>
                                <label htmlFor="file-input">
                                    <img src={image?URL.createObjectURL(image):uploadIcon} alt="Upload Image" className='thumbnail-upload-product-img'/>
                                </label>
                                <input onChange={imageHandler} type="file" name='image' id="file-input" accept="image/*" hidden required/>
                            </div>
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="add-product-item-field">
                                <p>Customizable</p>
                                <div className="radio-group">
                                    <input checked={productDetails.customizable === "yes"} onChange={changeHandler} type="radio" id="customizable-yes" name="customizable" value="yes" required />
                                    <label htmlFor="customizable-yes">Yes</label>
                                    <input checked={productDetails.customizable === "no"} onChange={changeHandler} type="radio" id="customizable-no" name="customizable" value="no" required />
                                    <label htmlFor="customizable-no">No</label>
                                </div>
                            </div>
                        </div>
                    </div>
                    {productDetails.customizable === "yes" && (
                        <div className="form-row">
                            <div className="form-column">
                                <div className="add-product-item-field">
                                    <p>Select Materials for Customization</p>
                                    <div className="material-checkbox-list">
                                        {allMaterials.map((mat) => (
                                            <div key={mat.id}>
                                                <label>
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedMaterials.some((m) => m.id === mat.id)}
                                                        onChange={() => handleMaterialCheckbox(mat)}
                                                    />
                                                    {mat.name}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 16 }}>
                        <button type="submit" className='add-product-button'>Submit</button>
                    </div>
                </form>
            )}
            {isModalOpen && (
                <div className="add-product-modal-overlay">
                    <div className="add-product-modal">
                        <h2>Product Added</h2>
                        <p>Product {productDetails.name} has been added successfully!</p>
                        <button className="add-product-ok-btn" onClick={handleOKClick}>OK</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AddProduct;