import { useState, useEffect } from 'react';
import { getData, saveData, ORDER_STATUS, formatPrice } from '../../data/initialData';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';

const MyOrdersView = () => {
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const { user } = useAuth();
  const { addNotification } = useNotifications();

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000); // تحديث كل 5 ثواني
    return () => clearInterval(interval);
  }, []);

  const loadData = () => {
    const ordersData = getData('orders').filter(o => o.serverId === user.id);
    const tablesData = getData('tables');
    setOrders(ordersData);
    setTables(tablesData);
  };

  const getStatusBadge = (status) => {
    const styles = {
      [ORDER_STATUS.PENDING]: 'bg-yellow-100 text-yellow-800',
      [ORDER_STATUS.IN_PREPARATION]: 'bg-blue-100 text-blue-800',
      [ORDER_STATUS.READY]: 'bg-green-100 text-green-800',
      [ORDER_STATUS.DELIVERED]: 'bg-purple-100 text-purple-800',
      [ORDER_STATUS.PAID]: 'bg-gray-100 text-gray-800'
    };

    const labels = {
      [ORDER_STATUS.PENDING]: 'قيد الانتظار',
      [ORDER_STATUS.IN_PREPARATION]: 'قيد التحضير',
      [ORDER_STATUS.READY]: 'جاهز',
      [ORDER_STATUS.DELIVERED]: 'تم التسليم',
      [ORDER_STATUS.PAID]: 'تم الدفع'
    };

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-bold ${styles[status] || 'bg-gray-100'}`}>
        {labels[status] || status}
      </span>
    );
  };

  const markAsDelivered = (orderId) => {
    const updatedOrders = getData('orders').map(o =>
      o.id === orderId
        ? { ...o, status: ORDER_STATUS.DELIVERED, updatedAt: new Date().toISOString() }
        : o
    );
    saveData('orders', updatedOrders);
    loadData();
    addNotification({
      type: 'success',
      title: 'تم التسليم',
      message: 'تم تحديث حالة الطلب إلى "تم التسليم"'
    });
  };

  const getTableNumber = (tableId) => {
    const table = tables.find(t => t.id === tableId);
    return table?.number || '—';
  };

  const activeOrders = orders.filter(o => 
    ![ORDER_STATUS.PAID, ORDER_STATUS.CANCELLED].includes(o.status)
  );

  return (
    <div className="p-6" dir="rtl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">📋 طلباتي النشطة</h1>
        <p className="text-gray-600">متابعة الطلبات التي قمت بإنشائها</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">إجمالي الطلبات</div>
          <div className="text-2xl font-bold text-gray-800">{activeOrders.length}</div>
        </div>
        <div className="bg-yellow-50 rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">قيد الانتظار</div>
          <div className="text-2xl font-bold text-yellow-600">
            {activeOrders.filter(o => o.status === ORDER_STATUS.PENDING).length}
          </div>
        </div>
        <div className="bg-blue-50 rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">قيد التحضير</div>
          <div className="text-2xl font-bold text-blue-600">
            {activeOrders.filter(o => o.status === ORDER_STATUS.IN_PREPARATION).length}
          </div>
        </div>
        <div className="bg-green-50 rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">جاهز</div>
          <div className="text-2xl font-bold text-green-600">
            {activeOrders.filter(o => o.status === ORDER_STATUS.READY).length}
          </div>
        </div>
      </div>

      {/* Orders List */}
      <div className="bg-white rounded-lg shadow">
        {activeOrders.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📋</div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">لا توجد طلبات نشطة</h3>
            <p className="text-gray-600">جميع الطلبات تم تسليمها أو دفعها</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">المرجع</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الطاولة</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">العناصر</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الحالة</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الإجمالي</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الوقت</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {activeOrders.map(order => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-mono text-sm font-bold text-blue-600">
                        {order.ref}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-lg font-bold text-gray-800">
                        {getTableNumber(order.tableId)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-gray-600">
                        {order.items.length} منتج
                        <button
                          onClick={() => setSelectedOrder(selectedOrder?.id === order.id ? null : order)}
                          className="text-blue-600 hover:text-blue-800 mr-2"
                        >
                          {selectedOrder?.id === order.id ? '▼' : '►'}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {getStatusBadge(order.status)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-gray-800">
                        {formatPrice(order.total)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-gray-600">
                        {new Date(order.createdAt).toLocaleTimeString('ar-MA', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {order.status === ORDER_STATUS.READY && (
                        <button
                          onClick={() => markAsDelivered(order.id)}
                          className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                        >
                          ✓ تم التسليم
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Order Details Expansion */}
        {selectedOrder && (
          <div className="border-t bg-gray-50 p-4">
            <h4 className="font-bold text-gray-800 mb-3">تفاصيل الطلب {selectedOrder.ref}</h4>
            <div className="space-y-2">
              {selectedOrder.items.map(item => (
                <div key={item.id} className="flex justify-between bg-white rounded p-2">
                  <div>
                    <span className="font-bold">{item.productName}</span>
                    <span className="text-gray-600 mr-2">× {item.quantity}</span>
                    {item.modifiers.length > 0 && (
                      <span className="text-xs text-blue-600 mr-2">
                        ({item.modifiers.join(', ')})
                      </span>
                    )}
                  </div>
                  <div className="font-bold">{formatPrice(item.priceEach * item.quantity)}</div>
                </div>
              ))}
            </div>
            {selectedOrder.notes && (
              <div className="mt-3 p-2 bg-yellow-50 rounded">
                <span className="font-bold text-gray-700">ملاحظات: </span>
                <span className="text-gray-600">{selectedOrder.notes}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyOrdersView;
