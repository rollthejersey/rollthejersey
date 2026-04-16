import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AdminRoute from "@/components/auth/AdminRoute";
import MainLayout from "@/components/layout/MainLayout";
import PageLoadingOverlay from "@/components/layout/PageLoadingOverlay";

import Index from "./pages/Index";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Category from "./pages/Category";
import League from "./pages/League";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Profile from "./pages/account/Profile";
import Orders from "./pages/account/Orders";
import Wishlist from "./pages/account/Wishlist";
import Addresses from "./pages/account/Addresses";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminProducts from "./pages/admin/Products";
import AdminOrders from "./pages/admin/Orders";
import AdminCategories from "./pages/admin/Categories";
import AdminCustomers from "./pages/admin/Customers";
import AdminBrands from "./pages/admin/Brands";
import AdminLeagues from "./pages/admin/Leagues";
import AdminTeams from "./pages/admin/Teams";
import AdminCountries from "./pages/admin/Countries";
import AdminReviews from "./pages/admin/Reviews";
import AdminBlog from "./pages/admin/Blog";
import AdminCoupons from "./pages/admin/Coupons";
import AdminLandingPage from "./pages/admin/LandingPage";
import AdminNavigation from "./pages/admin/NavigationAdmin";
import AdminFooter from "./pages/admin/FooterAdmin";
import AdminPages from "./pages/admin/PagesAdmin";
import AdminMedia from "./pages/admin/Media";
import AdminFilters from "./pages/admin/FiltersAdmin";

import AdminBot from "./pages/admin/BotAdmin";
import AdminNotices from "./pages/admin/Notices";
import AdminSocialLinks from "./pages/admin/SocialLinksAdmin";
import AdminSEO from "./pages/admin/SEOAdmin";
import AdminProductEdit from "./pages/admin/ProductEdit";
import Shop from "./pages/Shop";
import StaticPage from "./pages/StaticPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <PageLoadingOverlay />
          <Routes>
            {/* Auth (no layout) */}
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Storefront with MainLayout */}
            <Route path="/" element={<MainLayout><Index /></MainLayout>} />
            <Route path="/category/:slug" element={<MainLayout><Category /></MainLayout>} />
            <Route path="/league/:slug" element={<MainLayout><League /></MainLayout>} />
            <Route path="/shop" element={<MainLayout><Shop /></MainLayout>} />
            <Route path="/product/:slug" element={<MainLayout><ProductDetail /></MainLayout>} />
            <Route path="/cart" element={<MainLayout><Cart /></MainLayout>} />
            <Route path="/checkout" element={<MainLayout><ProtectedRoute><Checkout /></ProtectedRoute></MainLayout>} />
            <Route path="/pages/:slug" element={<StaticPage />} />

            {/* Account (protected) */}
            <Route path="/account/profile" element={<MainLayout><ProtectedRoute><Profile /></ProtectedRoute></MainLayout>} />
            <Route path="/account/orders" element={<MainLayout><ProtectedRoute><Orders /></ProtectedRoute></MainLayout>} />
            <Route path="/account/wishlist" element={<MainLayout><ProtectedRoute><Wishlist /></ProtectedRoute></MainLayout>} />
            <Route path="/account/addresses" element={<MainLayout><ProtectedRoute><Addresses /></ProtectedRoute></MainLayout>} />

            {/* Admin (admin role required) — URL: /rtj-admin */}
            <Route path="/rtj-admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/rtj-admin/products" element={<AdminRoute><AdminProducts /></AdminRoute>} />
            <Route path="/rtj-admin/products/:id" element={<AdminRoute><AdminProductEdit /></AdminRoute>} />
            <Route path="/rtj-admin/orders" element={<AdminRoute><AdminOrders /></AdminRoute>} />
            <Route path="/rtj-admin/categories" element={<AdminRoute><AdminCategories /></AdminRoute>} />
            <Route path="/rtj-admin/customers" element={<AdminRoute><AdminCustomers /></AdminRoute>} />
            <Route path="/rtj-admin/brands" element={<AdminRoute><AdminBrands /></AdminRoute>} />
            <Route path="/rtj-admin/leagues" element={<AdminRoute><AdminLeagues /></AdminRoute>} />
            <Route path="/rtj-admin/teams" element={<AdminRoute><AdminTeams /></AdminRoute>} />
            <Route path="/rtj-admin/countries" element={<AdminRoute><AdminCountries /></AdminRoute>} />
            <Route path="/rtj-admin/reviews" element={<AdminRoute><AdminReviews /></AdminRoute>} />
            <Route path="/rtj-admin/blog" element={<AdminRoute><AdminBlog /></AdminRoute>} />
            <Route path="/rtj-admin/coupons" element={<AdminRoute><AdminCoupons /></AdminRoute>} />
            <Route path="/rtj-admin/landing-page" element={<AdminRoute><AdminLandingPage /></AdminRoute>} />
            <Route path="/rtj-admin/navigation" element={<AdminRoute><AdminNavigation /></AdminRoute>} />
            <Route path="/rtj-admin/footer" element={<AdminRoute><AdminFooter /></AdminRoute>} />
            <Route path="/rtj-admin/pages" element={<AdminRoute><AdminPages /></AdminRoute>} />
            <Route path="/rtj-admin/media" element={<AdminRoute><AdminMedia /></AdminRoute>} />
            <Route path="/rtj-admin/filters" element={<AdminRoute><AdminFilters /></AdminRoute>} />
            <Route path="/rtj-admin/seo" element={<AdminRoute><AdminSEO /></AdminRoute>} />
            <Route path="/rtj-admin/bot" element={<AdminRoute><AdminBot /></AdminRoute>} />
            <Route path="/rtj-admin/notices" element={<AdminRoute><AdminNotices /></AdminRoute>} />
            <Route path="/rtj-admin/social-links" element={<AdminRoute><AdminSocialLinks /></AdminRoute>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
