import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './EditMaterial.css';
import uploadIcon from '../../assets/upload-image.png';
import { getAuth } from 'firebase/auth';

const EditMaterial = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const materialId = location.state?.id;

    const [image, setImage] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [materialDetails, setMaterialDetails] = useState({
        id: '',
        name: '',
        price: '',
        quantity: '',
        description: '',
        image: '',
        threshold: '',
    });

    // Fetch material details on mount
    useEffect(() => {
        if (!materialId) return;
        const fetchMaterial = async () => {
            setLoading(true);
            const auth = getAuth();
            const user = auth.currentUser;
            if (!user) { setLoading(false); return; }
            const idToken = await user.getIdToken();
            fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/material-details?id=${materialId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${idToken}`
                }
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setMaterialDetails(data.material);
                    setPreviewImage(data.material.image);
                } else {
                    console.error('Error fetching material:', data.error);
                }
            })
            .catch(err => console.error('Error fetching material:', err))
            .finally(() => setLoading(false));
        };
        fetchMaterial();
    }, [materialId]);

    const changeHandler = (e) => {
        setMaterialDetails({ ...materialDetails, [e.target.name]: e.target.value });
    };

    const imageHandler = (e) => {
        setImage(e.target.files[0]);
        setPreviewImage(URL.createObjectURL(e.target.files[0]));
    };

    const updateMaterial = async () => {
        setLoading(true);
        let updatedMaterial = { ...materialDetails };
        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) { setLoading(false); return; }
        const idToken = await user.getIdToken();

        // Handle image upload if changed
        if (image) {
            const formData = new FormData();
            formData.append('material', image);

            const res = await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/upload-material-image`, {
                method: 'PUT',
                headers: { Accept: 'application/json' },
                body: formData
            });

            const data = await res.json();
            if (data.success) {
                updatedMaterial.image = data.image_url;
            }
        }

        // Submit update
        await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/edit-material`, {
            method: "PUT",
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${idToken}` },
            body: JSON.stringify(updatedMaterial)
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
        navigate("/material-list");
    }

    const handleOKClick = () => {
        setIsModalOpen(false);
        navigate("/material-list");
    };

    return (
        <div className='edit-material'>
            {loading ? (
                <div className="spinner-container">
                    <div className="spinner"></div>
                </div>
            ) : (
                <>
                    <h1>Edit Material</h1>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="edit-material-item-field">
                                <p>Material Name</p>
                                <input value={materialDetails.name} onChange={changeHandler} name="name" />
                            </div>
                        </div>
                        <div className="form-column">
                            <div className="edit-material-item-field">
                                <p>Price</p>
                                <input value={materialDetails.price} onChange={changeHandler} name='price' />
                            </div>
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="edit-material-item-field">
                                <p>Quantity</p>
                                <input value={materialDetails.quantity} onChange={changeHandler} name='quantity' />
                            </div>
                        </div>
                        <div className="form-column">
                            <div className="edit-material-item-field">
                                <p>Material Type</p>
                                <select value={materialDetails.type} onChange={changeHandler} name="type" id="type" className='edit-material-selector'>
                                    <option value="baseMaterial">Base Material</option>
                                    <option value="decoration">Decoration</option>
                                </select>
                            </div>
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="edit-material-item-field">
                                <p>Low Stock Threshold</p>
                                <input value={materialDetails.threshold} onChange={changeHandler} type="number" name='threshold' min="0" />
                            </div>
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-column">
                            <div className="edit-material-item-field">
                                <p>Description</p>
                                <textarea value={materialDetails.description} onChange={changeHandler} name="description" rows="5" />
                            </div>
                        </div>
                        <div className="form-column">
                            <div className="edit-material-item-field">
                                <p>Upload Material Image</p>
                                <label htmlFor="file-input">
                                    <img src={previewImage || uploadIcon} alt="Upload" className='thumbnail-upload-material-img' />
                                </label>
                                <input onChange={imageHandler} type="file" id="file-input" accept="image/*" hidden />
                            </div>
                        </div>
                    </div>
                    <div className="button-row">
                        <button onClick={handleBack} className='back-button'>Back</button>
                        <button onClick={updateMaterial} className='save-material-button'>Save</button>
                    </div>
                </>
            )}
            {isModalOpen && (
                <div className="edit-material-modal-overlay">
                    <div className="edit-material-modal">
                        <h2>Material Updated</h2>
                        <p>Material {materialDetails.name} has been updated successfully!</p>
                        <button className="edit-material-ok-btn" onClick={handleOKClick}>OK</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EditMaterial;
