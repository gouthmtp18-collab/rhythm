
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

import "../style//componentcss/Navbar.css";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileImage, setProfileImage] = useState("");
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

    if (!token) {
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

      if (!response.ok) {
        return;
      }

      const data = await response.json();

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

  return () => {
    window.removeEventListener("profileUpdated", loadProfileImage);
  };
}, []);


  // Get cart items from CartContext
  const { cartItems } = useCart();

  // Calculate total quantity in cart
  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <header className="rhythm-navbar">

      {/* LOGO */}
      <Link to="/" className="navbar-logo" onClick={closeMenu}>
        <div className="navbar-logo-icon">
          <Music2 size={25} />
        </div>

        <span>
          RHYTHM
          <small>YOUR SOUND. YOUR STYLE.</small>
        </span>
      </Link>

      {/* DESKTOP NAVIGATION */}
      <nav className={`navbar-links ${menuOpen ? "active" : ""}`}>

        <NavLink
          to="/home"
          className={({ isActive }) =>
            isActive ? "nav-link active-link" : "nav-link"
          }
          onClick={closeMenu}
        >
          Home
        </NavLink>

        <NavLink
          to="/products"
          className={({ isActive }) =>
            isActive ? "nav-link active-link" : "nav-link"
          }
          onClick={closeMenu}
        >
          Products
        </NavLink>

        <NavLink
          to="/about"
          className={({ isActive }) =>
            isActive ? "nav-link active-link" : "nav-link"
          }
          onClick={closeMenu}
        >
          About
        </NavLink>

        <NavLink
          to="/contact"
          className={({ isActive }) =>
            isActive ? "nav-link active-link" : "nav-link"
          }
          onClick={closeMenu}
        >
          Contact
        </NavLink>

      </nav>

      {/* NAVBAR ACTIONS */}
      <div className="navbar-actions">

        

{/* SEARCH */}
<div className="navbar-search-container">

  {!searchOpen ? (
    <button
      type="button"
      title="Search products"
      onClick={() => setSearchOpen(true)}
      style={{
        all: "unset",
        width: "40px",
        height: "40px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#ffffff",
        cursor: "pointer",
        background: "transparent",
        boxSizing: "border-box",
      }}
    >
      <Search size={21} color="white" />
    </button>
  ) : (
    <form
      className="navbar-search-form"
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
      style={{
        display: "flex",
        alignItems: "center",
        gap: "8px",
      }}
    >
      <input
        type="text"
        placeholder="Search products..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        autoFocus
        style={{
          width: "180px",
          padding: "10px 12px",
          borderRadius: "8px",
          border: "1px solid #ff5145",
          outline: "none",
          background: "#1c1c20",
          color: "#ffffff",
        }}
      />

      <button
        type="submit"
        title="Search"
        style={{
          all: "unset",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
          cursor: "pointer",
        }}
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
        style={{
          all: "unset",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
          cursor: "pointer",
        }}
      >
        <X size={21} />
      </button>
    </form>
  )}

</div>


        {/* WISHLIST */}
        <Link to="/wishlist" className="navbar-icon" title="Wishlist">
          <Heart size={21} />
        </Link>

        {/* CART */}
        <Link to="/cart" className="navbar-icon cart-icon" title="Cart">
          <ShoppingBag size={21} />

          {cartCount > 0 && (
            <span className="cart-count">
              {cartCount}
            </span>
          )}
        </Link>

       
{/* USER PROFILE */}
<Link
  to="/profile"
  className="navbar-icon navbar-profile-link"
  title="Profile"
  style={{
    width: "42px",
    height: "42px",
    minWidth: "42px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  }}
>
  {profileImage ? (
    <img
      src={profileImage}
      alt="User Profile"
      style={{
        width: "42px",
        height: "42px",
        minWidth: "42px",
        maxWidth: "42px",
        borderRadius: "50%",
        objectFit: "cover",
        objectPosition: "center",
        display: "block",
        border: "2px solid #ff5145",
      }}
    />
  ) : (
    <UserRound size={21} />
  )}
</Link>


        {/* MOBILE MENU BUTTON */}
        <button
          className="mobile-menu-btn"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? <X size={25} /> : <Menu size={25} />}
        </button>

      </div>

    </header>
  );
}

export default Navbar;
