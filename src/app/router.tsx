import { Navigate, createBrowserRouter } from 'react-router-dom';
import { GameShell } from '../components/game/GameShell';
import { RouteHydrateFallback } from './RouteHydrateFallback';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <GameShell />,
    HydrateFallback: RouteHydrateFallback,
    children: [
      {
        index: true,
        lazy: async () => {
          const { HomePage } = await import('../features/home/HomePage');
          return { Component: HomePage };
        },
      },
      {
        path: 'history',
        lazy: async () => {
          const { HistoryPage } = await import('../features/history/HistoryPage');
          return { Component: HistoryPage };
        },
      },
      {
        path: 'plan',
        lazy: async () => {
          const { WeeklyCalendarPage } = await import(
            '../features/calendar/WeeklyCalendarPage'
          );
          return { Component: WeeklyCalendarPage };
        },
      },
      {
        path: 'base',
        lazy: async () => {
          const { BasePage } = await import('../features/base/BasePage');
          return { Component: BasePage };
        },
      },
      {
        path: 'character',
        lazy: async () => {
          const { CompanionsPage } = await import('../features/companions/CompanionsPage');
          return { Component: CompanionsPage };
        },
      },
      {
        path: 'facilities',
        lazy: async () => {
          const { FacilitiesPage } = await import('../features/facilities/FacilitiesPage');
          return { Component: FacilitiesPage };
        },
      },
      {
        path: 'inventory',
        lazy: async () => {
          const { StoragePage } = await import('../features/storage/StoragePage');
          return { Component: StoragePage };
        },
      },
      {
        path: 'shop',
        lazy: async () => {
          const { ShopPage } = await import('../features/shop/ShopPage');
          return { Component: ShopPage };
        },
      },
      {
        path: 'synthesis',
        lazy: async () => {
          const { SynthesisPage } = await import('../features/synthesis/SynthesisPage');
          return { Component: SynthesisPage };
        },
      },
      {
        path: 'categories',
        lazy: async () => {
          const { CategoriesPage } = await import('../features/categories/CategoriesPage');
          return { Component: CategoriesPage };
        },
      },
      {
        path: 'settings',
        lazy: async () => {
          const { SettingsPage } = await import('../features/settings/SettingsPage');
          return { Component: SettingsPage };
        },
      },
      {
        path: 'settings/licenses',
        lazy: async () => {
          const { LicensesPage } = await import('../features/settings/LicensesPage');
          return { Component: LicensesPage };
        },
      },
      {
        path: 'privacy',
        lazy: async () => {
          const { PrivacyPolicyPage } = await import('../features/privacy/PrivacyPolicyPage');
          return { Component: PrivacyPolicyPage };
        },
      },
      // 旧URLの互換用
      { path: 'sortie', element: <Navigate to="/" replace /> },
      { path: 'calendar', element: <Navigate to="/plan" replace /> },
      { path: 'companions', element: <Navigate to="/character" replace /> },
      { path: 'storage', element: <Navigate to="/inventory" replace /> },
      { path: 'house', element: <Navigate to="/base" replace /> },
    ],
  },
]);
