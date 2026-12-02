
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

// Authentication pages
import Login from "./auth/login";
import Signup from "./auth/signup";
import ForgotPassword from "./auth/forgotpassword";
import ResetPassword from "./auth/resetpassword";
import OTP from "./auth/otp";

// Website pages
import Home from "./pages/home";
import Products from "./pages/products";
import Cart from "./pages/cart";
import ProductDetails from "./pages/productDetails";
import UserProfile from "./pages/userProfile";
import Wishlist from "./pages/wishlist";
import Checkout from "./pages/checkout";
import OrderSuccess from "./pages/orderSuccess";
// Layout and route protection
import MainLayout from "./components/MainLayout";
import ProtectedRoute from "./components/protectedRoute";
import GuestRoute from "./components/GuestRoute";

// Admin pages
import AddProducts from "./admin/addProducts";
import AdminLogin from "./admin/adminLogin";
import AdminProtectedRoute from "./admin/adminProtectedRoute";
import AdminDashboard from "./admin/adminDashboard";
import AdminProducts from "./admin/adminProducts";
import AdminOrders from "./admin/adminOrders";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Redirect root to home */}
        <Route
          path="/"
          element={<Navigate to="/home" replace />}
        />

        {/* Authentication pages */}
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

        {/* Admin login - separate from website layout */}
        <Route
          path="/admin-login"
          element={<AdminLogin />}
        />
         <Route
    path="/admin/dashboard"
    element={<AdminDashboard />}
  />
 <Route
  path="/admin/products"
  element={<AdminProducts />}
/>

        {/* Protected admin pages */}
        <Route element={<AdminProtectedRoute />}>
          <Route
            path="/admin/add-products"
            element={<AddProducts />}
          />
        </Route>
        

        {/* Main website layout */}
        <Route element={<MainLayout />}>

          {/* Public home page */}
          <Route
            path="/home"
            element={<Home />}
          />

          {/* Protected user pages */}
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
            <Route path="/checkout" element={<Checkout />} />
            <Route
           path="/order-success"
            element={<OrderSuccess />} />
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
