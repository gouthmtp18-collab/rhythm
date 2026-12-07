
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
import { parseJsonResponse } from "../context/apiHelper";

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

      const data = await parseJsonResponse(response);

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

      const data = await parseJsonResponse(response);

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
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-[18px] bg-[#0d0d0f] text-[#88888f]">
        <Loader2 className="text-[#ff5145] animate-spin" size={40} />
        <p>Loading your wishlist...</p>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-[15px] p-[30px] bg-[#0d0d0f] text-[#88888f] text-center">
        <Heart size={50} className="text-[#ff5145]" />

        <h2 className="m-0 text-[#ffffff]">Unable to load wishlist</h2>
        <p className="m-0 text-[14px]">{error}</p>

        <button
          onClick={fetchWishlist}
          className="mt-[15px] py-[12px] px-[25px] bg-[#ff5145] border-0 rounded-[8px] text-[#ffffff] font-bold cursor-pointer"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen py-[40px] px-[7%] max-[1024px]:py-[35px] max-[1024px]:px-[5%] max-[600px]:py-[25px] max-[600px]:px-[18px] text-[#ffffff]"
      style={{
        background:
          "radial-gradient(circle at top right, rgba(255, 55, 55, 0.08), transparent 35%), #0d0d0f",
      }}
    >

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-[25px] max-[600px]:gap-[20px] mb-[45px] max-[600px]:mb-[30px] pb-[30px] max-[600px]:pb-[25px] border-b border-[#29292d]">

        <button
          className="flex items-center gap-[8px] max-[600px]:w-full bg-transparent border-0 text-[#99999f] text-[14px] cursor-pointer transition-colors duration-300 hover:text-[#ff5145]"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <div className="flex items-center gap-[18px] max-[600px]:gap-[12px]">
          <div className="w-[60px] h-[60px] max-[600px]:w-[48px] max-[600px]:h-[48px] max-[380px]:w-[42px] max-[380px]:h-[42px] flex items-center justify-center bg-[rgba(255,81,69,0.12)] text-[#ff5145] rounded-[15px]">
            <Heart size={28} fill="currentColor" />
          </div>

          <div>
            <h1 className="m-0 text-[32px] max-[1024px]:text-[28px] max-[600px]:text-[23px] max-[380px]:text-[19px] font-extrabold tracking-[1px]">
              MY <span className="text-[#ff5145]">WISHLIST</span>
            </h1>

            <p className="mt-[8px] mx-0 mb-0 text-[#88888f] text-[14px] max-[600px]:text-[12px]">
              Your favorite products, all in one place.
            </p>
          </div>
        </div>

        <div className="py-[10px] px-[18px] max-[600px]:py-[8px] max-[600px]:px-[13px] border border-[rgba(255,81,69,0.3)] rounded-[30px] text-[#ff5145] bg-[rgba(255,81,69,0.08)] text-[12px] max-[600px]:text-[10px] font-bold tracking-[1px]">
          {wishlist.length} ITEMS
        </div>

      </div>

      {/* Wishlist Products */}
      {wishlist.length > 0 ? (

        <div>

          <div className="grid grid-cols-3 max-[1024px]:grid-cols-2 max-[600px]:grid-cols-1 gap-[25px] max-[1024px]:gap-[20px]">

            {wishlist.map((item) => {
              const product = getProduct(item);
              const productId = getProductId(item);

              return (
                <div
                  className="group flex flex-col overflow-hidden bg-[#171719] border border-[#29292d] rounded-[18px] max-[600px]:rounded-[14px] transition-all duration-300 hover:-translate-y-[6px] hover:border-[rgba(255,81,69,0.6)] hover:shadow-[0_15px_40px_rgba(0,0,0,0.35)]"
                  key={productId || item._id}
                  onClick={() => handleProductClick(item)}
                  style={{ cursor: "pointer" }}
                >

                  {/* Product Image */}
                  <div className="relative h-[280px] max-[1024px]:h-[250px] max-[600px]:h-[260px] max-[380px]:h-[220px] overflow-hidden bg-[#202023] cursor-pointer">

                    <img
                      src={
                        product.image ||
                        product.imageUrl ||
                        "/placeholder.png"
                      }
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.07]"
                    />

                    <span className="absolute top-[15px] left-[15px] flex items-center gap-[6px] py-[8px] px-[12px] bg-[rgba(255,81,69,0.95)] text-[#ffffff] rounded-[30px] text-[10px] font-extrabold tracking-[0.8px]">
                      <Heart
                        size={14}
                        fill="currentColor"
                      />
                      SAVED
                    </span>

                  </div>

                  {/* Product Information */}
                  <div className="flex flex-col flex-1 p-[22px] max-[600px]:p-[18px]">

                    <p className="mt-0 mx-0 mb-[8px] text-[#ff5145] text-[11px] font-extrabold tracking-[1.5px] uppercase">
                      {product.brand || "RHYTHM"}
                    </p>

                    <h3 className="m-0 text-[#ffffff] text-[19px] max-[600px]:text-[17px] font-bold leading-[1.4] cursor-pointer transition-colors duration-300 hover:text-[#ff5145]">
                      {product.name}
                    </h3>

                    <p className="mt-[8px] mx-0 mb-0 text-[#77777e] text-[13px]">
                      {product.category}
                    </p>

                    <div className="mt-[18px] text-[#ffffff] text-[23px] max-[600px]:text-[21px] font-extrabold">
                      ₹
                      {Number(
                        product.price || 0
                      ).toLocaleString("en-IN")}
                    </div>

                    {/* Product Actions */}
                    <div className="flex items-center gap-[12px] max-[380px]:gap-[8px] mt-[22px]">

                      <button
                        type="button"
                        className="flex items-center justify-center gap-[10px] flex-1 min-h-[48px] py-[12px] px-[15px] max-[380px]:p-[10px] bg-[#ff5145] border border-[#ff5145] rounded-[10px] text-[#ffffff] text-[12px] max-[600px]:text-[11px] font-extrabold tracking-[0.5px] cursor-pointer transition-all duration-300 hover:bg-[#e63d32] hover:-translate-y-[2px]"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleAddToCart(item);
                        }}
                      >
                        <ShoppingBag size={17} />
                        ADD TO CART
                      </button>

                      <button
                        type="button"
                        className="w-[48px] h-[48px] max-[380px]:w-[44px] max-[380px]:h-[44px] flex items-center justify-center shrink-0 bg-[#252528] border border-[#38383d] rounded-[10px] text-[#99999f] cursor-pointer transition-all duration-300 hover:bg-[rgba(255,81,69,0.12)] hover:border-[#ff5145] hover:text-[#ff5145] disabled:opacity-60 disabled:cursor-not-allowed"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleRemove(item);
                        }}
                        disabled={removingId === productId}
                        title="Remove from wishlist"
                      >
                        {removingId === productId ? (
                          <Loader2 size={18} />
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
          <div className="flex max-[600px]:flex-col items-center max-[600px]:items-stretch justify-between flex-wrap gap-[20px] max-[600px]:text-center mt-[45px] max-[600px]:mt-[30px] py-[25px] px-0 border-t border-[#29292d]">

            <p className="m-0 text-[#88888f] text-[14px]">
              Keep exploring and find something you love.
            </p>

            <button
              className="flex items-center justify-center gap-[12px] max-[600px]:w-full py-[15px] px-[24px] bg-transparent border border-[#ff5145] rounded-[10px] text-[#ff5145] text-[12px] font-extrabold tracking-[1px] cursor-pointer transition-all duration-300 hover:bg-[#ff5145] hover:text-[#ffffff] hover:-translate-y-[2px]"
              onClick={() => navigate("/products")}
            >
              CONTINUE SHOPPING
              <ArrowRight size={18} />
            </button>

          </div>

        </div>

      ) : (

        /* Empty Wishlist */
        <div className="flex flex-col items-center justify-center min-h-[55vh] py-[40px] px-[20px] text-center">

          <div className="w-[120px] h-[120px] flex items-center justify-center mb-[30px] bg-[rgba(255,81,69,0.08)] border border-[rgba(255,81,69,0.2)] rounded-full text-[#ff5145]">
            <Heart size={55} />
          </div>

          <h2 className="m-0 text-[28px] max-[600px]:text-[22px] font-extrabold tracking-[1px]">
            YOUR WISHLIST IS <span className="text-[#ff5145]">EMPTY</span>
          </h2>

          <p className="max-w-[420px] my-[15px] mx-0 mb-[30px] text-[#88888f] text-[15px] max-[600px]:text-[13px] leading-[1.7]">
            You haven't saved anything yet.
            Explore our collection and add your favorites.
          </p>

          <button
            className="flex items-center justify-center gap-[12px] max-[600px]:w-full py-[15px] px-[24px] bg-[#ff5145] border border-[#ff5145] rounded-[10px] text-[#ffffff] text-[12px] font-extrabold tracking-[1px] cursor-pointer transition-all duration-300 hover:bg-[#e63d32] hover:-translate-y-[2px]"
            onClick={() => navigate("/products")}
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
