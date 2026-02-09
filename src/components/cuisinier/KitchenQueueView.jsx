import { useState, useEffect } from 'react';
import { getData, saveData, ORDER_STATUS, ROLES, formatPrice } from '../../data/initialData';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';

const KitchenQueueView = () => {
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const { user } = useAuth();
  const { addNotification } = useNotifications();

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3000); // تحديث كل 3 ثواني
    return () => clearInterval(interval);
  }, []);

  const loadData = () => {
    const ordersData = getData('orders');
    const tablesData = getData('tables');
    
    // فلترة الطلبات التي تحتوي على أطباق
    const foodOrders = ordersData
      .filter(order => 
        order.items.some(item => item.targetRole === ROLES.CUISINIER) &&
        [ORDER_STATUS.PENDING, ORDER_STATUS.IN_PREPARATION].includes(order.status)
      )
      .map(order => ({
        ...order,
        foodItems: order.items.filter(item => item.targetRole === ROLES.CUISINIER)
      }));
    
    setOrders(foodOrders);
    setTables(tablesData);
  };

  const startPreparation = (orderId) => {
    const updatedOrders = getData('orders').map(o =>
      o.id === orderId
        ? { ...o, status: ORDER_STATUS.IN_PREPARATION, updatedAt: new Date().toISOString() }
        : o
    );
    saveData('orders', updatedOrders);
    loadData();
    addNotification({
      type: 'info',
      title: 'بدأ التحضير',
      message: 'تم تحديث حالة الطلب إلى "قيد التحضير"'
    });
  };

  const markAsReady = (orderId) => {
    const allOrders = getData('orders');
    const order = allOrders.find(o => o.id === orderId);
    
    // التحقق من وجود مشروبات
    const hasDrinks = order.items.some(item => item.targetRole === ROLES.BARISTA);
    const drinksReady = !hasDrinks || order.items
      .filter(item => item.targetRole === ROLES.BARISTA)
      .every(item => item.ready);
    
    // تحديد الحالة النهائية
    const newStatus = drinksReady ? ORDER_STATUS.READY : ORDER_STATUS.IN_PREPARATION;
    
    const updatedOrders = allOrders.map(o =>
      o.id === orderId
        ? { 
            ...o, 
            status: newStatus,
            items: o.items.map(item =>
              item.targetRole === ROLES.CUISINIER
                ? { ...item, ready: true }
                : item
            ),
            updatedAt: new Date().toISOString() 
          }
        : o
    );
    
    saveData('orders', updatedOrders);
    loadData();
    
    addNotification({
      type: 'success',
      title: 'الأطباق جاهزة',
      message: `الطلب ${order.ref} - الأطباق جاهزة`,
      targetRole: ROLES.SERVEUR
    });
  };

  const getTableNumber = (tableId) => {
    const table = tables.find(t => t.id === tableId);
    return table?.number || '—';
  };

  const getWaitingTime = (createdAt) => {
    const minutes = Math.floor((Date.now() - new Date(createdAt)) / 60000);
    if (minutes < 1) return 'الآن';
    if (minutes < 60) return `${minutes} دقيقة`;
    const hours = Math.floor(minutes / 60);
    return `${hours} ساعة ${minutes % 60} دقيقة`;
  };

  const getPriorityLevel = (createdAt) => {
    const minutes = Math.floor((Date.now() - new Date(createdAt)) / 60000);
    if (minutes < 15) return { level: 'normal', color: 'green', text: 'عادي' };
    if (minutes < 30) return { level: 'medium', color: 'yellow', text: 'متوسط' };
    return { level: 'urgent', color: 'red', text: 'عاجل' };
  };

  const pendingOrders = orders.filter(o => o.status === ORDER_STATUS.PENDING);
  const inPrepOrders = orders.filter(o => o.status === ORDER_STATUS.IN_PREPARATION);

  return (
    <div className="p-6" dir="rtl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">🍳 طلبات المطبخ</h1>
        <p className="text-gray-600">إدارة وتحضير طلبات الأطباق</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">إجمالي الطلبات</div>
          <div className="text-2xl font-bold text-gray-800">{orders.length}</div>
        </div>
        <div className="bg-yellow-50 rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">قيد الانتظار</div>
          <div className="text-2xl font-bold text-yellow-600">{pendingOrders.length}</div>
        </div>
        <div className="bg-blue-50 rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">قيد التحضير</div>
          <div className="text-2xl font-bold text-blue-600">{inPrepOrders.length}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Pending Orders */}
        <div>
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-3 h-3 bg-yellow-500 rounded-full"></span>
            قيد الانتظار ({pendingOrders.length})
          </h2>
          <div className="space-y-4">
            {pendingOrders.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <div className="text-4xl mb-2">✓</div>
                <p className="text-gray-600">لا توجد طلبات قيد الانتظار</p>
              </div>
            ) : (
              pendingOrders.map(order => {
                const priority = getPriorityLevel(order.createdAt);
                return (
                  <div key={order.id} className={`bg-white rounded-lg shadow-lg p-4 border-r-4 border-${priority.color}-500`}>
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <div className="font-mono text-sm font-bold text-blue-600 mb-1">
                          {order.ref}
                        </div>
                        <div className="text-2xl font-bold text-gray-800">
                          طاولة {getTableNumber(order.tableId)}
                        </div>
                        <div className="text-xs text-gray-600 mt-1">
                          النادل: {order.serverName}
                        </div>
                      </div>
                      <div className="text-left">
                        <div className={`text-sm text-${priority.color}-600 font-bold mb-1`}>
                          🔔 {priority.text}
                        </div>
                        <div className="text-xs text-gray-600">
                          ⏱ {getWaitingTime(order.createdAt)}
                        </div>
                      </div>
                    </div>

                    <div className="border-t pt-3 mb-3">
                      <h4 className="text-sm font-bold text-gray-700 mb-2">الأطباق المطلوبة:</h4>
                      <div className="space-y-2">
                        {order.foodItems.map(item => (
                          <div key={item.id} className="bg-yellow-50 rounded p-2">
                            <div className="flex justify-between">
                              <div>
                                <span className="font-bold text-gray-800">{item.productName}</span>
                                <span className="text-gray-600 mr-2">× {item.quantity}</span>
                              </div>
                            </div>
                            {item.modifiers.length > 0 && (
                              <div className="text-xs text-blue-600 mt-1">
                                🔧 {item.modifiers.join(', ')}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {order.notes && (
                      <div className="bg-blue-50 rounded p-2 mb-3 text-xs">
                        <span className="font-bold">ملاحظات: </span>
                        {order.notes}
                      </div>
                    )}

                    <button
                      onClick={() => startPreparation(order.id)}
                      className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-bold"
                    >
                      🚀 بدء التحضير
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* In Preparation Orders */}
        <div>
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></span>
            قيد التحضير ({inPrepOrders.length})
          </h2>
          <div className="space-y-4">
            {inPrepOrders.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <div className="text-4xl mb-2">🍳</div>
                <p className="text-gray-600">لا توجد طلبات قيد التحضير</p>
              </div>
            ) : (
              inPrepOrders.map(order => {
                const priority = getPriorityLevel(order.createdAt);
                return (
                  <div key={order.id} className={`bg-white rounded-lg shadow-lg p-4 border-r-4 border-blue-500`}>
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <div className="font-mono text-sm font-bold text-blue-600 mb-1">
                          {order.ref}
                        </div>
                        <div className="text-2xl font-bold text-gray-800">
                          طاولة {getTableNumber(order.tableId)}
                        </div>
                        <div className="text-xs text-gray-600 mt-1">
                          النادل: {order.serverName}
                        </div>
                      </div>
                      <div className="text-left">
                        <div className={`text-sm text-${priority.color}-600 font-bold mb-1`}>
                          🔔 {priority.text}
                        </div>
                        <div className="text-xs text-gray-600">
                          ⏱ {getWaitingTime(order.createdAt)}
                        </div>
                      </div>
                    </div>

                    <div className="border-t pt-3 mb-3">
                      <h4 className="text-sm font-bold text-gray-700 mb-2">الأطباق:</h4>
                      <div className="space-y-2">
                        {order.foodItems.map(item => (
                          <div key={item.id} className="bg-blue-50 rounded p-2">
                            <div className="flex justify-between">
                              <div>
                                <span className="font-bold text-gray-800">{item.productName}</span>
                                <span className="text-gray-600 mr-2">× {item.quantity}</span>
                              </div>
                            </div>
                            {item.modifiers.length > 0 && (
                              <div className="text-xs text-blue-600 mt-1">
                                🔧 {item.modifiers.join(', ')}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {order.notes && (
                      <div className="bg-blue-50 rounded p-2 mb-3 text-xs">
                        <span className="font-bold">ملاحظات: </span>
                        {order.notes}
                      </div>
                    )}

                    <button
                      onClick={() => markAsReady(order.id)}
                      className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-bold"
                    >
                      ✓ الأطباق جاهزة
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default KitchenQueueView;
