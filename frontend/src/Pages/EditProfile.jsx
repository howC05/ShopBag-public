import "../Pages/CSS/EditProfile.css";
import React from "react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import { toast } from "react-toastify";

const EditProfile = () => {
    const [userData, setUserData] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [phoneError, setPhoneError] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const idToken = await auth.currentUser.getIdToken(); // Get the Firebase ID token
                const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/user-profile`, {
                    method: "GET",
                    headers: {
                        Accept: "application/json",
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${idToken}`,
                    },
                });
                const data = await response.json();
                setUserData(data.user);
            } catch (error) {
                console.error("Error fetching user data:", error);
                toast.error("Failed to load profile data");
            } finally {
                setIsLoading(false);
            }
        };

        fetchUserData();
    }, []);

    if (isLoading) {
        return (
            <div className="profile-spinner-container">
                <div className="profile-spinner"></div>
            </div>
        );
    }

    const validatePhone = (phone) => {
        if (!phone) return "";
        const phoneRegex = /^\d{10}$/;
        return phoneRegex.test(phone) ? "" : "Phone number must be 10 digits.";
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setUserData((prevData) => ({
            ...prevData,
            [name]: value,
        }));
        if (name === "phone") {
            setPhoneError(validatePhone(value));
        }
    };

    const handleSaveClick = async () => {
        const phoneValidationMsg = validatePhone(userData.phone);
        setPhoneError(phoneValidationMsg);
        if (phoneValidationMsg) {
            return;
        }
        try {
            const idToken = await auth.currentUser.getIdToken(); // Get the Firebase ID token
            console.log("Firebase ID Token:", idToken); // Log the token for debugging

            const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/edit-profile`, {
                method: "PUT",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify(userData),
            });

            setIsLoading(true);
            const data = await response.json();
            if (data.success) {
                setIsLoading(false);
                toast.success("Profile updated successfully!");
                setTimeout(() => {
                    navigate("/user-profile");
                }, 1500);
            } else {
                toast.error("Failed to update profile.");
            }
        } catch (error) {
            console.error("Error updating profile:", error);
            toast.error("An error occurred while updating the profile.");
        }
    };

    const handleCancelClick = () => {
        navigate("/user-profile");
    };

    return (
        <div className="profile-container">
            <h1>Edit Profile Information</h1>
            <div className="profile-info">
                <p>
                    <strong>Email:</strong>
                    <span>
                        {userData.email}
                    </span>
                </p>
                <p>
                    <strong>Username:</strong>
                    <input
                        className="data-value"
                        value={userData.username || ""}
                        name="username"
                        onChange={handleInputChange}
                    />
                </p>
                <p>
                    <strong>Address:</strong>
                    <input
                        className="data-value"
                        value={userData.address || ""}
                        name="address"
                        onChange={handleInputChange}
                    />
                </p>
                <p>
                    <strong>Phone:</strong>
                    <input
                        className="data-value"
                        value={userData.phone || ""}
                        name="phone"
                        onChange={handleInputChange}
                    />
                    {phoneError && (
                    <div className="phone-error-message">{phoneError}</div>
                )}
                </p>
            </div>
            <button className="save-button" onClick={handleSaveClick} disabled={!!phoneError}>
                Save
            </button>
            <button className="cancel-button" onClick={handleCancelClick}>
                Cancel
            </button>
        </div>
    );
};

export default EditProfile;