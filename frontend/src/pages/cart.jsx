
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

function Cart() {
  const navigate = useNavigate();

  const {
    cartItems,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    cartTotal,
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
    <div className="min-h-screen bg-[#0d0d0f] text-white">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-[#242429] bg-[#111114] px-[6%] py-5">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-lg font-extrabold tracking-widest text-white"
        >
          <ShoppingBag size={24} className="text-[#ff5145]" />
          <span>RHYTHM</span>
        </Link>

        <Link
          to="/products"
          className="text-sm font-medium text-zinc-300 transition hover:text-[#ff5145]"
        >
          Continue Shopping
        </Link>
      </header>

      {/* Main Cart */}
      <main className="mx-auto max-w-[1250px] px-[5%] py-10">
        {/* Cart Heading */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#242429] pb-5">
          <div>
            <p className="text-[11px] font-bold tracking-[2.5px] text-[#ff5145]">
              YOUR SELECTION
            </p>

            <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold text-white">
              Shopping Cart
            </h1>
          </div>

          <span className="rounded-full border border-[#2f2f37] bg-[#16161a] px-4 py-1.5 text-xs font-bold tracking-wider text-zinc-300">
            {cartItems.reduce((total, item) => total + item.quantity, 0)} ITEMS
          </span>
        </div>

        {/* Empty Cart */}
        {cartItems.length === 0 ? (
          <div className="mx-auto my-12 max-w-md rounded-2xl border border-[#29292f] bg-[#151519] p-10 text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#ff5145]/12 text-[#ff5145]">
              <ShoppingBag size={42} />
            </div>

            <h2 className="text-2xl font-bold text-white">
              Your cart is empty
            </h2>

            <p className="mt-2.5 text-sm text-zinc-400">
              Looks like you haven't added any guitars to your cart yet.
            </p>

            <Link
              to="/products"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#ff5145] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#e94338]"
            >
              Explore Guitars
              <ArrowRight size={18} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
            {/* Cart Products */}
            <div className="space-y-4">
              {cartItems.map((item) => {
                const itemKey = item._id || item.id;

                return (
                  <div
                    key={itemKey}
                    className="flex flex-col sm:flex-row sm:items-center gap-5 rounded-2xl border border-[#29292f] bg-[#151519] p-5"
                  >
                    {/* Product Image */}
                    <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-xl bg-[#1e1e24] p-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>

                    {/* Product Details */}
                    <div className="flex-1 min-w-0">
                      <span className="text-[11px] font-bold tracking-wider text-[#ff5145] uppercase">
                        {item.brand}
                      </span>

                      <h3 className="mt-1 text-lg font-bold text-white truncate">
                        {item.name}
                      </h3>

                      <p className="text-xs text-zinc-400">{item.category}</p>

                      {/* Quantity */}
                      <div className="mt-4 inline-flex items-center gap-3 rounded-lg border border-[#32323a] bg-[#0f0f12] px-2.5 py-1.5">
                        <button
                          type="button"
                          onClick={() => decreaseQuantity(itemKey)}
                          aria-label="Decrease quantity"
                          className="flex h-7 w-7 items-center justify-center rounded bg-[#232329] text-white hover:bg-[#ff5145] cursor-pointer"
                        >
                          <Minus size={15} />
                        </button>

                        <span className="min-w-[20px] text-center text-sm font-bold">
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() => increaseQuantity(itemKey)}
                          disabled={
                            typeof item.stock === "number" &&
                            item.quantity >= item.stock
                          }
                          aria-label="Increase quantity"
                          className="flex h-7 w-7 items-center justify-center rounded bg-[#232329] text-white hover:bg-[#ff5145] disabled:opacity-40 cursor-pointer"
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Price and Remove */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-4">
                      <strong className="text-lg font-bold text-white">
                        {formatPrice(item.price * item.quantity)}
                      </strong>

                      <button
                        type="button"
                        onClick={() => removeFromCart(itemKey)}
                        aria-label="Remove product"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-400 transition hover:bg-red-600 hover:text-white cursor-pointer"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Continue Shopping */}
              <Link
                to="/products"
                className="inline-flex items-center gap-2 pt-2 text-sm font-medium text-zinc-400 hover:text-[#ff5145]"
              >
                <ArrowLeft size={17} />
                Continue Shopping
              </Link>
            </div>

            {/* Order Summary */}
            <aside className="h-fit rounded-2xl border border-[#29292f] bg-[#151519] p-6">
              <h2 className="mb-5 text-xl font-bold text-white">
                Order Summary
              </h2>

              <div className="mb-3 flex items-center justify-between text-sm text-zinc-300">
                <span>Subtotal</span>
                <span>{formatPrice(cartTotal)}</span>
              </div>

              <div className="mb-4 flex items-center justify-between text-sm text-zinc-300">
                <span>Shipping</span>
                <span className="font-semibold text-emerald-400">
                  {shipping === 0 ? "FREE" : formatPrice(shipping)}
                </span>
              </div>

              <div className="my-4 h-px bg-[#2b2b33]" />

              <div className="mb-6 flex items-center justify-between text-lg text-white">
                <span className="font-semibold">Total</span>
                <strong className="text-xl font-extrabold text-[#ff5145]">
                  {formatPrice(orderTotal)}
                </strong>
              </div>

              {/* Checkout */}
              <button
                type="button"
                onClick={() => navigate("/checkout")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#ff5145] py-3.5 text-sm font-bold text-white transition hover:bg-[#e94338] cursor-pointer"
              >
                Proceed to Checkout
                <ArrowRight size={18} />
              </button>

              <p className="mt-4 text-center text-xs text-zinc-500">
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
