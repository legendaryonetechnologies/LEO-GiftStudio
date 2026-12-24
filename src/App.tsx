import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/pages/DashboardPage';
import { TemplatesPage } from '@/pages/TemplatesPage';
import { OrdersPage } from '@/pages/OrdersPage';
import { ArtworksPage } from '@/pages/ArtworksPage';
import { ProductionPage } from '@/pages/ProductionPage';
import { StockPage } from '@/pages/StockPage';
import { DeliveryPage } from '@/pages/DeliveryPage';
import { CustomersPage } from '@/pages/CustomersPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SettingsPage } from '@/pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <AppShell>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/artworks" element={<ArtworksPage />} />
          <Route path="/production" element={<ProductionPage />} />
          <Route path="/stock" element={<StockPage />} />
          <Route path="/delivery" element={<DeliveryPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
