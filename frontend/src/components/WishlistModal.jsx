import React from "react";
import { useNavigate } from "react-router-dom";
import { Heart, ShoppingBag, AlertCircle, X, ArrowRight } from "lucide-react";
import { useWishlist } from "../context/wishlistContext";

function WishlistModal() {
  const navigate = useNavigate();
  const { modalState, closeWishlistModal } = useWishlist();

  if (!modalState) return null;

  const { type, title, message, product, actionTarget } = modalState;
  const isError = type === "error";
  const isMovedToCart = type === "moved_to_cart";

  const handlePrimaryAction = () => {
    closeWishlistModal();
    if (isMovedToCart || actionTarget === "cart") {
      navigate("/cart");
      return;
    }
    navigate("/wishlist");
  };

  return (
    <div
      className="fixed inset-0 z-[2000] bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-[20px]"
      onClick={closeWishlistModal}
    >
      <div
        className="w-full max-w-[430px] bg-[#16161a] border border-[#2f2f36] rounded-[16px] p-[24px] text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-[14px] mb-[16px]">
          <div className="flex items-center gap-[12px]">
            <div
              className={`w-[44px] h-[44px] shrink-0 rounded-[12px] flex items-center justify-center ${
                isError
                  ? "bg-[rgba(255,81,69,0.14)] text-[#ff6b6b]"
                  : isMovedToCart
                  ? "bg-[rgba(74,222,128,0.14)] text-[#4ade80]"
                  : "bg-[rgba(255,81,69,0.14)] text-[#ff5145]"
              }`}
            >
              {isError ? (
                <AlertCircle size={22} />
              ) : isMovedToCart ? (
                <ShoppingBag size={22} />
              ) : (
                <Heart
                  size={22}
                  fill={type === "added" ? "currentColor" : "none"}
                />
              )}
            </div>

            <div>
              <h3 className="m-0 text-[18px] font-bold text-white">{title}</h3>
              <p className="m-0 mt-[3px] text-[12px] text-[#9b9ba4]">
                RHYTHM Store
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeWishlistModal}
            aria-label="Close modal"
            className="w-[34px] h-[34px] flex items-center justify-center bg-[#222228] border border-[#34343c] rounded-[9px] text-[#bbb] cursor-pointer hover:text-white hover:border-[#ff5145]"
          >
            <X size={16} />
          </button>
        </div>

        {product && (
          <div className="flex items-center gap-[14px] p-[12px] mb-[16px] bg-[#101013] border border-[#26262c] rounded-[12px]">
            {product.image && (
              <div className="w-[56px] h-[56px] shrink-0 rounded-[8px] bg-white p-[4px] overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name || "Product"}
                  className="w-full h-full object-contain"
                />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="m-0 text-[14px] font-semibold text-white truncate">
                {product.name}
              </p>
              {product.price !== undefined && (
                <p className="m-0 mt-[4px] text-[13px] font-bold text-[#ff5145]">
                  ₹{Number(product.price || 0).toLocaleString("en-IN")}
                </p>
              )}
            </div>
          </div>
        )}

        <p className="m-0 mb-[22px] text-[14px] text-[#c8c8d0] leading-[1.6]">
          {message}
        </p>

        <div className="flex gap-[10px]">
          <button
            type="button"
            onClick={closeWishlistModal}
            className="flex-1 py-[11px] px-[14px] bg-[#212126] border border-[#34343c] rounded-[9px] text-[#ddd] text-[13px] font-semibold cursor-pointer hover:border-[#666]"
          >
            Continue
          </button>

          {!isError && (
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="flex-1 py-[11px] px-[14px] bg-[#ff5145] border-0 rounded-[9px] text-white text-[13px] font-bold cursor-pointer flex items-center justify-center gap-[7px] hover:bg-[#e83d32]"
            >
              {isMovedToCart ? "Go to Cart" : "View Wishlist"}
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default WishlistModal;
