
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Cropper from "react-easy-crop";
import { parseJsonResponse } from "../context/apiHelper";
import { useModal } from "../context/modalContext";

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

function UserProfile() {
  const navigate = useNavigate();
  const { showAlert } = useModal();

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
  const [failedImageSrc, setFailedImageSrc] = useState("");

  // CREATE CROPPED IMAGE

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

  // LOAD USER PROFILE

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

        const data = await parseJsonResponse(response);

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

  // HANDLE INPUT CHANGE

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // HANDLE IMAGE SELECTION

  const handleImageUpload = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showAlert({
        type: "error",
        title: "Invalid File",
        message: "Please select an image file",
      });
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showAlert({
        type: "error",
        title: "File Too Large",
        message: "Image must be smaller than 5 MB",
      });
      e.target.value = "";
      return;
    }

    const token = localStorage.getItem("rhythm-token");

    if (!token) {
      showAlert({
        type: "error",
        title: "Session Required",
        message: "Please log in again",
      });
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

  // UPLOAD CROPPED IMAGE

  const handleCropUpload = async () => {
    if (!cropImage || !croppedAreaPixels) {
      showAlert({
        type: "error",
        title: "Crop Required",
        message: "Please select the crop area",
      });
      return;
    }

    const token = localStorage.getItem("rhythm-token");

    if (!token) {
      showAlert({
        type: "error",
        title: "Session Required",
        message: "Please log in again",
      });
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

      const data = await parseJsonResponse(response);

      if (response.status === 401) {
        localStorage.removeItem("rhythm-token");
        localStorage.removeItem("rhythm-user");
        navigate("/login", { replace: true });
        return;
      }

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

      showAlert({
        type: "success",
        title: "Photo Updated",
        message: "Profile photo updated successfully!",
      });
    } catch (error) {
      console.error("Photo upload error:", error);
      showAlert({
        type: "error",
        title: "Upload Failed",
        message: error.message || "Image upload failed",
      });
    } finally {
      setUploading(false);
    }
  };

  // SAVE PROFILE

  const handleSave = async () => {
    const token = localStorage.getItem("rhythm-token");

    if (!token) {
      showAlert({
        type: "error",
        title: "Session Required",
        message: "Please log in again",
      });
      navigate("/login");
      return;
    }

    if (!form.name.trim() || !form.email.trim()) {
      showAlert({
        type: "error",
        title: "Validation Error",
        message: "Name and email cannot be empty",
      });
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
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
          }),
        }
      );

      const data = await parseJsonResponse(response);

      if (response.status === 401) {
        localStorage.removeItem("rhythm-token");
        localStorage.removeItem("rhythm-user");
        navigate("/login", { replace: true });
        return;
      }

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

      showAlert({
        type: "success",
        title: "Profile Saved",
        message: "Profile updated successfully!",
      });
    } catch (error) {
      console.error("Update Profile Error:", error);
      showAlert({
        type: "error",
        title: "Update Failed",
        message: error.message || "Failed to update profile",
      });
    }
  };

  // LOGOUT

  const handleLogout = () => {
    localStorage.removeItem("rhythm-token");
    localStorage.removeItem("rhythm-user");

    navigate("/login", { replace: true });
  };

  // NAVIGATE TO ORDERS

  const handleMyOrders = () => {
    navigate("/my-orders");
  };

  const handleTrackOrders = () => {
    navigate("/track-orders");
  };

  // UI

  return (
    <div className="min-h-screen py-[60px] px-[5%] max-[768px]:py-[40px] max-[768px]:px-[5%] max-[480px]:py-[30px] max-[480px]:px-[16px] bg-[#080808] text-[#f5f5f5] font-['Inter',sans-serif] box-border">
      <div className="max-w-[1000px] mx-auto">

        {/* PROFILE HEADER */}

        <div className="flex max-[480px]:flex-col justify-between items-center max-[480px]:items-start gap-[20px] mb-[35px]">
          <div>
            <h1 className="text-[32px] max-[768px]:text-[27px] max-[480px]:text-[26px] font-extrabold mt-0 mx-0 mb-[10px] text-[#ffffff]">My Profile</h1>
            <p className="text-[#999999] text-[15px] max-[480px]:text-[14px] m-0">Manage your Rhythm account</p>
          </div>

          {!isEditing ? (
            <button
              className="inline-flex items-center justify-center gap-[9px] max-[480px]:w-full py-[12px] px-[22px] rounded-[10px] text-[14px] font-semibold cursor-pointer transition-all duration-300 bg-[#ff5145] text-[#ffffff] border border-[#ff5145] hover:bg-[#e94338] hover:-translate-y-[2px]"
              onClick={() => setIsEditing(true)}
            >
              <Edit size={18} />
              Edit Profile
            </button>
          ) : (
            <button
              className="inline-flex items-center justify-center gap-[9px] max-[480px]:w-full py-[12px] px-[22px] rounded-[10px] text-[14px] font-semibold cursor-pointer transition-all duration-300 bg-[#222222] text-[#ffffff] border border-[#333333] hover:bg-[#333333] hover:border-[#555555]"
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

        <div className="bg-[#151515] border border-[#292929] rounded-[20px] max-[480px]:rounded-[15px] p-[45px] max-[768px]:py-[30px] max-[768px]:px-[22px] max-[480px]:py-[25px] max-[480px]:px-[16px] max-w-[700px] mx-auto text-center shadow-[0_15px_45px_rgba(0,0,0,0.35)]">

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
            {user.profileImage && failedImageSrc !== user.profileImage ? (
              <img
                src={user.profileImage}
                alt="User profile"
                referrerPolicy="no-referrer"
                onError={() => setFailedImageSrc(user.profileImage)}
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

          <label className="inline-flex items-center justify-center gap-[8px] py-[10px] px-[20px] max-[480px]:py-[10px] max-[480px]:px-[18px] mt-[10px] mx-0 mb-[25px] bg-[#ff5145] text-[#ffffff] border border-[#ff5145] rounded-[8px] text-[14px] max-[480px]:text-[13px] font-semibold leading-[1.4] cursor-pointer transition-all duration-300 hover:bg-[#e94338] hover:border-[#e94338] hover:shadow-[0_5px_15px_rgba(255,81,69,0.25)] hover:-translate-y-[2px] active:translate-y-0 has-[input:disabled]:opacity-60 has-[input:disabled]:cursor-not-allowed has-[input:disabled]:pointer-events-none">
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
              className="hidden"
            />
          </label>

          <h2 className="text-[25px] max-[768px]:text-[22px] font-bold mt-0 mx-0 mb-[8px] text-[#ffffff]">{user.name || "User"}</h2>

          <p className="text-[14px] max-[480px]:text-[13px] text-[#999999] m-0 break-words">
            {user.email || "No email available"}
          </p>

          <div className="w-full h-[1px] bg-[#292929] my-[30px] mx-0"></div>

          {/* EDIT PROFILE */}

          {isEditing ? (
            <div className="flex flex-col gap-[22px] text-left">

              <div className="flex flex-col gap-[9px]">
                <label className="text-[13px] font-semibold text-[#bbbbbb]">Full Name</label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  className="w-full py-[15px] px-[16px] max-[480px]:p-[13px] bg-[#202020] border border-[#333333] rounded-[10px] text-[#ffffff] text-[14px] outline-none transition-all duration-300 placeholder:text-[#666666] focus:border-[#ff5145] focus:shadow-[0_0_0_3px_rgba(255,81,69,0.1)]"
                />
              </div>

              <div className="flex flex-col gap-[9px]">
                <label className="text-[13px] font-semibold text-[#bbbbbb]">Email Address</label>

                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  className="w-full py-[15px] px-[16px] max-[480px]:p-[13px] bg-[#202020] border border-[#333333] rounded-[10px] text-[#ffffff] text-[14px] outline-none transition-all duration-300 placeholder:text-[#666666] focus:border-[#ff5145] focus:shadow-[0_0_0_3px_rgba(255,81,69,0.1)]"
                />
              </div>

              <div className="flex flex-col gap-[9px]">
                <label className="text-[13px] font-semibold text-[#bbbbbb]">Phone Number</label>

                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                  className="w-full py-[15px] px-[16px] max-[480px]:p-[13px] bg-[#202020] border border-[#333333] rounded-[10px] text-[#ffffff] text-[14px] outline-none transition-all duration-300 placeholder:text-[#666666] focus:border-[#ff5145] focus:shadow-[0_0_0_3px_rgba(255,81,69,0.1)]"
                />
              </div>

              <button
                className="w-full flex items-center justify-center gap-[10px] p-[15px] max-[480px]:p-[13px] bg-[#ff5145] border border-[#ff5145] rounded-[10px] text-[#ffffff] text-[15px] font-bold cursor-pointer transition-all duration-300 hover:bg-[#e94338] hover:-translate-y-[2px]"
                onClick={handleSave}
              >
                <Save size={18} />
                Save Changes
              </button>

            </div>
          ) : (
            <div className="flex flex-col gap-[22px] text-left">

              <div className="flex items-center gap-[18px] max-[480px]:gap-[12px] p-[18px] max-[480px]:p-[15px] bg-[#1c1c1c] border border-[#2b2b2b] rounded-[12px] text-[#ff5145] transition-all duration-300 hover:border-[#ff5145] hover:-translate-y-[2px]">
                <Mail size={20} />

                <div>
                  <span className="block text-[12px] text-[#888888] mb-[6px]">Email Address</span>
                  <p className="text-[15px] max-[480px]:text-[13px] text-[#eeeeee] m-0 break-words">{user.email || "Not provided"}</p>
                </div>
              </div>

              <div className="flex items-center gap-[18px] max-[480px]:gap-[12px] p-[18px] max-[480px]:p-[15px] bg-[#1c1c1c] border border-[#2b2b2b] rounded-[12px] text-[#ff5145] transition-all duration-300 hover:border-[#ff5145] hover:-translate-y-[2px]">
                <Phone size={20} />

                <div>
                  <span className="block text-[12px] text-[#888888] mb-[6px]">Phone Number</span>
                  <p className="text-[15px] max-[480px]:text-[13px] text-[#eeeeee] m-0 break-words">{user.phone || "Not provided"}</p>
                </div>
              </div>

            </div>
          )}

          {/* MY SHOPPING */}

          <div className="w-full mt-[32px] max-[600px]:mt-[25px] flex flex-col items-center gap-[14px]">

            <h3 className="text-[#ffffff] text-[26px] max-[600px]:text-[23px] font-bold text-center mt-0 mx-0 mb-[2px] tracking-[0.2px]">My Shopping</h3>

            <button
              type="button"
              className="group w-full max-w-[420px] max-[600px]:max-w-full min-h-[58px] max-[600px]:min-h-[54px] py-0 px-[22px] max-[600px]:px-[17px] flex items-center justify-start gap-[15px] bg-[#1e1e1e] text-[#f5f5f5] border border-[#343434] rounded-[12px] font-['Poppins',sans-serif] text-[15px] max-[600px]:text-[14px] font-medium cursor-pointer transition-all duration-300 hover:bg-[#29201f] hover:border-[#ff6258] hover:text-[#ffffff] hover:-translate-y-[3px] hover:shadow-[0_8px_22px_rgba(255,98,88,0.12)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#ff6258] focus-visible:outline-offset-4"
              onClick={handleMyOrders}
            >
              <Package size={20} className="w-[22px] h-[22px] text-[#ff6258] shrink-0" />
              <span className="flex-1 text-left">My Orders</span>
              <span className="text-[#ff6258] text-[25px] transition-transform duration-300 group-hover:translate-x-[5px]">›</span>
            </button>

            <button
              type="button"
              className="group w-full max-w-[420px] max-[600px]:max-w-full min-h-[58px] max-[600px]:min-h-[54px] py-0 px-[22px] max-[600px]:px-[17px] flex items-center justify-start gap-[15px] bg-[#1e1e1e] text-[#f5f5f5] border border-[#343434] rounded-[12px] font-['Poppins',sans-serif] text-[15px] max-[600px]:text-[14px] font-medium cursor-pointer transition-all duration-300 hover:bg-[#29201f] hover:border-[#ff6258] hover:text-[#ffffff] hover:-translate-y-[3px] hover:shadow-[0_8px_22px_rgba(255,98,88,0.12)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#ff6258] focus-visible:outline-offset-4"
              onClick={handleTrackOrders}
            >
              <Truck size={20} className="w-[22px] h-[22px] text-[#ff6258] shrink-0" />
              <span className="flex-1 text-left">Track My Orders</span>
              <span className="text-[#ff6258] text-[25px] transition-transform duration-300 group-hover:translate-x-[5px]">›</span>
            </button>

          </div>

          {/* LOGOUT */}

          <button
            className="w-full flex items-center justify-center gap-[10px] mt-[30px] p-[15px] max-[480px]:p-[13px] bg-transparent border border-[#3a2525] rounded-[10px] text-[#ff6b61] text-[14px] font-semibold cursor-pointer transition-all duration-300 hover:bg-[rgba(255,81,69,0.1)] hover:border-[#ff5145]"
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
