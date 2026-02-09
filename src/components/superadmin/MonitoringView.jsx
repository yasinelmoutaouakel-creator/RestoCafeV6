import { useState, useEffect } from 'react';
import { getData, TABLE_STATUS, ORDER_STATUS, formatPrice } from '../../data/initialData';

const MonitoringView = () => {
  const [tables, setTables] = useState([]);
  const [orders, setOrders] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [selectedZone, setSelectedZone] = useState('all');

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 2000); // تحديث كل ثانيتين
    return () => clearInterval(interval);
  }, []);

  const loadData = () => {
    setTables(getData('tables'));
    setOrders(getData('orders'));
    setTransactions(getData('transactions'));
  };

  const zones = ['all', ...new Set(tables.map(t => t.zone))];
  const filteredTables = selectedZone === 'all' 
    ? tables 
    : tables.filter(t => t.zone === selectedZone);

  const activeOrders = orders.filter(o => 
    ![ORDER_STATUS.PAID, ORDER_STATUS.CANCELLED].includes(o.status)
  );

  const todayTransactions = transactions.filter(t => {
    const today = new Date().toDateString();
    return new Date(t.createdAt).toDateString() === today;
  });

  const stats = {
    totalTables: tables.length,
    emptyTables: tables.filter(t => t.status === TABLE_STATUS.EMPTY).length,
    occupiedTables: tables.filter(t => t.status === TABLE_STATUS.OCCUPIED).length,
    reservedTables: tables.filter(t => t.status === TABLE_STATUS.RESERVED).length,
    activeOrders: activeOrders.length,
    pendingOrders: orders.filter(o => o.status === ORDER_STATUS.PENDING).length,
    preparingOrders: orders.filter(o => o.status === ORDER_STATUS.IN_PREPARATION).length,
    readyOrders: orders.filter(o => o.status === ORDER_STATUS.READY).length,
    todayRevenue: todayTransactions.reduce((sum, t) => sum + t.amount, 0),
    todayTransactions: todayTransactions.length
  };

  const getTableColor = (status) => {
    switch (status) {
      case TABLE_STATUS.EMPTY:
        return 'bg-white border-2 border-gray-300';
      case TABLE_STATUS.OCCUPIED:
        return 'bg-red-500 text-white border-2 border-red-600';
      case TABLE_STATUS.RESERVED:
        return 'bg-blue-500 text-white border-2 border-blue-600';
      default:
        return 'bg-gray-200';
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      [ORDER_STATUS.PENDING]: 'bg-yellow-100 text-yellow-800',
      [ORDER_STATUS.IN_PREPARATION]: 'bg-blue-100 text-blue-800',
      [ORDER_STATUS.READY]: 'bg-green-100 text-green-800',
      [ORDER_STATUS.DELIVERED]: 'bg-purple-100 text-purple-800'
    };

    const labels = {
      [ORDER_STATUS.PENDING]: 'قيد الانتظار',
      [ORDER_STATUS.IN_PREPARATION]: 'قيد التحضير',
      [ORDER_STATUS.READY]: 'جاهز',
      [ORDER_STATUS.DELIVERED]: 'تم التسليم'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-bold ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  return (
    <div className="p-6" dir="rtl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">📊 المراقبة الفورية</h1>
        <p className="text-gray-600">متابعة حية لكل العمليات</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-xs text-gray-600 mb-1">الطاولات الكلية</div>
          <div className="text-2xl font-bold text-gray-800">{stats.totalTables}</div>
        </div>
        <div className="bg-green-50 rounded-lg shadow p-4">
          <div className="text-xs text-gray-600 mb-1">متاحة</div>
          <div className="text-2xl font-bold text-green-600">{stats.emptyTables}</div>
        </div>
        <div className="bg-red-50 rounded-lg shadow p-4">
          <div className="text-xs text-gray-600 mb-1">محجوزة</div>
          <div className="text-2xl font-bold text-red-600">{stats.occupiedTables}</div>
        </div>
        <div className="bg-blue-50 rounded-lg shadow p-4">
          <div className="text-xs text-gray-600 mb-1">حجز مسبق</div>
          <div className="text-2xl font-bold text-blue-600">{stats.reservedTables}</div>
        </div>
        <div className="bg-yellow-50 rounded-lg shadow p-4">
          <div className="text-xs text-gray-600 mb-1">الطلبات النشطة</div>
          <div className="text-2xl font-bold text-yellow-600">{stats.activeOrders}</div>
        </div>
      </div>

      {/* Revenue Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg shadow p-4 text-white">
          <div className="text-xs opacity-90 mb-1">إيرادات اليوم</div>
          <div className="text-2xl font-bold">{formatPrice(stats.todayRevenue)}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-xs text-gray-600 mb-1">معاملات اليوم</div>
          <div className="text-2xl font-bold text-gray-800">{stats.todayTransactions}</div>
        </div>
        <div className="bg-yellow-50 rounded-lg shadow p-4">
          <div className="text-xs text-gray-600 mb-1">انتظار</div>
          <div className="text-2xl font-bold text-yellow-600">{stats.pendingOrders}</div>
        </div>
        <div className="bg-blue-50 rounded-lg shadow p-4">
          <div className="text-xs text-gray-600 mb-1">تحضير</div>
          <div className="text-2xl font-bold text-blue-600">{stats.preparingOrders}</div>
        </div>
      </div>

      {/* Zone Filter */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex gap-2">
          <span className="text-gray-700 font-medium ml-4">المنطقة:</span>
          {zones.map(zone => (
            <button
              key={zone}
              onClick={() => setSelectedZone(zone)}
              className={`px-4 py-2 rounded-lg transition-colors ${
                selectedZone === zone
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {zone === 'all' ? 'الكل' : `منطقة ${zone}`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Tables Visual Map */}
        <div className="bg-white rounded-lg shadow p-4">
          <h2 className="text-xl font-bold text-gray-800 mb-4">خريطة الطاولات</h2>
          <div className="grid grid-cols-4 gap-3">
            {filteredTables.map(table => (
              <div
                key={table.id}
                className={`${getTableColor(table.status)} rounded-lg p-3 text-center transition-all`}
              >
                <div className="text-2xl font-bold">{table.number}</div>
                <div className="text-xs mt-1">
                  {table.capacity} {table.capacity > 2 ? 'مقاعد' : 'مقعدين'}
                </div>
                {table.status === TABLE_STATUS.OCCUPIED && table.currentOrderId && (
                  <div className="text-xs mt-1 opacity-90">
                    طلب نشط
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Active Orders */}
        <div className="bg-white rounded-lg shadow p-4">
          <h2 className="text-xl font-bold text-gray-800 mb-4">الطلبات النشطة</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {activeOrders.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <div className="text-4xl mb-2">✓</div>
                <p>لا توجد طلبات نشطة</p>
              </div>
            ) : (
              activeOrders.map(order => {
                const table = tables.find(t => t.id === order.tableId);
                return (
                  <div key={order.id} className="bg-gray-50 rounded-lg p-3">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="font-mono text-xs font-bold text-blue-600">
                          {order.ref}
                        </div>
                        <div className="text-sm font-bold text-gray-800">
                          طاولة {table?.number}
                        </div>
                        <div className="text-xs text-gray-600">
                          {order.serverName}
                        </div>
                      </div>
                      <div className="text-left">
                        {getStatusBadge(order.status)}
                        <div className="text-xs text-gray-600 mt-1">
                          {new Date(order.createdAt).toLocaleTimeString('ar-MA', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-600">{order.items.length} منتج</span>
                      <span className="font-bold text-green-600">{formatPrice(order.total)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Performance Indicators */}
      <div className="mt-6 bg-white rounded-lg shadow p-4">
        <h2 className="text-xl font-bold text-gray-800 mb-4">مؤشرات الأداء</h2>
        <div className="grid grid-cols-4 gap-4">
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-xs text-gray-600 mb-1">معدل الإشغال</div>
            <div className="text-2xl font-bold text-gray-800">
              {((stats.occupiedTables / stats.totalTables) * 100).toFixed(0)}%
            </div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-xs text-gray-600 mb-1">متوسط قيمة الطلب</div>
            <div className="text-lg font-bold text-gray-800">
              {activeOrders.length > 0 
                ? formatPrice(activeOrders.reduce((s, o) => s + o.total, 0) / activeOrders.length)
                : '0.00 DH'}
            </div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-xs text-gray-600 mb-1">الطلبات الجاهزة</div>
            <div className="text-2xl font-bold text-green-600">{stats.readyOrders}</div>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-lg">
            <div className="text-xs text-gray-600 mb-1">متوسط معاملة اليوم</div>
            <div className="text-lg font-bold text-gray-800">
              {stats.todayTransactions > 0
                ? formatPrice(stats.todayRevenue / stats.todayTransactions)
                : '0.00 DH'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MonitoringView;
