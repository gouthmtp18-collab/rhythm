
import React, { useState, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

import {
  Music2,
  Search,
  ShoppingBag,
  Heart,
  UserRound,
  Menu,
  X,
} from "lucide-react";

import { useCart } from "../context/cartContext";
import { useWishlist } from "../context/wishlistContext";
import {
  clearCustomerSession,
  isTokenExpired,
  parseJsonResponse,
} from "../context/apiHelper";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileImage, setProfileImage] = useState("");
  const [failedImageSrc, setFailedImageSrc] = useState("");
  const navigate = useNavigate();

const [search, setSearch] = useState("");
const [searchOpen, setSearchOpen] = useState(false);

useEffect(() => {
  const loadProfileImage = async () => {
    const token = localStorage.getItem("rhythm-token");

    let savedUser = {};

    try {
      savedUser = JSON.parse(
        localStorage.getItem("rhythm-user") || "{}"
      );

      setProfileImage(savedUser.profileImage || "");
    } catch (error) {
      console.error("Error loading saved user:", error);
    }

    if (!token || isTokenExpired(token)) {
      if (token) {
        localStorage.removeItem("rhythm-token");
        localStorage.removeItem("rhythm-user");
      }
      setProfileImage("");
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

      if (response.status === 401) {
        clearCustomerSession();
        setProfileImage("");
        return;
      }

      if (!response.ok) {
        return;
      }

      const data = await parseJsonResponse(response);

      if (data.success && data.user) {
        setProfileImage(data.user.profileImage || "");

        localStorage.setItem(
          "rhythm-user",
          JSON.stringify({
            ...savedUser,
            ...data.user,
          })
        );
      }
    } catch (error) {
      console.error("Navbar profile error:", error);
    }
  };

  loadProfileImage();

  window.addEventListener("profileUpdated", loadProfileImage);
  window.addEventListener("storage", loadProfileImage);

  return () => {
    window.removeEventListener("profileUpdated", loadProfileImage);
    window.removeEventListener("storage", loadProfileImage);
  };
}, []);


  // Get cart items and wishlist count from Context
  const { cartItems } = useCart();
  const { wishlistCount } = useWishlist();

  // Calculate total quantity in cart
  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <header className="w-full h-[85px] max-[768px]:h-[75px] px-[6%] max-[1024px]:px-[4%] max-[768px]:px-[5%] flex items-center justify-between bg-[#080808] border-b border-[rgba(255,255,255,0.08)] sticky top-0 z-[1000]">

      {/* LOGO */}
      <Link
        to="/"
        onClick={closeMenu}
        className="flex items-center gap-[12px] max-[480px]:gap-[8px] no-underline text-[#ffffff]"
      >
        <div className="w-[44px] h-[44px] max-[768px]:w-[40px] max-[768px]:h-[40px] max-[480px]:w-[35px] max-[480px]:h-[35px] flex items-center justify-center bg-[#ff5145] text-[#ffffff] rounded-[12px]">
          <Music2 size={25} />
        </div>

        <span className="text-[22px] max-[768px]:text-[19px] max-[480px]:text-[16px] font-extrabold tracking-[2px] max-[480px]:tracking-[1px] flex flex-col">
          RHYTHM
          <small className="mt-[3px] text-[8px] max-[480px]:text-[7px] font-medium tracking-[1.5px] text-[#888888]">
            YOUR SOUND. YOUR STYLE.
          </small>
        </span>
      </Link>

      {/* DESKTOP NAVIGATION */}
      <nav
        className={`flex items-center gap-[35px] max-[1024px]:gap-[22px] max-[768px]:absolute max-[768px]:top-[75px] max-[768px]:left-0 max-[768px]:w-full max-[768px]:py-[25px] max-[768px]:px-[5%] max-[768px]:flex-col max-[768px]:items-start max-[768px]:gap-[22px] max-[768px]:bg-[#101010] max-[768px]:border-b max-[768px]:border-[rgba(255,255,255,0.08)] ${
          menuOpen ? "max-[768px]:flex" : "max-[768px]:hidden"
        }`}
      >

        <NavLink
          to="/home"
          className={({ isActive }) =>
            `no-underline text-[14px] max-[768px]:text-[15px] font-medium transition-colors duration-300 ease-in-out hover:text-[#ff5145] ${
              isActive ? "text-[#ff5145]" : "text-[#a5a5a5]"
            }`
          }
          onClick={closeMenu}
        >
          Home
        </NavLink>

        <NavLink
          to="/products"
          className={({ isActive }) =>
            `no-underline text-[14px] max-[768px]:text-[15px] font-medium transition-colors duration-300 ease-in-out hover:text-[#ff5145] ${
              isActive ? "text-[#ff5145]" : "text-[#a5a5a5]"
            }`
          }
          onClick={closeMenu}
        >
          Products
        </NavLink>

        <NavLink
          to="/home#brands"
          className="text-[#a5a5a5] no-underline text-[14px] max-[768px]:text-[15px] font-medium transition-colors duration-300 ease-in-out hover:text-[#ff5145]"
          onClick={closeMenu}
        >
          About
        </NavLink>

        <NavLink
          to="/home#contact"
          className="text-[#a5a5a5] no-underline text-[14px] max-[768px]:text-[15px] font-medium transition-colors duration-300 ease-in-out hover:text-[#ff5145]"
          onClick={closeMenu}
        >
          Contact
        </NavLink>

      </nav>

      {/* NAVBAR ACTIONS */}
      <div className="flex items-center gap-[22px] max-[1024px]:gap-[16px] max-[768px]:gap-[15px] max-[480px]:gap-[12px]">

        {/* SEARCH */}
        <div>

          {!searchOpen ? (
            <button
              type="button"
              title="Search products"
              onClick={() => setSearchOpen(true)}
              className="w-[40px] h-[40px] flex items-center justify-center text-[#ffffff] cursor-pointer bg-transparent border-0 p-0 box-border"
            >
              <Search size={21} color="white" />
            </button>
          ) : (
            <form
              className="flex items-center gap-[8px]"
              onSubmit={(e) => {
                e.preventDefault();

                const searchValue = search.trim();

                if (searchValue) {
                  navigate(
                    `/products?search=${encodeURIComponent(searchValue)}`
                  );

                  setSearchOpen(false);
                  setSearch("");
                  closeMenu();
                }
              }}
            >
              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
                className="w-[180px] py-[10px] px-[12px] rounded-[8px] border border-[#ff5145] outline-none bg-[#1c1c20] text-[#ffffff]"
              />

              <button
                type="submit"
                title="Search"
                className="flex items-center justify-center text-white cursor-pointer bg-transparent border-0 p-0"
              >
                <Search size={21} />
              </button>

              <button
                type="button"
                title="Close search"
                onClick={() => {
                  setSearchOpen(false);
                  setSearch("");
                }}
                className="flex items-center justify-center text-white cursor-pointer bg-transparent border-0 p-0"
              >
                <X size={21} />
              </button>
            </form>
          )}

        </div>

        {/* WISHLIST */}
        <Link
          to="/wishlist"
          title="Wishlist"
          className="relative flex items-center justify-center text-[#ffffff] no-underline transition-colors duration-300 ease-in-out hover:text-[#ff5145]"
        >
          <Heart size={21} />

          {wishlistCount > 0 && (
            <span className="absolute -top-[9px] -right-[10px] min-w-[18px] h-[18px] px-[4px] flex items-center justify-center bg-[#ff5145] text-[#ffffff] rounded-full text-[10px] font-bold">
              {wishlistCount}
            </span>
          )}
        </Link>

        {/* CART */}
        <Link
          to="/cart"
          title="Cart"
          className="relative flex items-center justify-center text-[#ffffff] no-underline transition-colors duration-300 ease-in-out hover:text-[#ff5145]"
        >
          <ShoppingBag size={21} />

          {cartCount > 0 && (
            <span className="absolute -top-[9px] -right-[10px] min-w-[18px] h-[18px] px-[4px] flex items-center justify-center bg-[#ff5145] text-[#ffffff] rounded-full text-[10px] font-bold">
              {cartCount}
            </span>
          )}
        </Link>

        {/* USER PROFILE */}
        <Link
          to="/profile"
          title="Profile"
          className="relative w-[42px] h-[42px] min-w-[42px] flex items-center justify-center shrink-0 text-[#ffffff] no-underline transition-colors duration-300 ease-in-out hover:text-[#ff5145]"
        >
          {profileImage && failedImageSrc !== profileImage ? (
            <img
              src={profileImage}
              alt="User Profile"
              referrerPolicy="no-referrer"
              onError={() => setFailedImageSrc(profileImage)}
              className="w-[42px] h-[42px] min-w-[42px] max-w-[42px] rounded-full object-cover object-center block border-2 border-[#ff5145]"
            />
          ) : (
            <UserRound size={21} />
          )}
        </Link>

        {/* MOBILE MENU BUTTON */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
          className="hidden max-[768px]:flex items-center justify-center bg-transparent border-0 text-[#ffffff] cursor-pointer"
        >
          {menuOpen ? <X size={25} /> : <Menu size={25} />}
        </button>

      </div>

    </header>
  );
}

export default Navbar;
