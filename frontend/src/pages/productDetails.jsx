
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
  Heart,
} from "lucide-react";

import { useCart } from "../context/cartContext";
import { useWishlist } from "../context/wishlistContext";
import { useToast } from "../context/toastContext";
import { parseJsonResponse } from "../context/apiHelper";

function ProductDetails() {
  const { id } = useParams();
const navigate = useNavigate();
const location = useLocation();

  const { addToCart, cartCount, maxCartLimit } = useCart();
  const { isInWishlist, mutatingIds, toggleWishlistItem } = useWishlist();
  const { showToast } = useToast();

  const stateProduct = location.state?.product;
  const matchedStateProduct =
    stateProduct &&
    String(stateProduct._id ?? stateProduct.id ?? "") === String(id || "")
      ? stateProduct
      : null;

  const [fetchedState, setFetchedState] = useState({
    id: null,
    product: null,
    error: "",
  });

  const [quantityState, setQuantityState] = useState({ id, qty: 1 });
  const [activeTab, setActiveTab] = useState("description");

  const product = matchedStateProduct || (fetchedState.id === id ? fetchedState.product : null);
  const error = matchedStateProduct ? "" : (fetchedState.id === id ? fetchedState.error : "");
  const loading = !matchedStateProduct && Boolean(id) && fetchedState.id !== id;
  const quantity = quantityState.id === id ? quantityState.qty : 1;

  useEffect(() => {
    if (matchedStateProduct || !id) {
      return;
    }

    let cancelled = false;

    const fetchProduct = async () => {
      try {
        const response = await fetch(
          `http://localhost:5000/api/products/${id}`
        );

        const data = await parseJsonResponse(response);

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Product not found"
          );
        }

        if (!cancelled) {
          setFetchedState({
            id,
            product: data.product,
            error: "",
          });
        }
      } catch (err) {
        console.error("Product details error:", err);
        if (!cancelled) {
          setFetchedState({
            id,
            product: null,
            error: err.message || "Failed to load product",
          });
        }
      }
    };

    fetchProduct();

    return () => {
      cancelled = true;
    };
  }, [id, matchedStateProduct]);

  const remainingCartSlots = Math.max(0, maxCartLimit - cartCount);

  const increaseQuantity = () => {
    const cap = Math.min(
      Number(product?.stock || 0),
      Math.max(1, remainingCartSlots || maxCartLimit)
    );
    if (product && quantity < cap) {
      setQuantityState({ id, qty: quantity + 1 });
    }
  };

  const decreaseQuantity = () => {
    setQuantityState({ id, qty: Math.max(1, quantity - 1) });
  };

  const handleAddToCart = () => {
    if (!product || Number(product.stock) <= 0) {
      showToast({
        type: "error",
        title: "Out of Stock",
        message: "This product is currently out of stock.",
      });
      return;
    }

    const result = addToCart(product, quantity);
    if (!result?.ok) return;

    showToast({
      type: "success",
      title: "Added to Cart",
      message: `${quantity} × ${product.name} added to your cart.`,
    });

    navigate("/cart");
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-[#0d0d0f] text-[#ffffff] flex flex-col items-center justify-center gap-[20px] text-center p-[30px]">
        <div className="w-[38px] h-[38px] border-[3px] border-[#333338] border-t-[#ff5145] rounded-full animate-spin"></div>
        <h2 className="text-[20px] text-[#ff5145]">Loading product...</h2>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-[70vh] bg-[#0d0d0f] text-[#ffffff] flex flex-col items-center justify-center gap-[20px] text-center p-[30px]">
        <h2 className="text-[20px] text-[#ff5145]">{error || "Product Not Found"}</h2>

        <button
          className="inline-flex items-center gap-[9px] border border-[#333338] bg-transparent text-[#f2f2f2] py-[11px] px-[16px] rounded-[5px] text-[13px] cursor-pointer transition-all duration-250 hover:border-[#ff5145] hover:text-[#ff5145]"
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
    <div className="min-h-screen bg-[#0d0d0f] text-[#f5f5f5] pt-[35px] px-[7.3%] pb-0 max-[768px]:pt-[25px] max-[768px]:px-[5%] max-[768px]:pb-0 font-[Arial,Helvetica,sans-serif]">

      {/* Top navigation */}
      <div className="flex max-[768px]:flex-col justify-between items-center max-[768px]:items-start gap-[20px] mb-[55px] max-[768px]:mb-[35px]">
        <button
          className="inline-flex items-center gap-[9px] border border-[#333338] bg-transparent text-[#f2f2f2] py-[11px] px-[16px] rounded-[5px] text-[13px] cursor-pointer transition-all duration-250 hover:border-[#ff5145] hover:text-[#ff5145]"
          onClick={() => navigate("/products")}
        >
          <ArrowLeft size={18} />
          Back to Products
        </button>

        <div className="flex items-center max-[768px]:flex-wrap gap-[10px] text-[#77777f] text-[12px]">
          <span>RhyThm</span>
          <span>/</span>
          <span>Products</span>
          <span>/</span>
          <span className="text-[#c5c5ca]">{product.name}</span>
        </div>
      </div>

      {/* Product heading */}
      <div className="mb-[35px] max-[768px]:mb-[25px]">
        <p className="text-[#ff5145] text-[11px] font-bold tracking-[3px] mb-[13px]">
          RHYTHM COLLECTION
        </p>

        <h1 className="text-[clamp(28px,3.2vw,46px)] max-[480px]:text-[29px] font-bold leading-[1.2] tracking-[-1.5px] m-0 text-[#ffffff]">{product.name}</h1>

        <p className="text-[#92929a] text-[14px] mt-[15px]">
          Discover your sound. Find your rhythm.
        </p>
      </div>

      {/* Main product section */}
      <div className="grid grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] max-[1000px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-[768px]:grid-cols-1 gap-[7.5%] max-[1000px]:gap-[5%] max-[768px]:gap-[35px] items-start pb-[65px] max-[768px]:pb-[45px]">

        {/* Product image */}
        <div className="w-full">

          <div className="group relative w-full aspect-square bg-[#18181c] border border-[#29292e] rounded-[8px] overflow-hidden flex items-center justify-center">
            <span className="absolute top-[20px] left-[20px] z-[2] text-[#ff5145] bg-[rgba(13,13,15,0.85)] border border-[rgba(255,81,69,0.4)] py-[8px] px-[12px] text-[10px] font-bold tracking-[2px] rounded-[3px]">
              RHYTHM
            </span>

            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-contain p-[20px] transition-transform duration-450 group-hover:scale-[1.04]"
            />
          </div>

          <div className="flex justify-between gap-[10px] mt-[15px] text-[#77777f] text-[10px] max-[480px]:text-[9px] tracking-[1px]">
            <span>01 / PRODUCT VIEW</span>
            <span>RHYTHM ORIGINALS</span>
          </div>

        </div>

        {/* Product information */}
        <div className="w-full">

          <div className="flex max-[480px]:flex-col justify-between items-center max-[480px]:items-start flex-wrap gap-[12px] mb-[17px]">
            <p className="text-[#ff5145] text-[12px] font-bold uppercase tracking-[2px] m-0">
              {product.brand || "RhyThm"}
            </p>

            <div className="flex items-center gap-[3px] text-[#ff5145]">
              <Star size={15} fill="currentColor" />
              <Star size={15} fill="currentColor" />
              <Star size={15} fill="currentColor" />
              <Star size={15} fill="currentColor" />
              <Star size={15} />
              <span className="text-[#85858d] text-[11px] ml-[8px] max-[1000px]:hidden">New arrival</span>
            </div>
          </div>

          <h2 className="text-[#ffffff] text-[clamp(25px,2.3vw,34px)] max-[1000px]:text-[27px] max-[768px]:text-[29px] leading-[1.3] font-bold mt-0 mx-0 mb-[12px]">{product.name}</h2>

          <p className="text-[#92929a] text-[13px] mb-[28px]">
            {product.category}
          </p>

          <div className="flex items-center flex-wrap gap-[14px] mb-[20px]">
            <h3 className="text-[#ff5145] text-[29px] max-[480px]:text-[26px] font-bold m-0">
              ₹{Number(product.price).toLocaleString("en-IN")}
            </h3>

            <span className="text-[#77777f] text-[11px]">
              Inclusive of applicable taxes
            </span>
          </div>

          <div className="flex items-center gap-[9px] text-[#b6b6bd] text-[12px] mb-[25px]">
            <span
              className={`w-[8px] h-[8px] rounded-full inline-block ${
                inStock
                  ? "bg-[#4caf78] shadow-[0_0_8px_rgba(76,175,120,0.4)]"
                  : "bg-[#ff5145]"
              }`}
            ></span>

            {inStock
              ? `${product.stock} available in stock`
              : "Currently out of stock"}
          </div>

          <div className="w-full h-[1px] bg-[#29292e] mb-[25px]"></div>

          {/* Quantity */}
          <div className="flex justify-between items-center mb-[20px]">
            <label className="text-[#a0a0a8] text-[11px] font-bold tracking-[1.5px]">QUANTITY</label>

            <div className="flex items-center border border-[#38383e] rounded-[5px] h-[42px] overflow-hidden">
              <button
                type="button"
                onClick={decreaseQuantity}
                disabled={quantity <= 1}
                className="w-[40px] h-full border-0 bg-[#18181c] text-[#ffffff] flex items-center justify-center cursor-pointer transition-all duration-200 hover:not-disabled:bg-[#ff5145] disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Minus size={16} />
              </button>

              <span className="min-w-[35px] text-center text-[#ffffff] text-[13px]">{quantity}</span>

              <button
                type="button"
                onClick={increaseQuantity}
                disabled={
                  quantity >= Number(product.stock) ||
                  quantity >= Math.max(1, remainingCartSlots)
                }
                className="w-[40px] h-full border-0 bg-[#18181c] text-[#ffffff] flex items-center justify-center cursor-pointer transition-all duration-200 hover:not-disabled:bg-[#ff5145] disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          {/* Add to cart & Wishlist */}
          <div className="flex gap-[12px] items-stretch">
            <button
              className="flex-1 min-h-[53px] flex items-center justify-center gap-[12px] bg-[#ff5145] border border-[#ff5145] rounded-[5px] text-[#ffffff] text-[12px] font-bold tracking-[1.2px] cursor-pointer transition-all duration-250 hover:not-disabled:bg-[#e83d32] hover:not-disabled:border-[#e83d32] hover:not-disabled:-translate-y-[2px] hover:not-disabled:shadow-[0_8px_25px_rgba(255,81,69,0.2)] disabled:bg-[#38383e] disabled:border-[#38383e] disabled:cursor-not-allowed disabled:text-[#888890]"
              onClick={handleAddToCart}
              disabled={!inStock}
            >
              <ShoppingBag size={19} />

              {inStock
                ? "ADD TO CART"
                : "OUT OF STOCK"}
            </button>

            <button
              type="button"
              disabled={Boolean(mutatingIds[String(product._id || product.id || "")])}
              onClick={async () => {
                const res = await toggleWishlistItem(product);
                if (res?.reason === "UNAUTHORIZED") {
                  navigate("/login");
                }
              }}
              aria-label={
                isInWishlist(product._id || product.id)
                  ? "Remove from wishlist"
                  : "Save to wishlist"
              }
              title={
                isInWishlist(product._id || product.id)
                  ? "Remove from wishlist"
                  : "Save to wishlist"
              }
              className={`w-[56px] min-h-[53px] shrink-0 flex items-center justify-center rounded-[5px] border cursor-pointer transition-all duration-200 disabled:opacity-60 ${
                isInWishlist(product._id || product.id)
                  ? "bg-[rgba(255,81,69,0.14)] border-[#ff5145] text-[#ff5145]"
                  : "bg-[#18181c] border-[#38383e] text-[#ddd] hover:border-[#ff5145] hover:text-[#ff5145]"
              }`}
            >
              <Heart
                size={20}
                fill={isInWishlist(product._id || product.id) ? "currentColor" : "none"}
              />
            </button>
          </div>

          <p className="text-center text-[#77777f] text-[11px] mt-[13px] mb-[30px]">
            Secure checkout · Easy returns
          </p>

          {/* Delivery information */}
          <div className="border-t border-[#29292e]">

            <div className="flex items-center gap-[15px] py-[18px] px-0 border-b border-[#29292e]">
              <div className="w-[42px] h-[42px] shrink-0 flex items-center justify-center text-[#ff5145] bg-[#1b1b20] border border-[#303036] rounded-[5px]">
                <Truck size={20} />
              </div>

              <div>
                <h4 className="text-[#e8e8eb] text-[13px] mt-0 mx-0 mb-[6px]">Delivery</h4>
                <p className="text-[#85858d] text-[11px] leading-[1.6] m-0">
                  Delivery available to your location.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-[15px] py-[18px] px-0 border-b border-[#29292e]">
              <div className="w-[42px] h-[42px] shrink-0 flex items-center justify-center text-[#ff5145] bg-[#1b1b20] border border-[#303036] rounded-[5px]">
                <RotateCcw size={20} />
              </div>

              <div>
                <h4 className="text-[#e8e8eb] text-[13px] mt-0 mx-0 mb-[6px]">Easy Returns</h4>
                <p className="text-[#85858d] text-[11px] leading-[1.6] m-0">
                  Contact our support team for return assistance.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-[15px] py-[18px] px-0 border-b border-[#29292e]">
              <div className="w-[42px] h-[42px] shrink-0 flex items-center justify-center text-[#ff5145] bg-[#1b1b20] border border-[#303036] rounded-[5px]">
                <ShieldCheck size={20} />
              </div>

              <div>
                <h4 className="text-[#e8e8eb] text-[13px] mt-0 mx-0 mb-[6px]">Quality Assured</h4>
                <p className="text-[#85858d] text-[11px] leading-[1.6] m-0">
                  Carefully selected products from RhyThm.
                </p>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* Product information tabs */}
      <div className="border-t border-[#29292e] pb-[60px]">

        <div className="flex items-center gap-[35px] max-[768px]:gap-[25px] max-[480px]:gap-[20px] border-b border-[#29292e] overflow-x-auto">
          <button
            className={`relative shrink-0 bg-transparent border-0 py-[22px] px-0 text-[11px] max-[480px]:text-[10px] font-bold tracking-[1px] cursor-pointer transition-all duration-200 hover:text-[#ffffff] ${
              activeTab === "description"
                ? "text-[#ff5145] after:content-[''] after:absolute after:-bottom-[1px] after:left-0 after:w-full after:h-[2px] after:bg-[#ff5145]"
                : "text-[#85858d]"
            }`}
            onClick={() => setActiveTab("description")}
          >
            DESCRIPTION
          </button>

          <button
            className={`relative shrink-0 bg-transparent border-0 py-[22px] px-0 text-[11px] max-[480px]:text-[10px] font-bold tracking-[1px] cursor-pointer transition-all duration-200 hover:text-[#ffffff] ${
              activeTab === "details"
                ? "text-[#ff5145] after:content-[''] after:absolute after:-bottom-[1px] after:left-0 after:w-full after:h-[2px] after:bg-[#ff5145]"
                : "text-[#85858d]"
            }`}
            onClick={() => setActiveTab("details")}
          >
            PRODUCT DETAILS
          </button>

          <button
            className={`relative shrink-0 bg-transparent border-0 py-[22px] px-0 text-[11px] max-[480px]:text-[10px] font-bold tracking-[1px] cursor-pointer transition-all duration-200 hover:text-[#ffffff] ${
              activeTab === "delivery"
                ? "text-[#ff5145] after:content-[''] after:absolute after:-bottom-[1px] after:left-0 after:w-full after:h-[2px] after:bg-[#ff5145]"
                : "text-[#85858d]"
            }`}
            onClick={() => setActiveTab("delivery")}
          >
            DELIVERY & RETURNS
          </button>
        </div>

        <div className="min-h-[160px] py-[30px] px-0 max-w-[750px]">

          {activeTab === "description" && (
            <div>
              <h3 className="text-[#ffffff] text-[20px] mt-0 mx-0 mb-[15px]">Find Your Rhythm</h3>

              <p className="text-[#92929a] text-[13px] leading-[1.9] m-0">
                {product.description ||
                  "Discover a product designed for musicians who value quality, performance, and style. Explore your sound and make every moment musical with RhyThm."}
              </p>
            </div>
          )}

          {activeTab === "details" && (
            <div>
              <h3 className="text-[#ffffff] text-[20px] mt-0 mx-0 mb-[15px]">Product Information</h3>

              <div className="max-w-[650px]">
                <div className="flex justify-between gap-[20px] py-[14px] px-0 border-b border-[#29292e] text-[12px]">
                  <span className="text-[#85858d]">Product</span>
                  <span className="text-[#e5e5e8] text-right">{product.name}</span>
                </div>

                <div className="flex justify-between gap-[20px] py-[14px] px-0 border-b border-[#29292e] text-[12px]">
                  <span className="text-[#85858d]">Brand</span>
                  <span className="text-[#e5e5e8] text-right">{product.brand || "RhyThm"}</span>
                </div>

                <div className="flex justify-between gap-[20px] py-[14px] px-0 border-b border-[#29292e] text-[12px]">
                  <span className="text-[#85858d]">Category</span>
                  <span className="text-[#e5e5e8] text-right">{product.category}</span>
                </div>

                <div className="flex justify-between gap-[20px] py-[14px] px-0 border-b border-[#29292e] text-[12px]">
                  <span className="text-[#85858d]">Stock</span>
                  <span className="text-[#e5e5e8] text-right">
                    {inStock ? "Available" : "Out of stock"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === "delivery" && (
            <div>
              <h3 className="text-[#ffffff] text-[20px] mt-0 mx-0 mb-[15px]">Delivery & Returns</h3>

              <p className="text-[#92929a] text-[13px] leading-[1.9] m-0">
                Delivery times may vary depending on your
                location. Please contact RhyThm support
                for delivery and return information.
              </p>
            </div>
          )}

        </div>
      </div>

      {/* Bottom brand section */}
      <div className="bg-[#17171b] border border-[#29292e] border-t-2 border-t-[#ff5145] my-0 -mx-[7.3%] max-[768px]:-mx-[5%] py-[65px] px-[7.3%] max-[768px]:py-[50px] max-[768px]:px-[5%] text-center">
        <p className="text-[#ff5145] text-[11px] font-bold tracking-[3px] mb-[15px]">MADE FOR YOUR SOUND</p>
        <h2 className="text-[#ffffff] text-[clamp(30px,4vw,48px)] font-extrabold tracking-[-1px] m-0">Find Your Rhythm.</h2>
      </div>

    </div>
  );
}

export default ProductDetails;
