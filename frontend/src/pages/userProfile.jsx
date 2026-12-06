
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

  // UPLOAD CROPPED IMAGE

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

  // SAVE PROFILE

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
    <div className="min-h-screen bg-[#0d0d0f] px-[5%] py-10 text-white">
      <div className="mx-auto max-w-[680px]">
        {/* PROFILE HEADER */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white">My Profile</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Manage your Rhythm account
            </p>
          </div>

          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#ff5145] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#e94338] cursor-pointer"
            >
              <Edit size={18} />
              Edit Profile
            </button>
          ) : (
            <button
              onClick={() => {
                setForm({
                  name: user.name,
                  email: user.email,
                  phone: user.phone,
                });

                setIsEditing(false);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-[#34343c] bg-[#1a1a20] px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-[#ff5145] cursor-pointer"
            >
              <X size={18} />
              Cancel
            </button>
          )}
        </div>

        {/* PROFILE CARD */}
        <div className="rounded-2xl border border-[#292930] bg-[#151519] p-6 sm:p-9 text-center">
          {/* PROFILE PHOTO */}
          <div className="mx-auto mb-4 flex h-[120px] w-[120px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#ff5145] text-white">
            {user.profileImage ? (
              <img
                src={user.profileImage}
                alt="User profile"
                className="block h-[120px] w-[120px] rounded-full object-cover object-center"
              />
            ) : (
              <UserRound size={50} />
            )}
          </div>

          {/* CHANGE PHOTO */}
          <label className="mb-5 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#32323a] bg-[#1d1d22] px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:border-[#ff5145] hover:text-[#ff5145]">
            <Camera size={16} />

            <span>{uploading ? "Uploading..." : "Change Photo"}</span>

            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={uploading}
              hidden
            />
          </label>

          <h2 className="text-2xl font-bold text-white">
            {user.name || "User"}
          </h2>

          <p className="mt-1 text-sm text-zinc-400">
            {user.email || "No email available"}
          </p>

          <div className="my-7 h-px bg-[#282830]" />

          {/* EDIT PROFILE */}
          {isEditing ? (
            <div className="space-y-4 text-left">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Full Name
                </label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-[#34343c] bg-[#0e0e11] px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Email Address
                </label>

                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  className="w-full rounded-xl border border-[#34343c] bg-[#0e0e11] px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Phone Number
                </label>

                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                  className="w-full rounded-xl border border-[#34343c] bg-[#0e0e11] px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
                />
              </div>

              <button
                onClick={handleSave}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#ff5145] py-3.5 text-sm font-bold text-white transition hover:bg-[#e94338] cursor-pointer"
              >
                <Save size={18} />
                Save Changes
              </button>
            </div>
          ) : (
            <div className="space-y-3 text-left">
              <div className="flex items-center gap-4 rounded-xl border border-[#27272e] bg-[#111114] p-4">
                <Mail size={20} className="text-[#ff5145] shrink-0" />

                <div>
                  <span className="block text-xs text-zinc-500">
                    Email Address
                  </span>
                  <p className="text-sm font-medium text-white">
                    {user.email || "Not provided"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-[#27272e] bg-[#111114] p-4">
                <Phone size={20} className="text-[#ff5145] shrink-0" />

                <div>
                  <span className="block text-xs text-zinc-500">
                    Phone Number
                  </span>
                  <p className="text-sm font-medium text-white">
                    {user.phone || "Not provided"}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* MY SHOPPING */}
          <div className="mt-8 space-y-3 text-left">
            <h3 className="text-xs font-bold tracking-widest text-zinc-400 uppercase">
              My Shopping
            </h3>

            <button
              type="button"
              onClick={handleMyOrders}
              className="flex w-full items-center gap-3.5 rounded-xl border border-[#292930] bg-[#111114] px-4 py-3.5 text-sm font-semibold text-white transition hover:border-[#ff5145] cursor-pointer"
            >
              <Package size={20} className="text-[#ff5145]" />
              <span>My Orders</span>
              <span className="ml-auto text-lg text-zinc-400">›</span>
            </button>

            <button
              type="button"
              onClick={handleTrackOrders}
              className="flex w-full items-center gap-3.5 rounded-xl border border-[#292930] bg-[#111114] px-4 py-3.5 text-sm font-semibold text-white transition hover:border-[#ff5145] cursor-pointer"
            >
              <Truck size={20} className="text-[#ff5145]" />
              <span>Track My Orders</span>
              <span className="ml-auto text-lg text-zinc-400">›</span>
            </button>
          </div>

          {/* LOGOUT */}
          <button
            onClick={handleLogout}
            className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 py-3.5 text-sm font-semibold text-red-400 transition hover:bg-red-600 hover:text-white cursor-pointer"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>

        {/* CROP PHOTO MODAL */}
        {cropImage && (
          <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/85 p-5 backdrop-blur-sm">
            <div className="w-full max-w-[460px] rounded-[20px] border border-[#303036] bg-[#18181c] p-7 text-white shadow-[0_25px_80px_rgba(0,0,0,0.7)]">
              <h2 className="mb-2 text-center text-2xl font-bold text-white">
                Crop Profile Photo
              </h2>

              <p className="mb-5 text-center text-sm text-zinc-400">
                Move and zoom your photo
              </p>

              {/* CROP AREA */}
              <div className="relative h-80 w-full overflow-hidden rounded-[14px] border border-[#303036] bg-[#080808]">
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
              <div className="mt-5">
                <label className="mb-3 block text-sm font-semibold text-zinc-300">
                  Zoom
                </label>

                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.1"
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full cursor-pointer accent-[#ff5145]"
                />
              </div>

              {/* MODAL BUTTONS */}
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(cropImage);
                    setCropImage(null);
                  }}
                  disabled={uploading}
                  className="rounded-[9px] bg-[#303036] px-4 py-3 text-sm font-semibold text-white hover:bg-[#3e3e46] disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleCropUpload}
                  disabled={uploading}
                  className="rounded-[9px] bg-[#ff5145] px-4 py-3 text-sm font-semibold text-white hover:bg-[#e94338] disabled:opacity-50 cursor-pointer"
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
