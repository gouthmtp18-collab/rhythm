
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ShoppingBag,
  MapPin,
  Package,
  CreditCard,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Truck,
  ShieldCheck,
} from "lucide-react";

import { useCart } from "../context/cartContext";

function Checkout() {
  const navigate = useNavigate();
  const { cartItems = [], clearCart } = useCart();

  const [step, setStep] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [message, setMessage] = useState("");
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  const [address, setAddress] = useState({
    fullName: "",
    phone: "",
    pincode: "",
    address: "",
    city: "",
    state: "",
  });

  // PRICE CALCULATION

  const subtotal = cartItems.reduce(
    (total, item) =>
      total +
      Number(item.price || 0) *
        Number(item.quantity || 1),
    0
  );

  const shipping = subtotal >= 5000 ? 0 : 99;
  const total = subtotal + shipping;

  // ADDRESS CHANGE

  const handleAddressChange = (event) => {
    const { name, value } = event.target;

    setAddress((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // CONTINUE TO NEXT STEP

  const handleContinue = (event) => {
    event.preventDefault();
    setMessage("");

    if (step < 3) {
      setStep((previous) => previous + 1);
    }
  };

  // PLACE ORDER

  const handlePlaceOrder = async (event) => {
    event.preventDefault();
    setMessage("");

    if (isPlacingOrder) return;

    if (!cartItems || cartItems.length === 0) {
      setMessage("Your cart is empty.");
      return;
    }

    // Razorpay is not integrated in this checkout flow yet.
    if (paymentMethod === "upi") {
      setMessage(
        "Online payment is not available yet. Please select Cash on Delivery."
      );
      return;
    }

    try {
      setIsPlacingOrder(true);

      // Get authentication token
      const token = localStorage.getItem("rhythm-token");

      if (!token) {
        setMessage("Please login before placing your order.");
        navigate("/login");
        return;
      }

      // Prepare cart products for backend
      const orderItems = cartItems.map((item) => ({
        productId:
          item._id ||
          item.id ||
          item.product?._id ||
          item.product,

        quantity: Number(item.quantity || 1),
      }));

      // Validate product IDs
      const invalidProduct = orderItems.some(
        (item) => !item.productId
      );

      if (invalidProduct) {
        setMessage(
          "Product information is missing. Please refresh your cart."
        );
        return;
      }

      // Prepare delivery address
      const shippingAddress = {
        name: address.fullName,
        phone: address.phone,
        address: address.address,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
      };

      // Send order request to backend
      const response = await fetch(
        "http://localhost:5000/api/orders",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            items: orderItems,
            shippingAddress,
            paymentMethod: "COD",
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      // Check backend response
      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Failed to place your order."
        );
      }

      // Get created order from backend
      const createdOrder =
        data.order ||
        data.data?.order ||
        data.data;

      if (!createdOrder) {
        throw new Error(
          "Order response is missing. Please check your backend response."
        );
      }

      // Clear cart after successful order placement
      clearCart();

      // Navigate to Order Success page
      navigate("/order-success", {
        replace: true,
        state: {
          order: createdOrder,
          paymentMethod: "COD",
        },
      });

    } catch (error) {
      console.error("Place order error:", error);

      setMessage(
        error.message ||
          "Unable to place your order. Please try again."
      );
    } finally {
      setIsPlacingOrder(false);
    }
  };

  // CHECKOUT STEPS

  const steps = [
    {
      number: 1,
      title: "Delivery Address",
      icon: MapPin,
    },
    {
      number: 2,
      title: "Order Summary",
      icon: Package,
    },
    {
      number: 3,
      title: "Payment",
      icon: CreditCard,
    },
  ];

  // EMPTY CART

  if (!cartItems || cartItems.length === 0) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center bg-[#0d0d0f] px-5 py-12 text-white">
        <div className="w-full max-w-md rounded-2xl border border-[#29292f] bg-[#151519] p-10 text-center">
          <ShoppingBag size={48} className="mx-auto mb-4 text-[#ff5145]" />

          <h2 className="text-2xl font-bold">Your cart is empty</h2>

          <p className="mt-2 text-sm text-zinc-400">
            Add products to your cart before checking out.
          </p>

          <button
            type="button"
            onClick={() => navigate("/products")}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#ff5145] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#e94338] cursor-pointer"
          >
            Continue Shopping
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    );
  }

  // CHECKOUT PAGE

  return (
    <div className="min-h-screen bg-[#0d0d0f] text-white">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-[#242429] bg-[#111114] px-[6%] py-5">
        <button
          type="button"
          onClick={() => navigate("/products")}
          className="flex items-center gap-2.5 text-lg font-extrabold tracking-widest text-white cursor-pointer"
        >
          <ShoppingBag size={23} className="text-[#ff5145]" />
          RHYTHM
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
          <ShieldCheck size={17} />
          Secure Checkout
        </div>
      </header>

      <main className="mx-auto max-w-[1250px] px-[5%] py-10">
        {/* Page heading */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#242429] pb-5">
          <div>
            <p className="text-[11px] font-bold tracking-[2.5px] text-[#ff5145]">
              YOUR PURCHASE
            </p>
            <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold text-white">
              Checkout
            </h1>
          </div>

          <span className="rounded-full border border-[#2f2f37] bg-[#16161a] px-4 py-1.5 text-xs font-bold text-zinc-300">
            {cartItems.length} ITEM{cartItems.length !== 1 ? "S" : ""}
          </span>
        </div>

        {/* Checkout steps */}
        <div className="mb-8 flex flex-wrap items-center gap-3">
          {steps.map((item, index) => {
            const StepIcon = item.icon;
            const isActive = step === item.number;
            const isCompleted = step > item.number;

            return (
              <React.Fragment key={item.number}>
                <button
                  type="button"
                  onClick={() => {
                    if (item.number < step) {
                      setStep(item.number);
                    }
                  }}
                  className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
                    isActive
                      ? "border-[#ff5145] bg-[#ff5145]/12 text-white"
                      : isCompleted
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400 cursor-pointer"
                      : "border-[#2a2a32] bg-[#151519] text-zinc-500"
                  }`}
                >
                  <span>
                    {isCompleted ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <StepIcon size={18} />
                    )}
                  </span>

                  <span>{item.title}</span>
                </button>

                {index < steps.length - 1 && (
                  <div
                    className={`hidden sm:block h-0.5 w-8 ${
                      isCompleted ? "bg-emerald-500/50" : "bg-[#2c2c34]"
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
          {/* Main content */}
          <div>
            {/* STEP 1: ADDRESS */}
            {step === 1 && (
              <form
                onSubmit={handleContinue}
                className="rounded-2xl border border-[#29292f] bg-[#151519] p-6 sm:p-8"
              >
                <div className="mb-6 flex items-center gap-4 border-b border-[#29292f] pb-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff5145] text-sm font-bold text-white">
                    1
                  </span>

                  <div>
                    <h2 className="text-xl font-bold text-white">
                      Delivery Address
                    </h2>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Enter the address where you want your instruments
                      delivered.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 mb-6">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                      Full Name
                    </label>

                    <input
                      name="fullName"
                      type="text"
                      placeholder="Enter your full name"
                      value={address.fullName}
                      onChange={handleAddressChange}
                      required
                      className="w-full rounded-lg border border-[#34343c] bg-[#0e0e11] px-3.5 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                      Mobile Number
                    </label>

                    <input
                      name="phone"
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]{10}"
                      maxLength="10"
                      placeholder="10-digit mobile number"
                      value={address.phone}
                      onChange={handleAddressChange}
                      required
                      className="w-full rounded-lg border border-[#34343c] bg-[#0e0e11] px-3.5 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                      Address
                    </label>

                    <textarea
                      name="address"
                      placeholder="House number, street, landmark"
                      rows="3"
                      value={address.address}
                      onChange={handleAddressChange}
                      required
                      className="w-full rounded-lg border border-[#34343c] bg-[#0e0e11] px-3.5 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                      City
                    </label>

                    <input
                      name="city"
                      type="text"
                      placeholder="Enter city"
                      value={address.city}
                      onChange={handleAddressChange}
                      required
                      className="w-full rounded-lg border border-[#34343c] bg-[#0e0e11] px-3.5 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                      State
                    </label>

                    <input
                      name="state"
                      type="text"
                      placeholder="Enter state"
                      value={address.state}
                      onChange={handleAddressChange}
                      required
                      className="w-full rounded-lg border border-[#34343c] bg-[#0e0e11] px-3.5 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                      PIN Code
                    </label>

                    <input
                      name="pincode"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength="6"
                      placeholder="6-digit PIN code"
                      value={address.pincode}
                      onChange={handleAddressChange}
                      required
                      className="w-full rounded-lg border border-[#34343c] bg-[#0e0e11] px-3.5 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff5145] px-7 py-3.5 text-sm font-bold text-white transition hover:bg-[#e94338] cursor-pointer"
                >
                  Continue
                  <ArrowRight size={18} />
                </button>
              </form>
            )}

            {/* STEP 2: ORDER SUMMARY */}
            {step === 2 && (
              <div className="rounded-2xl border border-[#29292f] bg-[#151519] p-6 sm:p-8">
                <div className="mb-6 flex items-center gap-4 border-b border-[#29292f] pb-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff5145] text-sm font-bold text-white">
                    2
                  </span>

                  <div>
                    <h2 className="text-xl font-bold text-white">
                      Order Summary
                    </h2>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Check your products before continuing.
                    </p>
                  </div>
                </div>

                {/* Delivery address preview */}
                <div className="mb-6 rounded-xl border border-[#2c2c34] bg-[#0e0e11] p-4">
                  <div className="flex items-center gap-2 text-sm text-white">
                    <MapPin size={18} className="text-[#ff5145]" />
                    <strong>Deliver to:</strong>
                    <span>{address.fullName}</span>
                  </div>

                  <p className="mt-2 text-xs text-zinc-400">
                    {address.address}, {address.city}, {address.state} -{" "}
                    {address.pincode}
                  </p>

                  <div className="mt-2 flex items-center justify-between text-xs text-zinc-400">
                    <span>Phone: {address.phone}</span>

                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="font-semibold text-[#ff5145] hover:underline cursor-pointer"
                    >
                      Change
                    </button>
                  </div>
                </div>

                {/* Product list */}
                <div className="space-y-3 mb-6">
                  {cartItems.map((item) => (
                    <div
                      key={item._id || item.id}
                      className="flex items-center gap-4 rounded-xl border border-[#2c2c34] bg-[#0e0e11] p-3.5"
                    >
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#1a1a20] p-1.5">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-bold text-white truncate">
                          {item.name}
                        </h3>
                        <p className="text-xs text-zinc-400">
                          {item.brand || "RHYTHM"}
                        </p>
                        <span className="text-xs text-zinc-500">
                          Quantity: {item.quantity || 1}
                        </span>
                      </div>

                      <strong className="text-sm font-bold text-white">
                        ₹
                        {(
                          Number(item.price || 0) * Number(item.quantity || 1)
                        ).toLocaleString("en-IN")}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="mb-6 flex items-center justify-between rounded-xl border border-[#2c2c34] bg-[#0e0e11] px-4 py-3 text-sm">
                  <div className="flex items-center gap-2 text-zinc-300">
                    <Truck size={18} className="text-[#ff5145]" />
                    <span>Delivery</span>
                  </div>

                  <strong className="text-emerald-400">
                    {shipping === 0
                      ? "FREE"
                      : `₹${shipping.toLocaleString("en-IN")}`}
                  </strong>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#34343c] bg-[#1e1e24] px-5 py-3 text-sm font-semibold text-white hover:border-[#ff5145] cursor-pointer"
                  >
                    <ArrowLeft size={17} />
                    Back
                  </button>

                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#ff5145] px-7 py-3 text-sm font-bold text-white hover:bg-[#e94338] cursor-pointer"
                  >
                    Continue
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: PAYMENT */}
            {step === 3 && (
              <form
                onSubmit={handlePlaceOrder}
                className="rounded-2xl border border-[#29292f] bg-[#151519] p-6 sm:p-8"
              >
                <div className="mb-6 flex items-center gap-4 border-b border-[#29292f] pb-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff5145] text-sm font-bold text-white">
                    3
                  </span>

                  <div>
                    <h2 className="text-xl font-bold text-white">
                      Payment Options
                    </h2>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Select your preferred payment method.
                    </p>
                  </div>
                </div>

                <div className="space-y-3 mb-6">
                  <label
                    className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition ${
                      paymentMethod === "cod"
                        ? "border-[#ff5145] bg-[#ff5145]/10"
                        : "border-[#2e2e36] bg-[#0e0e11] hover:border-zinc-500"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value="cod"
                      checked={paymentMethod === "cod"}
                      onChange={(event) =>
                        setPaymentMethod(event.target.value)
                      }
                      className="accent-[#ff5145]"
                    />

                    <Truck size={22} className="text-[#ff5145] shrink-0" />

                    <div>
                      <strong className="block text-sm text-white">
                        Cash on Delivery
                      </strong>
                      <p className="text-xs text-zinc-400">
                        Pay when your order arrives.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition ${
                      paymentMethod === "upi"
                        ? "border-[#ff5145] bg-[#ff5145]/10"
                        : "border-[#2e2e36] bg-[#0e0e11] hover:border-zinc-500"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value="upi"
                      checked={paymentMethod === "upi"}
                      onChange={(event) =>
                        setPaymentMethod(event.target.value)
                      }
                      className="accent-[#ff5145]"
                    />

                    <CreditCard size={22} className="text-[#ff5145] shrink-0" />

                    <div>
                      <strong className="block text-sm text-white">
                        UPI / Online Payment
                      </strong>
                      <p className="text-xs text-zinc-400">
                        Razorpay integration required.
                      </p>
                    </div>
                  </label>
                </div>

                {message && (
                  <div className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-[#ff8880]">
                    {message}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    disabled={isPlacingOrder}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#34343c] bg-[#1e1e24] px-5 py-3 text-sm font-semibold text-white hover:border-[#ff5145] disabled:opacity-50 cursor-pointer"
                  >
                    <ArrowLeft size={17} />
                    Back
                  </button>

                  <button
                    type="submit"
                    disabled={isPlacingOrder}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#ff5145] px-7 py-3 text-sm font-bold text-white hover:bg-[#e94338] disabled:opacity-60 cursor-pointer"
                  >
                    {isPlacingOrder ? "Placing Order..." : "Place Order"}
                    {!isPlacingOrder && <ArrowRight size={18} />}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Price details */}
          <aside className="h-fit rounded-2xl border border-[#29292f] bg-[#151519] p-6">
            <h2 className="mb-5 text-xl font-bold text-white">Price Details</h2>

            <div className="mb-3 flex items-center justify-between text-sm text-zinc-300">
              <span>
                Price ({cartItems.length} item
                {cartItems.length !== 1 ? "s" : ""})
              </span>

              <strong>₹{subtotal.toLocaleString("en-IN")}</strong>
            </div>

            <div className="mb-4 flex items-center justify-between text-sm text-zinc-300">
              <span>Delivery Charges</span>

              <strong className="text-emerald-400">
                {shipping === 0
                  ? "FREE"
                  : `₹${shipping.toLocaleString("en-IN")}`}
              </strong>
            </div>

            <div className="my-4 h-px bg-[#2b2b33]" />

            <div className="mb-4 flex items-center justify-between text-lg text-white">
              <span className="font-semibold">Total Amount</span>

              <strong className="text-xl font-extrabold text-[#ff5145]">
                ₹{total.toLocaleString("en-IN")}
              </strong>
            </div>

            <p className="text-xs text-emerald-400">
              {shipping === 0
                ? "Your total includes free delivery."
                : "Shipping charges have been included."}
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default Checkout;
