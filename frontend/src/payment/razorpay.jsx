
import React, { useState } from "react";

const BACKEND_URL = "http://localhost:5000";

function Razorpay({
  cartItems,
  address,
  onPaymentSuccess,
  onPaymentFailure,
}) {
  const [loading, setLoading] = useState(false);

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

  const handlePayment = async () => {
    try {
      setLoading(true);

      // 1. Load Razorpay checkout script
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        alert("Razorpay SDK failed to load. Check your internet.");
        setLoading(false);
        return;
      }

      // 2. Create Razorpay order through backend
      const orderResponse = await fetch(
        `${BACKEND_URL}/api/orders/create-razorpay-order`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem(
              "rhythm-token"
            )}`,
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
          orderData.message || "Failed to create payment order"
        );
      }

      // 3. Open Razorpay checkout
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,

        amount: orderData.amount,
        currency: orderData.currency || "INR",

        name: "RhyThm",
        description: "Guitar Store Payment",

        order_id: orderData.id,

        handler: async function (response) {
          try {
            // 4. Verify payment through backend
            const verifyResponse = await fetch(
              `${BACKEND_URL}/api/orders/verify-razorpay-payment`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${localStorage.getItem(
                    "rhythm-token"
                  )}`,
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

            // 5. Notify parent component
            if (onPaymentSuccess) {
              onPaymentSuccess(verifyData);
            }
          } catch (error) {
            console.error("Payment verification error:", error);

            if (onPaymentFailure) {
              onPaymentFailure(error.message);
            }

            alert(error.message || "Payment verification failed");
          } finally {
            setLoading(false);
          }
        },

        prefill: {
          name: address?.fullName || "",
          contact: address?.phone || "",
        },

        theme: {
          color: "#ff5145",
        },

        modal: {
          ondismiss: function () {
            setLoading(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", function (response) {
        console.error("Payment failed:", response.error);

        if (onPaymentFailure) {
          onPaymentFailure(
            response.error.description ||
              "Payment failed"
          );
        }

        alert(
          response.error.description ||
            "Payment failed. Please try again."
        );

        setLoading(false);
      });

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
