import type { RouteObject } from 'react-router';
import { Layout } from './components/Layout';
import { Loading } from './components/QueryStatus';
import { SearchPage } from './pages/SearchPage';
import { ChangesPage } from './pages/ChangesPage';
import { WatchlistPage } from './pages/WatchlistPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RouteError } from './pages/RouteError';

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    // Last resort if the shell itself fails.
    errorElement: <RouteError />,
    children: [
      {
        // Page errors (e.g. a lazy chunk that fails to load) render inside the shell, nav intact.
        errorElement: <RouteError />,
        children: [
          { index: true, element: <SearchPage /> },
          { path: 'changes', element: <ChangesPage /> },
          {
            path: 'product/:id',
            // The chart library is only needed here, so it stays out of the first-load bundle.
            lazy: () => import('./pages/ProductPage').then((m) => ({ Component: m.ProductPage })),
            // Shown in the shell while that code loads on a direct visit.
            hydrateFallbackElement: <Loading />,
          },
          { path: 'watchlist', element: <WatchlistPage /> },
          { path: 'notifications', element: <NotificationsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
