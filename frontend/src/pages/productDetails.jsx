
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
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-[#0d0d0f] p-8 text-white">
        <div className="mb-4 h-10 w-10 animate-spin rounded-full border-3 border-zinc-700 border-t-[#ff5145]" />
        <h2 className="text-lg font-semibold text-zinc-300">
          Loading product...
        </h2>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-5 bg-[#0d0d0f] p-8 text-white">
        <h2 className="text-2xl font-bold">{error || "Product Not Found"}</h2>

        <button
          onClick={() => navigate("/products")}
          className="inline-flex items-center gap-2 rounded-lg border border-[#34343c] bg-[#18181c] px-4 py-2.5 text-sm font-medium text-white hover:border-[#ff5145] hover:text-[#ff5145] cursor-pointer"
        >
          <ArrowLeft size={18} />
          Back to Products
        </button>
      </div>
    );
  }

  const inStock = Number(product.stock) > 0;

  return (
    <div className="min-h-screen bg-[#0d0d0f] px-[6%] py-10 text-white">
      {/* Top navigation */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={() => navigate("/products")}
          className="inline-flex items-center gap-2 rounded-lg border border-[#2f2f37] bg-[#16161a] px-4 py-2 text-sm text-zinc-200 transition hover:border-[#ff5145] hover:text-[#ff5145] cursor-pointer"
        >
          <ArrowLeft size={18} />
          Back to Products
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
          <span>RhyThm</span>
          <span>/</span>
          <span>Products</span>
          <span>/</span>
          <span className="text-[#ff5145]">{product.name}</span>
        </div>
      </div>

      {/* Product heading */}
      <div className="mb-10">
        <p className="text-[11px] font-bold tracking-[3px] text-[#ff5145]">
          RHYTHM COLLECTION
        </p>

        <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-white">
          {product.name}
        </h1>

        <p className="mt-2 text-sm text-zinc-400">
          Discover your sound. Find your rhythm.
        </p>
      </div>

      {/* Main product section */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* Product image */}
        <div>
          <div className="relative flex h-[400px] sm:h-[480px] items-center justify-center rounded-2xl border border-[#2b2b32] bg-[#151519] p-8">
            <span className="absolute top-4 left-4 rounded-full bg-[#ff5145]/15 px-3 py-1 text-[10px] font-bold tracking-[2px] text-[#ff5145]">
              RHYTHM
            </span>

            <img
              src={product.image}
              alt={product.name}
              className="max-h-full max-w-full object-contain"
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] tracking-widest text-zinc-500">
            <span>01 / PRODUCT VIEW</span>
            <span>RHYTHM ORIGINALS</span>
          </div>
        </div>

        {/* Product information */}
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-bold tracking-[2px] text-[#ff5145] uppercase">
              {product.brand || "RhyThm"}
            </p>

            <div className="flex items-center gap-1 text-amber-400">
              <Star size={15} fill="currentColor" />
              <Star size={15} fill="currentColor" />
              <Star size={15} fill="currentColor" />
              <Star size={15} fill="currentColor" />
              <Star size={15} />
              <span className="ml-1.5 text-xs text-zinc-400">New arrival</span>
            </div>
          </div>

          <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-white">
            {product.name}
          </h2>

          <p className="mt-1 text-sm text-zinc-400">{product.category}</p>

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <h3 className="text-3xl font-extrabold text-white">
              ₹{Number(product.price).toLocaleString("en-IN")}
            </h3>

            <span className="text-xs text-zinc-400">
              Inclusive of applicable taxes
            </span>
          </div>

          <div className="mt-4 flex items-center gap-2 text-sm text-zinc-300">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                inStock ? "bg-emerald-400" : "bg-red-500"
              }`}
            />

            {inStock
              ? `${product.stock} available in stock`
              : "Currently out of stock"}
          </div>

          <div className="my-6 h-px bg-[#292930]" />

          {/* Quantity */}
          <div className="mb-6">
            <label className="mb-2.5 block text-xs font-bold tracking-wider text-zinc-400">
              QUANTITY
            </label>

            <div className="inline-flex items-center gap-4 rounded-xl border border-[#32323a] bg-[#16161a] px-3 py-2">
              <button
                type="button"
                onClick={decreaseQuantity}
                disabled={quantity <= 1}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#232329] text-white hover:bg-[#ff5145] disabled:opacity-40 cursor-pointer"
              >
                <Minus size={16} />
              </button>

              <span className="min-w-[24px] text-center font-bold text-white">
                {quantity}
              </span>

              <button
                type="button"
                onClick={increaseQuantity}
                disabled={quantity >= Number(product.stock)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#232329] text-white hover:bg-[#ff5145] disabled:opacity-40 cursor-pointer"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          {/* Add to cart */}
          <button
            onClick={handleAddToCart}
            disabled={!inStock}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#ff5145] py-4 text-sm font-bold tracking-wider text-white transition hover:bg-[#e94338] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <ShoppingBag size={19} />

            {inStock ? "ADD TO CART" : "OUT OF STOCK"}
          </button>

          <p className="mt-3 text-center text-xs text-zinc-500">
            Secure checkout · Easy returns
          </p>

          {/* Delivery information */}
          <div className="mt-7 grid grid-cols-1 gap-4 rounded-2xl border border-[#292930] bg-[#141418] p-5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff5145]/12 text-[#ff5145]">
                <Truck size={20} />
              </div>

              <div>
                <h4 className="text-sm font-semibold text-white">Delivery</h4>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Delivery available to your location.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff5145]/12 text-[#ff5145]">
                <RotateCcw size={20} />
              </div>

              <div>
                <h4 className="text-sm font-semibold text-white">
                  Easy Returns
                </h4>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Contact our support team for return assistance.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff5145]/12 text-[#ff5145]">
                <ShieldCheck size={20} />
              </div>

              <div>
                <h4 className="text-sm font-semibold text-white">
                  Quality Assured
                </h4>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Carefully selected products from RhyThm.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product information tabs */}
      <div className="mt-14 rounded-2xl border border-[#292930] bg-[#141418] p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap gap-3 border-b border-[#292930] pb-4">
          <button
            onClick={() => setActiveTab("description")}
            className={`rounded-lg px-4 py-2 text-xs font-bold tracking-wider transition cursor-pointer ${
              activeTab === "description"
                ? "bg-[#ff5145] text-white"
                : "bg-[#1d1d23] text-zinc-400 hover:text-white"
            }`}
          >
            DESCRIPTION
          </button>

          <button
            onClick={() => setActiveTab("details")}
            className={`rounded-lg px-4 py-2 text-xs font-bold tracking-wider transition cursor-pointer ${
              activeTab === "details"
                ? "bg-[#ff5145] text-white"
                : "bg-[#1d1d23] text-zinc-400 hover:text-white"
            }`}
          >
            PRODUCT DETAILS
          </button>

          <button
            onClick={() => setActiveTab("delivery")}
            className={`rounded-lg px-4 py-2 text-xs font-bold tracking-wider transition cursor-pointer ${
              activeTab === "delivery"
                ? "bg-[#ff5145] text-white"
                : "bg-[#1d1d23] text-zinc-400 hover:text-white"
            }`}
          >
            DELIVERY & RETURNS
          </button>
        </div>

        <div>
          {activeTab === "description" && (
            <div>
              <h3 className="mb-3 text-lg font-bold text-white">
                Find Your Rhythm
              </h3>

              <p className="text-sm leading-relaxed text-zinc-300">
                {product.description ||
                  "Discover a product designed for musicians who value quality, performance, and style. Explore your sound and make every moment musical with RhyThm."}
              </p>
            </div>
          )}

          {activeTab === "details" && (
            <div>
              <h3 className="mb-4 text-lg font-bold text-white">
                Product Information
              </h3>

              <div className="divide-y divide-[#292930]">
                <div className="flex justify-between py-3 text-sm">
                  <span className="text-zinc-400">Product</span>
                  <span className="font-medium text-white">{product.name}</span>
                </div>

                <div className="flex justify-between py-3 text-sm">
                  <span className="text-zinc-400">Brand</span>
                  <span className="font-medium text-white">
                    {product.brand || "RhyThm"}
                  </span>
                </div>

                <div className="flex justify-between py-3 text-sm">
                  <span className="text-zinc-400">Category</span>
                  <span className="font-medium text-white">
                    {product.category}
                  </span>
                </div>

                <div className="flex justify-between py-3 text-sm">
                  <span className="text-zinc-400">Stock</span>
                  <span className="font-medium text-white">
                    {inStock ? "Available" : "Out of stock"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === "delivery" && (
            <div>
              <h3 className="mb-3 text-lg font-bold text-white">
                Delivery & Returns
              </h3>

              <p className="text-sm leading-relaxed text-zinc-300">
                Delivery times may vary depending on your
                location. Please contact RhyThm support
                for delivery and return information.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom brand section */}
      <div className="mt-14 rounded-2xl border border-[#292930] bg-[#141418] p-10 text-center">
        <p className="text-xs font-bold tracking-[3px] text-[#ff5145]">
          MADE FOR YOUR SOUND
        </p>
        <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-white">
          Find Your Rhythm.
        </h2>
      </div>
    </div>
  );
}

export default ProductDetails;
