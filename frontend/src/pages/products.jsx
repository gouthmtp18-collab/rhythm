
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
import { parseJsonResponse } from "../context/apiHelper";
import { useDebounce } from "../hooks/useDebounce";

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
  const debouncedSearch = useDebounce(search, 400);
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

        const data = await parseJsonResponse(response);

        if (response.status === 401) {
          localStorage.removeItem("rhythm-token");
          localStorage.removeItem("rhythm-user");
          return;
        }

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
            debouncedSearch
          )}`
        );

        const data = await parseJsonResponse(response);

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
  }, [debouncedSearch]);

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

      const data = await parseJsonResponse(response);

      if (response.status === 401) {
        localStorage.removeItem("rhythm-token");
        localStorage.removeItem("rhythm-user");
        navigate("/login");
        return;
      }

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
    <div className="min-h-screen bg-[#0d0d0f] text-[#ffffff] font-[Arial,Helvetica,sans-serif]">
      {/* Hero section */}
      <section className="relative min-h-[310px] py-[75px] px-[7.3%] max-[800px]:py-[60px] max-[800px]:px-[5%] bg-[radial-gradient(circle_at_80%_45%,rgba(255,81,69,0.12),transparent_35%),#111114] border-b border-[#29292e] overflow-hidden">
        <div className="relative z-[2] max-w-[700px]">
          <p className="text-[#ff5145] text-[11px] font-bold tracking-[3px] mb-[20px]">
            THE RHYTHM COLLECTION
          </p>

          <h1 className="text-[#ffffff] text-[clamp(40px,5vw,68px)] max-[480px]:text-[42px] font-extrabold leading-[1.1] tracking-[-2px] m-0">
            Find Your
            <span className="text-[#ff5145]"> Rhythm.</span>
          </h1>

          <p className="text-[#92929a] text-[15px] max-[480px]:max-w-[260px] max-[480px]:text-[13px] leading-[1.7] mt-[20px]">
            Discover instruments and accessories
            made for your sound.
          </p>

          <div className="w-[65px] h-[3px] bg-[#ff5145] mt-[30px]"></div>
        </div>

        <div className="absolute right-[10%] max-[1100px]:right-[5%] max-[800px]:-right-[50px] max-[480px]:-right-[110px] top-1/2 -translate-y-1/2 w-[260px] h-[260px] max-[1100px]:w-[220px] max-[1100px]:h-[220px] max-[800px]:opacity-50 max-[480px]:opacity-30 border border-[rgba(255,81,69,0.15)] rounded-full flex items-center justify-center before:content-[''] before:absolute before:w-[190px] before:h-[190px] before:border before:border-[rgba(255,81,69,0.2)] before:rounded-full">
          <span className="text-[rgba(255,81,69,0.13)] text-[190px] font-black leading-none">R</span>
          <div className="absolute w-full h-[2px] bg-[rgba(255,81,69,0.25)] -rotate-45"></div>
        </div>
      </section>

      {/* Product listing */}
      <section className="pt-[65px] px-[7.3%] pb-[80px] max-[800px]:pt-[50px] max-[800px]:px-[5%] max-[800px]:pb-[60px]">
        {/* Section heading */}
        <div className="flex max-[800px]:flex-col items-end max-[800px]:items-start justify-between gap-[30px] mb-[35px]">
          <div>
            <p className="text-[#ff5145] text-[10px] font-bold tracking-[2px] mb-[12px]">
              EXPLORE OUR STORE
            </p>

            <h2 className="text-[#ffffff] text-[34px] max-[480px]:text-[29px] font-bold tracking-[-1px] m-0">All Products</h2>

            <p className="text-[#85858d] text-[12px] mt-[12px]">
              {filteredProducts.length} products available
            </p>
          </div>

          {/* Existing search */}
          <div className="flex items-center gap-[12px] w-[300px] max-[800px]:w-full h-[46px] px-[15px] bg-[#17171b] border border-[#34343a] rounded-[5px] text-[#85858d] transition-all duration-250 focus-within:border-[#ff5145] focus-within:shadow-[0_0_0_3px_rgba(255,81,69,0.08)]">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="w-full h-full bg-transparent border-0 outline-none text-[#ffffff] text-[12px] placeholder:text-[#77777f]"
            />
          </div>
        </div>

        {/* Existing category filters */}
        <div className="flex max-[800px]:flex-col items-center max-[800px]:items-start flex-wrap gap-[25px] max-[800px]:gap-[15px] py-[22px] px-0 mb-[30px] border-y border-[#29292e]">
          <div className="flex items-center gap-[9px] text-[#b7b7be] text-[12px] font-semibold">
            <SlidersHorizontal size={16} className="text-[#ff5145]" />
            <span>Category</span>
          </div>

          <div className="flex items-center flex-wrap gap-[10px] max-[480px]:gap-[8px]">
            {categories.map((category) => (
              <button
                key={category.value}
                className={`border rounded-[4px] py-[10px] px-[17px] max-[480px]:py-[9px] max-[480px]:px-[12px] text-[11px] max-[480px]:text-[10px] font-semibold cursor-pointer transition-all duration-250 ${
                  activeCategory === category.value
                    ? "text-[#ffffff] bg-[#ff5145] border-[#ff5145]"
                    : "bg-transparent border-[#34343a] text-[#92929a] hover:text-[#ffffff] hover:border-[#ff5145]"
                }`}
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
          <div className="flex items-center gap-[10px] w-fit max-w-full bg-[#1b1b20] border border-[#ff5145] rounded-[5px] text-[#ffffff] py-[13px] px-[18px] text-[12px] mb-[25px]">
            <ShoppingBag size={16} className="text-[#ff5145] shrink-0" />
            {message}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="min-h-[250px] flex flex-col items-center justify-center gap-[15px] text-center text-[#85858d]">
            <div className="w-[38px] h-[38px] border-[3px] border-[#333338] border-t-[#ff5145] rounded-full animate-spin"></div>
            <p className="text-[13px] m-0">Loading products...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="min-h-[250px] flex flex-col items-center justify-center gap-[15px] text-center text-[#85858d]">
            <h3 className="text-[#ffffff] text-[20px] m-0">Something went wrong</h3>
            <p className="text-[13px] m-0">{error}</p>

            <button
              onClick={() => window.location.reload()}
              className="bg-[#ff5145] border border-[#ff5145] rounded-[4px] text-[#ffffff] py-[11px] px-[20px] text-[12px] cursor-pointer"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty products */}
        {!loading &&
          !error &&
          filteredProducts.length === 0 && (
            <div className="min-h-[250px] flex flex-col items-center justify-center gap-[15px] text-center text-[#85858d]">
              <h3 className="text-[#ffffff] text-[20px] m-0">No products found</h3>

              <p className="text-[13px] m-0">
                Try another search, category, or price range.
              </p>

              <button
                onClick={handleClearFilters}
                className="bg-[#ff5145] border border-[#ff5145] rounded-[4px] text-[#ffffff] py-[11px] px-[20px] text-[12px] cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          )}

        {/* Product grid */}
        {!loading &&
          !error &&
          filteredProducts.length > 0 && (
            <div className="grid grid-cols-4 max-[1100px]:grid-cols-3 max-[800px]:grid-cols-2 gap-[25px] max-[1100px]:gap-[20px] max-[800px]:gap-[15px] max-[480px]:gap-[12px]">
              {filteredProducts.map((product, index) => {
                const isWishlisted =
                  wishlistIds.includes(String(product._id));

                return (
                  <article
                    className="group min-w-0 bg-[#141417] border border-[#29292e] rounded-[6px] overflow-hidden transition-all duration-300 hover:-translate-y-[5px] hover:border-[rgba(255,81,69,0.6)] hover:shadow-[0_15px_35px_rgba(0,0,0,0.25)]"
                    key={product._id || product.id}
                  >
                    {/* Image */}
                    <div
                      className="relative w-full aspect-square flex items-center justify-center bg-[#ffffff] overflow-hidden p-[15px] box-border cursor-pointer"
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
                      <span className="absolute top-[15px] left-[15px] max-[480px]:top-[10px] max-[480px]:left-[10px] z-[2] text-[#ff5145] bg-[rgba(13,13,15,0.85)] border border-[rgba(255,81,69,0.3)] rounded-[3px] py-[6px] px-[9px] text-[10px] max-[480px]:text-[9px] font-bold tracking-[1px]">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      {/* Wishlist heart */}
                      <button
                        className="absolute top-[12px] right-[12px] max-[480px]:top-[10px] max-[480px]:right-[10px] left-auto w-[32px] h-[32px] min-w-[32px] min-h-[32px] max-[480px]:w-[30px] max-[480px]:h-[30px] max-[480px]:min-w-[30px] max-[480px]:min-h-[30px] p-0 m-0 flex items-center justify-center bg-[#ffffff] border-0 rounded-full shadow-[0_2px_7px_rgba(0,0,0,0.12)] text-[#222222] cursor-pointer z-[10] transition-transform duration-200 hover:bg-[#ffffff] hover:scale-[1.08]"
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
                          className={
                            isWishlisted
                              ? "w-[17px] h-[17px] max-[480px]:w-[16px] max-[480px]:h-[16px] fill-[#ff3158] stroke-[#ff3158] stroke-2"
                              : "w-[17px] h-[17px] max-[480px]:w-[16px] max-[480px]:h-[16px] stroke-[#222222] stroke-2 fill-transparent"
                          }
                        />
                      </button>

                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="block w-full h-full object-contain object-center p-0 m-0 bg-transparent transition-transform duration-400 group-hover:scale-[1.06]"
                      />

                      <button
                        className="absolute right-[15px] bottom-[15px] w-[38px] h-[38px] max-[480px]:w-[32px] max-[480px]:h-[32px] flex items-center justify-center bg-[#ff5145] border-0 rounded-[4px] text-[#ffffff] cursor-pointer opacity-0 max-[480px]:opacity-100 translate-y-[8px] max-[480px]:translate-y-0 transition-all duration-250 group-hover:opacity-100 group-hover:translate-y-0 hover:bg-[#e83d32]"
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
                    <div className="p-[20px] max-[800px]:p-[15px] max-[480px]:p-[12px]">
                      <div className="flex max-[480px]:flex-col justify-between items-center max-[480px]:items-start gap-[8px] max-[480px]:gap-[6px] mb-[13px]">
                        <span className="text-[#ff5145] text-[10px] font-bold tracking-[1px] uppercase">
                          {product.brand || "Rhythm"}
                        </span>

                        <span className="text-[#85858d] text-[10px] uppercase">{product.category}</span>
                      </div>

                      <h3
                        className="text-[#eeeeef] text-[15px] max-[800px]:text-[14px] max-[480px]:text-[13px] font-semibold leading-[1.5] min-h-[45px] max-[480px]:min-h-[40px] mt-0 mx-0 mb-[18px] cursor-pointer transition-colors duration-200 hover:text-[#ff5145]"
                        onClick={() =>
                          handleProductClick(product)
                        }
                      >
                        {product.name}
                      </h3>

                      <div className="flex items-center justify-between gap-[10px] pb-[18px] border-b border-[#29292e]">
                        <p className="text-[#ff5145] text-[20px] max-[800px]:text-[17px] max-[480px]:text-[15px] font-bold m-0">
                          ₹
                          {Number(
                            product.price
                          ).toLocaleString("en-IN")}
                        </p>

                        <button
                          className="w-[40px] h-[40px] max-[480px]:w-[34px] max-[480px]:h-[34px] flex items-center justify-center bg-[#222227] border border-[#39393f] rounded-[4px] text-[#ffffff] cursor-pointer transition-all duration-250 hover:not-disabled:bg-[#ff5145] hover:not-disabled:border-[#ff5145] disabled:opacity-40 disabled:cursor-not-allowed"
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
                        className="flex items-center justify-between gap-[10px] w-full bg-transparent border-0 text-[#a2a2aa] pt-[17px] px-0 pb-0 text-[10px] font-bold tracking-[1.2px] cursor-pointer transition-colors duration-200 hover:text-[#ff5145]"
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
      <section className="relative bg-[radial-gradient(circle_at_center,rgba(255,81,69,0.1),transparent_55%),#17171b] border-t border-[#29292e] py-[70px] px-[7.3%] max-[800px]:py-[55px] max-[800px]:px-[5%] text-center">
        <p className="text-[#ff5145] text-[11px] font-bold tracking-[3px] mb-[15px]">YOUR SOUND. YOUR STYLE.</p>
        <h2 className="text-[#ffffff] text-[clamp(30px,4vw,48px)] max-[480px]:text-[32px] font-extrabold tracking-[-1px] m-0">Make Some Noise.</h2>
      </section>
    </div>
  );
}

export default Products;
