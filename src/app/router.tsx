import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from './AppShell';
import { HomePage } from '../features/home/HomePage';
import { OverviewPage } from '../features/overviews/OverviewPage';
import { TransactionsPage } from '../features/transactions/TransactionPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <AppShell>
        <HomePage />
      </AppShell>
    ),
  },
  {
    path: '/overview',
    element: (
      <AppShell>
        <OverviewPage />
      </AppShell>
    ),
  },
  {
    path: '/transactions',
    element: (
      <AppShell>
        <TransactionsPage />
      </AppShell>
    ),
  },
]);