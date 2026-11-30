
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Heart,
  ShoppingBag,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Loader2,
} from "lucide-react";

import "../style/pagescss/wishlist.css";

function Wishlist() {
  const navigate = useNavigate();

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
  const fetchWishlist = async () => {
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
  };

  // Load wishlist when page opens
  useEffect(() => {
    fetchWishlist();
  }, []);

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
  const handleAddToCart = async (item) => {
    const product = getProduct(item);
    const productId = getProductId(item);

    if (!productId) {
      console.error("Product ID missing:", item);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/cart/add`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          productId,
          quantity: 1,
        }),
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
          data.message || "Failed to add to cart"
        );
      }

      alert("Product added to cart!");
    } catch (err) {
      alert(err.message || "Unable to add product to cart");
    }
  };

  // Loading screen
  if (loading) {
    return (
      <div className="wishlist-loading">
        <Loader2 className="wishlist-loader" size={40} />
        <p>Loading your wishlist...</p>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="wishlist-error">
        <Heart size={50} />

        <h2>Unable to load wishlist</h2>
        <p>{error}</p>

        <button onClick={fetchWishlist}>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="wishlist-page">

      {/* Header */}
      <div className="wishlist-header">

        <button
          className="wishlist-back-btn"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <div className="wishlist-title-section">
          <div className="wishlist-title-icon">
            <Heart size={28} fill="currentColor" />
          </div>

          <div>
            <h1>
              MY <span>WISHLIST</span>
            </h1>

            <p>
              Your favorite products, all in one place.
            </p>
          </div>
        </div>

        <div className="wishlist-count">
          {wishlist.length} ITEMS
        </div>

      </div>

      {/* Wishlist Products */}
      {wishlist.length > 0 ? (

        <div className="wishlist-content">

          <div className="wishlist-products">

            {wishlist.map((item) => {
              const product = getProduct(item);
              const productId = getProductId(item);

              return (
                <div
                  className="wishlist-product-card"
                  key={productId || item._id}
                  onClick={() => handleProductClick(item)}
                  style={{ cursor: "pointer" }}
                >

                  {/* Product Image */}
                  <div className="wishlist-product-image">

                    <img
                      src={
                        product.image ||
                        product.imageUrl ||
                        "/placeholder.png"
                      }
                      alt={product.name}
                    />

                    <span className="wishlist-saved-label">
                      <Heart
                        size={14}
                        fill="currentColor"
                      />
                      SAVED
                    </span>

                  </div>

                  {/* Product Information */}
                  <div className="wishlist-product-info">

                    <p className="wishlist-product-brand">
                      {product.brand || "RHYTHM"}
                    </p>

                    <h3>
                      {product.name}
                    </h3>

                    <p className="wishlist-product-category">
                      {product.category}
                    </p>

                    <div className="wishlist-product-price">
                      ₹
                      {Number(
                        product.price || 0
                      ).toLocaleString("en-IN")}
                    </div>

                    {/* Product Actions */}
                    <div className="wishlist-product-actions">

                      <button
                        type="button"
                        className="wishlist-cart-btn"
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
                        className="wishlist-remove-btn"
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
          <div className="wishlist-footer">

            <p>
              Keep exploring and find something you love.
            </p>

            <button
              className="wishlist-continue-btn"
              onClick={() => navigate("/products")}
            >
              CONTINUE SHOPPING
              <ArrowRight size={18} />
            </button>

          </div>

        </div>

      ) : (

        /* Empty Wishlist */
        <div className="wishlist-empty">

          <div className="wishlist-empty-icon">
            <Heart size={55} />
          </div>

          <h2>
            YOUR WISHLIST IS <span>EMPTY</span>
          </h2>

          <p>
            You haven't saved anything yet.
            Explore our collection and add your favorites.
          </p>

          <button
            className="wishlist-continue-btn"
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
