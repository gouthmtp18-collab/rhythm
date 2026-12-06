
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  CheckCircle,
  Package,
  ShoppingBag,
  ArrowRight,
} from "lucide-react";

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
    <div className="flex min-h-[80vh] items-center justify-center bg-[#0d0d0f] px-5 py-10 text-white">
      <div className="w-full max-w-[600px] rounded-2xl border border-[#29292d] bg-[#141417] px-5 py-8 sm:px-9 sm:py-11 text-center shadow-[0_15px_45px_rgba(0,0,0,0.35)]">
        <div className="mb-5 flex justify-center text-[#ff5145]">
          <CheckCircle size={65} />
        </div>

        <h1 className="mb-3.5 text-2xl sm:text-[30px] font-bold">
          Order Placed Successfully!
        </h1>

        <p className="text-[15px] leading-relaxed text-[#b5b5b8]">
          Thank you for shopping with RhyThm.
          Your guitar order has been placed successfully.
        </p>

        <div className="my-7 rounded-xl border border-[#29292d] bg-[#0d0d0f] p-5 text-left">
          <div className="flex items-center gap-3 border-b border-[#29292d] py-3.5 text-xs sm:text-sm text-[#b5b5b8]">
            <Package size={20} className="shrink-0" />
            <span>Order ID</span>
            <strong className="ml-auto text-right text-white break-all">
              {orderId}
            </strong>
          </div>

          <div className="flex items-center gap-3 border-b border-[#29292d] py-3.5 text-xs sm:text-sm text-[#b5b5b8]">
            <ShoppingBag size={20} className="shrink-0" />
            <span>Payment Method</span>
            <strong className="ml-auto text-right text-white">
              {paymentMethodLabel}
            </strong>
          </div>

          <div className="flex items-center gap-3 py-3.5 text-xs sm:text-sm text-[#b5b5b8]">
            <span>Total Amount</span>
            <strong className="ml-auto text-right text-white">
              ₹{Number(totalAmount).toLocaleString("en-IN")}
            </strong>
          </div>
        </div>

        <p className="my-5 text-sm text-[#ff5145]">
          Please pay when your order is delivered.
        </p>

        <div className="mt-7 flex flex-col gap-3">
          <button
            onClick={() => navigate("/products")}
            className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#ff5145] bg-[#ff5145] px-5 py-3.5 text-[15px] font-semibold text-white transition hover:bg-[#e83e33] hover:-translate-y-0.5 cursor-pointer"
          >
            Continue Shopping
            <ArrowRight size={18} />
          </button>

          <button
            onClick={() => navigate("/home")}
            className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#444448] bg-transparent px-5 py-3.5 text-[15px] font-semibold text-white transition hover:border-[#ff5145] hover:text-[#ff5145] cursor-pointer"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}

export default OrderSuccess;
