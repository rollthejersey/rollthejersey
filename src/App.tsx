import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import MainLayout from "@/components/layout/MainLayout";
import RouteLoadingBar from "@/components/layout/RouteLoadingBar";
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

import AdminEmails from "./pages/admin/EmailsAdmin";
import AdminSettings from "./pages/admin/SettingsAdmin";
import AdminNotices from "./pages/admin/Notices";
import AdminSocialLinks from "./pages/admin/SocialLinksAdmin";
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
          <RouteLoadingBar />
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

            {/* Admin (protected) */}
            <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/products" element={<ProtectedRoute><AdminProducts /></ProtectedRoute>} />
            <Route path="/admin/orders" element={<ProtectedRoute><AdminOrders /></ProtectedRoute>} />
            <Route path="/admin/categories" element={<ProtectedRoute><AdminCategories /></ProtectedRoute>} />
            <Route path="/admin/customers" element={<ProtectedRoute><AdminCustomers /></ProtectedRoute>} />
            <Route path="/admin/brands" element={<ProtectedRoute><AdminBrands /></ProtectedRoute>} />
            <Route path="/admin/leagues" element={<ProtectedRoute><AdminLeagues /></ProtectedRoute>} />
            <Route path="/admin/teams" element={<ProtectedRoute><AdminTeams /></ProtectedRoute>} />
            <Route path="/admin/countries" element={<ProtectedRoute><AdminCountries /></ProtectedRoute>} />
            <Route path="/admin/reviews" element={<ProtectedRoute><AdminReviews /></ProtectedRoute>} />
            <Route path="/admin/blog" element={<ProtectedRoute><AdminBlog /></ProtectedRoute>} />
            <Route path="/admin/coupons" element={<ProtectedRoute><AdminCoupons /></ProtectedRoute>} />
            <Route path="/admin/landing-page" element={<ProtectedRoute><AdminLandingPage /></ProtectedRoute>} />
            <Route path="/admin/navigation" element={<ProtectedRoute><AdminNavigation /></ProtectedRoute>} />
            <Route path="/admin/footer" element={<ProtectedRoute><AdminFooter /></ProtectedRoute>} />
            <Route path="/admin/pages" element={<ProtectedRoute><AdminPages /></ProtectedRoute>} />
            <Route path="/admin/media" element={<ProtectedRoute><AdminMedia /></ProtectedRoute>} />
            <Route path="/admin/filters" element={<ProtectedRoute><AdminFilters /></ProtectedRoute>} />
            
            <Route path="/admin/emails" element={<ProtectedRoute><AdminEmails /></ProtectedRoute>} />
            <Route path="/admin/settings" element={<ProtectedRoute><AdminSettings /></ProtectedRoute>} />
            <Route path="/admin/notices" element={<ProtectedRoute><AdminNotices /></ProtectedRoute>} />
            <Route path="/admin/social-links" element={<ProtectedRoute><AdminSocialLinks /></ProtectedRoute>} />
            <Route path="/admin/products/:id" element={<ProtectedRoute><AdminProductEdit /></ProtectedRoute>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
