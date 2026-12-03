
import React, { useState, useEffect } from "react";
import {
  useParams,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  ShoppingBag,
  ArrowLeft,
  Truck,
  RotateCcw,
  ShieldCheck,
  Minus,
  Plus,
  Star,
} from "lucide-react";

import { useCart } from "../context/cartContext";

import "../style/pagescss/productDetails.css";

function ProductDetails() {
  const { id } = useParams();
const navigate = useNavigate();
const location = useLocation();

  const { addToCart } = useCart();

  const [product, setProduct] = useState(() => location.state?.product || null);
  const [loading, setLoading] = useState(() => !location.state?.product);
  const [error, setError] = useState("");

  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState("description");

  useEffect(() => {
    // Product passed via router state doesn't need refetching
    if (location.state?.product) {
      return;
    }

    // Fetch product when opened directly or refreshed
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `http://localhost:5000/api/products/${id}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Product not found"
          );
        }

        setProduct(data.product);
      } catch (err) {
        console.error("Product details error:", err);
        setError(err.message || "Failed to load product");
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchProduct();
    }
  }, [id, location.state]);

  const increaseQuantity = () => {
    if (product && quantity < Number(product.stock)) {
      setQuantity((prev) => prev + 1);
    }
  };

  const decreaseQuantity = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleAddToCart = () => {
    if (!product || Number(product.stock) <= 0) {
      return;
    }

    // Add the selected product to your existing cart
    for (let i = 0; i < quantity; i++) {
      addToCart(product);
    }

    navigate("/cart");
  };

  if (loading) {
    return (
      <div className="product-details-message">
        <div className="product-details-loader"></div>
        <h2>Loading product...</h2>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="product-details-message">
        <h2>{error || "Product Not Found"}</h2>

        <button
          className="product-details-back"
          onClick={() => navigate("/products")}
        >
          <ArrowLeft size={18} />
          Back to Products
        </button>
      </div>
    );
  }

  const inStock = Number(product.stock) > 0;

  return (
    <div className="product-details-page">

      {/* Top navigation */}
      <div className="product-details-topbar">
        <button
          className="product-details-back"
          onClick={() => navigate("/products")}
        >
          <ArrowLeft size={18} />
          Back to Products
        </button>

        <div className="product-details-breadcrumb">
          <span>RhyThm</span>
          <span>/</span>
          <span>Products</span>
          <span>/</span>
          <span>{product.name}</span>
        </div>
      </div>

      {/* Product heading */}
      <div className="product-details-heading">
        <p className="product-details-eyebrow">
          RHYTHM COLLECTION
        </p>

        <h1>{product.name}</h1>

        <p className="product-details-heading-subtitle">
          Discover your sound. Find your rhythm.
        </p>
      </div>

      {/* Main product section */}
      <div className="product-details-main">

        {/* Product image */}
        <div className="product-details-gallery">

          <div className="product-details-image">
            <span className="product-details-image-badge">
              RHYTHM
            </span>

            <img
              src={product.image}
              alt={product.name}
            />
          </div>

          <div className="product-details-image-caption">
            <span>01 / PRODUCT VIEW</span>
            <span>RHYTHM ORIGINALS</span>
          </div>

        </div>

        {/* Product information */}
        <div className="product-details-info">

          <div className="product-details-brand-row">
            <p className="product-details-brand">
              {product.brand || "RhyThm"}
            </p>

            <div className="product-details-rating">
              <Star size={15} fill="currentColor" />
              <Star size={15} fill="currentColor" />
              <Star size={15} fill="currentColor" />
              <Star size={15} fill="currentColor" />
              <Star size={15} />
              <span>New arrival</span>
            </div>
          </div>

          <h2>{product.name}</h2>

          <p className="product-details-category">
            {product.category}
          </p>

          <div className="product-details-price-row">
            <h3>
              ₹{Number(product.price).toLocaleString("en-IN")}
            </h3>

            <span className="product-details-price-note">
              Inclusive of applicable taxes
            </span>
          </div>

          <div className="product-details-stock">
            <span
              className={
                inStock
                  ? "product-stock-dot available"
                  : "product-stock-dot unavailable"
              }
            ></span>

            {inStock
              ? `${product.stock} available in stock`
              : "Currently out of stock"}
          </div>

          <div className="product-details-divider"></div>

          {/* Quantity */}
          <div className="product-details-quantity-section">
            <label>QUANTITY</label>

            <div className="product-details-quantity">
              <button
                type="button"
                onClick={decreaseQuantity}
                disabled={quantity <= 1}
              >
                <Minus size={16} />
              </button>

              <span>{quantity}</span>

              <button
                type="button"
                onClick={increaseQuantity}
                disabled={quantity >= Number(product.stock)}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          {/* Add to cart */}
          <button
            className="product-details-cart"
            onClick={handleAddToCart}
            disabled={!inStock}
          >
            <ShoppingBag size={19} />

            {inStock
              ? "ADD TO CART"
              : "OUT OF STOCK"}
          </button>

          <p className="product-details-cart-note">
            Secure checkout · Easy returns
          </p>

          {/* Delivery information */}
          <div className="product-details-benefits">

            <div className="product-details-benefit">
              <div className="product-benefit-icon">
                <Truck size={20} />
              </div>

              <div>
                <h4>Delivery</h4>
                <p>
                  Delivery available to your location.
                </p>
              </div>
            </div>

            <div className="product-details-benefit">
              <div className="product-benefit-icon">
                <RotateCcw size={20} />
              </div>

              <div>
                <h4>Easy Returns</h4>
                <p>
                  Contact our support team for return assistance.
                </p>
              </div>
            </div>

            <div className="product-details-benefit">
              <div className="product-benefit-icon">
                <ShieldCheck size={20} />
              </div>

              <div>
                <h4>Quality Assured</h4>
                <p>
                  Carefully selected products from RhyThm.
                </p>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* Product information tabs */}
      <div className="product-details-tabs-section">

        <div className="product-details-tabs">
          <button
            className={
              activeTab === "description"
                ? "active"
                : ""
            }
            onClick={() => setActiveTab("description")}
          >
            DESCRIPTION
          </button>

          <button
            className={
              activeTab === "details"
                ? "active"
                : ""
            }
            onClick={() => setActiveTab("details")}
          >
            PRODUCT DETAILS
          </button>

          <button
            className={
              activeTab === "delivery"
                ? "active"
                : ""
            }
            onClick={() => setActiveTab("delivery")}
          >
            DELIVERY & RETURNS
          </button>
        </div>

        <div className="product-details-tab-content">

          {activeTab === "description" && (
            <div>
              <h3>Find Your Rhythm</h3>

              <p>
                {product.description ||
                  "Discover a product designed for musicians who value quality, performance, and style. Explore your sound and make every moment musical with RhyThm."}
              </p>
            </div>
          )}

          {activeTab === "details" && (
            <div>
              <h3>Product Information</h3>

              <div className="product-details-specifications">
                <div>
                  <span>Product</span>
                  <span>{product.name}</span>
                </div>

                <div>
                  <span>Brand</span>
                  <span>{product.brand || "RhyThm"}</span>
                </div>

                <div>
                  <span>Category</span>
                  <span>{product.category}</span>
                </div>

                <div>
                  <span>Stock</span>
                  <span>
                    {inStock ? "Available" : "Out of stock"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === "delivery" && (
            <div>
              <h3>Delivery & Returns</h3>

              <p>
                Delivery times may vary depending on your
                location. Please contact RhyThm support
                for delivery and return information.
              </p>
            </div>
          )}

        </div>
      </div>

      {/* Bottom brand section */}
      <div className="product-details-brand-banner">
        <p>MADE FOR YOUR SOUND</p>
        <h2>Find Your Rhythm.</h2>
      </div>

    </div>
  );
}

export default ProductDetails;
