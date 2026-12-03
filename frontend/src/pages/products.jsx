
import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  Search,
  ShoppingBag,
  ArrowUpRight,
  SlidersHorizontal,
  Heart,
} from "lucide-react";

import { useCart } from "../context/cartContext";

import "../style/pagescss/products.css";
import ProductDiscovery from "../components/productDiscovery";

function Products() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCart } = useCart();

  const [wishlistIds, setWishlistIds] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState({});

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [activeCategory, setActiveCategory] = useState(
    () => (searchParams.get("category") || "all").toLowerCase()
  );
  const [message, setMessage] = useState("");

  // Sync URL query params when navigating from Navbar/Home
  useEffect(() => {
    const querySearch = searchParams.get("search") || "";
    const queryCategory = (searchParams.get("category") || "all").toLowerCase();
    setSearch(querySearch);
    setActiveCategory(queryCategory);
  }, [searchParams]);

  // Product discovery states
  const [maxPrice, setMaxPrice] = useState(100000);
  const [sortOrder, setSortOrder] = useState("default");

  // =====================================
  // FETCH WISHLIST
  // =====================================

  useEffect(() => {
    const fetchWishlist = async () => {
      const token = localStorage.getItem("rhythm-token");

      if (!token) {
        return;
      }

      try {
        const response = await fetch(
          "http://localhost:5000/api/wishlist",
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Failed to load wishlist"
          );
        }

        const ids = (data.wishlist || []).map((item) => {
          const product = item.product || item;

          return String(
            product._id || item.productId || item._id
          );
        });

        setWishlistIds(ids);
      } catch (error) {
        console.error("Wishlist fetch error:", error);
      }
    };

    fetchWishlist();
  }, []);

  // =====================================
  // FETCH PRODUCTS
  // =====================================

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `http://localhost:5000/api/products?search=${encodeURIComponent(
            search
          )}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Failed to load products"
          );
        }

        setProducts(data.products || []);
      } catch (err) {
        console.error("Products fetch error:", err);

        setError(
          err.message || "Unable to load products"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [search]);

  // =====================================
  // PRODUCT CATEGORIES
  // =====================================

  const categories = [
    { label: "All Products", value: "all" },
    { label: "Electric", value: "electric" },
    { label: "Acoustic", value: "acoustic" },
    { label: "Bass", value: "bass" },
    { label: "Accessories", value: "accessories" },
  ];

  // =====================================
  // PRODUCT DISCOVERY
  // SEARCH + CATEGORY + PRICE + SORTING
  // =====================================

  const filteredProducts = products
    .filter((product) => {
      const productCategory = (
        product.category || ""
      ).toLowerCase();

      const productPrice = Number(product.price || 0);

      const matchesCategory =
        activeCategory === "all" ||
        productCategory === activeCategory;

      const matchesPrice = productPrice <= maxPrice;

      return matchesCategory && matchesPrice;
    })
    .sort((a, b) => {
      if (sortOrder === "low-to-high") {
        return Number(a.price || 0) - Number(b.price || 0);
      }

      if (sortOrder === "high-to-low") {
        return Number(b.price || 0) - Number(a.price || 0);
      }

      return 0;
    });

  // =====================================
  // CLEAR DISCOVERY FILTERS
  // =====================================

  const handleClearFilters = () => {
    setSearch("");
    setActiveCategory("all");
    setMaxPrice(100000);
    setSortOrder("default");
    setSearchParams({});
  };

  // =====================================
  // WISHLIST
  // =====================================

  const handleWishlist = async (product) => {
    const productId = String(product._id);
    const token = localStorage.getItem("rhythm-token");

    if (!token) {
      navigate("/login");
      return;
    }

    if (wishlistLoading[productId]) {
      return;
    }

    const isWishlisted = wishlistIds.includes(productId);

    setWishlistLoading((prev) => ({
      ...prev,
      [productId]: true,
    }));

    try {
      const response = await fetch(
        `http://localhost:5000/api/wishlist/${productId}`,
        {
          method: isWishlisted ? "DELETE" : "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Wishlist action failed"
        );
      }

      setWishlistIds((prev) =>
        isWishlisted
          ? prev.filter((id) => id !== productId)
          : [...prev, productId]
      );

      setMessage(
        isWishlisted
          ? `${product.name} removed from wishlist`
          : `${product.name} added to wishlist`
      );

      setTimeout(() => {
        setMessage("");
      }, 2500);
    } catch (error) {
      console.error("Wishlist error:", error);

      setMessage(error.message || "Wishlist action failed");

      setTimeout(() => {
        setMessage("");
      }, 2500);
    } finally {
      setWishlistLoading((prev) => ({
        ...prev,
        [productId]: false,
      }));
    }
  };

  // =====================================
  // ADD TO CART
  // =====================================

  const handleAddToCart = (product) => {
    addToCart(product);

    setMessage(`${product.name} added to cart`);

    setTimeout(() => {
      setMessage("");
    }, 2500);
  };

  // =====================================
  // PRODUCT DETAILS NAVIGATION
  // =====================================

  const handleProductClick = (product) => {
    const productId = product.id || product._id;

    navigate(`/product/${productId}`, {
      state: { product },
    });
  };

  // =====================================
  // RENDER
  // =====================================

  return (
    <div className="rhythm-products-page">
      {/* Hero section */}
      <section className="rhythm-products-hero">
        <div className="rhythm-products-hero-content">
          <p className="rhythm-products-eyebrow">
            THE RHYTHM COLLECTION
          </p>

          <h1>
            Find Your
            <span> Rhythm.</span>
          </h1>

          <p className="rhythm-products-hero-description">
            Discover instruments and accessories
            made for your sound.
          </p>

          <div className="rhythm-products-hero-line"></div>
        </div>

        <div className="rhythm-products-hero-decoration">
          <span>R</span>
          <div></div>
        </div>
      </section>

      {/* Product listing */}
      <section className="rhythm-products-section">
        {/* Section heading */}
        <div className="rhythm-products-section-heading">
          <div>
            <p className="rhythm-products-small-label">
              EXPLORE OUR STORE
            </p>

            <h2>All Products</h2>

            <p className="rhythm-products-count">
              {filteredProducts.length} products available
            </p>
          </div>

          {/* Existing search */}
          <div className="rhythm-products-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>
        </div>

        {/* Existing category filters */}
        <div className="rhythm-products-filter-row">
          <div className="rhythm-products-filter-title">
            <SlidersHorizontal size={16} />
            <span>Category</span>
          </div>

          <div className="rhythm-products-categories">
            {categories.map((category) => (
              <button
                key={category.value}
                className={
                  activeCategory === category.value
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setActiveCategory(category.value)
                }
              >
                {category.label}
              </button>
            ))}
          </div>
        </div>

        {/* Product Discovery: Price + Sorting */}
        <ProductDiscovery
          maxPrice={maxPrice}
          setMaxPrice={setMaxPrice}
          sortOrder={sortOrder}
          setSortOrder={setSortOrder}
          productCount={filteredProducts.length}
        />

        {/* Toast message */}
        {message && (
          <div className="rhythm-products-toast">
            <ShoppingBag size={16} />
            {message}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="rhythm-products-status">
            <div className="rhythm-products-loader"></div>
            <p>Loading products...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rhythm-products-status">
            <h3>Something went wrong</h3>
            <p>{error}</p>

            <button
              onClick={() => window.location.reload()}
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty products */}
        {!loading &&
          !error &&
          filteredProducts.length === 0 && (
            <div className="rhythm-products-status">
              <h3>No products found</h3>

              <p>
                Try another search, category, or price range.
              </p>

              <button onClick={handleClearFilters}>
                Clear Filters
              </button>
            </div>
          )}

        {/* Product grid */}
        {!loading &&
          !error &&
          filteredProducts.length > 0 && (
            <div className="rhythm-products-grid">
              {filteredProducts.map((product, index) => {
                const isWishlisted =
                  wishlistIds.includes(String(product._id));

                return (
                  <article
                    className="rhythm-product-card"
                    key={product._id || product.id}
                  >
                    {/* Image */}
                    <div
                      className="rhythm-product-card-image"
                      onClick={() =>
                        handleProductClick(product)
                      }
                      role="button"
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          handleProductClick(product);
                        }
                      }}
                    >
                      <span className="rhythm-product-card-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      {/* Wishlist heart */}
                      <button
                        className={`rhythm-product-wishlist-button ${
                          isWishlisted ? "wishlisted" : ""
                        }`}
                        onClick={(event) => {
                          event.stopPropagation();
                          handleWishlist(product);
                        }}
                        disabled={
                          wishlistLoading[String(product._id)]
                        }
                        aria-label={
                          isWishlisted
                            ? "Remove from wishlist"
                            : "Add to wishlist"
                        }
                      >
                        <Heart
                          size={22}
                          fill={
                            isWishlisted
                              ? "currentColor"
                              : "none"
                          }
                        />
                      </button>

                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                      />

                      <button
                        className="rhythm-product-quick-view"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleProductClick(product);
                        }}
                        aria-label={`View ${product.name}`}
                      >
                        <ArrowUpRight size={18} />
                      </button>
                    </div>

                    {/* Product information */}
                    <div className="rhythm-product-card-info">
                      <div className="rhythm-product-card-meta">
                        <span>
                          {product.brand || "Rhythm"}
                        </span>

                        <span>{product.category}</span>
                      </div>

                      <h3
                        onClick={() =>
                          handleProductClick(product)
                        }
                      >
                        {product.name}
                      </h3>

                      <div className="rhythm-product-card-bottom">
                        <p className="rhythm-product-card-price">
                          ₹
                          {Number(
                            product.price
                          ).toLocaleString("en-IN")}
                        </p>

                        <button
                          className="rhythm-product-add-button"
                          onClick={() =>
                            handleAddToCart(product)
                          }
                          disabled={
                            Number(product.stock) <= 0
                          }
                          aria-label={`Add ${product.name} to cart`}
                        >
                          <ShoppingBag size={17} />
                        </button>
                      </div>

                      <button
                        className="rhythm-product-view-button"
                        onClick={() =>
                          handleProductClick(product)
                        }
                      >
                        VIEW PRODUCT
                        <ArrowUpRight size={15} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
      </section>

      {/* Bottom brand section */}
      <section className="rhythm-products-bottom-banner">
        <p>YOUR SOUND. YOUR STYLE.</p>
        <h2>Make Some Noise.</h2>
      </section>
    </div>
  );
}

export default Products;
