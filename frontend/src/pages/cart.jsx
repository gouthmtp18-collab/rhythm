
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

import "../style/pagescss/cart.css";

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
    <div className="cart-page">

      {/* Header */}
      <header className="cart-header">

        <Link to="/" className="cart-logo">
          <ShoppingBag size={25} />
          <span>RHYTHM</span>
        </Link>

        <Link to="/products" className="cart-continue-top">
          Continue Shopping
        </Link>

      </header>

      {/* Main Cart */}
      <main className="cart-container">

        {/* Cart Heading */}
        <div className="cart-title-section">

          <div>
            <p className="cart-subtitle">
              YOUR SELECTION
            </p>

            <h1>Shopping Cart</h1>
          </div>

          <span className="cart-items-count">
            {cartItems.reduce(
              (total, item) => total + item.quantity,
              0
            )}{" "}
            ITEMS
          </span>

        </div>

        {/* Empty Cart */}
        {cartItems.length === 0 ? (

          <div className="empty-cart">

            <div className="empty-cart-icon">
              <ShoppingBag size={45} />
            </div>

            <h2>Your cart is empty</h2>

            <p>
              Looks like you haven't added any guitars
              to your cart yet.
            </p>

            <Link
              to="/products"
              className="shop-now-button"
            >
              Explore Guitars
              <ArrowRight size={18} />
            </Link>

          </div>

        ) : (

          <div className="cart-layout">

            {/* Cart Products */}
            <div className="cart-products">

              {cartItems.map((item) => {
                const itemKey = item._id || item.id;

                return (
                <div
                  className="cart-product"
                  key={itemKey}
                >

                  {/* Product Image */}
                  <div className="cart-product-image">

                    <img
                      src={item.image}
                      alt={item.name}
                    />

                  </div>

                  {/* Product Details */}
                  <div className="cart-product-details">

                    <span className="cart-product-brand">
                      {item.brand}
                    </span>

                    <h3>{item.name}</h3>

                    <p className="cart-product-category">
                      {item.category}
                    </p>

                    {/* Quantity */}
                    <div className="cart-quantity-control">

                      <button
                        type="button"
                        onClick={() =>
                          decreaseQuantity(itemKey)
                        }
                        aria-label="Decrease quantity"
                      >
                        <Minus size={15} />
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        onClick={() =>
                          increaseQuantity(itemKey)
                        }
                        disabled={
                          typeof item.stock === "number" &&
                          item.quantity >= item.stock
                        }
                        aria-label="Increase quantity"
                      >
                        <Plus size={15} />
                      </button>

                    </div>

                  </div>

                  {/* Price and Remove */}
                  <div className="cart-product-price">

                    <strong>
                      {formatPrice(
                        item.price * item.quantity
                      )}
                    </strong>

                    <button
                      type="button"
                      className="cart-remove-button"
                      onClick={() =>
                        removeFromCart(itemKey)
                      }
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
                className="cart-back-link"
              >
                <ArrowLeft size={17} />
                Continue Shopping
              </Link>

            </div>

            {/* Order Summary */}
            <aside className="cart-summary">

              <h2>Order Summary</h2>

              <div className="cart-summary-row">

                <span>Subtotal</span>

                <span>
                  {formatPrice(cartTotal)}
                </span>

              </div>

              <div className="cart-summary-row">

                <span>Shipping</span>

                <span className="cart-free-shipping">
                  {shipping === 0 ? "FREE" : formatPrice(shipping)}
                </span>

              </div>

              <div className="cart-summary-divider"></div>

              <div className="cart-summary-total">

                <span>Total</span>

                <strong>
                  {formatPrice(orderTotal)}
                </strong>

              </div>

              {/* Checkout */}
              <button
                type="button"
                className="checkout-button"
                onClick={() => navigate("/checkout")}
              >
                Proceed to Checkout
                <ArrowRight size={18} />
              </button>

              <p className="cart-secure-text">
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
