
import {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";

// Create Cart Context
const CartContext = createContext();

const getCartItemKey = (item) =>
  String(item?._id ?? item?.id ?? "");

// Cart Provider
export function CartProvider({ children }) {

  // Load cart items from localStorage
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem("rhythm-cart");

      return savedCart ? JSON.parse(savedCart) : [];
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

  // Add product to cart
  const addToCart = (product) => {
    const productKey = getCartItemKey(product);
    if (!productKey) return;

    setCartItems((previousItems) => {
      const existingProduct = previousItems.find(
        (item) => getCartItemKey(item) === productKey
      );

      // If product already exists
      if (existingProduct) {
        const maxStock =
          typeof existingProduct.stock === "number"
            ? existingProduct.stock
            : typeof product.stock === "number"
            ? product.stock
            : Infinity;

        if (existingProduct.quantity >= maxStock) {
          return previousItems;
        }

        return previousItems.map((item) =>
          getCartItemKey(item) === productKey
            ? {
                ...item,
                quantity: item.quantity + 1,
              }
            : item
        );
      }

      if (typeof product.stock === "number" && product.stock <= 0) {
        return previousItems;
      }

      // Add new product
      return [
        ...previousItems,
        {
          ...product,
          quantity: 1,
        },
      ];
    });
  };

  // Increase quantity
  const increaseQuantity = (id) => {
    const targetKey = String(id ?? "");
    if (!targetKey) return;

    setCartItems((previousItems) =>
      previousItems.map((item) => {
        if (getCartItemKey(item) !== targetKey) return item;

        const maxStock =
          typeof item.stock === "number" ? item.stock : Infinity;
        if (item.quantity >= maxStock) return item;

        return {
          ...item,
          quantity: item.quantity + 1,
        };
      })
    );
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
  const cartCount = cartItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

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
