import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { get as idbGet, set as idbSet, del as idbDel } from "idb-keyval";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { lazy, Suspense } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AdminRoute from "@/components/auth/AdminRoute";
import MainLayout from "@/components/layout/MainLayout";
import PageLoadingOverlay from "@/components/layout/PageLoadingOverlay";
import ScrollToTop from "@/components/ScrollToTop";

import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

const Auth = lazy(() => import("./pages/Auth"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Category = lazy(() => import("./pages/Category"));
const League = lazy(() => import("./pages/League"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Profile = lazy(() => import("./pages/account/Profile"));
const Orders = lazy(() => import("./pages/account/Orders"));
const Wishlist = lazy(() => import("./pages/account/Wishlist"));
const Addresses = lazy(() => import("./pages/account/Addresses"));
const Shop = lazy(() => import("./pages/Shop"));
const StaticPage = lazy(() => import("./pages/StaticPage"));
const FAQPage = lazy(() => import("./pages/FAQ"));
const Contact = lazy(() => import("./pages/Contact"));
const BlogIndex = lazy(() => import("./pages/BlogIndex"));
const BlogPost = lazy(() => import("./pages/BlogPost"));

const AdminDashboard = lazy(() => import("./pages/admin/Dashboard"));
const AdminProducts = lazy(() => import("./pages/admin/Products"));
const AdminOrders = lazy(() => import("./pages/admin/Orders"));
const AdminCategories = lazy(() => import("./pages/admin/Categories"));
const AdminCustomers = lazy(() => import("./pages/admin/Customers"));
const AdminBrands = lazy(() => import("./pages/admin/Brands"));
const AdminLeagues = lazy(() => import("./pages/admin/Leagues"));
const AdminTeams = lazy(() => import("./pages/admin/Teams"));
const AdminCountries = lazy(() => import("./pages/admin/Countries"));
const AdminReviews = lazy(() => import("./pages/admin/Reviews"));
const AdminBlog = lazy(() => import("./pages/admin/Blog"));
const AdminCoupons = lazy(() => import("./pages/admin/Coupons"));
const AdminLandingPage = lazy(() => import("./pages/admin/LandingPage"));
const AdminNavigation = lazy(() => import("./pages/admin/NavigationAdmin"));
const AdminFooter = lazy(() => import("./pages/admin/FooterAdmin"));
const AdminPages = lazy(() => import("./pages/admin/PagesAdmin"));
const AdminMedia = lazy(() => import("./pages/admin/Media"));
const AdminFilters = lazy(() => import("./pages/admin/FiltersAdmin"));
const AdminBot = lazy(() => import("./pages/admin/BotAdmin"));
const AdminNotices = lazy(() => import("./pages/admin/Notices"));
const AdminSocialLinks = lazy(() => import("./pages/admin/SocialLinksAdmin"));
const AdminSEO = lazy(() => import("./pages/admin/SEOAdmin"));
const AdminFAQ = lazy(() => import("./pages/admin/FAQAdmin"));
const AdminProductEdit = lazy(() => import("./pages/admin/ProductEdit"));
const AdminEmailsInbox = lazy(() => import("./pages/admin/EmailsInbox"));
const AdminContactPage = lazy(() => import("./pages/admin/ContactPageAdmin"));
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminInfo = lazy(() => import("./pages/admin/AdminInfo"));
const AdminFixtures = lazy(() => import("./pages/admin/FixturesAdmin"));
const AdminPaymentMethods = lazy(() => import("./pages/admin/PaymentMethodsAdmin"));
const AdminImageOptimization = lazy(() => import("./pages/admin/ImageOptimization"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 60 * 1000,
      gcTime: 24 * 60 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
      retry: 1,
    },
  },
});

// Keep fetched data in IndexedDB (large, non-blocking) so returning to a page
// or reloading the site renders from cache instantly instead of refetching.
const persister = createAsyncStoragePersister({
  key: "rtj-query-cache",
  throttleTime: 1000,
  storage: {
    getItem: (key) => idbGet(key).then((v) => (v === undefined ? null : (v as string))),
    setItem: (key, value) => idbSet(key, value),
    removeItem: (key) => idbDel(key),
  },
});

const buildId = import.meta.env.MODE + "-" + (import.meta.env.VITE_BUILD_ID ?? "1");

const App = () => (
  <PersistQueryClientProvider
    client={queryClient}
    persistOptions={{ persister, maxAge: 24 * 60 * 60 * 1000, buster: buildId }}
  >
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <Suspense fallback={<PageLoadingOverlay />}>
            <Routes>
              <Route path="/auth" element={<Auth />} />
              <Route path="/reset-password" element={<ResetPassword />} />

              <Route path="/" element={<MainLayout><Index /></MainLayout>} />
              <Route path="/home" element={<Navigate to="/" replace />} />
              <Route path="/index" element={<Navigate to="/" replace />} />
              <Route path="/index.html" element={<Navigate to="/" replace />} />
              <Route path="/category/:slug" element={<MainLayout><Category /></MainLayout>} />
              <Route path="/league/:slug" element={<MainLayout><League /></MainLayout>} />
              <Route path="/shop" element={<MainLayout><Shop /></MainLayout>} />
              <Route path="/product/:slug" element={<MainLayout><ProductDetail /></MainLayout>} />
              <Route path="/cart" element={<MainLayout><Cart /></MainLayout>} />
              <Route path="/checkout" element={<MainLayout><ProtectedRoute><Checkout /></ProtectedRoute></MainLayout>} />
              <Route path="/pages/:slug" element={<StaticPage />} />
              <Route path="/faq" element={<MainLayout><FAQPage /></MainLayout>} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/pages/contact-us" element={<Contact />} />
              <Route path="/pages/contact" element={<Contact />} />
              <Route path="/blog" element={<MainLayout><BlogIndex /></MainLayout>} />
              <Route path="/blog/:slug" element={<MainLayout><BlogPost /></MainLayout>} />

              <Route path="/account/profile" element={<MainLayout><ProtectedRoute><Profile /></ProtectedRoute></MainLayout>} />
              <Route path="/account/orders" element={<MainLayout><ProtectedRoute><Orders /></ProtectedRoute></MainLayout>} />
              <Route path="/account/wishlist" element={<MainLayout><ProtectedRoute><Wishlist /></ProtectedRoute></MainLayout>} />
              <Route path="/account/addresses" element={<MainLayout><ProtectedRoute><Addresses /></ProtectedRoute></MainLayout>} />

              <Route path="/rtj-admin/login" element={<AdminLogin />} />
              <Route path="/rtj-admin/info" element={<AdminRoute><AdminInfo /></AdminRoute>} />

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
              <Route path="/rtj-admin/image-optimization" element={<AdminRoute><AdminImageOptimization /></AdminRoute>} />
              <Route path="/rtj-admin/bot" element={<AdminRoute><AdminBot /></AdminRoute>} />
              <Route path="/rtj-admin/notices" element={<AdminRoute><AdminNotices /></AdminRoute>} />
              <Route path="/rtj-admin/social-links" element={<AdminRoute><AdminSocialLinks /></AdminRoute>} />
              <Route path="/rtj-admin/faqs" element={<AdminRoute><AdminFAQ /></AdminRoute>} />
              <Route path="/rtj-admin/emails" element={<AdminRoute><AdminEmailsInbox /></AdminRoute>} />
              <Route path="/rtj-admin/emails/contact-page" element={<AdminRoute><AdminContactPage /></AdminRoute>} />
              <Route path="/rtj-admin/fixtures" element={<AdminRoute><AdminFixtures /></AdminRoute>} />
              <Route path="/rtj-admin/payment-methods" element={<AdminRoute><AdminPaymentMethods /></AdminRoute>} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </PersistQueryClientProvider>
);

export default App;
