import { useState, useEffect } from 'react';
import { getData, PAYMENT_METHODS, formatPrice } from '../../data/initialData';

const TransactionsView = () => {
  const [transactions, setTransactions] = useState([]);
  const [filter, setFilter] = useState('today');
  const [methodFilter, setMethodFilter] = useState('all');

  useEffect(() => {
    loadTransactions();
  }, [filter, methodFilter]);

  const loadTransactions = () => {
    let txs = getData('transactions');
    
    // Filter by date
    const now = new Date();
    if (filter === 'today') {
      txs = txs.filter(t => {
        const txDate = new Date(t.createdAt);
        return txDate.toDateString() === now.toDateString();
      });
    } else if (filter === 'week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      txs = txs.filter(t => new Date(t.createdAt) >= weekAgo);
    } else if (filter === 'month') {
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      txs = txs.filter(t => new Date(t.createdAt) >= monthAgo);
    }

    // Filter by payment method
    if (methodFilter !== 'all') {
      txs = txs.filter(t => t.method === methodFilter);
    }

    // Sort by date (newest first)
    txs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    setTransactions(txs);
  };

  const getMethodLabel = (method) => {
    const labels = {
      [PAYMENT_METHODS.CASH]: 'نقدي',
      [PAYMENT_METHODS.CARD]: 'بطاقة',
      [PAYMENT_METHODS.WALLET]: 'محفظة',
      [PAYMENT_METHODS.TRANSFER]: 'تحويل'
    };
    return labels[method] || method;
  };

  const getMethodIcon = (method) => {
    const icons = {
      [PAYMENT_METHODS.CASH]: '💵',
      [PAYMENT_METHODS.CARD]: '💳',
      [PAYMENT_METHODS.WALLET]: '📱',
      [PAYMENT_METHODS.TRANSFER]: '🔄'
    };
    return icons[method] || '💰';
  };

  const stats = {
    total: transactions.reduce((sum, t) => sum + t.amount, 0),
    count: transactions.length,
    byMethod: Object.values(PAYMENT_METHODS).reduce((acc, method) => {
      acc[method] = transactions
        .filter(t => t.method === method)
        .reduce((sum, t) => sum + t.amount, 0);
      return acc;
    }, {})
  };

  return (
    <div className="p-6" dir="rtl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">📊 سجل المعاملات</h1>
        <p className="text-gray-600">عرض وتحليل جميع المعاملات المالية</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">الفترة الزمنية:</label>
            <div className="flex gap-2">
              {['today', 'week', 'month', 'all'].map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    filter === f
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {f === 'today' && 'اليوم'}
                  {f === 'week' && 'الأسبوع'}
                  {f === 'month' && 'الشهر'}
                  {f === 'all' && 'الكل'}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">طريقة الدفع:</label>
            <div className="flex gap-2">
              <button
                onClick={() => setMethodFilter('all')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  methodFilter === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                الكل
              </button>
              {Object.values(PAYMENT_METHODS).map(method => (
                <button
                  key={method}
                  onClick={() => setMethodFilter(method)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    methodFilter === method
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {getMethodIcon(method)} {getMethodLabel(method)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">إجمالي المعاملات</div>
          <div className="text-2xl font-bold text-gray-800">{stats.count}</div>
        </div>
        <div className="bg-green-50 rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">الإجمالي</div>
          <div className="text-xl font-bold text-green-600">{formatPrice(stats.total)}</div>
        </div>
        {Object.entries(stats.byMethod).map(([method, amount]) => (
          <div key={method} className="bg-white rounded-lg shadow p-4">
            <div className="text-xs text-gray-600 mb-1">
              {getMethodIcon(method)} {getMethodLabel(method)}
            </div>
            <div className="text-lg font-bold text-gray-800">{formatPrice(amount)}</div>
          </div>
        ))}
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {transactions.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📋</div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">لا توجد معاملات</h3>
            <p className="text-gray-600">لم يتم العثور على معاملات في الفترة المحددة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">#</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">المرجع</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">التاريخ والوقت</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">طريقة الدفع</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">المبلغ</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">المستلم</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الباقي</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الأمين</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {transactions.map((tx, index) => (
                  <tr key={tx.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-600">{transactions.length - index}</td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-sm font-bold text-blue-600">
                        {tx.orderRef}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-gray-800">
                        {new Date(tx.createdAt).toLocaleDateString('ar-MA')}
                      </div>
                      <div className="text-xs text-gray-600">
                        {new Date(tx.createdAt).toLocaleTimeString('ar-MA', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 bg-gray-100 px-3 py-1 rounded-full text-sm">
                        {getMethodIcon(tx.method)} {getMethodLabel(tx.method)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-green-600">
                        {formatPrice(tx.amount)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {tx.amountReceived ? (
                        <div className="text-sm text-gray-600">
                          {formatPrice(tx.amountReceived)}
                        </div>
                      ) : (
                        <div className="text-sm text-gray-400">—</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {tx.change ? (
                        <div className="text-sm text-gray-600">
                          {formatPrice(tx.change)}
                        </div>
                      ) : (
                        <div className="text-sm text-gray-400">—</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-gray-800">{tx.cashierName}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Summary Footer */}
      {transactions.length > 0 && (
        <div className="mt-6 bg-blue-50 rounded-lg shadow p-4">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-sm text-gray-600 mb-1">عدد المعاملات</div>
              <div className="text-2xl font-bold text-gray-800">{stats.count}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600 mb-1">متوسط المعاملة</div>
              <div className="text-2xl font-bold text-gray-800">
                {formatPrice(stats.total / stats.count)}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-600 mb-1">الإجمالي</div>
              <div className="text-2xl font-bold text-green-600">
                {formatPrice(stats.total)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionsView;
