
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

  // FETCH WISHLIST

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

  // FETCH PRODUCTS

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

  // PRODUCT CATEGORIES

  const categories = [
    { label: "All Products", value: "all" },
    { label: "Electric", value: "electric" },
    { label: "Acoustic", value: "acoustic" },
    { label: "Bass", value: "bass" },
    { label: "Accessories", value: "accessories" },
  ];

  // PRODUCT DISCOVERY
  // SEARCH + CATEGORY + PRICE + SORTING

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

  // CLEAR DISCOVERY FILTERS

  const handleClearFilters = () => {
    setSearch("");
    setActiveCategory("all");
    setMaxPrice(100000);
    setSortOrder("default");
    setSearchParams({});
  };

  // WISHLIST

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

  // ADD TO CART

  const handleAddToCart = (product) => {
    addToCart(product);

    setMessage(`${product.name} added to cart`);

    setTimeout(() => {
      setMessage("");
    }, 2500);
  };

  // PRODUCT DETAILS NAVIGATION

  const handleProductClick = (product) => {
    const productId = product.id || product._id;

    navigate(`/product/${productId}`, {
      state: { product },
    });
  };

  // RENDER

  return (
    <div className="min-h-screen bg-[#0d0d0f] text-white">
      {/* Hero section */}
      <section className="relative min-h-[280px] overflow-hidden border-b border-[#29292e] bg-[radial-gradient(circle_at_80%_45%,rgba(255,81,69,0.12),transparent_35%),#111114] px-[7.3%] py-16 sm:py-[75px]">
        <div className="relative z-10 max-w-[700px]">
          <p className="mb-5 text-[11px] font-bold tracking-[3px] text-[#ff5145]">
            THE RHYTHM COLLECTION
          </p>

          <h1 className="text-4xl sm:text-5xl md:text-[64px] font-extrabold leading-[1.1] tracking-tight text-white">
            Find Your
            <span className="text-[#ff5145]"> Rhythm.</span>
          </h1>

          <p className="mt-5 text-[15px] leading-relaxed text-[#92929a]">
            Discover instruments and accessories
            made for your sound.
          </p>

          <div className="mt-7 h-[3px] w-[65px] bg-[#ff5145]" />
        </div>

        <div className="hidden lg:flex absolute right-[10%] top-1/2 -translate-y-1/2 h-[250px] w-[250px] items-center justify-center rounded-full border border-[#ff5145]/15">
          <span className="text-[170px] font-black leading-none text-[#ff5145]/12 select-none">
            R
          </span>
        </div>
      </section>

      {/* Product listing */}
      <section className="px-[7.3%] pt-14 pb-20">
        {/* Section heading */}
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="mb-2.5 text-[10px] font-bold tracking-[2px] text-[#ff5145]">
              EXPLORE OUR STORE
            </p>

            <h2 className="text-3xl sm:text-[34px] font-bold tracking-tight text-white">
              All Products
            </h2>

            <p className="mt-2.5 text-xs text-[#85858d]">
              {filteredProducts.length} products available
            </p>
          </div>

          {/* Search */}
          <div className="flex w-full md:w-80 items-center gap-3 rounded-lg border border-[#32323a] bg-[#16161a] px-4 py-2.5 text-zinc-400 focus-within:border-[#ff5145]">
            <Search size={18} className="shrink-0" />

            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
            />
          </div>
        </div>

        {/* Category filters */}
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            <SlidersHorizontal size={16} className="text-[#ff5145]" />
            <span>Category</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category.value}
                onClick={() => setActiveCategory(category.value)}
                className={`rounded-full border px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  activeCategory === category.value
                    ? "border-[#ff5145] bg-[#ff5145] text-white"
                    : "border-[#2e2e36] bg-[#16161a] text-zinc-300 hover:border-[#ff5145]"
                }`}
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
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-xl border border-[#ff5145]/40 bg-[#1a1a1f] px-5 py-3 text-sm font-medium text-white shadow-2xl">
            <ShoppingBag size={16} className="text-[#ff5145]" />
            {message}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 text-zinc-400">
            <div className="mb-4 h-10 w-10 animate-spin rounded-full border-3 border-zinc-700 border-t-[#ff5145]" />
            <p>Loading products...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-[#2d2d34] bg-[#16161a] p-12 text-center">
            <h3 className="text-xl font-bold text-white">
              Something went wrong
            </h3>
            <p className="mt-2 text-sm text-zinc-400">{error}</p>

            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-[#ff5145] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e94338] cursor-pointer"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty products */}
        {!loading && !error && filteredProducts.length === 0 && (
          <div className="rounded-2xl border border-[#2d2d34] bg-[#16161a] p-12 text-center">
            <h3 className="text-xl font-bold text-white">No products found</h3>

            <p className="mt-2 text-sm text-zinc-400">
              Try another search, category, or price range.
            </p>

            <button
              onClick={handleClearFilters}
              className="mt-5 rounded-lg bg-[#ff5145] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e94338] cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* Product grid */}
        {!loading && !error && filteredProducts.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product, index) => {
              const isWishlisted = wishlistIds.includes(String(product._id));

              return (
                <article
                  key={product._id || product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#29292f] bg-[#141418] transition hover:border-[#ff5145]/60"
                >
                  {/* Image */}
                  <div
                    onClick={() => handleProductClick(product)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        handleProductClick(product);
                      }
                    }}
                    className="relative flex h-64 cursor-pointer items-center justify-center bg-[#1b1b20] p-5"
                  >
                    <span className="absolute top-3.5 left-3.5 text-xs font-bold tracking-widest text-zinc-500">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    {/* Wishlist heart */}
                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        handleWishlist(product);
                      }}
                      disabled={wishlistLoading[String(product._id)]}
                      aria-label={
                        isWishlisted
                          ? "Remove from wishlist"
                          : "Add to wishlist"
                      }
                      className={`absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/50 transition cursor-pointer ${
                        isWishlisted
                          ? "text-[#ff5145]"
                          : "text-zinc-300 hover:text-[#ff5145]"
                      }`}
                    >
                      <Heart
                        size={20}
                        fill={isWishlisted ? "currentColor" : "none"}
                      />
                    </button>

                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="max-h-full max-w-full object-contain transition duration-300 group-hover:scale-105"
                    />

                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        handleProductClick(product);
                      }}
                      aria-label={`View ${product.name}`}
                      className="absolute right-3 bottom-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-zinc-300 opacity-0 transition group-hover:opacity-100 hover:text-[#ff5145] cursor-pointer"
                    >
                      <ArrowUpRight size={18} />
                    </button>
                  </div>

                  {/* Product information */}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                      <span className="text-[#ff5145]">
                        {product.brand || "Rhythm"}
                      </span>

                      <span>{product.category}</span>
                    </div>

                    <h3
                      onClick={() => handleProductClick(product)}
                      className="mt-2 cursor-pointer text-base font-bold text-white transition hover:text-[#ff5145]"
                    >
                      {product.name}
                    </h3>

                    <div className="mt-4 flex items-center justify-between">
                      <p className="text-lg font-bold text-white">
                        ₹{Number(product.price).toLocaleString("en-IN")}
                      </p>

                      <button
                        onClick={() => handleAddToCart(product)}
                        disabled={Number(product.stock) <= 0}
                        aria-label={`Add ${product.name} to cart`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#ff5145] text-white transition hover:bg-[#e94338] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ShoppingBag size={17} />
                      </button>
                    </div>

                    <button
                      onClick={() => handleProductClick(product)}
                      className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#2f2f37] bg-[#1a1a20] py-2.5 text-xs font-bold tracking-wider text-zinc-200 transition hover:border-[#ff5145] hover:text-[#ff5145] cursor-pointer"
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
      <section className="border-t border-[#29292e] bg-[#111114] px-[7.3%] py-16 text-center">
        <p className="text-xs font-bold tracking-[3px] text-[#ff5145]">
          YOUR SOUND. YOUR STYLE.
        </p>
        <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold text-white">
          Make Some Noise.
        </h2>
      </section>
    </div>
  );
}

export default Products;
