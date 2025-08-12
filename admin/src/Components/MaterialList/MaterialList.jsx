import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../../firebase';
import './MaterialList.css';

const MaterialList = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
    const [selectedMaterialId, setSelectedMaterialId] = useState(null);
    const [selectedMaterialName, setSelectedMaterialName] = useState(null);
    const navigate = useNavigate();
    const [allMaterials, setAllMaterials] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchMaterials = async () => {
        setIsLoading(true);
        const idToken = await auth.currentUser.getIdToken();
        await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/all-materials`, {
            method: 'GET',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${idToken}`,
            },
        })
            .then((res) => res.json())
            .then((data) => {
                if (data.success) {
                    setAllMaterials(data.materials);
                } else {
                    console.error("Error fetching materials:", data.error);
                }
            })
            .catch((error) => {
                console.error("Error fetching materials:", error);
            })
            .finally(() => {
                setIsLoading(false);
            });
    }

    useEffect(() => {
        fetchMaterials();
    }, []);

    const deleteMaterial = async (id) => {
        const idToken = await auth.currentUser.getIdToken();
        await fetch(`${import.meta.env.VITE_APP_API_BASE_URL}/delete-material/`, {
            method: 'DELETE',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${idToken}`,
            },
            body: JSON.stringify({ id:id }),
        }).then((res) => res.json()).then((data) => {
            const message = data.success ? "Material deleted successfully" : "Error deleting material";
            console.log(message);
            fetchMaterials(); // Refresh the material list after deletion
        });
    }

    const handleConfirmDelete = async () => {
        if (selectedMaterialId !== null) {
            await deleteMaterial(selectedMaterialId);
            setSelectedMaterialId(null);
            setIsModalOpen(false);
            setIsSuccessModalOpen(true);
        }
    };
    
    const handleCancelDelete = () => {
        setSelectedMaterialId(null);
        setIsModalOpen(false);
    };

    const handleEditClick = (material) => {
        // Redirect to edit material page
        navigate("/edit-material", { state: { id: material.id } });
        console.log("Edit button clicked");
    };

    const [searchQuery, setSearchQuery] = useState('');

    const handleSearchChange = (e) => {
        setSearchQuery(e.target.value);
    };

    const filteredMaterials = allMaterials.filter(material => {
        return material.name.toLowerCase().includes(searchQuery.toLowerCase());
    });

    return (
        <div className="material-list-container">
            {isLoading ? (
                <div className="spinner-container">
                    <div className="spinner"></div>
                </div>
            ) : (
                <>
                    <div className="search-container">
                        <label htmlFor="materialSearch">Search by Name:</label>
                        <input 
                            type="text" 
                            id="materialSearch" 
                            placeholder="Enter material name..." 
                            value={searchQuery} 
                            onChange={handleSearchChange}
                            className="material-search-input"
                        />
                    </div>
                    <div className="listmaterial-allmaterials">
                        {filteredMaterials.length === 0 ? (
                            <p className="no-materials-message">No materials found.</p>
                        ) : (
                            <table className="material-table">
                                <thead>
                                    <tr>
                                        <th>Material</th>
                                        <th>Name</th>
                                        <th>Price</th>
                                        <th>Quantity</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredMaterials.map((material, index) => (
                                        <tr key={index} className={material.quantity <= material.threshold ? 'low-stock-row' : ''}>
                                            <td><img src={material.image} alt="" className="listmaterial-material-icon" /></td>
                                            <td className='listmaterial-name'>{material.name}</td>
                                            <td className='listmaterial-price'>RM {material.price}</td>
                                            <td className='listmaterial-quantity'>{material.quantity}</td>
                                            <td className='listmaterial-action'>
                                                <button
                                                    className='edit-button'
                                                    onClick={() => handleEditClick(material)}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    className='delete-button'
                                                    onClick={() => {
                                                        setSelectedMaterialId(material.id);
                                                        setSelectedMaterialName(material.name);
                                                        setIsModalOpen(true);
                                                    }}
                                                >
                                                    Delete
                                                </button>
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
                                <h2>Delete Material</h2>
                                <p>Are you sure you want to delete this material ({selectedMaterialName})?</p>
                                <button className="confirm-btn" onClick={handleConfirmDelete}>Yes</button>
                                <button className="cancel-btn" onClick={handleCancelDelete}>No</button>
                            </div>
                        </div>
                    )}
                     {isSuccessModalOpen && (
                        <div className="modal-overlay">
                            <div className="modal">
                                <h2>Material Deleted Successfully</h2>
                                <p>Material ({selectedMaterialName}) has been deleted successfully</p>
                                <button className="confirm-btn" onClick={() => setIsSuccessModalOpen(false)}>OK</button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default MaterialList;