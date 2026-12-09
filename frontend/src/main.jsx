
import React from "react";
import ReactDOM from "react-dom/client";

import "./style/tailwind.css";
import App from "./App";
import { CartProvider } from "./context/cartContext";
import { WishlistProvider } from "./context/wishlistContext";
import { ModalProvider } from "./context/modalContext";
import { ToastProvider } from "./context/toastContext";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ToastProvider>
      <ModalProvider>
        <CartProvider>
          <WishlistProvider>
            <App />
          </WishlistProvider>
        </CartProvider>
      </ModalProvider>
    </ToastProvider>
  </React.StrictMode>
);
