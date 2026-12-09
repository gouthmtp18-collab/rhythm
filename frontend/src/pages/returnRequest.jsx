import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  RotateCcw,
  Upload,
  X,
  Package,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { parseJsonResponse } from "../context/apiHelper";
import { useToast } from "../context/toastContext";

const API_URL = "http://localhost:5000/api";

const RETURN_REASONS = [
  "Defective product",
  "Damaged product",
  "Wrong product delivered",
  "Missing accessories",
  "Product not as described",
  "Other",
];

const ACTIVE_RETURN_STATUSES = [
  "RETURN_REQUESTED",
  "APPROVED",
  "PICKUP_SCHEDULED",
  "PICKUP_FAILED",
  "PICKED_UP",
  "IN_TRANSIT",
  "RECEIVED_AT_WAREHOUSE",
  "INSPECTED",
  "REFUND_INITIATED",
  "REFUNDED",
];

function ReturnRequest() {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const initialProductId = searchParams.get("productId") || "";

  const [order, setOrder] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState(initialProductId);
  const [reason, setReason] = useState("");
  const [comments, setComments] = useState("");
  const [refundMethod, setRefundMethod] = useState("BANK_TRANSFER");
  const [beneficiaryDetails, setBeneficiaryDetails] = useState("");
  const [images, setImages] = useState([]);
  const [previews, setPreviews] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [renderedAt] = useState(() => Date.now());

  const fetchOrder = useCallback(async () => {
    const token = localStorage.getItem("rhythm-token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/orders/${orderId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data.message || "Unable to load order");
      }

      setOrder(data.order);

      if (data.order?.paymentMethod === "Razorpay") {
        setRefundMethod("ORIGINAL_SOURCE");
      }

      if (!initialProductId && data.order?.items?.length > 0) {
        const firstEligible = data.order.items.find((item) => {
          const pid = String(item.product?._id || item.product || "");
          const hasActive = (data.order.returnRequests || []).some(
            (r) =>
              String(r.productId?._id || r.productId) === pid &&
              ACTIVE_RETURN_STATUSES.includes(r.status)
          );
          return !hasActive && item.product?.returnable !== false;
        });
        const fallbackPid = String(
          firstEligible?.product?._id ||
            firstEligible?.product ||
            data.order.items[0].product?._id ||
            data.order.items[0].product ||
            ""
        );
        setSelectedProductId(fallbackPid);
      }
    } catch (err) {
      setError(err.message || "Failed to load order details");
    } finally {
      setLoading(false);
    }
  }, [initialProductId, navigate, orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  const handleImageSelect = (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    setFormError("");
    const combined = [...images, ...files].slice(0, 5);

    for (const file of combined) {
      if (!file.type.startsWith("image/")) {
        setFormError("Only image files are allowed for return evidence.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setFormError("Each evidence image must be less than 5 MB.");
        return;
      }
    }

    previews.forEach((url) => URL.revokeObjectURL(url));
    setImages(combined);
    setPreviews(combined.map((file) => URL.createObjectURL(file)));
    event.target.value = "";
  };

  const removeImage = (index) => {
    URL.revokeObjectURL(previews[index]);
    setImages((prev) => prev.filter((_, idx) => idx !== index));
    setPreviews((prev) => prev.filter((_, idx) => idx !== index));
  };

  const selectedItem = (order?.items || []).find(
    (item) => String(item.product?._id || item.product) === String(selectedProductId)
  );

  const selectedActiveReturn = (order?.returnRequests || []).find(
    (r) =>
      String(r.productId?._id || r.productId) === String(selectedProductId) &&
      ACTIVE_RETURN_STATUSES.includes(r.status)
  );

  const checkEligibility = () => {
    if (!order || order.orderStatus !== "Delivered") {
      return {
        ok: false,
        reason: "Only delivered orders are eligible for product return.",
      };
    }

    if (!selectedItem) {
      return { ok: false, reason: "Please select a product from this order." };
    }

    if (selectedItem.product?.returnable === false) {
      return {
        ok: false,
        reason: `${selectedItem.name} is marked as non-returnable.`,
      };
    }

    const windowDays = Number.isFinite(selectedItem.product?.returnWindowDays)
      ? selectedItem.product.returnWindowDays
      : 7;

    const deliveredRef = order.deliveredAt || order.updatedAt || order.createdAt;
    const deadlineMs =
      new Date(deliveredRef).getTime() + windowDays * 24 * 60 * 60 * 1000;

    if (renderedAt > deadlineMs) {
      return {
        ok: false,
        reason: `The ${windowDays}-day return window for this item has expired.`,
      };
    }

    if (selectedActiveReturn) {
      return {
        ok: false,
        reason: `A return request (${selectedActiveReturn.returnId}) already exists for this item.`,
      };
    }

    return { ok: true, windowDays };
  };

  const eligibility = checkEligibility();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!eligibility.ok) {
      setFormError(eligibility.reason);
      return;
    }

    if (!reason) {
      setFormError("Please select a return reason.");
      return;
    }

    if (reason === "Other" && !comments.trim()) {
      setFormError("Please explain your return reason in the comments box.");
      return;
    }

    const token = localStorage.getItem("rhythm-token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();
      formData.append("orderId", order._id);
      formData.append("productId", selectedProductId);
      formData.append("reason", reason);
      formData.append("comments", comments.trim());
      formData.append("refundMethod", refundMethod);
      if (beneficiaryDetails.trim()) {
        formData.append("beneficiaryDetails", beneficiaryDetails.trim());
      }
      images.forEach((file) => {
        formData.append("images", file);
      });

      const response = await fetch(`${API_URL}/returns`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data.message || "Failed to submit return request");
      }

      showToast({
        type: "success",
        title: "Return Submitted",
        message: `Return request ${data.returnRequest.returnId} created.`,
      });
      navigate(`/returns/${data.returnRequest.returnId}`, { replace: true });
    } catch (err) {
      setFormError(err.message || "Unable to submit return request");
      showToast({
        type: "error",
        title: "Return Error",
        message: err.message || "Unable to submit return request",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex flex-col items-center justify-center gap-[16px] font-['Poppins',sans-serif]">
        <RefreshCw className="text-[#ff6258] animate-spin" size={34} />
        <p className="text-[#aaa] text-[14px]">Loading order for return...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-[#080808] text-white flex flex-col items-center justify-center gap-[16px] p-[24px] font-['Poppins',sans-serif]">
        <AlertCircle size={44} className="text-[#ff6258]" />
        <h2 className="text-[20px] font-bold">{error || "Order not found"}</h2>
        <button
          type="button"
          onClick={() => navigate("/my-orders")}
          className="py-[11px] px-[20px] bg-[#ff6258] text-white rounded-[9px] text-[13px] font-semibold border-0 cursor-pointer"
        >
          Back to My Orders
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080808] text-white py-[50px] px-[20px] pb-[80px] font-['Poppins',sans-serif]">
      <div className="max-w-[820px] mx-auto">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-[9px] bg-[#1b1b1b] border border-[#333] rounded-[9px] py-[11px] px-[17px] text-[#ddd] text-[13px] cursor-pointer mb-[26px] hover:border-[#ff6258] hover:text-[#ff6258]"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <div className="bg-[#151515] border border-[#2d2d2d] rounded-[18px] p-[30px] max-[600px]:p-[20px]">
          <div className="flex items-center gap-[14px] pb-[20px] border-b border-[#29292d] mb-[24px]">
            <div className="w-[50px] h-[50px] rounded-[13px] bg-[#281a19] border border-[#57302d] text-[#ff6258] flex items-center justify-center shrink-0">
              <RotateCcw size={24} />
            </div>
            <div>
              <p className="text-[#ff6258] text-[11px] font-semibold tracking-[1.4px] uppercase">
                Order #{order.orderId}
              </p>
              <h1 className="text-[24px] max-[600px]:text-[20px] font-bold">
                Request Product Return
              </h1>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-[24px]">
            {/* SELECT ITEM */}
            <div>
              <label className="block text-[13px] font-semibold text-[#ddd] mb-[10px]">
                1. Select Product to Return
              </label>

              <div className="flex flex-col gap-[10px]">
                {(order.items || []).map((item) => {
                  const pid = String(item.product?._id || item.product || "");
                  const isSelected = String(selectedProductId) === pid;

                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => setSelectedProductId(pid)}
                      className={`w-full text-left p-[14px] rounded-[12px] border flex items-center gap-[14px] cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-[#231818] border-[#ff6258]"
                          : "bg-[#111113] border-[#2a2a2f] hover:border-[#444]"
                      }`}
                    >
                      <div className="w-[56px] h-[56px] shrink-0 bg-[#1c1c20] rounded-[8px] overflow-hidden flex items-center justify-center">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-contain p-[4px]"
                          />
                        ) : (
                          <Package size={20} className="text-[#ff6258]" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-semibold text-white truncate">
                          {item.name}
                        </p>
                        <p className="text-[12px] text-[#999] mt-[2px]">
                          Qty: {item.quantity} · Refund value: ₹
                          {Number(
                            item.itemTotal || item.price * item.quantity
                          ).toLocaleString("en-IN")}
                        </p>
                      </div>

                      {isSelected && (
                        <CheckCircle2 size={20} className="text-[#ff6258] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {!eligibility.ok ? (
              <div className="p-[15px] rounded-[12px] bg-[#2c1717] border border-[#5e2c2c] text-[#ff9a9a] text-[13px] flex items-center gap-[10px]">
                <AlertCircle size={18} className="shrink-0" />
                <span>{eligibility.reason}</span>
              </div>
            ) : (
              <>
                {/* REASON */}
                <div>
                  <label className="block text-[13px] font-semibold text-[#ddd] mb-[10px]">
                    2. Why are you returning this product?
                  </label>

                  <div className="grid grid-cols-2 max-[580px]:grid-cols-1 gap-[10px]">
                    {RETURN_REASONS.map((opt) => (
                      <label
                        key={opt}
                        className={`flex items-center gap-[10px] p-[13px] rounded-[10px] border text-[13px] cursor-pointer ${
                          reason === opt
                            ? "bg-[#231818] border-[#ff6258] text-white"
                            : "bg-[#111113] border-[#2a2a2f] text-[#ccc]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="returnReason"
                          value={opt}
                          checked={reason === opt}
                          onChange={() => setReason(opt)}
                          className="accent-[#ff6258]"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* COMMENTS */}
                <div>
                  <label className="block text-[13px] font-semibold text-[#ddd] mb-[8px]">
                    3. Additional Comments
                  </label>
                  <textarea
                    rows={3}
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder="Describe the issue with the instrument or accessories..."
                    className="w-full p-[13px] bg-[#0e0e10] border border-[#333339] rounded-[10px] text-white text-[13px] outline-none resize-none focus:border-[#ff6258]"
                  />
                </div>

                {/* EVIDENCE IMAGES */}
                <div>
                  <label className="block text-[13px] font-semibold text-[#ddd] mb-[8px]">
                    4. Upload Product Evidence Photos (up to 5 images)
                  </label>

                  <label className="flex flex-col items-center justify-center gap-[8px] p-[22px] border border-dashed border-[#444] rounded-[12px] bg-[#111113] cursor-pointer hover:border-[#ff6258]">
                    <Upload size={22} className="text-[#ff6258]" />
                    <span className="text-[13px] text-[#ccc]">
                      Click to upload product photos (JPG/PNG/WEBP, max 5MB each)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageSelect}
                      className="hidden"
                    />
                  </label>

                  {previews.length > 0 && (
                    <div className="grid grid-cols-5 max-[600px]:grid-cols-3 gap-[10px] mt-[14px]">
                      {previews.map((src, idx) => (
                        <div
                          key={src}
                          className="relative aspect-square rounded-[10px] overflow-hidden border border-[#333]"
                        >
                          <img
                            src={src}
                            alt={`Evidence ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="absolute top-[5px] right-[5px] w-[22px] h-[22px] rounded-full bg-black/80 text-white border-0 flex items-center justify-center cursor-pointer"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* REFUND PREFERENCE */}
                <div className="p-[16px] bg-[#111113] border border-[#2a2a2f] rounded-[12px]">
                  <label className="block text-[13px] font-semibold text-[#ddd] mb-[8px]">
                    5. Refund Method ({order.paymentMethod})
                  </label>

                  {order.paymentMethod === "COD" ? (
                    <div className="flex flex-col gap-[10px]">
                      <select
                        value={refundMethod}
                        onChange={(e) => setRefundMethod(e.target.value)}
                        className="w-full p-[11px] bg-[#0e0e10] border border-[#333339] rounded-[9px] text-white text-[13px] outline-none focus:border-[#ff6258]"
                      >
                        <option value="BANK_TRANSFER">Bank Transfer (NEFT/IMPS)</option>
                        <option value="UPI">UPI Refund</option>
                        <option value="STORE_CREDIT">Rhythm Store Credit</option>
                      </select>

                      <input
                        type="text"
                        value={beneficiaryDetails}
                        onChange={(e) => setBeneficiaryDetails(e.target.value)}
                        placeholder={
                          refundMethod === "UPI"
                            ? "Enter your UPI ID (e.g., name@upi)"
                            : refundMethod === "BANK_TRANSFER"
                            ? "Bank account holder / IFSC / last 4 digits note (optional)"
                            : "Optional note"
                        }
                        className="w-full p-[11px] bg-[#0e0e10] border border-[#333339] rounded-[9px] text-white text-[13px] outline-none focus:border-[#ff6258]"
                      />
                    </div>
                  ) : (
                    <p className="text-[12px] text-[#aaa]">
                      Refund of ₹
                      {Number(
                        selectedItem.itemTotal ||
                          selectedItem.price * selectedItem.quantity
                      ).toLocaleString("en-IN")}{" "}
                      will be processed back to your original payment source after
                      warehouse inspection passes.
                    </p>
                  )}
                </div>

                {formError && (
                  <div className="p-[12px] rounded-[10px] bg-[#2c1717] border border-[#5e2c2c] text-[#ff9a9a] text-[13px]">
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[50px] bg-[#ff6258] border-0 rounded-[11px] text-white text-[14px] font-semibold cursor-pointer hover:bg-[#e85046] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? "Submitting Return Request..." : "Submit Return Request"}
                </button>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

export default ReturnRequest;

