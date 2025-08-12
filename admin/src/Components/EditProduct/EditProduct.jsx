import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './EditProduct.css';
import uploadIcon from '../../assets/upload-image.png';
import { getAuth } from 'firebase/auth';

const EditProduct = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const productId = location.state?.id;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [image, setImage] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);

    const [allMaterials, setAllMaterials] = useState([]);
    const [selectedMaterials, setSelectedMaterials] = useState([]);

    const [productDetails, setProductDetails] = useState({
        id: "",
        name: "",
        image: "",
        price: "",
        category: "",
        description: "",
        quantity: "",
        customizable: "",
        isDiscounted: "",
        discountedPrice: "",
        threshold: "",
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Get materials
        const fetchMaterials = async () => {
            const auth = getAuth();
            const user = auth.currentUser;
            if (!user) return;
            const idToken = await user.getIdToken();
            fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/all-materials`, {
                headers: { 'Authorization': `Bearer ${idToken}` }
            })
                .then(res => res.json())
                .then(data => setAllMaterials(data.materials))
                .catch(err => console.error("Error fetching materials:", err));
        };
        fetchMaterials();

        // Get product details
        const fetchProduct = async () => {
            setLoading(true);
            const auth = getAuth();
            const user = auth.currentUser;
            if (!user) { setLoading(false); return; }
            const idToken = await user.getIdToken();
            fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/product-details/${productId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`
                }
            })
                .then(res => res.json())
                .then(data => {
                    if (data.success) {
                        const product = data.product;
                        setProductDetails({
                            ...product,
                            customizable:
                                product.customizable === true || product.customizable === "yes"
                                    ? "yes"
                                    : "no",
                            isDiscounted: product.isDiscounted ? "yes" : "no",
                            discountedPrice: product.discountedPrice || "",
                        });
                        setPreviewImage(data.product.image);
                        setSelectedMaterials(data.product.materials || []);
                    } else {
                        console.error('Error fetching product:', data.error);
                    }
                })
                .catch(err => console.error("Error fetching product:", err))
                .finally(() => setLoading(false));
        };
        fetchProduct();
    }, [productId]);

    const changeHandler = (e) => {
        setProductDetails({ ...productDetails, [e.target.name]: e.target.value });
    };

    const imageHandler = (e) => {
        const file = e.target.files[0];
        setImage(file);
        setPreviewImage(URL.createObjectURL(file));
    };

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

    const updateProduct = async () => {
        setLoading(true);
        let updatedProduct = { ...productDetails, materials: selectedMaterials };
        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) { setLoading(false); return; }
        const idToken = await user.getIdToken();

        // Handle image upload if changed
        if (image) {
            const formData = new FormData();
            formData.append('product', image);

            const res = await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/upload-product-image`, {
                method: 'PUT',
                headers: { Accept: 'application/json' },
                body: formData
            });

            const data = await res.json();
            if (data.success) {
                updatedProduct.image = data.image_url;
            }
        }

        // Submit update
        await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/edit-product`, {
            method: "PUT",
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${idToken}` },
            body: JSON.stringify(updatedProduct)
        })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    // Refresh sidebar low stock data
                    refreshSidebarLowStock();
                    setIsModalOpen(true);
                } else {
                    alert("Error: " + data.error);
                }
            })
            .catch(err => console.error("Update error:", err))
            .finally(() => setLoading(false));
    };

    // Function to refresh sidebar low stock data
    const refreshSidebarLowStock = () => {
        // Dispatch a custom event that the sidebar can listen to
        window.dispatchEvent(new CustomEvent('refreshLowStock'));
    };

    const handleBack = () => {
        navigate("/product-list");
    };

    const handleOKClick = () => {
        setIsModalOpen(false);
        navigate("/product-list");
    };

    return (
        <div className='edit-product'>
            {loading ? (
                <div className="spinner-container">
                    <div className="spinner"></div>
                </div>
            ) : (
                <>
                    <h1>Edit Product</h1>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="edit-product-item-field">
                                <p>Product Name</p>
                                <input value={productDetails.name} onChange={changeHandler} type="text" name="name" />
                            </div>
                        </div>
                        <div className="form-column">
                            <div className="edit-product-item-field">
                                <p>Price</p>
                                <input value={productDetails.price} onChange={changeHandler} type="text" name='price' />
                            </div>
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="edit-product-item-field">
                                <p>Quantity</p>
                                <input value={productDetails.quantity} onChange={changeHandler} type="text" name='quantity' />
                            </div>
                        </div>
                        <div className="form-column">
                            <div className="edit-product-item-field">
                                <p>Category</p>
                                <select value={productDetails.category} onChange={changeHandler} name="category" className='edit-product-selector'>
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
                            <div className="edit-product-item-field">
                                <p>Low Stock Threshold</p>
                                <input value={productDetails.threshold} onChange={changeHandler} type="number" name='threshold' min="0" />
                            </div>
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="edit-product-item-field">
                                <p>Is Discounted?</p>
                                <div className="radio-group">
                                    <input
                                        type="radio"
                                        id="discounted-yes"
                                        name="isDiscounted"
                                        value="yes"
                                        checked={productDetails.isDiscounted === "yes"}
                                        onChange={changeHandler}
                                    />
                                    <label htmlFor="discounted-yes">Yes</label>
                                    <input
                                        type="radio"
                                        id="discounted-no"
                                        name="isDiscounted"
                                        value="no"
                                        checked={productDetails.isDiscounted === "no"}
                                        onChange={changeHandler}
                                    />
                                    <label htmlFor="discounted-no">No</label>
                                </div>
                            </div>
                        </div>
                        {productDetails.isDiscounted === "yes" && (
                            <div className="form-column">
                                <div className="edit-product-item-field">
                                    <p>Discounted Price</p>
                                    <input
                                        type="text"
                                        name="discountedPrice"
                                        value={productDetails.discountedPrice}
                                        onChange={changeHandler}
                                        placeholder="Enter discounted price"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="edit-product-item-field">
                                <p>Description</p>
                                <textarea value={productDetails.description} onChange={changeHandler} name="description" rows="5" />
                            </div>
                        </div>
                        <div className="form-column">
                            <div className="edit-product-item-field">
                                <p>Upload Product Image</p>
                                <label htmlFor="file-input">
                                    <img src={previewImage || uploadIcon} alt="Upload" className='thumbnail-upload-product-img' />
                                </label>
                                <input onChange={imageHandler} type="file" id="file-input" accept="image/*" hidden />
                            </div>
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="edit-product-item-field">
                                <p>Customizable</p>
                                <div className="radio-group">
                                    <input
                                        type="radio"
                                        id="customizable-yes"
                                        name="customizable"
                                        value="yes"
                                        checked={productDetails.customizable === "yes"}
                                        onChange={changeHandler}
                                    />
                                    <label htmlFor="customizable-yes">Yes</label>
                                    <input
                                        type="radio"
                                        id="customizable-no"
                                        name="customizable"
                                        value="no"
                                        checked={productDetails.customizable === "no"}
                                        onChange={changeHandler}
                                    />
                                    <label htmlFor="customizable-no">No</label>
                                </div>
                            </div>
                        </div>
                    </div>
                    {productDetails.customizable === "yes" && (
                        <div className="form-row">
                            <div className="form-column">
                                <div className="edit-product-item-field">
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
                    <div className="button-row">
                        <button onClick={handleBack} className='back-button'>Back</button>
                        <button onClick={updateProduct} className='edit-product-button'>Save</button>
                    </div>
                </>
            )}
            {isModalOpen && (
                <div className="edit-product-modal-overlay">
                    <div className="edit-product-modal">
                        <h2>Product Updated</h2>
                        <p>Product {productDetails.name} has been updated successfully!</p>
                        <button className="edit-product-ok-btn" onClick={handleOKClick}>OK</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EditProduct;
