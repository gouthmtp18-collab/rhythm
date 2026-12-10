
import React from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";

import { useCart } from "../context/cartContext";
import { useToast } from "../context/toastContext";

function Cart() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const {
    cartItems,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    cartCount,
    cartTotal,
    maxCartLimit,
  } = useCart();

  // Format price in Indian Rupees
  const formatPrice = (price) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(price);
  };

  const shipping = cartTotal >= 5000 ? 0 : 99;
  const orderTotal = cartTotal + shipping;

  return (
    <div className="min-h-screen bg-[#080808] text-[#f5f5f5] font-['Inter',sans-serif] pb-[80px]">

      {/* Header */}
      <header className="w-full min-h-[85px] max-[750px]:min-h-[70px] px-[7%] max-[750px]:px-[5%] flex items-center justify-between border-b border-[#242424] bg-[#0d0d0d]">

        <Link to="/" className="flex items-center gap-[12px] text-[24px] max-[750px]:text-[20px] font-extrabold tracking-[2px] text-[#ff5145] no-underline">
          <ShoppingBag size={25} className="text-[#ff5145]" />
          <span>RHYTHM</span>
        </Link>

        <Link to="/products" className="text-[13px] max-[750px]:text-[12px] font-semibold text-[#b5b5b5] no-underline transition-colors duration-300 hover:text-[#ff5145]">
          Continue Shopping
        </Link>

      </header>

      {/* Main Cart */}
      <main className="w-full max-w-[1400px] mx-auto py-[65px] px-[7%] max-[1000px]:py-[50px] max-[1000px]:px-[5%] max-[750px]:py-[40px] max-[750px]:px-[5%]">

        {/* Cart Heading */}
        <div className="flex items-end justify-between mb-[45px] max-[750px]:mb-[30px]">

          <div>
            <p className="text-[#ff5145] text-[11px] font-bold tracking-[3px] mb-[12px]">
              YOUR SELECTION
            </p>

            <h1 className="text-[clamp(32px,4vw,48px)] max-[750px]:text-[32px] max-[420px]:text-[27px] font-extrabold tracking-[-1.5px] m-0">Shopping Cart</h1>
          </div>

          <span className="text-[#888] text-[12px] max-[420px]:text-[10px] font-semibold tracking-[1px] pb-[8px]">
            {cartCount} / {maxCartLimit} ITEMS
          </span>

        </div>

        {/* Empty Cart */}
        {cartItems.length === 0 ? (

          <div className="min-h-[400px] flex flex-col items-center justify-center text-center py-[40px] px-[20px] bg-[#111] border border-[#252525] rounded-[14px]">

            <div className="w-[100px] h-[100px] flex items-center justify-center bg-[#1b1b1b] border border-[#303030] rounded-full text-[#ff5145] mb-[25px]">
              <ShoppingBag size={45} />
            </div>

            <h2 className="text-[25px] font-bold mt-0 mx-0 mb-[12px]">Your cart is empty</h2>

            <p className="max-w-[400px] text-[#888] text-[14px] leading-[1.7] mt-0 mx-0 mb-[28px]">
              Looks like you haven't added any guitars
              to your cart yet.
            </p>

            <Link
              to="/products"
              className="inline-flex items-center justify-center gap-[12px] py-[15px] px-[25px] bg-[#ff5145] rounded-[8px] text-[#fff] no-underline text-[13px] font-bold transition-all duration-300 hover:bg-[#e94338] hover:-translate-y-[2px]"
            >
              Explore Guitars
              <ArrowRight size={18} />
            </Link>

          </div>

        ) : (

          <div className="grid grid-cols-[minmax(0,1fr)_350px] max-[1000px]:grid-cols-[minmax(0,1fr)_300px] max-[750px]:grid-cols-1 gap-[45px] max-[1000px]:gap-[25px] max-[750px]:gap-[35px] items-start">

            {/* Cart Products */}
            <div className="flex flex-col gap-0">

              {cartItems.map((item) => {
                const itemKey = item._id || item.id;

                return (
                <div
                  className="grid grid-cols-[130px_minmax(0,1fr)_auto] max-[1000px]:grid-cols-[110px_minmax(0,1fr)_auto] max-[750px]:grid-cols-[95px_minmax(0,1fr)] max-[420px]:grid-cols-[80px_minmax(0,1fr)] gap-[25px] max-[1000px]:gap-[18px] max-[750px]:gap-[15px] max-[420px]:gap-[12px] items-center py-[25px] max-[750px]:py-[20px] px-0 border-b border-[#252525]"
                  key={itemKey}
                >

                  {/* Product Image */}
                  <div className="group w-[130px] h-[145px] max-[1000px]:w-[110px] max-[1000px]:h-[125px] max-[750px]:w-[95px] max-[750px]:h-[115px] max-[420px]:w-[80px] max-[420px]:h-[100px] bg-[#151515] border border-[#252525] rounded-[12px] overflow-hidden flex items-center justify-center">

                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-contain p-[12px] transition-transform duration-400 group-hover:scale-[1.08]"
                    />

                  </div>

                  {/* Product Details */}
                  <div className="min-w-0">

                    <span className="block text-[#ff5145] text-[11px] font-bold tracking-[1.5px] uppercase mb-[9px]">
                      {item.brand}
                    </span>

                    <h3 className="text-[#f5f5f5] text-[17px] max-[750px]:text-[14px] max-[420px]:text-[13px] font-bold leading-[1.5] mt-0 mx-0 mb-[8px]">{item.name}</h3>

                    <p className="text-[#777] text-[12px] capitalize mt-0 mx-0 mb-[18px] max-[750px]:mb-[12px]">
                      {item.category}
                    </p>

                    {/* Quantity */}
                    <div className="inline-flex items-center gap-[18px] max-[420px]:gap-[12px] py-[8px] px-[12px] max-[420px]:py-[6px] max-[420px]:px-[9px] border border-[#303030] rounded-[6px] bg-[#111]">

                      <button
                        type="button"
                        onClick={() =>
                          decreaseQuantity(itemKey)
                        }
                        aria-label="Decrease quantity"
                        className="w-[22px] h-[22px] flex items-center justify-center bg-transparent border-0 text-[#aaa] cursor-pointer transition-colors duration-200 hover:text-[#ff5145]"
                      >
                        <Minus size={15} />
                      </button>

                      <span className="min-w-[15px] text-center text-[13px] font-semibold text-[#fff]">{item.quantity}</span>

                      <button
                        type="button"
                        onClick={() =>
                          increaseQuantity(itemKey)
                        }
                        disabled={
                          cartCount >= maxCartLimit ||
                          (typeof item.stock === "number" &&
                            item.quantity >= item.stock)
                        }
                        aria-label="Increase quantity"
                        className="w-[22px] h-[22px] flex items-center justify-center bg-transparent border-0 text-[#aaa] cursor-pointer transition-colors duration-200 hover:not-disabled:text-[#ff5145] disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        <Plus size={15} />
                      </button>

                    </div>

                  </div>

                  {/* Price and Remove */}
                  <div className="h-full max-[750px]:h-auto max-[750px]:col-start-2 flex flex-col max-[750px]:flex-row items-end max-[750px]:items-center justify-between gap-[25px] max-[750px]:mt-[5px]">

                    <strong className="text-[#f5f5f5] text-[16px] max-[750px]:text-[15px] font-bold whitespace-nowrap">
                      {formatPrice(
                        item.price * item.quantity
                      )}
                    </strong>

                    <button
                      type="button"
                      className="w-[38px] h-[38px] flex items-center justify-center bg-[#151515] border border-[#292929] rounded-[8px] text-[#777] cursor-pointer transition-all duration-300 hover:bg-[rgba(255,81,69,0.1)] hover:border-[#ff5145] hover:text-[#ff5145]"
                      onClick={() => {
                        removeFromCart(itemKey);
                        showToast({
                          type: "info",
                          title: "Removed from Cart",
                          message: `${item.name || "Product"} removed from your cart.`,
                        });
                      }}
                      aria-label="Remove product"
                    >
                      <Trash2 size={18} />
                    </button>

                  </div>

                </div>
                );
              })}

              {/* Continue Shopping */}
              <Link
                to="/products"
                className="inline-flex items-center gap-[10px] w-fit mt-[30px] text-[#aaa] no-underline text-[13px] font-semibold transition-colors duration-300 hover:text-[#ff5145]"
              >
                <ArrowLeft size={17} />
                Continue Shopping
              </Link>

            </div>

            {/* Order Summary */}
            <aside className="sticky max-[750px]:static top-[30px] p-[30px] max-[1000px]:p-[25px] max-[420px]:p-[20px] bg-[#141414] border border-[#292929] rounded-[14px]">

              <h2 className="text-[21px] font-bold mt-0 mx-0 mb-[28px]">Order Summary</h2>

              <div className="flex items-center justify-between gap-[15px] mb-[20px] text-[#999] text-[13px]">

                <span>Subtotal</span>

                <span className="text-[#f5f5f5] font-semibold">
                  {formatPrice(cartTotal)}
                </span>

              </div>

              <div className="flex items-center justify-between gap-[15px] mb-[20px] text-[#999] text-[13px]">

                <span>Shipping</span>

                <span className="text-[#75c995] text-[12px] font-bold">
                  {shipping === 0 ? "FREE" : formatPrice(shipping)}
                </span>

              </div>

              <div className="w-full h-[1px] bg-[#303030] my-[25px] mx-0"></div>

              <p className="text-[#9e9ea6] text-[12px] mt-0 mb-[18px]">
                Cart Limit: <strong className="text-white">{cartCount} / {maxCartLimit}</strong> products maximum per user.
              </p>

              <div className="flex items-center justify-between gap-[15px] mb-[28px]">

                <span className="text-[#f5f5f5] text-[15px] font-semibold">Total</span>

                <strong className="text-[#ff5145] text-[24px] max-[750px]:text-[22px] font-extrabold whitespace-nowrap">
                  {formatPrice(orderTotal)}
                </strong>

              </div>

              {/* Checkout */}
              <button
                type="button"
                className="w-full min-h-[54px] py-[15px] px-[18px] flex items-center justify-center gap-[12px] bg-[#ff5145] border-0 rounded-[8px] text-[#fff] text-[13px] font-bold cursor-pointer transition-all duration-300 hover:bg-[#e94338] hover:-translate-y-[2px] hover:shadow-[0_8px_25px_rgba(255,81,69,0.15)]"
                onClick={() => navigate("/checkout")}
              >
                Proceed to Checkout
                <ArrowRight size={18} />
              </button>

              <p className="text-[#666] text-[10px] text-center mt-[18px] mx-0 mb-0 tracking-[0.3px]">
                Secure checkout · Premium instruments
              </p>

            </aside>

          </div>

        )}

      </main>

    </div>
  );
}

export default Cart;
