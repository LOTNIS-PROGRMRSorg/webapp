import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { TransactionRows } from '@/components/cards/ListingCard';
import { LoadingState, PageHeader } from '@/components/ui';
import type { Transaction } from '@/types';

export function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api
      .getTransactions()
      .then(setTransactions)
      .catch((err) => setError(err.message));
  }, []);
  return (
    <section className="page page-narrow">
      <PageHeader title="Payments" />
      {error ? (
        <div className="error-state">{error}</div>
      ) : transactions ? (
        <TransactionRows transactions={transactions} />
      ) : (
        <LoadingState />
      )}
    </section>
  );
}
