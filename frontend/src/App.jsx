import { BrowserRouter, Route, Routes } from "react-router-dom";
import DashboardPage from "./pages/dashboard/DashboardPage";
import OnlyAdminPrivateRoute from "./components/common/OnlyAdmin";
import ScrollTop from "./components/common/ScrollTop";
import Signin from "./features/authentication/components/Signin";
import PrivateRoute from "./components/common/PrivateRoute";
import EmailEntry from "./pages/dashboard/reset_password/EmailEntery";
import ResetPassword from "./pages/dashboard/reset_password/ResetPassword";
import FinancialDashboard from "./pages1/dashboard/DashboardPage";
import SiteLayout from "./site/SiteLayout";
import HomePage from "./site/pages/HomePage";
import ServicesPage from "./site/pages/ServicesPage";
import PricingPage from "./site/pages/PricingPage";
import GalleryPage from "./site/pages/GalleryPage";
import AboutPage from "./site/pages/AboutPage";
import ContactPage from "./site/pages/ContactPage";
import { BlogListPage, BlogPostPage } from "./site/pages/BlogPages";
import NotFoundPage from "./site/pages/NotFoundPage";
export default function App() {
  return (
    <div>
      <BrowserRouter>
        <ScrollTop />
        <Routes>
          {/* Public website (Dari / Pashto / English) */}
          <Route element={<SiteLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/blog" element={<BlogListPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Staff */}
          <Route path="/sign-in" element={<Signin />} />
          <Route path="/signin" element={<Signin />} />
          <Route path="/forgot_password" element={<EmailEntry />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route element={<PrivateRoute />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/financialdashboard" element={<FinancialDashboard />} />
          </Route>
          <Route element={<OnlyAdminPrivateRoute />}></Route>
        </Routes>
      </BrowserRouter>
    </div>
  );
}
