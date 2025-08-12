import React, { useEffect, useState, useContext, useCallback } from "react";
import { ShopContext } from "../../Context/ShopContext";
import { auth } from "../../firebase";
import { useParams } from "react-router-dom";
import './ProductDetails.css';
import ModelViewer from "../ModelViewer/ModelViewer";
import { toast } from 'react-toastify';

const ProductDetails = () => {
  const { id } = useParams();
  const { addToCart, cartItems } = useContext(ShopContext);
  const [product, setProduct] = useState(null);
  const [selectedMaterials, setSelectedMaterials] = useState([]);
  const [materialDetails, setMaterialDetails] = useState({});
  const [modelColor, setModelColor] = useState('#ffffff');
  const [decorationPositions, setDecorationPositions] = useState({});
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [customText, setCustomText] = useState('');
  const [textColor, setTextColor] = useState('#000000');
  const [textStyle, setTextStyle] = useState('Arial');
  const [textImage, setTextImage] = useState(null);
  const [textPreview, setTextPreview] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showAllReviews, setShowAllReviews] = useState(false);

  useEffect(() => {
    fetch(`${process.env.REACT_APP_API_BASE_URL}/product-details/${id}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setProduct(data.product);
          data.product.materials.forEach(m => fetchMaterialDetails(m.id));
          fetchReviews(id);
        }
      })
      .catch(err => console.error("Error fetching product details:", err))
      .finally(() => setLoading(false));
  }, [id]);

  const fetchMaterialDetails = async (materialId) => {
    try {
      let headers = { 'Content-Type': 'application/json' };
      
      // Only add Authorization header if user is signed in
      if (auth.currentUser) {
        const idToken = await auth.currentUser.getIdToken();
        headers['Authorization'] = `Bearer ${idToken}`;
      }

      const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/material-details?id=${materialId}`, {
        method: 'GET',
        headers
      });

      const data = await response.json();
      if (data.success) {
        setMaterialDetails(prev => ({
          ...prev,
          [materialId]: data.material
        }));
      }
    } catch (err) {
      console.error("Error fetching material details:", err);
    }
  };

  const handleMaterialChange = (e) => {
    const mid = parseInt(e.target.value, 10);
    const material = materialDetails[mid];
    setSelectedMaterials(prev => {
      if (prev.includes(mid)) {
        // Deselect: remove from selected and decoration positions
        setDecorationPositions(prevPositions => {
          const newPositions = { ...prevPositions };
          delete newPositions[mid];
          return newPositions;
        });
        return prev.filter(i => i !== mid);
      } else {
        if (material && material.type !== 'decoration') {
          // Only one base material allowed: remove any previous base material
          const prevDecorations = prev.filter(id => {
            const m = materialDetails[id];
            return m && m.type === 'decoration';
          });
          return [...prevDecorations, mid];
        } else {
          // Decoration/text: just add
          setDecorationPositions(prevPositions => ({
            ...prevPositions,
            [mid]: [0, 0, 0.01]
          }));
          return [...prev, mid];
        }
      }
    });
  };

  // Handle decoration position changes from the ModelViewer
  const handleDecorationPositionChange = useCallback((materialId, newPosition) => {
    setDecorationPositions(prev => ({
      ...prev,
      [materialId]: newPosition
    }));
  }, []);

  const getTotalPrice = () => {
    if (!product) return 0;
    const base = product.isDiscounted ? product.discountedPrice : product.price;
    const extras = selectedMaterials.reduce((sum, mid) => {
      const m = materialDetails[mid];
      return sum + (m?.price || 0);
    }, 0);
    return base + extras;
  };

  // Get selected decorations and base materials separately
  const selectedDecorations = selectedMaterials.filter(materialId => {
    const material = materialDetails[materialId];
    return material && material.type === 'decoration';
  });

  const selectedBaseMaterials = selectedMaterials.filter(materialId => {
    const material = materialDetails[materialId];
    return material && material.type !== 'decoration';
  });

  // Find the first selected base material that has an image
  const selectedMaterialImage = selectedBaseMaterials.length > 0
    ? materialDetails[selectedBaseMaterials[0]]?.image
    : null;

  // Reset decoration positions when product changes
  useEffect(() => {
    setDecorationPositions({});
  }, [id]);

  // Helper to get current quantity in cart for this product/material combo
  const getCartQuantity = () => {
    const normalizedMaterials = JSON.stringify(
      [...(selectedMaterials || [])]
        .map(mid => {
          const mat = materialDetails[mid];
          return mat ? { id: mat.id, name: mat.name, price: mat.price } : { id: mid };
        })
        .sort((a, b) => a.id - b.id)
    );
    const cartItemId = `${product.id}-${btoa(normalizedMaterials)}`;
    const found = cartItems.find(i => i.cartItemId === cartItemId);
    return found ? found.quantity : 0;
  };

  const fetchReviews = async (productId) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/product-reviews/${productId}`);
      const data = await response.json();
      if (data.success) {
        setReviews(data.reviews);
        // Calculate average rating
        const avg = data.reviews.reduce((acc, review) => acc + review.rating, 0) / data.reviews.length;
        setAverageRating(isNaN(avg) ? 0 : avg);
      }
    } catch (err) {
      console.error("Error fetching reviews:", err);
    }
  };

  const handleTextCustomization = async () => {
    if (!customText.trim()) {
      toast.error('Please enter some text');
      return;
    }

    try {
      // Create a canvas to draw the text
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Set canvas size based on text length
      const fontSize = 48; // Fixed medium size
      canvas.width = customText.length * fontSize;
      canvas.height = fontSize * 1.5;
      
      // Configure text style
      ctx.font = `${fontSize}px ${textStyle}`;
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Draw text
      ctx.fillText(customText, canvas.width / 2, canvas.height / 2);
      
      // Convert canvas to blob
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      const file = new File([blob], 'custom-text.png', { type: 'image/png' });
      
      // Upload the text image
      const formData = new FormData();
      formData.append('text', file);
      
      const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/upload-text-image`, {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      if (data.success) {
        // Create a new material for the text
        const newMaterial = {
          id: Date.now(), // Temporary ID
          name: `Custom Text: ${customText}`,
          image: data.image_url,
          price: 0,
          type: 'decoration',
          text: customText,
          color: textColor,
          fontStyle: textStyle
        };
        
        // Add the material to the list
        setMaterialDetails(prev => ({
          ...prev,
          [newMaterial.id]: newMaterial
        }));
        
        // Select the new material
        setSelectedMaterials(prev => [...prev, newMaterial.id]);
        
        // Set default position
        setDecorationPositions(prev => ({
          ...prev,
          [newMaterial.id]: [0, 0, 0.01]
        }));

        // Set the current text image
        setTextImage(newMaterial);
        
        // Clear the form
        setCustomText('');
        setTextColor('#000000');
        setTextStyle('Arial');
        setTextPreview(null);
        
        toast.success('Text customization added successfully');
      } else {
        toast.error('Failed to upload text customization');
      }
    } catch (error) {
      console.error('Error creating text customization:', error);
      toast.error('Failed to create text customization');
    }
  };

  const handleRefresh = () => {
    // Reset all states that affect the 3D model
    setSelectedMaterials([]);
    setDecorationPositions({});
    setTextImage(null);
    setTextPreview(null);
    setCustomText('');
    setTextColor('#000000');
    setTextStyle('Arial');
    setModelColor('#ffffff');
    
    // Force refresh the 3D model
    setRefreshKey(prev => prev + 1);
    
    toast.success('3D model reset to initial state');
  };

  if (loading) {
    return (
      <div className="productdetails-spinner-container">
        <div className="productdetails-spinner"></div>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div className="product-details">
      <div className="product-details-main">
        <div className="product-details-image">
          {product.customizable || product.id === 2 || product.id === 3 ? (
            <ModelViewer 
              key={refreshKey}
              product={product}
              materialColor={modelColor}
              onColorChange={setModelColor}
              textureImage={selectedMaterialImage}
              selectedMaterials={selectedMaterials}
              materialDetails={materialDetails}
              decorationPositions={decorationPositions}
              onDecorationPositionChange={handleDecorationPositionChange}
            />
          ) : (
            <img 
              src={product.image} 
              alt={product.name} 
              className="regular-product-image"
            />
          )}
          {product.customizable || product.id === 2 || product.id === 3 ? (
            <div className="product-details-image-small">
              <small>
                <p>3D model is only for preview purpose, actual product may vary.</p>
              </small>
            </div>
          ) : (
            <div className="product-details-image-small">
              <small>
                <p>Image is only for illustration purpose, actual product may vary.</p>
              </small>
            </div>
          )}
        </div>

        <div className="product-details-info">
          <h2>{product.name}</h2>
          <p><span className="product-category">{product.category}</span></p>

          <div className="product-price">
            <p>Price: RM {product.price.toFixed(2)}</p>
            {product.isDiscounted && product.discountedPrice && (
              <p className="discounted-price">
                Discounted: RM {product.discountedPrice.toFixed(2)}
              </p>
            )}
          </div>
          <div className="stock-quantity">
            <p>Stock left: {product.quantity}</p>
          </div>

          {product.customizable && product.materials.length > 0 && (
            <div className="customization-options-container">
              <h4>Customization Options</h4>
              
              {/* Text Customization Section */}
              <div className="text-customization-section">
                <h3>Add Custom Text<small> (Optional)</small></h3>
                <div className="text-customization-controls">
                  <input
                    type="text"
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    placeholder="Enter your text"
                    className="text-input"
                  />
                  <input
                    type="color"
                    value={textColor}
                    onChange={(e) => setTextColor(e.target.value)}
                    className="color-input"
                  />
                  <select
                    value={textStyle}
                    onChange={(e) => setTextStyle(e.target.value)}
                    className="style-select"
                  >
                    <option value="Arial">Arial</option>
                    <option value="Times New Roman">Times New Roman</option>
                    <option value="Courier New">Courier New</option>
                    <option value="Georgia">Georgia</option>
                    <option value="Verdana">Verdana</option>
                    <option value="Helvetica">Helvetica</option>
                    <option value="Palatino">Palatino</option>
                    <option value="Garamond">Garamond</option>
                    <option value="Bookman">Bookman</option>
                    <option value="Comic Sans MS">Comic Sans MS</option>
                    <option value="Trebuchet MS">Trebuchet MS</option>
                    <option value="Arial Black">Arial Black</option>
                    <option value="Impact">Impact</option>
                    <option value="Lucida Console">Lucida Console</option>
                    <option value="Tahoma">Tahoma</option>
                    <option value="Lucida Sans Unicode">Lucida Sans Unicode</option>
                    <option value="Franklin Gothic Medium">Franklin Gothic Medium</option>
                    <option value="Arial Narrow">Arial Narrow</option>
                    <option value="Brush Script MT">Brush Script MT</option>
                    <option value="Lucida Handwriting">Lucida Handwriting</option>
                    <option value="Copperplate">Copperplate</option>
                    <option value="Papyrus">Papyrus</option>
                    <option value="Fantasy">Fantasy</option>
                    <option value="Cursive">Cursive</option>
                    <option value="Monospace">Monospace</option>
                    <option value="Serif">Serif</option>
                    <option value="Sans-serif">Sans-serif</option>
                  </select>
                  <div className="text-customization-buttons">
                  <button
                    onClick={handleTextCustomization}
                    className="add-text-button"
                    disabled={!customText.trim()}
                  >
                    Add Text
                  </button>
                  <button
                    onClick={handleRefresh}
                    className="refresh-button"
                  >
                    Refresh
                  </button>
                  </div>
                </div>
                {textPreview && (
                  <div className="text-preview">
                    <img src={textPreview} alt="Text Preview" />
                  </div>
                )}
              </div>

              <div className="customization-options">
                {product.materials.map(mat => {
                  const materialDetail = materialDetails[mat.id];
                  const isDecoration = materialDetail && materialDetail.type === 'decoration';
                  const isSelected = selectedMaterials.includes(mat.id);
                  
                  return (
                    <div key={mat.id} className={`customization-option ${isDecoration ? 'decoration-option' : ''}`}>
                      <label>
                        <input
                          type="checkbox"
                          value={mat.id}
                          checked={isSelected}
                          onChange={handleMaterialChange}
                        />
                        <div className="material-info">
                          <span className="material-name">
                            {mat.name}
                            {isDecoration ? (
                              <span className="decoration-badge">Decoration</span>
                            ) : (
                              <span className="material-badge">Material</span>
                            )}
                          </span>
                          <span className="materials-price">
                            RM {materialDetail?.price?.toFixed(2) || '0.00'}
                          </span>
                          <span className="materials-quantity">
                            Stock left: {materialDetail?.quantity || 0}
                          </span>
                          {materialDetail?.image && (
                            <img 
                              src={materialDetail.image} 
                              alt={mat.name}
                              className="material-preview"
                            />
                          )}
                        </div>
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          
          <div className="product-total">
            <h3>Total: RM {getTotalPrice().toFixed(2)}</h3>
          </div>

          <div className="buttons">
            {product.quantity > 0 ? (
              <button
                className="product-details-add-to-cart-btn"
                onClick={async () => {
                  try {
                    if (!product) return;
                    
                    // Check if product is a tote bag and has no base materials selected
                    if (product.category === 'tote-bag') {
                      const hasBaseMaterial = selectedMaterials.some(materialId => {
                        const material = materialDetails[materialId];
                        return material && material.type !== 'decoration';
                      });
                      
                      if (!hasBaseMaterial) {
                        toast.error('Please select one material for the tote bag');
                        return;
                      }
                    }

                    const cartQty = getCartQuantity();
                    // Check product stock
                    if (cartQty + 1 > product.quantity) {
                      toast.error(`Cannot add more than available stock (${product.quantity}) for this product.`);
                      return;
                    }
                    // Check material stock
                    for (const mid of selectedMaterials) {
                      const mat = materialDetails[mid];
                      if (mat && cartQty + 1 > mat.quantity) {
                        toast.error(`Cannot add more than available stock (${mat.quantity}) for material: ${mat.name}`);
                        return;
                      }
                    }
                    const selectedClone = selectedMaterials.map(id => {
                      const material = materialDetails[id];
                      return {
                        id,
                        name: material?.name,
                        price: material?.price || 0,
                        type: material?.type || 'material',
                        image: material?.image || null,
                        text: material?.text || null,
                        color: material?.color || null,
                        fontStyle: material?.fontStyle || null,
                      };
                    });
                    const productClone = {
                      id: product.id,
                      name: product.name,
                      image: product.image,
                      price: getTotalPrice(),
                      originalPrice: product.price,
                      isDiscounted: product.isDiscounted,
                      customizable: product.customizable,
                      materials: product.materials.map(m => ({ ...m })),
                      selectedMaterials: selectedClone,
                      modelColor: modelColor,
                      decorationPositions: { ...decorationPositions },
                      baseTexture: selectedMaterialImage
                    };
                    addToCart(productClone);
                    toast.success('Added to cart successfully!');
                  } catch (error) {
                    console.error('Error adding to cart:', error);
                    toast.error('Failed to add item to cart. Please try again.');
                  }
                }}
              >
                Add to Cart
              </button>
            ) : (
              <button className="product-details-n-a-btn" disabled>
                Out of Stock
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="product-details-bottom">
        {/* Product Description Section */}
        <div className="product-description-section">
          <h3>Product Description</h3>
          <p className="product-description">{product.description}</p>
        </div>

        {/* Reviews Section */}
        <div className="product-reviews-section">
          <h3>Customer Reviews</h3>
          <div className="average-rating">
            <div className="rating-stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  className={`star ${averageRating >= star ? 'filled' : ''}`}
                >
                  ★
                </span>
              ))}
            </div>
            <span className="rating-value">{averageRating.toFixed(1)} out of 5</span>
            <span className="review-count">({reviews.length} reviews)</span>
          </div>

          <div className="reviews-list">
            {(showAllReviews ? reviews : reviews.slice(0, 5)).map((review, index) => (
              <div key={index} className="review-item">
                <div className="review-header">
                  <div className="reviewer-info">
                    <span className="reviewer-name">{review.userName}</span>
                    <div className="review-rating">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span
                          key={star}
                          className={`star ${review.rating >= star ? 'filled' : ''}`}
                        >
                          ★
                        </span>
                      ))}
                    </div>
                  </div>
                  <span className="review-date">
                    {new Date(review.date).toLocaleDateString()}
                  </span>
                </div>
                <p className="review-text">{review.comment}</p>
              </div>
            ))}
            {reviews.length > 5 && !showAllReviews && (
              <button
                className="view-all-reviews-btn"
                onClick={() => setShowAllReviews(true)}
              >
                View All Reviews
              </button>
            )}
            {showAllReviews && reviews.length > 5 && (
              <button
                className="view-less-reviews-btn"
                onClick={() => setShowAllReviews(false)}
              >
                Show Less
              </button>
            )}
            {reviews.length === 0 && (
              <p className="no-reviews">No reviews yet. Be the first to review this product!</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;