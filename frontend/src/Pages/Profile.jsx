import "../Pages/CSS/Profile.css";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import { signOut } from "firebase/auth";

const Profile = () => {
    const [userData, setUserData] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const idToken = await auth.currentUser.getIdToken(); // Get the Firebase ID token
                console.log("Firebase ID Token:", idToken);
                const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/user-profile`, {
                    method: "GET",
                    headers: {
                        Accept: "application/json",
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${idToken}`,
                    },
                });

                if (response.status === 401) {
                    // Redirect to login if unauthorized
                    navigate("/sign-up");
                    return;
                }

                const data = await response.json();
                if (data.success) {
                    setUserData(data.user);
                } else {
                    console.error("Error fetching user data:", data.errors);
                }
            } catch (error) {
                // If fetch fails (e.g., server is down), sign out the user
                console.error("Error fetching user data:", error);
                await signOut(auth); // Log out the user
                navigate("/sign-up"); // Redirect to login page
            } finally {
                setIsLoading(false);
            }
        };

        fetchUserData();
    }, [navigate]);

    if (isLoading) {
        return (
            <div className="profile-spinner-container">
                <div className="profile-spinner"></div>
            </div>
        );
    }

    // Handle edit button click
    const handleEditClick = () => {
        // Redirect to edit profile page
        navigate("/edit-profile", { state: { userData } });
        console.log("Edit button clicked");
    };

    return (
        <div className="profile-container">
            <h1>Profile Information</h1>
            <div className="profile-info">
                <p><strong>Email:</strong> <span className="data-value">{userData.email}</span></p>
                <p><strong>Username:</strong> <span className="data-value">{userData.username}</span></p>
                <p><strong>Address:</strong> <span className="data-value">{userData.address || "Not provided"}</span></p>
                <p><strong>Phone:</strong> <span className="data-value">{userData.phone || "Not provided"}</span></p>
            </div>
            <button className="edit-button" onClick={handleEditClick}>Edit</button>
        </div>
    );
};

export default Profile;