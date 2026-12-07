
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
import { parseJsonResponse } from "../context/apiHelper";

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

      const data = await parseJsonResponse(response);

      if (response.status === 401) {
        localStorage.removeItem("rhythm-token");
        localStorage.removeItem("rhythm-user");
        navigate("/login", { replace: true });
        return;
      }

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
      <div className="min-h-screen bg-[#090909] text-[#ffffff] font-[Arial,Helvetica,sans-serif]">
        <div className="min-h-[75vh] flex flex-col items-center justify-center p-[30px] text-center">
          <ShoppingBag size={48} className="text-[#ff5145]" />

          <h2 className="mt-[20px] mx-0 mb-[10px] text-[30px]">Your cart is empty</h2>

          <p className="text-[#888890] text-[14px]">
            Add products to your cart before checking out.
          </p>

          <button
            type="button"
            onClick={() => navigate("/products")}
            className="min-h-[48px] flex items-center justify-center gap-[10px] py-0 px-[25px] max-[600px]:px-[16px] bg-[#ff5145] border-0 rounded-[5px] text-[#ffffff] text-[13px] font-bold cursor-pointer transition-[background] duration-200 hover:bg-[#e83d32]"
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
    <div className="min-h-screen bg-[#090909] text-[#ffffff] font-[Arial,Helvetica,sans-serif]">

      {/* Header */}
      <header className="h-[70px] py-0 px-[5%] max-[600px]:px-[20px] flex items-center justify-between bg-[#0d0d0f] border-b border-[#252525]">
        <button
          type="button"
          className="flex items-center gap-[12px] bg-transparent border-0 text-[#ff5145] text-[25px] max-[600px]:text-[20px] font-extrabold tracking-[2px] cursor-pointer"
          onClick={() => navigate("/products")}
        >
          <ShoppingBag size={23} />
          RHYTHM
        </button>

        <div className="flex items-center gap-[8px] text-[#a4a4ad] text-[13px]">
          <ShieldCheck size={17} />
          Secure Checkout
        </div>
      </header>

      <main className="max-w-[1180px] mx-auto pt-[45px] px-[25px] pb-[80px] max-[600px]:pt-[30px] max-[600px]:px-[15px] max-[600px]:pb-[60px]">

        {/* Page heading */}
        <div className="flex justify-between items-end mb-[35px]">
          <div>
            <p className="m-0 mb-[12px] text-[#ff5145] text-[11px] font-bold tracking-[3px]">YOUR PURCHASE</p>
            <h1 className="m-0 text-[42px] max-[600px]:text-[34px] font-extrabold tracking-[-1.5px]">Checkout</h1>
          </div>

          <span className="text-[#a5a5ad] text-[12px]">
            {cartItems.length} ITEM
            {cartItems.length !== 1 ? "S" : ""}
          </span>
        </div>

        {/* Checkout steps */}
        <div className="flex items-center mb-[30px] py-[20px] px-[25px] max-[600px]:py-[15px] max-[600px]:px-[10px] bg-[#141414] border border-[#292929] rounded-[8px]">
          {steps.map((item, index) => {
            const StepIcon = item.icon;
            const isActive = step === item.number;
            const isCompleted = step > item.number;

            return (
              <React.Fragment key={item.number}>
                <button
                  type="button"
                  className={`flex max-[600px]:flex-col items-center gap-[10px] max-[600px]:gap-[7px] shrink-0 bg-transparent border-0 text-[13px] max-[600px]:text-[10px] max-[600px]:text-center font-semibold ${
                    isActive
                      ? "text-[#ff5145] cursor-default"
                      : isCompleted
                      ? "text-[#ffffff] cursor-pointer"
                      : "text-[#777780] cursor-default"
                  }`}
                  onClick={() => {
                    if (item.number < step) {
                      setStep(item.number);
                    }
                  }}
                >
                  <span
                    className={`w-[32px] h-[32px] flex items-center justify-center border rounded-full ${
                      isActive
                        ? "bg-[#ff5145] border-[#ff5145] text-[#ffffff]"
                        : isCompleted
                        ? "bg-[#1c3428] border-[#2e6545] text-[#43d98b]"
                        : "bg-[#222225] border-[#37373b] text-[#888890]"
                    }`}
                  >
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
                    className={`h-[1px] flex-1 min-w-[20px] max-[600px]:min-w-[10px] my-0 mx-[20px] max-[600px]:mx-[8px] ${
                      isCompleted ? "bg-[#ff5145]" : "bg-[#353535]"
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_340px] max-[900px]:grid-cols-[minmax(0,1fr)] items-start gap-[25px]">

          {/* Main content */}
          <div className="min-w-0">

            {/* STEP 1: ADDRESS */}
            {step === 1 && (
              <form
                className="p-[28px] max-[600px]:p-[20px] bg-[#141414] border border-[#292929] rounded-[8px]"
                onSubmit={handleContinue}
              >
                <div className="flex items-center gap-[15px] mb-[28px]">
                  <span className="w-[35px] h-[35px] flex items-center justify-center shrink-0 bg-[#ff5145] rounded-[4px] text-[#ffffff] text-[14px] font-bold">
                    1
                  </span>

                  <div>
                    <h2 className="m-0 text-[21px] font-bold">Delivery Address</h2>
                    <p className="mt-[7px] mx-0 mb-0 text-[#85858d] text-[13px]">
                      Enter the address where you want your
                      instruments delivered.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] max-[600px]:grid-cols-[minmax(0,1fr)] gap-[20px]">

                  <div className="flex flex-col gap-[9px] min-w-0">
                    <label className="text-[#d7d7dc] text-[13px] font-semibold">Full Name</label>

                    <input
                      name="fullName"
                      type="text"
                      placeholder="Enter your full name"
                      value={address.fullName}
                      onChange={handleAddressChange}
                      required
                      className="w-full box-border p-[14px] bg-[#0c0c0e] border border-[#303034] rounded-[5px] text-[#ffffff] font-inherit text-[14px] outline-none transition-[border-color] duration-200 placeholder:text-[#686870] focus:border-[#ff5145]"
                    />
                  </div>

                  <div className="flex flex-col gap-[9px] min-w-0">
                    <label className="text-[#d7d7dc] text-[13px] font-semibold">Mobile Number</label>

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
                      className="w-full box-border p-[14px] bg-[#0c0c0e] border border-[#303034] rounded-[5px] text-[#ffffff] font-inherit text-[14px] outline-none transition-[border-color] duration-200 placeholder:text-[#686870] focus:border-[#ff5145]"
                    />
                  </div>

                  <div className="flex flex-col gap-[9px] min-w-0 col-span-full max-[600px]:col-auto">
                    <label className="text-[#d7d7dc] text-[13px] font-semibold">Address</label>

                    <textarea
                      name="address"
                      placeholder="House number, street, landmark"
                      rows="3"
                      value={address.address}
                      onChange={handleAddressChange}
                      required
                      className="w-full box-border p-[14px] bg-[#0c0c0e] border border-[#303034] rounded-[5px] text-[#ffffff] font-inherit text-[14px] outline-none transition-[border-color] duration-200 placeholder:text-[#686870] focus:border-[#ff5145] resize-y"
                    />
                  </div>

                  <div className="flex flex-col gap-[9px] min-w-0">
                    <label className="text-[#d7d7dc] text-[13px] font-semibold">City</label>

                    <input
                      name="city"
                      type="text"
                      placeholder="Enter city"
                      value={address.city}
                      onChange={handleAddressChange}
                      required
                      className="w-full box-border p-[14px] bg-[#0c0c0e] border border-[#303034] rounded-[5px] text-[#ffffff] font-inherit text-[14px] outline-none transition-[border-color] duration-200 placeholder:text-[#686870] focus:border-[#ff5145]"
                    />
                  </div>

                  <div className="flex flex-col gap-[9px] min-w-0">
                    <label className="text-[#d7d7dc] text-[13px] font-semibold">State</label>

                    <input
                      name="state"
                      type="text"
                      placeholder="Enter state"
                      value={address.state}
                      onChange={handleAddressChange}
                      required
                      className="w-full box-border p-[14px] bg-[#0c0c0e] border border-[#303034] rounded-[5px] text-[#ffffff] font-inherit text-[14px] outline-none transition-[border-color] duration-200 placeholder:text-[#686870] focus:border-[#ff5145]"
                    />
                  </div>

                  <div className="flex flex-col gap-[9px] min-w-0">
                    <label className="text-[#d7d7dc] text-[13px] font-semibold">PIN Code</label>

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
                      className="w-full box-border p-[14px] bg-[#0c0c0e] border border-[#303034] rounded-[5px] text-[#ffffff] font-inherit text-[14px] outline-none transition-[border-color] duration-200 placeholder:text-[#686870] focus:border-[#ff5145]"
                    />
                  </div>

                </div>

                <button
                  type="submit"
                  className="min-h-[48px] flex items-center justify-center gap-[10px] py-0 px-[25px] max-[600px]:px-[16px] bg-[#ff5145] border-0 rounded-[5px] text-[#ffffff] text-[13px] font-bold cursor-pointer transition-[background] duration-200 hover:bg-[#e83d32]"
                >
                  Continue
                  <ArrowRight size={18} />
                </button>
              </form>
            )}

            {/* STEP 2: ORDER SUMMARY */}
            {step === 2 && (
              <div className="p-[28px] max-[600px]:p-[20px] bg-[#141414] border border-[#292929] rounded-[8px]">

                <div className="flex items-center gap-[15px] mb-[28px]">
                  <span className="w-[35px] h-[35px] flex items-center justify-center shrink-0 bg-[#ff5145] rounded-[4px] text-[#ffffff] text-[14px] font-bold">
                    2
                  </span>

                  <div>
                    <h2 className="m-0 text-[21px] font-bold">Order Summary</h2>
                    <p className="mt-[7px] mx-0 mb-0 text-[#85858d] text-[13px]">
                      Check your products before continuing.
                    </p>
                  </div>
                </div>

                {/* Delivery address preview */}
                <div className="relative mb-[25px] p-[20px] bg-[#0c0c0e] border border-[#303034] rounded-[6px]">
                  <div className="flex items-center flex-wrap gap-[10px]">
                    <MapPin size={18} className="text-[#ff5145]" />

                    <strong className="text-[13px]">Deliver to:</strong>
                    <span className="text-[#b8b8c0] text-[13px]">{address.fullName}</span>
                  </div>

                  <p className="mt-[12px] mx-0 mb-[8px] text-[#a5a5ad] text-[13px] leading-[1.6]">
                    {address.address}, {address.city},{" "}
                    {address.state} - {address.pincode}
                  </p>

                  <span className="text-[#b8b8c0] text-[13px]">Phone: {address.phone}</span>

                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="absolute top-[18px] right-[18px] bg-transparent border-0 text-[#ff5145] text-[12px] font-bold cursor-pointer"
                  >
                    Change
                  </button>
                </div>

                {/* Product list */}
                <div className="flex flex-col gap-[20px]">
                  {cartItems.map((item) => (
                    <div
                      className="flex items-start gap-[20px] pb-[20px] border-b border-[#292929]"
                      key={item._id || item.id}
                    >
                      <div className="w-[100px] h-[100px] max-[600px]:w-[75px] max-[600px]:h-[75px] shrink-0 p-[8px] bg-[#ffffff] rounded-[5px]">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex flex-col gap-[7px]">
                        <h3 className="m-0 text-[#ffffff] text-[15px] leading-[1.5]">{item.name}</h3>

                        <p className="m-0 text-[#ff5145] text-[11px] font-bold uppercase">
                          {item.brand || "RHYTHM"}
                        </p>

                        <span className="text-[#a5a5ad] text-[12px]">
                          Quantity: {item.quantity || 1}
                        </span>

                        <strong className="mt-[4px] text-[#ffffff] text-[16px]">
                          ₹
                          {(
                            Number(item.price || 0) *
                            Number(item.quantity || 1)
                          ).toLocaleString("en-IN")}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-[10px] py-[20px] px-0 border-b border-[#292929]">
                  <Truck size={18} className="text-[#ff5145]" />
                  <span className="text-[#a5a5ad] text-[13px]">Delivery</span>

                  <strong className="ml-auto text-[#43d98b] text-[13px]">
                    {shipping === 0
                      ? "FREE"
                      : `₹${shipping.toLocaleString("en-IN")}`}
                  </strong>
                </div>

                <div className="flex justify-between items-center max-[600px]:items-stretch gap-[15px] mt-[30px]">
                  <button
                    type="button"
                    className="flex items-center gap-[8px] bg-transparent border-0 text-[#a5a5ad] text-[13px] cursor-pointer hover:text-[#ff5145]"
                    onClick={() => setStep(1)}
                  >
                    <ArrowLeft size={17} />
                    Back
                  </button>

                  <button
                    type="button"
                    className="min-h-[48px] flex items-center justify-center gap-[10px] py-0 px-[25px] max-[600px]:px-[16px] bg-[#ff5145] border-0 rounded-[5px] text-[#ffffff] text-[13px] font-bold cursor-pointer transition-[background] duration-200 hover:bg-[#e83d32]"
                    onClick={() => setStep(3)}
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
                className="p-[28px] max-[600px]:p-[20px] bg-[#141414] border border-[#292929] rounded-[8px]"
                onSubmit={handlePlaceOrder}
              >

                <div className="flex items-center gap-[15px] mb-[28px]">
                  <span className="w-[35px] h-[35px] flex items-center justify-center shrink-0 bg-[#ff5145] rounded-[4px] text-[#ffffff] text-[14px] font-bold">
                    3
                  </span>

                  <div>
                    <h2 className="m-0 text-[21px] font-bold">Payment Options</h2>
                    <p className="mt-[7px] mx-0 mb-0 text-[#85858d] text-[13px]">
                      Select your preferred payment method.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-[15px]">

                  <label
                    className={`flex items-center gap-[15px] p-[20px] border rounded-[6px] cursor-pointer transition-[border-color] duration-200 ${
                      paymentMethod === "cod"
                        ? "border-[#ff5145] bg-[#211312]"
                        : "bg-[#0c0c0e] border-[#303034]"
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

                    <Truck size={22} className="text-[#ff5145]" />

                    <div className="flex flex-col gap-[7px]">
                      <strong className="text-[14px]">Cash on Delivery</strong>
                      <p className="m-0 text-[#85858d] text-[12px]">Pay when your order arrives.</p>
                    </div>
                  </label>

                  <label
                    className={`flex items-center gap-[15px] p-[20px] border rounded-[6px] cursor-pointer transition-[border-color] duration-200 ${
                      paymentMethod === "upi"
                        ? "border-[#ff5145] bg-[#211312]"
                        : "bg-[#0c0c0e] border-[#303034]"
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

                    <CreditCard size={22} className="text-[#ff5145]" />

                    <div className="flex flex-col gap-[7px]">
                      <strong className="text-[14px]">UPI / Online Payment</strong>
                      <p className="m-0 text-[#85858d] text-[12px]">
                        Razorpay integration required.
                      </p>
                    </div>
                  </label>

                </div>

                {message && (
                  <div className="mt-[20px] p-[14px] bg-[#211312] border border-[#4b2523] rounded-[6px] text-[#ffb2ac] text-[13px] leading-[1.6]">
                    {message}
                  </div>
                )}

                <div className="flex justify-between items-center max-[600px]:items-stretch gap-[15px] mt-[30px]">

                  <button
                    type="button"
                    className="flex items-center gap-[8px] bg-transparent border-0 text-[#a5a5ad] text-[13px] cursor-pointer hover:text-[#ff5145]"
                    onClick={() => setStep(2)}
                    disabled={isPlacingOrder}
                  >
                    <ArrowLeft size={17} />
                    Back
                  </button>

                  <button
                    type="submit"
                    className="min-h-[48px] flex items-center justify-center gap-[10px] py-0 px-[25px] max-[600px]:px-[16px] bg-[#ff5145] border-0 rounded-[5px] text-[#ffffff] text-[13px] font-bold cursor-pointer transition-[background] duration-200 hover:bg-[#e83d32]"
                    disabled={isPlacingOrder}
                  >
                    {isPlacingOrder
                      ? "Placing Order..."
                      : "Place Order"}

                    {!isPlacingOrder && (
                      <ArrowRight size={18} />
                    )}
                  </button>

                </div>
              </form>
            )}

          </div>

          {/* Price details */}
          <aside className="sticky max-[900px]:static top-[25px] p-[25px] bg-[#141414] border border-[#292929] rounded-[8px]">

            <h2 className="mt-0 mx-0 mb-[25px] text-[#ffffff] text-[20px]">Price Details</h2>

            <div className="flex justify-between items-center gap-[15px] mb-[20px]">
              <span className="text-[#a5a5ad] text-[13px]">
                Price ({cartItems.length} item
                {cartItems.length !== 1 ? "s" : ""})
              </span>

              <strong className="text-[#ffffff] text-[13px]">
                ₹{subtotal.toLocaleString("en-IN")}
              </strong>
            </div>

            <div className="flex justify-between items-center gap-[15px] mb-[20px]">
              <span className="text-[#a5a5ad] text-[13px]">Delivery Charges</span>

              <strong className="text-[#43d98b] text-[13px]">
                {shipping === 0
                  ? "FREE"
                  : `₹${shipping.toLocaleString("en-IN")}`}
              </strong>
            </div>

            <div className="flex justify-between items-center gap-[15px] mt-[25px] pt-[22px] border-t border-dashed border-[#414141]">
              <span className="text-[#ffffff] text-[15px] font-bold">Total Amount</span>

              <strong className="text-[#ff5145] text-[23px] font-extrabold">
                ₹{total.toLocaleString("en-IN")}
              </strong>
            </div>

            <p className="mt-[20px] mx-0 mb-0 pt-[18px] border-t border-[#292929] text-[#43d98b] text-[12px] leading-[1.5]">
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
