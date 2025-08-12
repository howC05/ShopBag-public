import React, { createContext, useState, useEffect } from 'react';
import { auth } from '../firebase'; // Import Firebase auth instance
import { onAuthStateChanged } from "firebase/auth";

export const ShopContext = createContext();

export const ShopProvider = ({ children }) => {
  const [allProducts, setAllProducts] = useState([]);
  const [cartItems, setCartItems] = useState([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [productsLoading, setProductsLoading] = useState(true);

  // Fetch products once
  useEffect(() => {
    setProductsLoading(true);
    fetch(`${process.env.REACT_APP_API_BASE_URL}/products`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setAllProducts(data.products);
      })
      .catch(console.error)
      .finally(() => setProductsLoading(false));
  }, []);

  // Dynamically fetch the Firebase ID token
  const getAuthToken = async () => {
    const user = auth.currentUser;
    if (user) {
      return await user.getIdToken();
    }
    return null;
  };

  // Load cart from MongoDB
  const loadCartFromDatabase = async () => {
    const token = await getAuthToken();
    if (!token) {
      setCartItems([]);
      return;
    }

    try {
      const res = await fetch(`${process.env.REACT_APP_API_BASE_URL}/user-profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.user.cartData)) {
        // Only set cart items if they are valid cart items (not just zeros)
        const validCartItems = data.user.cartData.filter(item => 
          item && typeof item === 'object' && item.cartItemId && item.name
        );
        setCartItems(validCartItems);
      } else {
        setCartItems([]); // fallback to empty cart
      }
    } catch (err) {
      console.error('Error loading cart from DB:', err);
      setCartItems([]); // fallback to empty cart on error
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // User is logged in, load cart from DB
        await loadCartFromDatabase();
      } else {
        // User is logged out, clear cart
        setCartItems([]);
      }
      setCartLoaded(true); // Mark cart as loaded after cart data is processed
    });

    return () => unsubscribe();
  }, []);

  // Save cart to MongoDB
  const saveCartToDatabase = async (cartData) => {
    const token = await getAuthToken();
    if (!token) {
      console.warn('User is not authenticated. Cart changes will not be saved to the database.');
      return;
    }

    // Don't save if cartData is empty and we're just loading the page
    if (cartData.length === 0 && !cartLoaded) {
      return;
    }

    try {
      await fetch(`${process.env.REACT_APP_API_BASE_URL}/save-cart`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ cartData }),
      });
    } catch (err) {
      console.error('Error saving cart to DB:', err);
    }
  };

  // Persist cart changes after initial load
  useEffect(() => {
    if (!cartLoaded) return;
    // Only save if cartItems has changed and is not empty
    if (cartItems.length > 0) {
      saveCartToDatabase(cartItems);
    }
  }, [cartItems, cartLoaded]);

  const addToCart = (product) => {
    const normalizedMaterials = [...(product.selectedMaterials || [])]
      .map((mat) => ({
        id: mat.id,
        name: mat.name,
        price: mat.price,
      }))
      .sort((a, b) => a.id - b.id);

    const selectedMaterialsString = JSON.stringify(normalizedMaterials);
    const cartItemId = `${product.id}-${btoa(selectedMaterialsString)}`;

    setCartItems((prev) => {
      const exist = prev.find((i) => i.cartItemId === cartItemId);

      const priceToUse = product.isDiscounted && product.discountedPrice
        ? product.discountedPrice
        : product.price;

      if (exist) {
        return prev.map((i) =>
          i.cartItemId === cartItemId
            ? {
                ...i,
                quantity: i.quantity + 1,
                selectedMaterials: product.selectedMaterials,
                price: product.price,
              }
            : i
        );
      }

      return [
        ...prev,
        {
          cartItemId,
          id: product.id,
          name: product.name,
          price: priceToUse,
          originalPrice: product.price,
          isDiscounted: product.isDiscounted,
          image: product.image,
          quantity: 1,
          customizable: product.customizable,
          selectedMaterials: product.selectedMaterials,
          materialPrice: product.materialPrice,
        },
      ];
    });
  };

  const removeFromCart = async (id) => {
    const token = await getAuthToken();
    
    // Update frontend state first
    setCartItems((prev) => prev.filter((i) => i.cartItemId !== id));

    // Only sync with backend if user is logged in
    if (token) {
      try {
        const updatedCart = cartItems.filter((i) => i.cartItemId !== id);
        await fetch(`${process.env.REACT_APP_API_BASE_URL}/save-cart`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ cartData: updatedCart }),
        });
      } catch (err) {
        console.error('Error removing item from cart in DB:', err);
        // Optionally revert frontend state if backend update fails
        loadCartFromDatabase();
      }
    }
  };

  const updateQuantity = (id, qty) =>
    setCartItems((prev) =>
      prev.map((i) => (i.cartItemId === id ? { ...i, quantity: Math.max(1, qty) } : i))
    );

  const clearCart = () => setCartItems([]);

  const getTotalPrice = () =>
    cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <ShopContext.Provider
      value={{
        allProducts,
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getTotalPrice,
        productsLoading,
        cartLoaded,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
};