import React from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './AddMaterial.css';
import uploadIcon from '../../assets/upload-image.png';
import { getAuth } from 'firebase/auth';

const AddProduct = () => {

    const [isModalOpen, setIsModalOpen] = useState(false);
    const navigate = useNavigate();
    const [image, setImage] = useState(false);
    const [materialDetails, setMaterialDetails] = useState({
        name: "",
        image: "",
        price: "",
        description: "",
        quantity: "",
        type: "",
        threshold: "",
    });
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const imageHandler = (e) => {
        setImage(e.target.files[0]);
    }

    const changeHandler = (e) => {
        setMaterialDetails({...materialDetails, [e.target.name]:e.target.value})
    };

    const handleOKClick = () => {
        setIsModalOpen(false);
        navigate("/material-list");
    };

    const addProduct = async () => {
        setLoading(true);
        setErrorMessage('');
        console.log(materialDetails);
        let responseData;
        let material = materialDetails;

        let formData = new FormData();
        formData.append('material', image);

        await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/upload-material-image`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
            },
            body: formData,
        }).then((res) => res.json()).then((data) => {responseData=data});

        if(!responseData.success) {
            setErrorMessage(responseData.message || 'Error uploading material image');
            setLoading(false);
            return;
        }

        if(responseData.success)
        {
            material.image = responseData.image_url;
            console.log(material);
            const auth = getAuth();
            const user = auth.currentUser;
            if (user) {
                const idToken = await user.getIdToken();
                await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/add-material`, {
                    method: 'POST',
                    headers: {
                        Accept: 'application/json',
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${idToken}`
                    },
                    body: JSON.stringify(material),
                }).then((res) => res.json()).then((data) => {
                    const message = data.success ? "Material added successfully" : "Error adding material";
                    console.log(message);

                    if (data.success) {
                        // Refresh sidebar low stock data
                        refreshSidebarLowStock();
                        setIsModalOpen(true);
                    } else {
                        setErrorMessage(data.message || message);
                    }
                }).catch(() => {
                    setErrorMessage('Network error while adding material');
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
        <div className='add-material'>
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
                            <div className="add-material-item-field">
                                <p>Material Name</p>
                                <input value={materialDetails.name} onChange={changeHandler} type="text" name="name" placeholder='Enter material name' required />
                            </div>
                        </div>
                        <div className="form-column">
                            <div className="add-material-item-field">
                                <p>Price</p>
                                <input value={materialDetails.old_price} onChange={changeHandler} type="text" name='price' placeholder='Enter material price' required />
                            </div>
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="add-material-item-field">
                                <p>Quantity</p>
                                <input value={materialDetails.quantity} onChange={changeHandler} type="text" name='quantity' placeholder='Enter material quantity' required />
                            </div>
                        </div>
                        <div className="form-column">
                            <div className="add-material-item-field">
                                <p>Material Type</p>
                                <select value={materialDetails.type} onChange={changeHandler} name="type" id="type" className='add-material-selector' required>
                                    <option value="baseMaterial">Base Material</option>
                                    <option value="decoration">Decoration</option>
                                </select>
                            </div>
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="add-material-item-field">
                                <p>Low Stock Threshold</p>
                                <input value={materialDetails.threshold} onChange={changeHandler} type="number" name='threshold' placeholder='Enter low stock threshold' min="0" required />
                            </div>
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="add-material-item-field">
                                <p>Material Description</p>
                                <textarea value={materialDetails.description} onChange={changeHandler} name="description" id="" cols="30" rows="10" placeholder='Enter material description' required></textarea>
                            </div>
                        </div>
                        <div className="form-column">
                            <div className="add-material-item-field">
                                <p>Upload Material Image</p>
                                <label htmlFor="file-input">
                                    <img src={image?URL.createObjectURL(image):uploadIcon} alt="Upload Image" className='thumbnail-upload-material-img'/>
                                </label>
                                <input onChange={imageHandler} type="file" name='image' id="file-input" accept="image/*" hidden required />
                            </div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 16 }}>
                        <button type="submit" className='add-material-button'>Submit</button>
                    </div>
                </form>
            )}
            {isModalOpen && (
                <div className="add-material-modal-overlay">
                    <div className="add-material-modal">
                        <h2>Material Added</h2>
                        <p>Material {materialDetails.name} has been added successfully!</p>
                        <button className="add-material-ok-btn" onClick={handleOKClick}>OK</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AddProduct;