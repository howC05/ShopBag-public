import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { auth } from '../../firebase';
import './OrderDetails.css';
import ModelViewer from '../ModelViewer/ModelViewer.jsx';

const OrderDetails = () => {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [orderStatus, setOrderStatus] = useState('');
    const [itemStatuses, setItemStatuses] = useState({});
    const [isUpdating, setIsUpdating] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [materialDetails, setMaterialDetails] = useState({});
    const [showModelModal, setShowModelModal] = useState(false);
    const [modalModelItem, setModalModelItem] = useState(null);

    const orderStatusOptions = [
        'placed',
        'in progress',
        'completed',
        'shipped',
        'on-delivery',
        'delivered',
        'received',
        'cancelled',
        'refunded',
    ];

    const productStatusOptions = [
        'placed',
        'in progress',
        'completed'
    ];

    useEffect(() => {
        const fetchOrderDetails = async () => {
            try {
                const idToken = await auth.currentUser.getIdToken();
                const response = await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/order-details/${orderId}`, {
                    headers: {
                        'Authorization': `Bearer ${idToken}`
                    }
                });

                if (!response.ok) {
                    throw new Error('Failed to fetch order details');
                }

                const data = await response.json();
                if (data.success) {
                    setOrder(data.order);
                    setOrderStatus(data.order.status);
                    // Initialize item statuses
                    const initialItemStatuses = {};
                    data.order.items.forEach((item, index) => {
                        initialItemStatuses[index] = item.status;
                    });
                    setItemStatuses(initialItemStatuses);
                } else {
                    throw new Error(data.error || 'Failed to fetch order details');
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        const fetchMaterials = async () => {
            try {
                const idToken = await auth.currentUser.getIdToken();
                const res = await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/all-materials`, {
                    method: 'GET',
                    headers: {
                        Accept: 'application/json',
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${idToken}`,
                    },
                });
                const data = await res.json();
                if (data.success) {
                    // Build materialDetails map by id
                    const details = {};
                    data.materials.forEach(mat => {
                        details[mat.id] = mat;
                    });
                    setMaterialDetails(details);
                }
            } catch {
                // Optionally handle error
            }
        };

        fetchOrderDetails();
        fetchMaterials();
    }, [orderId]);

    const handleBack = () => {
        navigate('/order-list');
    };

    const handleOrderStatusChange = (newStatus) => {
        setOrderStatus(newStatus);
    };

    const handleProductStatusChange = (itemIndex, newStatus) => {
        setItemStatuses(prev => ({
            ...prev,
            [itemIndex]: newStatus
        }));
    };

    const handleOKClick = () => {
        setIsModalOpen(false);
        navigate('/order-list');
    };

    const handleUpdateStatuses = async () => {
        setIsUpdating(true);
        try {
            const idToken = await auth.currentUser.getIdToken();

            // Debug: Log the payload being sent
            console.log('Updating order status payload:', { orderId, status: orderStatus });

            // Update order status
            const orderResponse = await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/update-order-status`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${idToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    orderId,
                    status: orderStatus 
                })
            });

            if (!orderResponse.ok) {
                throw new Error('Failed to update order status');
            }

            // Update product statuses
            const productPromises = Object.entries(itemStatuses).map(([index, status]) => {
                const payload = {
                    orderId,
                    itemIndex: parseInt(index, 10),
                    status
                };
                console.log('Updating product status:', payload);
                return fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/update-product-status`, {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${idToken}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                });
            });

            await Promise.all(productPromises);

            // Update local state
            setOrder(prev => ({
                ...prev,
                status: orderStatus,
                items: prev.items.map((item, idx) => ({
                    ...item,
                    status: itemStatuses[idx] || item.status
                }))
            }));

            setIsModalOpen(true);
        } catch (err) {
            setError(err.message);
            alert('Failed to update statuses: ' + err.message);
        } finally {
            setIsUpdating(false);
        }
    };

    if (loading) {
        return (
            <div className="spinner-container">
                <div className="spinner"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="order-details-container">
                <div className="error">Error: {error}</div>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="order-details-container">
                <div className="error">Order not found</div>
            </div>
        );
    }

    return (
        <div className="order-details-container">
            <div className="order-header">
                <div className="header-left">
                    <h1>Order Details</h1>
                </div>
                <div className="order-status">
                    <select 
                        value={orderStatus}
                        onChange={(e) => handleOrderStatusChange(e.target.value)}
                        className="status-select"
                    >
                        {orderStatusOptions.map(status => (
                            <option key={status} value={status}>
                                {status.charAt(0).toUpperCase() + status.slice(1)}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="order-info">
                <div className="info-section">
                    <h2>Order Information</h2>
                    <p><strong>Order ID:</strong> {order.orderId}</p>
                    <p><strong>Order Date:</strong> {new Date(order.createdAt).toLocaleDateString() + " " + new Date(order.createdAt).toLocaleTimeString()}</p>
                    {order.receivedAt && (
                        <p><strong>Received on:</strong> {new Date(order.receivedAt).toLocaleDateString() + " " + new Date(order.receivedAt).toLocaleTimeString()}</p>
                    )}
                    <p><strong>Total Amount:</strong> RM {order.totalAmount.toFixed(2)}</p>
                </div>

                <div className="info-section">
                    <h2>Customer Information</h2>
                    <p><strong>Email:</strong> {order.userEmail}</p>
                    <p><strong>Username:</strong> {order.username}</p>
                    <p><strong>Phone:</strong> {order.phone}</p>
                    <p><strong>Address:</strong> {order.address}</p>
                </div>
            </div>

            <div className="order-items-section">
                <h2>Order Items</h2>
                <div className="order-items-list">
                    {order.items.map((item, index) => (
                        <div key={index} className="order-item-card">
                            <div className="order-item-main">
                                <div className="product-status">
                                    <select 
                                        value={itemStatuses[index]}
                                        onChange={(e) => handleProductStatusChange(index, e.target.value)}
                                        className="status-select"
                                    >
                                        {productStatusOptions.map(status => (
                                            <option key={status} value={status}>
                                                {status.charAt(0).toUpperCase() + status.slice(1)}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="order-item-image">
                                    {/* Render ModelViewer for tote bag (id 1) */}
                                    {item.id === 1 && (
                                        <div style={{ marginBottom: '10px', position: 'relative', height: 220 }}>
                                            {(() => {
                                                let selectedMaterialIds = [];
                                                let updatedMaterialDetails = { ...materialDetails };
                                                if (item.selectedMaterials) {
                                                    item.selectedMaterials.forEach(mat => {
                                                        // If this is a custom text material
                                                        if (mat.name && mat.name.startsWith('Custom Text')) {
                                                            const textMaterialId = mat._id || mat.id || 'customText';
                                                            updatedMaterialDetails[textMaterialId] = {
                                                                id: textMaterialId,
                                                                type: 'text',
                                                                text: mat.text || (mat.name.replace('Custom Text: ', '')),
                                                                color: mat.color || '#000000',
                                                                fontSize: 48,
                                                                fontStyle: mat.fontStyle || 'Arial',
                                                            };
                                                            selectedMaterialIds.push(textMaterialId);
                                                        } else {
                                                            // Find by name in materialDetails
                                                            const found = Object.values(materialDetails).find(m => m.name === mat.name);
                                                            if (found) {
                                                                selectedMaterialIds.push(found.id);
                                                            }
                                                        }
                                                    });
                                                }
                                                const baseMaterial = selectedMaterialIds
                                                    .map(id => updatedMaterialDetails[id])
                                                    .find(mat => mat && mat.type !== 'decoration' && mat.type !== 'text');
                                                const textureImage = baseMaterial?.image || null;
                                                const materialColor = baseMaterial?.color || null;
                                                return (
                                                    <>
                                                        <div style={{ width: '100%', height: '100%' }}>
                                                            <ModelViewer
                                                                product={item}
                                                                materialColor={materialColor}
                                                                textureImage={textureImage}
                                                                selectedMaterials={selectedMaterialIds}
                                                                materialDetails={updatedMaterialDetails}
                                                                decorationPositions={{}}
                                                            />
                                                        </div>
                                                        <button
                                                            style={{ position: 'absolute', top: 8, right: 8, zIndex: 2, padding: '4px 10px', fontSize: 12, borderRadius: 4, border: 'none', background: '#007bff', color: '#fff', cursor: 'pointer' }}
                                                            onClick={() => { setShowModelModal(true); setModalModelItem(item); }}
                                                        >
                                                            Enlarge
                                                        </button>
                                                    </>
                                                );
                                            })()}
                                        </div>
                                    )}
                                    <img src={item.image} alt={item.name} />
                                </div>
                                <div className="order-item-details">
                                    <h3>{item.name}</h3>
                                    <p><strong>Quantity:</strong> {item.quantity}</p>
                                    <p><strong>Price:</strong> RM {item.price.toFixed(2)}</p>
                                    {item.selectedMaterials && item.selectedMaterials.length > 0 && (
                                        <div className="customizations">
                                            <h4>Customizations:</h4>
                                            <ul>
                                                {item.selectedMaterials.map((mat, idx) => (
                                                    <li key={idx}>
                                                        {mat.name} - RM {mat.price.toFixed(2)}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="update-section">
                <div className="button-group">
                    <button 
                        className="cancel-btn" 
                        onClick={handleBack}
                    >
                        Cancel
                    </button>
                    <button 
                        className="save-btn" 
                        onClick={handleUpdateStatuses}
                        disabled={isUpdating}
                    >
                        {isUpdating ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </div>
            {isModalOpen && (
                <div className="order-status-modal-overlay">
                    <div className="order-status-modal">
                        <h2>Status Updated</h2>
                        <p>Status for order {order.orderId} has been updated successfully!</p>
                        <button className="order-status-ok-btn" onClick={handleOKClick}>OK</button>
                    </div>
                </div>
            )}
            {showModelModal && modalModelItem && (
                <div className="model-modal" onClick={() => setShowModelModal(false)}>
                    <div className="model-modal-content" onClick={e => e.stopPropagation()} style={{ padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {(() => {
                            let selectedMaterialIds = [];
                            let updatedMaterialDetails = { ...materialDetails };
                            if (modalModelItem.selectedMaterials) {
                                modalModelItem.selectedMaterials.forEach(mat => {
                                    if (mat.name && mat.name.startsWith('Custom Text')) {
                                        const textMaterialId = mat._id || mat.id || 'customText';
                                        updatedMaterialDetails[textMaterialId] = {
                                            id: textMaterialId,
                                            type: 'text',
                                            text: mat.text || (mat.name.replace('Custom Text: ', '')),
                                            color: mat.color || '#000000',
                                            fontSize: 48,
                                            fontStyle: mat.fontStyle || 'Arial',
                                        };
                                        selectedMaterialIds.push(textMaterialId);
                                    } else {
                                        const found = Object.values(materialDetails).find(m => m.name === mat.name);
                                        if (found) {
                                            selectedMaterialIds.push(found.id);
                                        }
                                    }
                                });
                            }
                            const baseMaterial = selectedMaterialIds
                                .map(id => updatedMaterialDetails[id])
                                .find(mat => mat && mat.type !== 'decoration' && mat.type !== 'text');
                            const textureImage = baseMaterial?.image || null;
                            const materialColor = baseMaterial?.color || null;
                            return (
                                <div style={{ width: '100%', height: '100%' }}>
                                    <ModelViewer
                                        product={modalModelItem}
                                        materialColor={materialColor}
                                        textureImage={textureImage}
                                        selectedMaterials={selectedMaterialIds}
                                        materialDetails={updatedMaterialDetails}
                                        decorationPositions={{}}
                                    />
                                </div>
                            );
                        })()}
                        <button
                            className="modal-close-image"
                            style={{ position: 'absolute', top: 10, right: 10, zIndex: 10, background: '#fff', border: 'none', borderRadius: '50%', width: 32, height: 32, fontSize: 18, cursor: 'pointer' }}
                            onClick={() => setShowModelModal(false)}
                            aria-label="Close"
                        >
                            &times;
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrderDetails;
