
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

// AUTHENTICATION PAGES

import Login from "./auth/login";
import Signup from "./auth/signup";
import ForgotPassword from "./auth/forgotpassword";
import ResetPassword from "./auth/resetpassword";
import OTP from "./auth/otp";

// WEBSITE PAGES

import Home from "./pages/home";
import Products from "./pages/products";
import Cart from "./pages/cart";
import ProductDetails from "./pages/productDetails";
import UserProfile from "./pages/userProfile";
import Wishlist from "./pages/wishlist";
import Checkout from "./pages/checkout";
import OrderSuccess from "./pages/orderSuccess";
import MyOrders from "./pages/myOrders";
import TrackOrders from "./pages/trackOrders";
import OrderDetails from "./pages/orderDetails";
import ReturnRequest from "./pages/returnRequest";
import ReturnDetails from "./pages/returnDetails";

// LAYOUT AND ROUTE PROTECTION

import MainLayout from "./components/MainLayout";
import ProtectedRoute from "./components/protectedRoute";
import GuestRoute from "./components/GuestRoute";
import ScrollToTop from "./components/ScrollToTop";
import WishlistModal from "./components/WishlistModal";
import AppModal from "./components/AppModal";
import ToastContainer from "./components/ToastContainer";

// ADMIN PAGES

import AdminLogin from "./admin/adminLogin";
import AdminProtectedRoute from "./admin/adminProtectedRoute";
import AdminLayout from "./admin/AdminLayout";
import AdminDashboard from "./admin/adminDashboard";
import AdminProducts from "./admin/adminProducts";
import AddProducts from "./admin/addProducts";
import AdminOrders from "./admin/adminOrders";
import AdminReturns from "./admin/adminReturns";
import AdminReturnDetails from "./admin/adminReturnDetails";
import AdminCoupons from "./admin/adminCoupons";
import UserManagement from "./admin/userManagement";

// MAIN APP

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <WishlistModal />
      <AppModal />
      <ToastContainer />
      <Routes>

        {/* DEFAULT ROUTE */}
        <Route
          path="/"
          element={<Navigate to="/home" replace />}
        />

        {/* AUTHENTICATION ROUTES */}

        <Route
          path="/login"
          element={
            <GuestRoute>
              <Login />
            </GuestRoute>
          }
        />

        <Route path="/signup" element={<Signup />} />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/resetpassword"
          element={<ResetPassword />}
        />

        <Route path="/otp" element={<OTP />} />

        <Route path="/verify-otp" element={<OTP />} />

        {/* ADMIN LOGIN */}

        <Route
          path="/admin-login"
          element={<AdminLogin />}
        />

        {/* ADMIN PROTECTED ROUTES */}

        <Route element={<AdminProtectedRoute />}>
          <Route element={<AdminLayout />}>
            {/* ADMIN DASHBOARD */}
            <Route
              path="/admin/dashboard"
              element={<AdminDashboard />}
            />

            {/* MANAGE PRODUCTS */}
            <Route
              path="/admin/products"
              element={<AdminProducts />}
            />

            {/* ADD PRODUCTS */}
            <Route
              path="/admin/add-products"
              element={<AddProducts />}
            />

            {/* MANAGE ORDERS */}
            <Route
              path="/admin/orders"
              element={<AdminOrders />}
            />

            {/* MANAGE RETURNS */}
            <Route
              path="/admin/returns"
              element={<AdminReturns />}
            />

            <Route
              path="/admin/returns/:id"
              element={<AdminReturnDetails />}
            />

            {/* MANAGE COUPONS */}
            <Route
              path="/admin/coupons"
              element={<AdminCoupons />}
            />

            {/* MANAGE CUSTOMERS */}
            <Route
              path="/admin/users"
              element={<UserManagement />}
            />
          </Route>
        </Route>

        {/* MAIN WEBSITE LAYOUT */}

        <Route element={<MainLayout />}>

          {/* PUBLIC WEBSITE ROUTES */}
          <Route
            path="/home"
            element={<Home />}
          />

          {/* PROTECTED USER ROUTES */}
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

            <Route
              path="/my-orders"
              element={<MyOrders />}
            />

            <Route
              path="/orders/:id"
              element={<OrderDetails />}
            />

            <Route
              path="/returns/request/:orderId"
              element={<ReturnRequest />}
            />

            <Route
              path="/returns/:id"
              element={<ReturnDetails />}
            />

            <Route
              path="/track-orders"
              element={<TrackOrders />}
            />

          </Route>
        </Route>

        {/* FALLBACK ROUTE */}
        <Route
          path="*"
          element={<Navigate to="/home" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
