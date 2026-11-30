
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

      // Check token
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

      // Invalid or expired token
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

  // Remove product from wishlist
  const handleRemove = async (productId) => {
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

      // Remove product from frontend state
      setWishlist((prev) =>
        prev.filter(
          (product) =>
            String(product._id) !== String(productId)
        )
      );
    } catch (err) {
      alert(err.message || "Unable to remove product");
    } finally {
      setRemovingId(null);
    }
  };

  // Navigate to product details
 

const handleProductClick = (item) => {
  const product = item.product || item;

  const productId =
    product._id ||
    product.id ||
    item.productId;

  if (!productId) {
    console.error("Product ID missing:", item);
    return;
  }

  navigate(`/product/${productId}`, {
    state: {
      product: product,
    },
  });
};


  // Add product to cart
  const handleAddToCart = async (product) => {
    try {
      const response = await fetch(`${API_URL}/cart/add`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          productId: product._id,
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

            {wishlist.map((product) => (

              <div
                className="wishlist-product-card"
                key={product._id}
                onClick={() => handleProductClick(item)}
              >

                {/* Product Image */}
                <div
                  className="wishlist-product-image"
                  onClick={() =>
                    handleProductClick(product._id)
                  }
                >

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

                  <h3
                    onClick={() =>
                      handleProductClick(product._id)
                    }
                  >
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
                      className="wishlist-cart-btn"
                      onClick={() =>
                        handleAddToCart(product)
                      }
                    >
                      <ShoppingBag size={17} />

                      ADD TO CART
                    </button>

                    <button
                      className="wishlist-remove-btn"
                      onClick={() =>
                        handleRemove(product._id)
                      }
                      disabled={
                        removingId === product._id
                      }
                      title="Remove from wishlist"
                    >

                      {removingId === product._id ? (
                        <Loader2 size={18} />
                      ) : (
                        <Trash2 size={18} />
                      )}

                    </button>

                  </div>

                </div>

              </div>

            ))}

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
