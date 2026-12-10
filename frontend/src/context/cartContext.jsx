import {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";
import { useToast } from "./toastContext";

export const MAX_CART_LIMIT = 5;

// Create Cart Context
const CartContext = createContext();

const getCartItemKey = (item) =>
  String(item?._id ?? item?.id ?? "");

const getTotalQuantity = (items) =>
  items.reduce((total, item) => total + Number(item.quantity || 0), 0);

// Cart Provider
export function CartProvider({ children }) {
  const { showToast } = useToast();

  // Load cart items from localStorage
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem("rhythm-cart");
      const parsed = savedCart ? JSON.parse(savedCart) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Save cart items whenever they change
  useEffect(() => {
    localStorage.setItem(
      "rhythm-cart",
      JSON.stringify(cartItems)
    );
  }, [cartItems]);

  // Add product to cart (max 5 total products per user cart)
  const addToCart = (product, quantityToAdd = 1) => {
    const productKey = getCartItemKey(product);
    const amount = Math.max(1, Math.floor(Number(quantityToAdd || 1)));
    if (!productKey) return { ok: false, reason: "INVALID_PRODUCT" };

    const currentTotal = getTotalQuantity(cartItems);
    const remainingSlots = MAX_CART_LIMIT - currentTotal;

    if (remainingSlots <= 0) {
      showToast({
        type: "error",
        title: "Cart Limit Reached",
        message: `You can add a maximum of ${MAX_CART_LIMIT} products to your cart.`,
      });
      return { ok: false, reason: "CART_LIMIT" };
    }

    if (amount > remainingSlots) {
      showToast({
        type: "error",
        title: "Cart Limit Exceeded",
        message: `Maximum ${MAX_CART_LIMIT} products allowed in cart. You can add ${remainingSlots} more.`,
      });
      return { ok: false, reason: "CART_LIMIT" };
    }

    const existing = cartItems.find(
      (item) => getCartItemKey(item) === productKey
    );
    const maxStock =
      typeof existing?.stock === "number"
        ? existing.stock
        : typeof product.stock === "number"
        ? product.stock
        : Infinity;

    const currentItemQty = Number(existing?.quantity || 0);
    if (currentItemQty + amount > maxStock) {
      showToast({
        type: "error",
        title: "Stock Limit Reached",
        message:
          maxStock <= 0
            ? `${product.name || "Product"} is currently out of stock.`
            : `Only ${maxStock} unit(s) available in stock for ${
                product.name || "this product"
              }.`,
      });
      return { ok: false, reason: "OUT_OF_STOCK" };
    }

    setCartItems((previousItems) => {
      const prevTotal = getTotalQuantity(previousItems);
      if (prevTotal + amount > MAX_CART_LIMIT) {
        return previousItems;
      }

      const existingProduct = previousItems.find(
        (item) => getCartItemKey(item) === productKey
      );

      if (existingProduct) {
        const prevMaxStock =
          typeof existingProduct.stock === "number"
            ? existingProduct.stock
            : typeof product.stock === "number"
            ? product.stock
            : Infinity;

        if (existingProduct.quantity + amount > prevMaxStock) {
          return previousItems;
        }

        return previousItems.map((item) =>
          getCartItemKey(item) === productKey
            ? {
                ...item,
                quantity: item.quantity + amount,
              }
            : item
        );
      }

      if (typeof product.stock === "number" && product.stock < amount) {
        return previousItems;
      }

      return [
        ...previousItems,
        {
          ...product,
          quantity: amount,
        },
      ];
    });

    return { ok: true };
  };

  // Increase quantity (enforces max 5 total products in cart)
  const increaseQuantity = (id) => {
    const targetKey = String(id ?? "");
    if (!targetKey) return { ok: false };

    const currentTotal = getTotalQuantity(cartItems);
    if (currentTotal >= MAX_CART_LIMIT) {
      showToast({
        type: "error",
        title: "Cart Limit Reached",
        message: `You can add a maximum of ${MAX_CART_LIMIT} products to your cart.`,
      });
      return { ok: false, reason: "CART_LIMIT" };
    }

    const targetItem = cartItems.find(
      (item) => getCartItemKey(item) === targetKey
    );
    const maxStock =
      typeof targetItem?.stock === "number" ? targetItem.stock : Infinity;
    if (targetItem && targetItem.quantity >= maxStock) {
      showToast({
        type: "error",
        title: "Stock Limit Reached",
        message: `Maximum available stock (${maxStock}) reached.`,
      });
      return { ok: false, reason: "OUT_OF_STOCK" };
    }

    setCartItems((previousItems) => {
      if (getTotalQuantity(previousItems) >= MAX_CART_LIMIT) {
        return previousItems;
      }

      return previousItems.map((item) => {
        if (getCartItemKey(item) !== targetKey) return item;

        const itemMaxStock =
          typeof item.stock === "number" ? item.stock : Infinity;
        if (item.quantity >= itemMaxStock) return item;

        return {
          ...item,
          quantity: item.quantity + 1,
        };
      });
    });

    return { ok: true };
  };

  // Decrease quantity
  const decreaseQuantity = (id) => {
    const targetKey = String(id ?? "");
    if (!targetKey) return;

    setCartItems((previousItems) =>
      previousItems
        .map((item) =>
          getCartItemKey(item) === targetKey
            ? {
                ...item,
                quantity: item.quantity - 1,
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  // Remove product from cart
  const removeFromCart = (id) => {
    const targetKey = String(id ?? "");
    if (!targetKey) return;

    setCartItems((previousItems) =>
      previousItems.filter(
        (item) => getCartItemKey(item) !== targetKey
      )
    );
  };

  // Clear entire cart
  const clearCart = () => {
    setCartItems([]);
  };

  // Calculate total quantity
  const cartCount = getTotalQuantity(cartItems);

  // Calculate total price
  const cartTotal = cartItems.reduce(
    (total, item) =>
      total + Number(item.price || 0) * Number(item.quantity || 0),
    0
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        increaseQuantity,
        decreaseQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartTotal,
        maxCartLimit: MAX_CART_LIMIT,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

// Custom Hook
export function useCart() {
  return useContext(CartContext);
}
