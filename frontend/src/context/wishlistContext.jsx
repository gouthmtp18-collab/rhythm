import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  clearCustomerSession,
  isTokenExpired,
  parseJsonResponse,
} from "./apiHelper";

const WishlistContext = createContext();

const API_URL = "http://localhost:5000/api/wishlist";

const extractProductId = (item) => {
  if (!item) return "";
  if (typeof item === "string") return item;
  const prod = item.product || item;
  return String(prod?._id || prod?.id || item?.productId?._id || item?.productId || "");
};

export function WishlistProvider({ children }) {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mutatingIds, setMutatingIds] = useState({});
  const [modalState, setModalState] = useState(null);

  const closeWishlistModal = useCallback(() => {
    setModalState(null);
  }, []);

  const showWishlistModal = useCallback((payload) => {
    setModalState(payload);
  }, []);

  const fetchWishlist = useCallback(async () => {
    const token = localStorage.getItem("rhythm-token");
    if (!token || isTokenExpired(token)) {
      setWishlistItems([]);
      return [];
    }

    try {
      setLoading(true);
      const response = await fetch(API_URL, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        clearCustomerSession();
        setWishlistItems([]);
        return [];
      }

      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) {
        return [];
      }

      const items = (data.wishlist || data.products || []).filter(Boolean);
      setWishlistItems(items);
      return items;
    } catch (error) {
      console.error("Fetch wishlist error:", error);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWishlist();

    const handleSessionSync = () => {
      fetchWishlist();
    };

    window.addEventListener("profileUpdated", handleSessionSync);
    window.addEventListener("storage", handleSessionSync);

    return () => {
      window.removeEventListener("profileUpdated", handleSessionSync);
      window.removeEventListener("storage", handleSessionSync);
    };
  }, [fetchWishlist]);

  const wishlistIds = useMemo(
    () => wishlistItems.map((item) => extractProductId(item)).filter(Boolean),
    [wishlistItems]
  );

  const isInWishlist = useCallback(
    (productId) => {
      const target = String(productId || "");
      return Boolean(target && wishlistIds.includes(target));
    },
    [wishlistIds]
  );

  const addToWishlist = useCallback(async (product, { openModal = true } = {}) => {
    const productId = extractProductId(product);
    if (!productId) return { ok: false, reason: "INVALID_ID" };

    const token = localStorage.getItem("rhythm-token");
    if (!token || isTokenExpired(token)) {
      return { ok: false, reason: "UNAUTHORIZED" };
    }

    setMutatingIds((prev) => ({ ...prev, [productId]: true }));
    try {
      const response = await fetch(`${API_URL}/${productId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        clearCustomerSession();
        setWishlistItems([]);
        return { ok: false, reason: "UNAUTHORIZED" };
      }

      const data = await parseJsonResponse(response);
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to add product to wishlist");
      }

      const updated = (data.wishlist || []).filter(Boolean);
      setWishlistItems(updated);

      if (openModal) {
        setModalState({
          type: "added",
          title: "Added to Wishlist",
          message: `${product?.name || "Product"} has been saved to your wishlist.`,
          product,
        });
      }

      return { ok: true, wishlist: updated };
    } catch (error) {
      if (openModal) {
        setModalState({
          type: "error",
          title: "Wishlist Notice",
          message: error.message || "Unable to add product to wishlist.",
          product,
        });
      }
      return { ok: false, message: error.message };
    } finally {
      setMutatingIds((prev) => ({ ...prev, [productId]: false }));
    }
  }, []);

  const removeFromWishlist = useCallback(
    async (productOrId, { openModal = false, modalTitle, modalMessage } = {}) => {
      const productId = extractProductId(productOrId);
      const productObj =
        typeof productOrId === "object" && productOrId !== null
          ? productOrId.product || productOrId
          : null;

      if (!productId) return { ok: false, reason: "INVALID_ID" };

      const token = localStorage.getItem("rhythm-token");
      if (!token || isTokenExpired(token)) {
        return { ok: false, reason: "UNAUTHORIZED" };
      }

      setMutatingIds((prev) => ({ ...prev, [productId]: true }));
      try {
        const response = await fetch(`${API_URL}/${productId}`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401) {
          clearCustomerSession();
          setWishlistItems([]);
          return { ok: false, reason: "UNAUTHORIZED" };
        }

        const data = await parseJsonResponse(response);
        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to remove product from wishlist"
          );
        }

        const updated = (data.wishlist || []).filter(Boolean);
        setWishlistItems(updated);

        if (openModal) {
          setModalState({
            type: "removed",
            title: modalTitle || "Removed from Wishlist",
            message:
              modalMessage ||
              `${
                productObj?.name || "Product"
              } has been removed from your wishlist.`,
            product: productObj,
          });
        }

        return { ok: true, wishlist: updated };
      } catch (error) {
        if (openModal) {
          setModalState({
            type: "error",
            title: "Wishlist Notice",
            message: error.message || "Unable to remove product from wishlist.",
            product: productObj,
          });
        }
        return { ok: false, message: error.message };
      } finally {
        setMutatingIds((prev) => ({ ...prev, [productId]: false }));
      }
    },
    []
  );

  const toggleWishlistItem = useCallback(
    async (product) => {
      const productId = extractProductId(product);
      if (!productId) return { ok: false, reason: "INVALID_ID" };

      if (wishlistIds.includes(productId)) {
        return removeFromWishlist(product, { openModal: true });
      }
      return addToWishlist(product, { openModal: true });
    },
    [addToWishlist, removeFromWishlist, wishlistIds]
  );

  const wishlistCount = wishlistItems.length;

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        wishlistIds,
        wishlistCount,
        loading,
        mutatingIds,
        modalState,
        fetchWishlist,
        isInWishlist,
        addToWishlist,
        removeFromWishlist,
        toggleWishlistItem,
        showWishlistModal,
        closeWishlistModal,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}
