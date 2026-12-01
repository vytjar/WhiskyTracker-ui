import type { RouteObject } from 'react-router';
import { Layout } from './components/Layout';
import { SearchPage } from './pages/SearchPage';
import { ChangesPage } from './pages/ChangesPage';
import { ProductPage } from './pages/ProductPage';
import { WatchlistPage } from './pages/WatchlistPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { NotFoundPage } from './pages/NotFoundPage';

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <SearchPage /> },
      { path: 'changes', element: <ChangesPage /> },
      { path: 'product/:id', element: <ProductPage /> },
      { path: 'watchlist', element: <WatchlistPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
