
import React, { useState } from "react";

const BACKEND_URL = "http://localhost:5000";

function Razorpay({
  cartItems,
  address,
  onPaymentSuccess,
  onPaymentFailure,
}) {
  const [loading, setLoading] = useState(false);

  // Load Razorpay checkout script
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement("script");

      script.src =
        "https://checkout.razorpay.com/v1/checkout.js";

      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);

      document.body.appendChild(script);
    });
  };

  // Handle Razorpay payment
  const handlePayment = async () => {
    if (loading) return;

    // Validate cart
    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      alert("Your cart is empty");
      return;
    }

    // Validate delivery address
    if (
      !address?.fullName ||
      !address?.phone ||
      !address?.pincode ||
      !address?.address ||
      !address?.city ||
      !address?.state
    ) {
      alert("Please complete your delivery address");
      return;
    }

    // Validate login token
    const token = localStorage.getItem("rhythm-token");

    if (!token) {
      alert("Please login before making payment");
      return;
    }

    // Validate Razorpay key
    const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID;

    if (!razorpayKey) {
      alert("Razorpay Key ID is missing from frontend .env");
      return;
    }

    try {
      setLoading(true);

      // 1. Load Razorpay SDK
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error(
          "Razorpay SDK failed to load. Check your internet connection."
        );
      }

      // 2. Create Razorpay order on backend
      const orderResponse = await fetch(
        `${BACKEND_URL}/api/orders/create-razorpay-order`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            cartItems,
            address,
          }),
        }
      );

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
        throw new Error(
          orderData.message || "Failed to create Razorpay order"
        );
      }

      if (!orderData.id || !orderData.amount) {
        throw new Error("Invalid Razorpay order response");
      }

      // 3. Configure Razorpay checkout
      const options = {
        key: razorpayKey,

        amount: orderData.amount,
        currency: orderData.currency || "INR",

        name: "RhyThm",
        description: "Guitar Store Payment",

        order_id: orderData.id,

        prefill: {
          name: address.fullName,
          contact: address.phone,
        },

        theme: {
          color: "#ff5145",
        },

        // 4. Payment success callback
        handler: async function (response) {
          try {
            const verifyResponse = await fetch(
              `${BACKEND_URL}/api/orders/verify-razorpay-payment`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  razorpay_order_id:
                    response.razorpay_order_id,

                  razorpay_payment_id:
                    response.razorpay_payment_id,

                  razorpay_signature:
                    response.razorpay_signature,

                  address,
                }),
              }
            );

            const verifyData = await verifyResponse.json();

            if (!verifyResponse.ok) {
              throw new Error(
                verifyData.message ||
                  "Payment verification failed"
              );
            }

            // Only notify success after backend verification
            if (onPaymentSuccess) {
              onPaymentSuccess(verifyData);
            }
          } catch (error) {
            console.error(
              "Payment verification error:",
              error
            );

            if (onPaymentFailure) {
              onPaymentFailure(error.message);
            }

            alert(
              error.message ||
                "Payment verification failed"
            );
          } finally {
            setLoading(false);
          }
        },

        // 5. Payment popup closed
        modal: {
          ondismiss: function () {
            setLoading(false);
          },
        },
      };

      // 6. Create Razorpay instance
      const razorpay = new window.Razorpay(options);

      // 7. Payment failure callback
      razorpay.on("payment.failed", function (response) {
        const errorMessage =
          response?.error?.description ||
          "Payment failed. Please try again.";

        console.error("Razorpay payment failed:", response.error);

        if (onPaymentFailure) {
          onPaymentFailure(errorMessage);
        }

        alert(errorMessage);

        setLoading(false);
      });

      // 8. Open Razorpay popup
      razorpay.open();
    } catch (error) {
      console.error("Razorpay error:", error);

      alert(error.message || "Unable to start payment");

      if (onPaymentFailure) {
        onPaymentFailure(error.message);
      }

      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      className="checkout-pay-button"
      onClick={handlePayment}
      disabled={loading}
    >
      {loading ? "Processing..." : "Pay Online"}
    </button>
  );
}

export default Razorpay;
