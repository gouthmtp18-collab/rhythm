
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ShoppingBag,
  ArrowLeft,
  ArrowRight,
  MapPin,
  CreditCard,
  Truck,
  ShieldCheck,
} from "lucide-react";

import { useCart } from "../context/cartContext";

import "../style/pagescss/checkout.css";

function Checkout() {
  const navigate = useNavigate();

  const { cartItems, cartTotal } = useCart();

  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [message, setMessage] = useState("");

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

  const subtotal = cartItems.reduce(
    (total, item) =>
      total + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );

  const shipping = 0;
  const total = subtotal + shipping;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (cartItems.length === 0) {
      setMessage("Your cart is empty.");
      return;
    }

    // Frontend validation is complete.
    // Connect this form to your backend order API
    // before accepting real orders or payments.

    setMessage(
      "Your details are validated. Order placement is not connected to the backend yet."
    );
  };

  if (cartItems.length === 0) {
    return (
      <div className="rhythm-checkout-page">
        <div className="rhythm-checkout-empty">
          <ShoppingBag size={45} />

          <h2>Your cart is empty</h2>

          <p>
            Add some instruments to your cart before checkout.
          </p>

          <button
            onClick={() => navigate("/products")}
            className="rhythm-checkout-primary-button"
          >
            Explore Products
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
          className="rhythm-checkout-logo"
          onClick={() => navigate("/products")}
        >
          <ShoppingBag size={23} />
          <span>RHYTHM</span>
        </button>

        <button
          className="rhythm-checkout-continue"
          onClick={() => navigate("/products")}
        >
          Continue Shopping
        </button>
      </header>

      {/* Main checkout */}
      <main className="rhythm-checkout-container">
        <div className="rhythm-checkout-heading">
          <div>
            <p className="rhythm-checkout-eyebrow">
              COMPLETE YOUR PURCHASE
            </p>

            <h1>Checkout</h1>

            <p className="rhythm-checkout-subtitle">
              You're one step closer to your sound.
            </p>
          </div>

          <div className="rhythm-checkout-secure">
            <ShieldCheck size={17} />
            Secure Checkout
          </div>
        </div>

        <form
          className="rhythm-checkout-layout"
          onSubmit={handleSubmit}
        >
          {/* Left side */}
          <div className="rhythm-checkout-form-column">
            {/* Contact information */}
            <section className="rhythm-checkout-card">
              <div className="rhythm-checkout-card-heading">
                <span className="rhythm-checkout-step">01</span>

                <div>
                  <h2>Contact Information</h2>
                  <p>Where can we reach you?</p>
                </div>
              </div>

              <div className="rhythm-checkout-fields">
                <div className="rhythm-checkout-field">
                  <label htmlFor="fullName">
                    Full Name
                  </label>

                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="rhythm-checkout-field">
                  <label htmlFor="email">
                    Email Address
                  </label>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="rhythm-checkout-field">
                  <label htmlFor="phone">
                    Phone Number
                  </label>

                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    placeholder="Enter your phone number"
                    pattern="[0-9]{10}"
                    maxLength="10"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </section>

            {/* Delivery address */}
            <section className="rhythm-checkout-card">
              <div className="rhythm-checkout-card-heading">
                <span className="rhythm-checkout-step">02</span>

                <div>
                  <h2>Delivery Address</h2>
                  <p>Where should we deliver your order?</p>
                </div>

                <MapPin size={20} />
              </div>

              <div className="rhythm-checkout-fields">
                <div className="rhythm-checkout-field full-width">
                  <label htmlFor="address">
                    Street Address
                  </label>

                  <textarea
                    id="address"
                    name="address"
                    placeholder="House number, street, landmark..."
                    rows="3"
                    value={formData.address}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="rhythm-checkout-field">
                  <label htmlFor="city">
                    City
                  </label>

                  <input
                    id="city"
                    name="city"
                    type="text"
                    placeholder="City"
                    value={formData.city}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="rhythm-checkout-field">
                  <label htmlFor="state">
                    State
                  </label>

                  <input
                    id="state"
                    name="state"
                    type="text"
                    placeholder="State"
                    value={formData.state}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="rhythm-checkout-field">
                  <label htmlFor="pincode">
                    PIN Code
                  </label>

                  <input
                    id="pincode"
                    name="pincode"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength="6"
                    placeholder="6-digit PIN code"
                    value={formData.pincode}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </section>

            {/* Payment method */}
            <section className="rhythm-checkout-card">
              <div className="rhythm-checkout-card-heading">
                <span className="rhythm-checkout-step">03</span>

                <div>
                  <h2>Payment Method</h2>
                  <p>Choose how you'd like to pay.</p>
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
                    name="paymentMethod"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={(event) =>
                      setPaymentMethod(event.target.value)
                    }
                  />

                  <Truck size={22} />

                  <div>
                    <strong>Cash on Delivery</strong>
                    <span>Pay when your order arrives</span>
                  </div>
                </label>

                <label
                  className={`rhythm-checkout-payment-option ${
                    paymentMethod === "upi" ? "selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="upi"
                    checked={paymentMethod === "upi"}
                    onChange={(event) =>
                      setPaymentMethod(event.target.value)
                    }
                  />

                  <CreditCard size={22} />

                  <div>
                    <strong>UPI / Online Payment</strong>
                    <span>Online payment integration required</span>
                  </div>
                </label>
              </div>
            </section>
          </div>

          {/* Right order summary */}
          <aside className="rhythm-checkout-summary">
            <h2>Order Summary</h2>

            <p className="rhythm-checkout-items-count">
              {cartItems.length} product
              {cartItems.length !== 1 ? "s" : ""} in your cart
            </p>

            <div className="rhythm-checkout-items">
              {cartItems.map((item) => (
                <div
                  className="rhythm-checkout-item"
                  key={item.id || item._id}
                >
                  <div className="rhythm-checkout-item-image">
                    <img
                      src={item.image}
                      alt={item.name}
                    />

                    <span>
                      {item.quantity || 1}
                    </span>
                  </div>

                  <div className="rhythm-checkout-item-info">
                    <strong>{item.name}</strong>

                    <span>
                      {item.brand || "Rhythm"}
                    </span>

                    <p>
                      ₹
                      {(
                        Number(item.price || 0) *
                        Number(item.quantity || 1)
                      ).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="rhythm-checkout-summary-lines">
              <div>
                <span>Subtotal</span>

                <strong>
                  ₹{subtotal.toLocaleString("en-IN")}
                </strong>
              </div>

              <div>
                <span>Shipping</span>

                <strong className="rhythm-checkout-free">
                  FREE
                </strong>
              </div>
            </div>

            <div className="rhythm-checkout-total">
              <span>Total</span>

              <strong>
                ₹{total.toLocaleString("en-IN")}
              </strong>
            </div>

            {message && (
              <div className="rhythm-checkout-message">
                {message}
              </div>
            )}

            <button
              type="submit"
              className="rhythm-checkout-primary-button"
            >
              Place Order
              <ArrowRight size={18} />
            </button>

            <p className="rhythm-checkout-secure-note">
              <ShieldCheck size={14} />
              Your information is used for checkout.
            </p>

            <button
              type="button"
              className="rhythm-checkout-back-button"
              onClick={() => navigate("/cart")}
            >
              <ArrowLeft size={16} />
              Return to Cart
            </button>
          </aside>
        </form>
      </main>
    </div>
  );
}

export default Checkout;
