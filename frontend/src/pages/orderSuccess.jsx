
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
    <div className="min-h-screen bg-[#0d0d0f] flex items-center justify-center py-[40px] px-[20px] text-[#ffffff] font-['Poppins',sans-serif]">
      <div className="w-full max-w-[540px] bg-[#141417] border border-[#2a2a30] rounded-[16px] py-[40px] px-[32px] max-[520px]:py-[30px] max-[520px]:px-[20px] text-center shadow-[0_20px_50px_rgba(0,0,0,0.45)]">

        <div className="inline-flex items-center justify-center w-[90px] h-[90px] rounded-full bg-[rgba(34,197,94,0.12)] text-[#22c55e] mb-[20px]">
          <CheckCircle size={65} />
        </div>

        <h1 className="m-0 mb-[12px] text-[28px] max-[520px]:text-[23px] font-bold">Order Placed Successfully!</h1>

        <p className="m-0 mb-[28px] text-[#a5a5ae] text-[15px] leading-[1.6]">
          Thank you for shopping with RhyThm.
          Your guitar order has been placed successfully.
        </p>

        <div className="bg-[#1b1b20] border border-[#2d2d35] rounded-[12px] p-[18px] mb-[22px] text-left">
          <div className="flex items-center justify-between gap-[12px] max-[520px]:flex-wrap py-[10px] border-b border-[#292930] text-[14px]">
            <Package size={20} className="text-[#ff453a] shrink-0" />
            <span className="flex-1 text-[#9e9ea7]">Order ID</span>
            <strong className="text-[#ffffff]">{orderId}</strong>
          </div>

          <div className="flex items-center justify-between gap-[12px] max-[520px]:flex-wrap py-[10px] border-b border-[#292930] text-[14px]">
            <ShoppingBag size={20} className="text-[#ff453a] shrink-0" />
            <span className="flex-1 text-[#9e9ea7]">Payment Method</span>
            <strong className="text-[#ffffff]">{paymentMethodLabel}</strong>
          </div>

          <div className="flex items-center justify-between gap-[12px] max-[520px]:flex-wrap py-[10px] text-[14px]">
            <span className="flex-1 text-[#9e9ea7]">Total Amount</span>
            <strong className="text-[#ffffff]">₹{Number(totalAmount).toLocaleString("en-IN")}</strong>
          </div>
        </div>

        <p className="mb-[26px] py-[10px] px-[14px] rounded-[8px] bg-[rgba(255,69,58,0.1)] text-[#ff736a] text-[14px]">
          Please pay when your order is delivered.
        </p>

        <div className="flex flex-col gap-[12px]">
          <button
            className="flex items-center justify-center gap-[8px] py-[14px] px-[20px] rounded-[8px] border-0 bg-[#ff453a] text-[#ffffff] text-[15px] font-semibold cursor-pointer hover:bg-[#e6392f]"
            onClick={() => navigate("/products")}
          >
            Continue Shopping
            <ArrowRight size={18} />
          </button>

          <button
            className="py-[13px] px-[20px] rounded-[8px] border border-[#32323a] bg-[#1e1e24] text-[#ffffff] text-[15px] cursor-pointer hover:bg-[#272730]"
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
