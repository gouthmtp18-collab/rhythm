
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

// ========================================
// AUTHENTICATION PAGES
// ========================================

import Login from "./auth/login";
import Signup from "./auth/signup";
import ForgotPassword from "./auth/forgotpassword";
import ResetPassword from "./auth/resetpassword";
import OTP from "./auth/otp";

// ========================================
// WEBSITE PAGES
// ========================================

import Home from "./pages/home";
import Products from "./pages/products";
import Cart from "./pages/cart";
import ProductDetails from "./pages/productDetails";
import UserProfile from "./pages/userProfile";
import Wishlist from "./pages/wishlist";
import Checkout from "./pages/checkout";
import OrderSuccess from "./pages/orderSuccess";

// ========================================
// LAYOUT AND ROUTE PROTECTION
// ========================================

import MainLayout from "./components/MainLayout";
import ProtectedRoute from "./components/protectedRoute";
import GuestRoute from "./components/GuestRoute";

// ========================================
// ADMIN PAGES
// ========================================

import AddProducts from "./admin/addProducts";
import AdminLogin from "./admin/adminLogin";
import AdminProtectedRoute from "./admin/adminProtectedRoute";
import AdminDashboard from "./admin/adminDashboard";
import AdminProducts from "./admin/adminProducts";
import AdminOrders from "./admin/adminOrders";

// ========================================
// MAIN APP
// ========================================

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* ========================================
            ROOT REDIRECT
        ======================================== */}

        <Route
          path="/"
          element={<Navigate to="/home" replace />}
        />

        {/* ========================================
            AUTHENTICATION ROUTES
        ======================================== */}

        <Route
          path="/login"
          element={
            <GuestRoute>
              <Login />
            </GuestRoute>
          }
        />

        <Route
          path="/signup"
          element={<Signup />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/resetpassword"
          element={<ResetPassword />}
        />

        <Route
          path="/otp"
          element={<OTP />}
        />

        {/* ========================================
            ADMIN LOGIN
        ======================================== */}

        <Route
          path="/admin-login"
          element={<AdminLogin />}
        />

        {/* ========================================
            PROTECTED ADMIN ROUTES
        ======================================== */}

        <Route element={<AdminProtectedRoute />}>

          {/* Admin Dashboard */}
          <Route
            path="/admin/dashboard"
            element={<AdminDashboard />}
          />

          {/* Admin Products */}
          <Route
            path="/admin/products"
            element={<AdminProducts />}
          />

          {/* Add Product */}
          <Route
            path="/admin/add-products"
            element={<AddProducts />}
          />

          {/* Admin Orders */}
          <Route
            path="/admin/orders"
            element={<AdminOrders />}
          />

        </Route>

        {/* ========================================
            MAIN WEBSITE LAYOUT
        ======================================== */}

        <Route element={<MainLayout />}>

          {/* Public Home Page */}
          <Route
            path="/home"
            element={<Home />}
          />

          {/* ========================================
              PROTECTED USER ROUTES
          ======================================== */}

          <Route element={<ProtectedRoute />}>

            <Route
              path="/products"
              element={<Products />}
            />

            <Route
              path="/product/:id"
              element={<ProductDetails />}
            />

            <Route
              path="/cart"
              element={<Cart />}
            />

            <Route
              path="/checkout"
              element={<Checkout />}
            />

            {/* Order Success */}
            <Route
              path="/order-success"
              element={<OrderSuccess />}
            />

            <Route
              path="/wishlist"
              element={<Wishlist />}
            />

            <Route
              path="/profile"
              element={<UserProfile />}
            />

          </Route>

        </Route>

      </Routes>
    </BrowserRouter>
  );
}

export default App;
