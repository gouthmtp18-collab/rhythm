
import React from "react";
import ReactDOM from "react-dom/client";

import "./style/tailwind.css";
import App from "./App";
import { CartProvider } from "./context/cartContext";
import { WishlistProvider } from "./context/wishlistContext";
import { ModalProvider } from "./context/modalContext";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ModalProvider>
      <CartProvider>
        <WishlistProvider>
          <App />
        </WishlistProvider>
      </CartProvider>
    </ModalProvider>
  </React.StrictMode>
);
