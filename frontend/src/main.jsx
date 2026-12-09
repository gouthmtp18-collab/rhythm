
import React from "react";
import ReactDOM from "react-dom/client";

import "./style/tailwind.css";
import App from "./App";
import { CartProvider } from "./context/cartContext";
import { WishlistProvider } from "./context/wishlistContext";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <CartProvider>
      <WishlistProvider>
        <App />
      </WishlistProvider>
    </CartProvider>
  </React.StrictMode>
);
