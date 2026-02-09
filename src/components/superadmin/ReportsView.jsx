import { useState, useEffect } from 'react';
import { getData, formatPrice, PAYMENT_METHODS, ORDER_STATUS } from '../../data/initialData';

const ReportsView = () => {
  const [period, setPeriod] = useState('today');
  const [reportData, setReportData] = useState(null);

  useEffect(() => {
    generateReport();
  }, [period]);

  const generateReport = () => {
    const orders = getData('orders');
    const transactions = getData('transactions');
    const users = getData('users');
    
    // Filter by period
    const now = new Date();
    let startDate = new Date();
    
    if (period === 'today') {
      startDate.setHours(0, 0, 0, 0);
    } else if (period === 'week') {
      startDate.setDate(now.getDate() - 7);
    } else if (period === 'month') {
      startDate.setMonth(now.getMonth() - 1);
    }
    
    const filteredOrders = orders.filter(o => new Date(o.createdAt) >= startDate);
    const filteredTransactions = transactions.filter(t => new Date(t.createdAt) >= startDate);
    
    // Calculate stats
    const paidOrders = filteredOrders.filter(o => o.status === ORDER_STATUS.PAID);
    const totalRevenue = filteredTransactions.reduce((sum, t) => sum + t.amount, 0);
    const averageOrderValue = paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;
    
    // Payment methods breakdown
    const paymentMethodsBreakdown = Object.values(PAYMENT_METHODS).reduce((acc, method) => {
      const methodTransactions = filteredTransactions.filter(t => t.method === method);
      acc[method] = {
        count: methodTransactions.length,
        total: methodTransactions.reduce((sum, t) => sum + t.amount, 0)
      };
      return acc;
    }, {});
    
    // Top products
    const productSales = {};
    filteredOrders.forEach(order => {
      order.items.forEach(item => {
        if (!productSales[item.productName]) {
          productSales[item.productName] = {
            quantity: 0,
            revenue: 0
          };
        }
        productSales[item.productName].quantity += item.quantity;
        productSales[item.productName].revenue += item.priceEach * item.quantity;
      });
    });
    
    const topProducts = Object.entries(productSales)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);
    
    // Server performance
    const serverPerformance = users
      .filter(u => u.role === 'serveur')
      .map(server => {
        const serverOrders = filteredOrders.filter(o => o.serverId === server.id);
        const serverRevenue = serverOrders
          .filter(o => o.status === ORDER_STATUS.PAID)
          .reduce((sum, o) => sum + o.total, 0);
        return {
          name: server.name,
          ordersCount: serverOrders.length,
          revenue: serverRevenue
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
    
    // Hourly distribution
    const hourlyDistribution = Array(24).fill(0).map((_, hour) => {
      const hourOrders = filteredOrders.filter(o => {
        const orderHour = new Date(o.createdAt).getHours();
        return orderHour === hour;
      });
      return {
        hour,
        count: hourOrders.length,
        revenue: hourOrders.filter(o => o.status === ORDER_STATUS.PAID)
          .reduce((sum, o) => sum + o.total, 0)
      };
    }).filter(h => h.count > 0);
    
    setReportData({
      totalOrders: filteredOrders.length,
      paidOrders: paidOrders.length,
      totalRevenue,
      averageOrderValue,
      paymentMethodsBreakdown,
      topProducts,
      serverPerformance,
      hourlyDistribution
    });
  };

  const getPaymentMethodLabel = (method) => {
    const labels = {
      [PAYMENT_METHODS.CASH]: 'نقدي',
      [PAYMENT_METHODS.CARD]: 'بطاقة',
      [PAYMENT_METHODS.WALLET]: 'محفظة',
      [PAYMENT_METHODS.TRANSFER]: 'تحويل'
    };
    return labels[method] || method;
  };

  const getPeriodLabel = () => {
    const labels = {
      today: 'اليوم',
      week: 'آخر 7 أيام',
      month: 'آخر 30 يوماً',
      all: 'كل الوقت'
    };
    return labels[period];
  };

  if (!reportData) return <div className="p-6">جاري تحميل التقرير...</div>;

  return (
    <div className="p-6" dir="rtl">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">📈 التقارير والإحصائيات</h1>
          <p className="text-gray-600">تحليل الأداء والمبيعات</p>
        </div>
        <div className="flex gap-2">
          {['today', 'week', 'month', 'all'].map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg transition-colors ${
                period === p
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              {p === 'today' && 'اليوم'}
              {p === 'week' && 'الأسبوع'}
              {p === 'month' && 'الشهر'}
              {p === 'all' && 'الكل'}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg shadow p-6 text-white">
          <div className="text-sm opacity-90 mb-1">إجمالي الطلبات</div>
          <div className="text-3xl font-bold">{reportData.totalOrders}</div>
        </div>
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg shadow p-6 text-white">
          <div className="text-sm opacity-90 mb-1">الطلبات المدفوعة</div>
          <div className="text-3xl font-bold">{reportData.paidOrders}</div>
        </div>
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg shadow p-6 text-white">
          <div className="text-sm opacity-90 mb-1">إجمالي الإيرادات</div>
          <div className="text-2xl font-bold">{formatPrice(reportData.totalRevenue)}</div>
        </div>
        <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-lg shadow p-6 text-white">
          <div className="text-sm opacity-90 mb-1">متوسط قيمة الطلب</div>
          <div className="text-2xl font-bold">{formatPrice(reportData.averageOrderValue)}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-6">
        {/* Payment Methods */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">طرق الدفع</h2>
          <div className="space-y-3">
            {Object.entries(reportData.paymentMethodsBreakdown).map(([method, data]) => (
              <div key={method} className="border-b pb-3">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-gray-800">{getPaymentMethodLabel(method)}</span>
                  <span className="text-green-600 font-bold">{formatPrice(data.total)}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>{data.count} معاملة</span>
                  <span>{data.total > 0 ? ((data.total / reportData.totalRevenue) * 100).toFixed(1) : 0}% من الإجمالي</span>
                </div>
                <div className="mt-2 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full"
                    style={{ width: `${data.total > 0 ? (data.total / reportData.totalRevenue) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">أفضل المنتجات مبيعاً</h2>
          <div className="space-y-2">
            {reportData.topProducts.slice(0, 8).map((product, index) => (
              <div key={product.name} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">
                    {index + 1}
                  </span>
                  <span className="font-bold text-gray-800">{product.name}</span>
                </div>
                <div className="text-left">
                  <div className="text-sm font-bold text-green-600">{formatPrice(product.revenue)}</div>
                  <div className="text-xs text-gray-600">{product.quantity} وحدة</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Server Performance */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">أداء النُدُل</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">المرتبة</th>
                <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الاسم</th>
                <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">عدد الطلبات</th>
                <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الإيرادات</th>
                <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">متوسط الطلب</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {reportData.serverPerformance.map((server, index) => (
                <tr key={server.name} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                      index === 0 ? 'bg-yellow-500' :
                      index === 1 ? 'bg-gray-400' :
                      index === 2 ? 'bg-orange-600' :
                      'bg-gray-300'
                    }`}>
                      {index + 1}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold text-gray-800">{server.name}</td>
                  <td className="px-4 py-3 text-gray-600">{server.ordersCount}</td>
                  <td className="px-4 py-3 font-bold text-green-600">{formatPrice(server.revenue)}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {server.ordersCount > 0 ? formatPrice(server.revenue / server.ordersCount) : '0.00 DH'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Hourly Distribution */}
      {reportData.hourlyDistribution.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">التوزيع حسب الساعة</h2>
          <div className="grid grid-cols-12 gap-2">
            {reportData.hourlyDistribution.map(hour => (
              <div key={hour.hour} className="text-center">
                <div className="bg-blue-600 rounded-t" style={{ height: `${(hour.count / Math.max(...reportData.hourlyDistribution.map(h => h.count))) * 100}px` }}>
                </div>
                <div className="text-xs font-bold text-gray-700 mt-1">{hour.hour}:00</div>
                <div className="text-xs text-gray-600">{hour.count}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsView;
