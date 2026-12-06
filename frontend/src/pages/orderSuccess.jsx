
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  CheckCircle,
  Package,
  ShoppingBag,
  ArrowRight,
} from "lucide-react";

import "../style/pagescss/orderSuccess.css";

function OrderSuccess() {
  const location = useLocation();
  const navigate = useNavigate();

  const order = location.state?.order;

  const orderId = order?.orderId || order?._id || order?.id || "N/A";
  const paymentMethodLabel =
    order?.paymentMethod === "Razorpay"
      ? "Online Payment"
      : location.state?.paymentMethod === "COD" || order?.paymentMethod === "COD"
      ? "Cash on Delivery"
      : order?.paymentMethod || "Cash on Delivery";

  const totalAmount =
    order?.totalAmount ?? order?.total ?? order?.amount ?? 0;

  return (
    <div className="order-success-page">
      <div className="order-success-card">

        <div className="order-success-icon">
          <CheckCircle size={65} />
        </div>

        <h1>Order Placed Successfully!</h1>

        <p className="order-success-message">
          Thank you for shopping with RhyThm.
          Your guitar order has been placed successfully.
        </p>

        <div className="order-success-details">
          <div className="order-success-detail">
            <Package size={20} />
            <span>Order ID</span>
            <strong>{orderId}</strong>
          </div>

          <div className="order-success-detail">
            <ShoppingBag size={20} />
            <span>Payment Method</span>
            <strong>{paymentMethodLabel}</strong>
          </div>

          <div className="order-success-detail">
            <span>Total Amount</span>
            <strong>₹{Number(totalAmount).toLocaleString("en-IN")}</strong>
          </div>
        </div>

        <p className="order-success-cod">
          Please pay when your order is delivered.
        </p>

        <div className="order-success-buttons">
          <button
            className="order-success-primary"
            onClick={() => navigate("/products")}
          >
            Continue Shopping
            <ArrowRight size={18} />
          </button>

          <button
            className="order-success-secondary"
            onClick={() => navigate("/home")}
          >
            Back to Home
          </button>
        </div>

      </div>
    </div>
  );
}

export default OrderSuccess;
