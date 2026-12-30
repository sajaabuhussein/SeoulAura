import { lazy } from 'react';
import { Route, Routes } from 'react-router';

import { Layout } from './layout/Layout.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';

// Shop and Product load on demand; Home stays in the first chunk because it is the landing page.
const ShopPage = lazy(() => import('./pages/ShopPage.tsx').then((m) => ({ default: m.ShopPage })));
const ProductPage = lazy(() => import('./pages/ProductPage.tsx').then((m) => ({ default: m.ProductPage })));
const BrandsPage = lazy(() => import('./pages/BrandsPage.tsx').then((m) => ({ default: m.BrandsPage })));
const AboutPage = lazy(() => import('./pages/AboutPage.tsx').then((m) => ({ default: m.AboutPage })));
const QuizPage = lazy(() => import('./pages/QuizPage.tsx').then((m) => ({ default: m.QuizPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage.tsx').then((m) => ({ default: m.CheckoutPage })));
const ShippingPage = lazy(() => import('./pages/ShippingPage.tsx').then((m) => ({ default: m.ShippingPage })));
const ReturnsPage = lazy(() => import('./pages/ReturnsPage.tsx').then((m) => ({ default: m.ReturnsPage })));
const FaqsPage = lazy(() => import('./pages/FaqsPage.tsx').then((m) => ({ default: m.FaqsPage })));
const ContactPage = lazy(() => import('./pages/ContactPage.tsx').then((m) => ({ default: m.ContactPage })));

/** Route table; any other path renders the not-found page. */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="shop" element={<ShopPage />} />
        <Route path="best-sellers" element={<ShopPage preset="best" />} />
        <Route path="new" element={<ShopPage preset="new" />} />
        <Route path="product/:id" element={<ProductPage />} />
        <Route path="brands" element={<BrandsPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="quiz" element={<QuizPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="shipping" element={<ShippingPage />} />
        <Route path="returns" element={<ReturnsPage />} />
        <Route path="faqs" element={<FaqsPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
