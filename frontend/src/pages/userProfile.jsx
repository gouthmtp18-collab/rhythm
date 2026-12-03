
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Cropper from "react-easy-crop";

import {
  UserRound,
  Mail,
  Phone,
  Edit,
  Save,
  X,
  LogOut,
  Camera,
  Package,
  Truck,
} from "lucide-react";

import "../style/pagescss/userProfile.css";

function UserProfile() {
  const navigate = useNavigate();

  const [cropImage, setCropImage] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  const [user, setUser] = useState({
    name: "",
    email: "",
    phone: "",
    profileImage: "",
  });

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);

  // =====================================
  // CREATE CROPPED IMAGE
  // =====================================

  const createCroppedImage = (imageSrc, pixelCrop) => {
    return new Promise((resolve, reject) => {
      const image = new Image();

      image.onload = () => {
        const canvas = document.createElement("canvas");

        canvas.width = pixelCrop.width;
        canvas.height = pixelCrop.height;

        const ctx = canvas.getContext("2d");

        if (!ctx) {
          reject(new Error("Could not crop image"));
          return;
        }

        ctx.drawImage(
          image,
          pixelCrop.x,
          pixelCrop.y,
          pixelCrop.width,
          pixelCrop.height,
          0,
          0,
          pixelCrop.width,
          pixelCrop.height
        );

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error("Could not create cropped image"));
            }
          },
          "image/jpeg",
          0.92
        );
      };

      image.onerror = () => {
        reject(new Error("Could not load selected image"));
      };

      image.src = imageSrc;
    });
  };

  // =====================================
  // LOAD USER PROFILE
  // =====================================

  useEffect(() => {
    const loadProfile = async () => {
      const savedUser = localStorage.getItem("rhythm-user");

      if (savedUser) {
        try {
          const cachedUser = JSON.parse(savedUser);

          setUser((prev) => ({
            ...prev,
            ...cachedUser,
          }));

          setForm({
            name: cachedUser.name || "",
            email: cachedUser.email || "",
            phone: cachedUser.phone || "",
          });
        } catch (error) {
          console.error("Invalid saved user data:", error);
        }
      }

      const token = localStorage.getItem("rhythm-token");

      if (!token) {
        navigate("/login");
        return;
      }

      try {
        const response = await fetch(
          "http://localhost:5000/api/auth/profile",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (response.status === 401) {
          localStorage.removeItem("rhythm-token");
          localStorage.removeItem("rhythm-user");
          navigate("/login", { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Failed to load profile");
        }

        const profile = data.user;

        if (!profile) {
          throw new Error("Profile data not found");
        }

        const loadedUser = {
          name: profile.name || "",
          email: profile.email || "",
          phone: profile.phone || "",
          profileImage: profile.profileImage || "",
        };

        setUser(loadedUser);

        setForm({
          name: loadedUser.name,
          email: loadedUser.email,
          phone: loadedUser.phone,
        });

        localStorage.setItem(
          "rhythm-user",
          JSON.stringify(loadedUser)
        );
      } catch (error) {
        console.error("Load Profile Error:", error);
      }
    };

    loadProfile();
  }, [navigate]);

  useEffect(() => {
    if (!cropImage) return;
    return () => {
      URL.revokeObjectURL(cropImage);
    };
  }, [cropImage]);

  // =====================================
  // HANDLE INPUT CHANGE
  // =====================================

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // =====================================
  // HANDLE IMAGE SELECTION
  // =====================================

  const handleImageUpload = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Image must be smaller than 5 MB");
      e.target.value = "";
      return;
    }

    const token = localStorage.getItem("rhythm-token");

    if (!token) {
      alert("Please log in again");
      navigate("/login");
      e.target.value = "";
      return;
    }

    const imageUrl = URL.createObjectURL(file);

    setCropImage(imageUrl);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);

    e.target.value = "";
  };

  // =====================================
  // UPLOAD CROPPED IMAGE
  // =====================================

  const handleCropUpload = async () => {
    if (!cropImage || !croppedAreaPixels) {
      alert("Please select the crop area");
      return;
    }

    const token = localStorage.getItem("rhythm-token");

    if (!token) {
      alert("Please log in again");
      navigate("/login");
      return;
    }

    try {
      setUploading(true);

      const croppedBlob = await createCroppedImage(
        cropImage,
        croppedAreaPixels
      );

      const croppedFile = new File(
        [croppedBlob],
        "profile-photo.jpg",
        { type: "image/jpeg" }
      );

      const formData = new FormData();

      formData.append("file", croppedFile);
      formData.append(
        "upload_preset",
        import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
      );

      const cloudName =
        import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;

      if (!cloudName || !import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET) {
        throw new Error("Cloudinary configuration is missing");
      }

      const cloudinaryResponse = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const cloudinaryData = await cloudinaryResponse.json();

      if (!cloudinaryResponse.ok) {
        throw new Error(
          cloudinaryData.error?.message ||
          "Cloudinary upload failed"
        );
      }

      const imageUrl = cloudinaryData.secure_url;

      const response = await fetch(
        "http://localhost:5000/api/auth/profile",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            profileImage: imageUrl,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to update profile photo"
        );
      }

      setUser((prevUser) => ({
        ...prevUser,
        profileImage: imageUrl,
      }));

      let savedUser = {};
      try {
        savedUser = JSON.parse(
          localStorage.getItem("rhythm-user") || "{}"
        );
      } catch {
        savedUser = {};
      }

      localStorage.setItem(
        "rhythm-user",
        JSON.stringify({
          ...savedUser,
          profileImage: imageUrl,
        })
      );

      window.dispatchEvent(new Event("profileUpdated"));

      URL.revokeObjectURL(cropImage);
      setCropImage(null);

      alert("Profile photo updated successfully!");
    } catch (error) {
      console.error("Photo upload error:", error);
      alert(error.message || "Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  // =====================================
  // SAVE PROFILE
  // =====================================

  const handleSave = async () => {
    const token = localStorage.getItem("rhythm-token");

    if (!token) {
      alert("Please log in again");
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/profile",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            phone: form.phone,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to update profile"
        );
      }

      const updatedUser = {
        ...user,
        name: form.name,
        email: form.email,
        phone: form.phone,
      };

      setUser(updatedUser);

      localStorage.setItem(
        "rhythm-user",
        JSON.stringify(updatedUser)
      );

      window.dispatchEvent(new Event("profileUpdated"));

      setIsEditing(false);

      alert("Profile updated successfully!");
    } catch (error) {
      console.error("Update Profile Error:", error);
      alert(error.message || "Failed to update profile");
    }
  };

  // =====================================
  // LOGOUT
  // =====================================

  const handleLogout = () => {
    localStorage.removeItem("rhythm-token");
    localStorage.removeItem("rhythm-user");

    navigate("/login", { replace: true });
  };

  // =====================================
  // NAVIGATE TO ORDERS
  // =====================================

  const handleMyOrders = () => {
    navigate("/my-orders");
  };

  const handleTrackOrders = () => {
    navigate("/track-orders");
  };

  // =====================================
  // UI
  // =====================================

  return (
    <div className="profile-page">
      <div className="profile-container">

        {/* PROFILE HEADER */}

        <div className="profile-header">
          <div>
            <h1>My Profile</h1>
            <p>Manage your Rhythm account</p>
          </div>

          {!isEditing ? (
            <button
              className="profile-edit-btn"
              onClick={() => setIsEditing(true)}
            >
              <Edit size={18} />
              Edit Profile
            </button>
          ) : (
            <button
              className="profile-cancel-btn"
              onClick={() => {
                setForm({
                  name: user.name,
                  email: user.email,
                  phone: user.phone,
                });

                setIsEditing(false);
              }}
            >
              <X size={18} />
              Cancel
            </button>
          )}
        </div>

        {/* PROFILE CARD */}

        <div className="profile-card">

          {/* PROFILE PHOTO */}

          <div
            style={{
              width: "120px",
              height: "120px",
              borderRadius: "50%",
              overflow: "hidden",
              margin: "0 auto 15px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#ff5145",
              flexShrink: 0,
            }}
          >
            {user.profileImage ? (
              <img
                src={user.profileImage}
                alt="User profile"
                style={{
                  width: "120px",
                  height: "120px",
                  objectFit: "cover",
                  objectPosition: "center",
                  borderRadius: "50%",
                  display: "block",
                }}
              />
            ) : (
              <UserRound size={50} />
            )}
          </div>

          {/* CHANGE PHOTO */}

          <label className="change-photo-btn">
            <Camera size={16} />

            <span>
              {uploading ? "Uploading..." : "Change Photo"}
            </span>

            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={uploading}
              hidden
            />
          </label>

          <h2>{user.name || "User"}</h2>

          <p className="profile-email">
            {user.email || "No email available"}
          </p>

          <div className="profile-divider"></div>

          {/* EDIT PROFILE */}

          {isEditing ? (
            <div className="profile-form">

              <div className="profile-input-group">
                <label>Full Name</label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                />
              </div>

              <div className="profile-input-group">
                <label>Email Address</label>

                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                />
              </div>

              <div className="profile-input-group">
                <label>Phone Number</label>

                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                />
              </div>

              <button
                className="profile-save-btn"
                onClick={handleSave}
              >
                <Save size={18} />
                Save Changes
              </button>

            </div>
          ) : (
            <div className="profile-details">

              <div className="profile-detail">
                <Mail size={20} />

                <div>
                  <span>Email Address</span>
                  <p>{user.email || "Not provided"}</p>
                </div>
              </div>

              <div className="profile-detail">
                <Phone size={20} />

                <div>
                  <span>Phone Number</span>
                  <p>{user.phone || "Not provided"}</p>
                </div>
              </div>

            </div>
          )}

          {/* MY SHOPPING */}

          <div className="profile-shopping">

            <h3>My Shopping</h3>

            <button
              type="button"
              className="profile-shopping-btn"
              onClick={handleMyOrders}
            >
              <Package size={20} />
              <span>My Orders</span>
              <span className="shopping-arrow">›</span>
            </button>

            <button
              type="button"
              className="profile-shopping-btn"
              onClick={handleTrackOrders}
            >
              <Truck size={20} />
              <span>Track My Orders</span>
              <span className="shopping-arrow">›</span>
            </button>

          </div>

          {/* LOGOUT */}

          <button
            className="profile-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            Logout
          </button>

        </div>

        {/* CROP PHOTO MODAL */}

        {cropImage && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 99999,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              padding: "20px",
              background: "rgba(0, 0, 0, 0.85)",
              backdropFilter: "blur(8px)",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "460px",
                padding: "28px",
                background: "#18181c",
                color: "#ffffff",
                border: "1px solid #303036",
                borderRadius: "20px",
                boxShadow: "0 25px 80px rgba(0,0,0,0.7)",
              }}
            >
              <h2
                style={{
                  margin: "0 0 8px",
                  textAlign: "center",
                  fontSize: "24px",
                  color: "#ffffff",
                }}
              >
                Crop Profile Photo
              </h2>

              <p
                style={{
                  margin: "0 0 22px",
                  textAlign: "center",
                  color: "#a1a1aa",
                  fontSize: "14px",
                }}
              >
                Move and zoom your photo
              </p>

              {/* CROP AREA */}

              <div
                style={{
                  position: "relative",
                  width: "100%",
                  height: "320px",
                  overflow: "hidden",
                  background: "#080808",
                  border: "1px solid #303036",
                  borderRadius: "14px",
                }}
              >
                <Cropper
                  image={cropImage}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  cropShape="round"
                  showGrid={false}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={(area, areaPixels) => {
                    setCroppedAreaPixels(areaPixels);
                  }}
                />
              </div>

              {/* ZOOM */}

              <div style={{ marginTop: "22px" }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: "12px",
                    color: "#d4d4d8",
                    fontSize: "14px",
                    fontWeight: "600",
                  }}
                >
                  Zoom
                </label>

                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.1"
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  style={{
                    width: "100%",
                    accentColor: "#ff5145",
                    cursor: "pointer",
                  }}
                />
              </div>

              {/* MODAL BUTTONS */}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "12px",
                  marginTop: "26px",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(cropImage);
                    setCropImage(null);
                  }}
                  disabled={uploading}
                  style={{
                    padding: "12px 18px",
                    background: "#303036",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "9px",
                    fontSize: "14px",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleCropUpload}
                  disabled={uploading}
                  style={{
                    padding: "12px 18px",
                    background: "#ff5145",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "9px",
                    fontSize: "14px",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  {uploading ? "Uploading..." : "Crop & Upload"}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default UserProfile;
