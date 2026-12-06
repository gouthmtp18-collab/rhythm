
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
    <header className="sticky top-0 z-[1000] flex h-[75px] md:h-[85px] w-full items-center justify-between border-b border-white/8 bg-[#080808] px-[5%] lg:px-[6%]">
      {/* LOGO */}
      <Link
        to="/"
        onClick={closeMenu}
        className="flex items-center gap-2 sm:gap-3 text-white no-underline"
      >
        <div className="flex h-9 w-9 sm:h-10 sm:w-10 md:h-11 md:w-11 items-center justify-center rounded-xl bg-[#ff5145] text-white">
          <Music2 size={24} />
        </div>

        <span className="flex flex-col text-base sm:text-[19px] md:text-[22px] font-extrabold tracking-[1px] sm:tracking-[2px] leading-none">
          RHYTHM
          <small className="mt-1 text-[7px] sm:text-[8px] font-medium tracking-[1.5px] text-[#888888]">
            YOUR SOUND. YOUR STYLE.
          </small>
        </span>
      </Link>

      {/* NAVIGATION */}
      <nav
        className={`${
          menuOpen ? "flex" : "hidden"
        } md:flex absolute md:static top-[75px] left-0 w-full md:w-auto flex-col md:flex-row items-start md:items-center gap-5 md:gap-[22px] lg:gap-[35px] bg-[#101010] md:bg-transparent px-[5%] py-6 md:p-0 border-b md:border-none border-white/8`}
      >
        <NavLink
          to="/home"
          className={({ isActive }) =>
            `text-[15px] md:text-sm font-medium transition-colors ${
              isActive
                ? "text-[#ff5145]"
                : "text-[#a5a5a5] hover:text-[#ff5145]"
            }`
          }
          onClick={closeMenu}
        >
          Home
        </NavLink>

        <NavLink
          to="/products"
          className={({ isActive }) =>
            `text-[15px] md:text-sm font-medium transition-colors ${
              isActive
                ? "text-[#ff5145]"
                : "text-[#a5a5a5] hover:text-[#ff5145]"
            }`
          }
          onClick={closeMenu}
        >
          Products
        </NavLink>

        <NavLink
          to="/home#brands"
          className="text-[15px] md:text-sm font-medium text-[#a5a5a5] hover:text-[#ff5145] transition-colors"
          onClick={closeMenu}
        >
          About
        </NavLink>

        <NavLink
          to="/home#contact"
          className="text-[15px] md:text-sm font-medium text-[#a5a5a5] hover:text-[#ff5145] transition-colors"
          onClick={closeMenu}
        >
          Contact
        </NavLink>
      </nav>

      {/* NAVBAR ACTIONS */}
      <div className="flex items-center gap-3 sm:gap-4 lg:gap-[22px]">
        {/* SEARCH */}
        <div className="flex items-center">
          {!searchOpen ? (
            <button
              type="button"
              title="Search products"
              onClick={() => setSearchOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-transparent text-white transition-colors hover:text-[#ff5145] cursor-pointer"
            >
              <Search size={21} />
            </button>
          ) : (
            <form
              className="flex items-center gap-2"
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
                className="w-[140px] sm:w-[180px] rounded-lg border border-[#ff5145] bg-[#1c1c20] px-3 py-2 text-sm text-white outline-none placeholder-zinc-400"
              />

              <button
                type="submit"
                title="Search"
                className="flex items-center justify-center text-white hover:text-[#ff5145] cursor-pointer"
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
                className="flex items-center justify-center text-white hover:text-[#ff5145] cursor-pointer"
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
          className="relative flex items-center justify-center text-white transition-colors hover:text-[#ff5145]"
        >
          <Heart size={21} />
        </Link>

        {/* CART */}
        <Link
          to="/cart"
          title="Cart"
          className="relative flex items-center justify-center text-white transition-colors hover:text-[#ff5145]"
        >
          <ShoppingBag size={21} />

          {cartCount > 0 && (
            <span className="absolute -top-2.5 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#ff5145] px-1 text-[10px] font-bold text-white">
              {cartCount}
            </span>
          )}
        </Link>

        {/* USER PROFILE */}
        <Link
          to="/profile"
          title="Profile"
          className="flex h-[42px] w-[42px] min-w-[42px] shrink-0 items-center justify-center text-white transition hover:text-[#ff5145]"
        >
          {profileImage ? (
            <img
              src={profileImage}
              alt="User Profile"
              className="block h-[42px] w-[42px] min-w-[42px] rounded-full border-2 border-[#ff5145] object-cover object-center transition-transform hover:scale-105"
            />
          ) : (
            <UserRound size={21} />
          )}
        </Link>

        {/* MOBILE MENU BUTTON */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
          className="flex md:hidden items-center justify-center bg-transparent text-white cursor-pointer"
        >
          {menuOpen ? <X size={25} /> : <Menu size={25} />}
        </button>
      </div>
    </header>
  );
}

export default Navbar;
