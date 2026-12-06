
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Heart,
  ShoppingBag,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Loader2,
} from "lucide-react";

import { useCart } from "../context/cartContext";

function Wishlist() {
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState(null);

  const API_URL = "http://localhost:5000/api";

  // Get the actual product from a wishlist entry
  const getProduct = (item) => {
    return item?.product || item;
  };

  // Get actual product ID
  const getProductId = (item) => {
    const product = getProduct(item);

    return String(
      product?._id ||
      product?.id ||
      item?.productId?._id ||
      item?.productId ||
      ""
    );
  };

  // Authentication headers
  const getAuthHeaders = () => {
    const token = localStorage.getItem("rhythm-token");

    if (!token) {
      throw new Error("Please login to access your wishlist");
    }

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  };

  // Fetch wishlist products
  const fetchWishlist = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("rhythm-token");

      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      const response = await fetch(`${API_URL}/wishlist`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401) {
        localStorage.removeItem("rhythm-token");
        localStorage.removeItem("rhythm-user");

        navigate("/login", { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load wishlist"
        );
      }

      setWishlist(data.wishlist || data.products || []);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  // Load wishlist when page opens
  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  // Navigate to product details
  const handleProductClick = (item) => {
    const product = getProduct(item);
    const productId = getProductId(item);

    if (!productId || productId === "undefined") {
      console.error("Product ID missing:", item);
      return;
    }

    navigate(`/product/${productId}`, {
      state: {
        product,
      },
    });
  };

  // Remove product from wishlist
  const handleRemove = async (item) => {
    const productId = getProductId(item);

    if (!productId) {
      console.error("Product ID missing:", item);
      return;
    }

    try {
      setRemovingId(productId);

      const response = await fetch(
        `${API_URL}/wishlist/${productId}`,
        {
          method: "DELETE",
          headers: getAuthHeaders(),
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
        throw new Error(
          data.message || "Failed to remove product"
        );
      }

      setWishlist((prev) =>
        prev.filter(
          (item) => getProductId(item) !== productId
        )
      );
    } catch (err) {
      alert(err.message || "Unable to remove product");
    } finally {
      setRemovingId(null);
    }
  };

  // Add product to cart
  const handleAddToCart = (item) => {
    const product = getProduct(item);
    const productId = getProductId(item);

    if (!productId || !product) {
      console.error("Product ID missing:", item);
      return;
    }

    if (typeof product.stock === "number" && product.stock <= 0) {
      alert("This product is currently out of stock.");
      return;
    }

    addToCart(product);
    alert(`${product.name || "Product"} added to cart!`);
  };

  // Loading screen
  if (loading) {
    return (
      <div className="flex min-h-[75vh] flex-col items-center justify-center gap-4 bg-[#0d0d0f] p-8 text-zinc-300">
        <Loader2 className="animate-spin text-[#ff5145]" size={40} />
        <p>Loading your wishlist...</p>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="flex min-h-[75vh] flex-col items-center justify-center gap-4 bg-[#0d0d0f] p-8 text-center text-white">
        <Heart size={50} className="text-[#ff5145]" />

        <h2 className="text-2xl font-bold">Unable to load wishlist</h2>
        <p className="text-sm text-zinc-400">{error}</p>

        <button
          onClick={fetchWishlist}
          className="rounded-lg bg-[#ff5145] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e94338] cursor-pointer"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d0d0f] px-[6%] py-10 text-white">
      {/* Header */}
      <div className="mb-9 flex flex-wrap items-center justify-between gap-4 border-b border-[#25252c] pb-6">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 rounded-lg border border-[#303038] bg-[#16161a] px-4 py-2 text-sm text-zinc-200 transition hover:border-[#ff5145] hover:text-[#ff5145] cursor-pointer"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#ff5145]/12 text-[#ff5145]">
            <Heart size={26} fill="currentColor" />
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              MY <span className="text-[#ff5145]">WISHLIST</span>
            </h1>

            <p className="text-xs sm:text-sm text-zinc-400">
              Your favorite products, all in one place.
            </p>
          </div>
        </div>

        <div className="rounded-full border border-[#303038] bg-[#16161a] px-4 py-1.5 text-xs font-bold tracking-wider text-zinc-300">
          {wishlist.length} ITEMS
        </div>
      </div>

      {/* Wishlist Products */}
      {wishlist.length > 0 ? (
        <div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {wishlist.map((item) => {
              const product = getProduct(item);
              const productId = getProductId(item);

              return (
                <div
                  key={productId || item._id}
                  onClick={() => handleProductClick(item)}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#292930] bg-[#151519] transition hover:border-[#ff5145]/60"
                >
                  {/* Product Image */}
                  <div className="relative flex h-60 items-center justify-center bg-[#1c1c22] p-5">
                    <img
                      src={
                        product.image ||
                        product.imageUrl ||
                        "/placeholder.png"
                      }
                      alt={product.name}
                      className="max-h-full max-w-full object-contain transition duration-300 group-hover:scale-105"
                    />

                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-[10px] font-bold tracking-wider text-[#ff5145]">
                      <Heart size={12} fill="currentColor" />
                      SAVED
                    </span>
                  </div>

                  {/* Product Information */}
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-[11px] font-bold tracking-wider text-[#ff5145] uppercase">
                      {product.brand || "RHYTHM"}
                    </p>

                    <h3 className="mt-1 text-base font-bold text-white">
                      {product.name}
                    </h3>

                    <p className="mt-0.5 text-xs text-zinc-400">
                      {product.category}
                    </p>

                    <div className="mt-3 text-lg font-bold text-white">
                      ₹{Number(product.price || 0).toLocaleString("en-IN")}
                    </div>

                    {/* Product Actions */}
                    <div className="mt-auto flex items-center gap-2.5 pt-5">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleAddToCart(item);
                        }}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#ff5145] py-2.5 text-xs font-bold tracking-wider text-white transition hover:bg-[#e94338] cursor-pointer"
                      >
                        <ShoppingBag size={16} />
                        ADD TO CART
                      </button>

                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleRemove(item);
                        }}
                        disabled={removingId === productId}
                        title="Remove from wishlist"
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 transition hover:bg-red-600 hover:text-white disabled:opacity-50 cursor-pointer"
                      >
                        {removingId === productId ? (
                          <Loader2 size={18} className="animate-spin" />
                        ) : (
                          <Trash2 size={18} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Continue Shopping */}
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#292930] bg-[#151519] p-6">
            <p className="text-sm text-zinc-300">
              Keep exploring and find something you love.
            </p>

            <button
              onClick={() => navigate("/products")}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ff5145] px-5 py-3 text-xs font-bold tracking-wider text-white hover:bg-[#e94338] cursor-pointer"
            >
              CONTINUE SHOPPING
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      ) : (
        /* Empty Wishlist */
        <div className="mx-auto my-12 max-w-md rounded-2xl border border-[#292930] bg-[#151519] p-10 text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#ff5145]/12 text-[#ff5145]">
            <Heart size={44} />
          </div>

          <h2 className="text-2xl font-extrabold text-white">
            YOUR WISHLIST IS <span className="text-[#ff5145]">EMPTY</span>
          </h2>

          <p className="mt-2.5 text-sm text-zinc-400">
            You haven't saved anything yet.
            Explore our collection and add your favorites.
          </p>

          <button
            onClick={() => navigate("/products")}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#ff5145] px-6 py-3 text-xs font-bold tracking-wider text-white hover:bg-[#e94338] cursor-pointer"
          >
            EXPLORE PRODUCTS
            <ArrowRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

export default Wishlist;
