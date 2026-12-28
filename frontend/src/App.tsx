import { BrowserRouter, Link, MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import AdminLayout from "./components/AdminLayout";
import { PublicLayout } from "./components/public";
import SellerLayout from "./components/SellerLayout";
import { EmptyState, ToastProvider } from "./components/ui";
import { AuthProvider } from "./lib/auth";
import Feedback from "./pages/Feedback";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Products from "./pages/Products";
import ShopDetail from "./pages/ShopDetail";
import Shops from "./pages/Shops";
import AdminDashboard from "./pages/admin/Dashboard";
import FeedbackList from "./pages/admin/FeedbackList";
import AdminProducts from "./pages/admin/Products";
import Reviews from "./pages/admin/Reviews";
import Sellers from "./pages/admin/Sellers";
import ShopForm from "./pages/admin/ShopForm";
import AdminShops from "./pages/admin/Shops";
import Templates from "./pages/admin/Templates";
import MyProducts from "./pages/seller/MyProducts";
import MyReviews from "./pages/seller/MyReviews";
import ShopInfo from "./pages/seller/ShopInfo";
import Today from "./pages/seller/Today";

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Hosted demo only: links meant for a new tab open inside the demo instead, since the demo has no URL of its own. */
function DemoLinks() {
  const nav = useNavigate();
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a");
      const href = a?.getAttribute("href") ?? "";
      if (a && a.target === "_blank" && href.startsWith("/") && !href.startsWith("/uploads")) { e.preventDefault(); nav(href); }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [nav]);
  return null;
}

const DEMO = !!import.meta.env.VITE_DEMO;
const Router = DEMO ? MemoryRouter : BrowserRouter;

function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <EmptyState title="That page doesn't exist" action={<Link to="/" className="btn-primary">Go to the marketplace</Link>}>Check the address, or head back to the home page.</EmptyState>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <ToastProvider>
          <ScrollTop />
          {DEMO && <DemoLinks />}
          <Routes>
            <Route element={<PublicLayout />}>
              <Route index element={<Home />} />
              <Route path="shops" element={<Shops />} />
              <Route path="shops/:slug" element={<ShopDetail />} />
              <Route path="products" element={<Products />} />
              <Route path="feedback" element={<Feedback />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="login" element={<Login />} />
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="shops" element={<AdminShops />} />
              <Route path="shops/new" element={<ShopForm />} />
              <Route path="shops/:id" element={<ShopForm />} />
              <Route path="templates" element={<Templates />} />
              <Route path="sellers" element={<Sellers />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="reviews" element={<Reviews />} />
              <Route path="feedback" element={<FeedbackList />} />
            </Route>
            <Route path="seller" element={<SellerLayout />}>
              <Route index element={<Today />} />
              <Route path="products" element={<MyProducts />} />
              <Route path="reviews" element={<MyReviews />} />
              <Route path="shop" element={<ShopInfo />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </Router>
  );
}
