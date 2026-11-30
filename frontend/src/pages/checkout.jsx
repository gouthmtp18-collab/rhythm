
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

import "../style/pagescss/checkout.css";

function Checkout() {
  const navigate = useNavigate();
  const { cartItems } = useCart();

  const [step, setStep] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [message, setMessage] = useState("");

  const [address, setAddress] = useState({
    fullName: "",
    phone: "",
    pincode: "",
    address: "",
    city: "",
    state: "",
  });

  const subtotal = cartItems.reduce(
    (total, item) =>
      total +
      Number(item.price || 0) *
        Number(item.quantity || 1),
    0
  );

  const shipping = 0;
  const total = subtotal + shipping;

  const handleAddressChange = (event) => {
    const { name, value } = event.target;

    setAddress((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleContinue = (event) => {
    event.preventDefault();

    setMessage("");

    if (step < 3) {
      setStep((previous) => previous + 1);
    }
  };

  const handlePlaceOrder = (event) => {
    event.preventDefault();

    setMessage(
      "Your checkout details are ready. Order placement will be enabled after connecting the backend order API."
    );
  };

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

  if (cartItems.length === 0) {
    return (
      <div className="rhythm-checkout-page">
        <div className="rhythm-checkout-empty">
          <ShoppingBag size={48} />

          <h2>Your cart is empty</h2>

          <p>
            Add products to your cart before checking out.
          </p>

          <button
            type="button"
            onClick={() => navigate("/products")}
            className="rhythm-checkout-button"
          >
            Continue Shopping
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rhythm-checkout-page">
      {/* Header */}
      <header className="rhythm-checkout-header">
        <button
          type="button"
          className="rhythm-checkout-logo"
          onClick={() => navigate("/products")}
        >
          <ShoppingBag size={23} />
          RHYTHM
        </button>

        <div className="rhythm-checkout-header-secure">
          <ShieldCheck size={17} />
          Secure Checkout
        </div>
      </header>

      <main className="rhythm-checkout-container">
        {/* Page heading */}
        <div className="rhythm-checkout-title">
          <div>
            <p>YOUR PURCHASE</p>
            <h1>Checkout</h1>
          </div>

          <span>
            {cartItems.length} ITEM
            {cartItems.length !== 1 ? "S" : ""}
          </span>
        </div>

        {/* Checkout steps */}
        <div className="rhythm-checkout-steps">
          {steps.map((item, index) => {
            const StepIcon = item.icon;

            return (
              <React.Fragment key={item.number}>
                <button
                  type="button"
                  className={`rhythm-checkout-step ${
                    step === item.number ? "active" : ""
                  } ${step > item.number ? "completed" : ""}`}
                  onClick={() => {
                    if (item.number < step) {
                      setStep(item.number);
                    }
                  }}
                >
                  <span className="rhythm-checkout-step-number">
                    {step > item.number ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <StepIcon size={18} />
                    )}
                  </span>

                  <span>{item.title}</span>
                </button>

                {index < steps.length - 1 && (
                  <div
                    className={`rhythm-checkout-step-line ${
                      step > item.number ? "completed" : ""
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        <div className="rhythm-checkout-layout">
          {/* Main content */}
          <div className="rhythm-checkout-main">
            {/* STEP 1: ADDRESS */}
            {step === 1 && (
              <form
                className="rhythm-checkout-card"
                onSubmit={handleContinue}
              >
                <div className="rhythm-checkout-card-heading">
                  <span className="rhythm-checkout-card-number">
                    1
                  </span>

                  <div>
                    <h2>Delivery Address</h2>
                    <p>
                      Enter the address where you want your
                      instruments delivered.
                    </p>
                  </div>
                </div>

                <div className="rhythm-checkout-fields">
                  <div className="rhythm-checkout-field">
                    <label>Full Name</label>

                    <input
                      name="fullName"
                      type="text"
                      placeholder="Enter your full name"
                      value={address.fullName}
                      onChange={handleAddressChange}
                      required
                    />
                  </div>

                  <div className="rhythm-checkout-field">
                    <label>Mobile Number</label>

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
                    />
                  </div>

                  <div className="rhythm-checkout-field full-width">
                    <label>Address</label>

                    <textarea
                      name="address"
                      placeholder="House number, street, landmark"
                      rows="3"
                      value={address.address}
                      onChange={handleAddressChange}
                      required
                    />
                  </div>

                  <div className="rhythm-checkout-field">
                    <label>City</label>

                    <input
                      name="city"
                      type="text"
                      placeholder="Enter city"
                      value={address.city}
                      onChange={handleAddressChange}
                      required
                    />
                  </div>

                  <div className="rhythm-checkout-field">
                    <label>State</label>

                    <input
                      name="state"
                      type="text"
                      placeholder="Enter state"
                      value={address.state}
                      onChange={handleAddressChange}
                      required
                    />
                  </div>

                  <div className="rhythm-checkout-field">
                    <label>PIN Code</label>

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
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="rhythm-checkout-button"
                >
                  Continue
                  <ArrowRight size={18} />
                </button>
              </form>
            )}

            {/* STEP 2: ORDER SUMMARY */}
            {step === 2 && (
              <div className="rhythm-checkout-card">
                <div className="rhythm-checkout-card-heading">
                  <span className="rhythm-checkout-card-number">
                    2
                  </span>

                  <div>
                    <h2>Order Summary</h2>
                    <p>
                      Check your products before continuing.
                    </p>
                  </div>
                </div>

                {/* Delivery address preview */}
                <div className="rhythm-checkout-address-preview">
                  <div>
                    <MapPin size={18} />

                    <strong>Deliver to:</strong>
                    <span>{address.fullName}</span>
                  </div>

                  <p>
                    {address.address}, {address.city},{" "}
                    {address.state} - {address.pincode}
                  </p>

                  <span>Phone: {address.phone}</span>

                  <button
                    type="button"
                    onClick={() => setStep(1)}
                  >
                    Change
                  </button>
                </div>

                {/* Product list */}
                <div className="rhythm-checkout-product-list">
                  {cartItems.map((item) => (
                    <div
                      className="rhythm-checkout-product"
                      key={item._id || item.id}
                    >
                      <div className="rhythm-checkout-product-image">
                        <img
                          src={item.image}
                          alt={item.name}
                        />
                      </div>

                      <div className="rhythm-checkout-product-info">
                        <h3>{item.name}</h3>

                        <p>
                          {item.brand || "RHYTHM"}
                        </p>

                        <span>
                          Quantity: {item.quantity || 1}
                        </span>

                        <strong>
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

                <div className="rhythm-checkout-delivery">
                  <Truck size={18} />
                  <span>Delivery</span>
                  <strong>FREE</strong>
                </div>

                <div className="rhythm-checkout-actions">
                  <button
                    type="button"
                    className="rhythm-checkout-back"
                    onClick={() => setStep(1)}
                  >
                    <ArrowLeft size={17} />
                    Back
                  </button>

                  <button
                    type="button"
                    className="rhythm-checkout-button"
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
                className="rhythm-checkout-card"
                onSubmit={handlePlaceOrder}
              >
                <div className="rhythm-checkout-card-heading">
                  <span className="rhythm-checkout-card-number">
                    3
                  </span>

                  <div>
                    <h2>Payment Options</h2>
                    <p>Select your preferred payment method.</p>
                  </div>
                </div>

                <div className="rhythm-checkout-payment-options">
                  <label
                    className={`rhythm-checkout-payment-option ${
                      paymentMethod === "cod" ? "selected" : ""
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
                    />

                    <Truck size={22} />

                    <div>
                      <strong>Cash on Delivery</strong>
                      <p>Pay when your order arrives.</p>
                    </div>
                  </label>

                  <label
                    className={`rhythm-checkout-payment-option ${
                      paymentMethod === "upi" ? "selected" : ""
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
                    />

                    <CreditCard size={22} />

                    <div>
                      <strong>UPI / Online Payment</strong>
                      <p>Online payment gateway integration required.</p>
                    </div>
                  </label>
                </div>

                {message && (
                  <div className="rhythm-checkout-message">
                    {message}
                  </div>
                )}

                <div className="rhythm-checkout-actions">
                  <button
                    type="button"
                    className="rhythm-checkout-back"
                    onClick={() => setStep(2)}
                  >
                    <ArrowLeft size={17} />
                    Back
                  </button>

                  <button
                    type="submit"
                    className="rhythm-checkout-button"
                  >
                    Place Order
                    <ArrowRight size={18} />
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Price details */}
          <aside className="rhythm-checkout-price-card">
            <h2>Price Details</h2>

            <div className="rhythm-checkout-price-row">
              <span>
                Price ({cartItems.length} item
                {cartItems.length !== 1 ? "s" : ""})
              </span>

              <strong>
                ₹{subtotal.toLocaleString("en-IN")}
              </strong>
            </div>

            <div className="rhythm-checkout-price-row">
              <span>Delivery Charges</span>

              <strong className="rhythm-checkout-free">
                FREE
              </strong>
            </div>

            <div className="rhythm-checkout-price-total">
              <span>Total Amount</span>

              <strong>
                ₹{total.toLocaleString("en-IN")}
              </strong>
            </div>

            <p className="rhythm-checkout-savings">
              Your total includes free delivery.
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default Checkout;
