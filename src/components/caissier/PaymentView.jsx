import { useState, useEffect } from 'react';
import { getData, saveData, ORDER_STATUS, TABLE_STATUS, PAYMENT_METHODS, formatPrice } from '../../data/initialData';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';

const PaymentView = () => {
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS.CASH);
  const [amountReceived, setAmountReceived] = useState('');
  const { user } = useAuth();
  const { addNotification } = useNotifications();

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadData = () => {
    const ordersData = getData('orders');
    const tablesData = getData('tables');
    
    // فقط الطلبات الجاهزة أو المسلمة
    const readyOrders = ordersData.filter(o => 
      [ORDER_STATUS.READY, ORDER_STATUS.DELIVERED].includes(o.status)
    );
    
    setOrders(readyOrders);
    setTables(tablesData);
  };

  const getTableNumber = (tableId) => {
    const table = tables.find(t => t.id === tableId);
    return table?.number || '—';
  };

  const handleProcessPayment = () => {
    if (!selectedOrder) return;

    const received = parseFloat(amountReceived) || selectedOrder.total;
    const change = received - selectedOrder.total;

    if (change < 0) {
      addNotification({
        type: 'error',
        title: 'خطأ',
        message: 'المبلغ المستلم أقل من الإجمالي'
      });
      return;
    }

    // إنشاء معاملة
    const transactions = getData('transactions');
    const newTransaction = {
      id: transactions.length + 1,
      orderId: selectedOrder.id,
      orderRef: selectedOrder.ref,
      amount: selectedOrder.total,
      method: paymentMethod,
      cashierId: user.id,
      cashierName: user.name,
      createdAt: new Date().toISOString(),
      amountReceived: received,
      change: change
    };
    transactions.push(newTransaction);
    saveData('transactions', transactions);

    // تحديث الطلب
    const allOrders = getData('orders');
    const updatedOrders = allOrders.map(o =>
      o.id === selectedOrder.id
        ? { ...o, status: ORDER_STATUS.PAID, paidAt: new Date().toISOString() }
        : o
    );
    saveData('orders', updatedOrders);

    // تحديث الطاولة
    const allTables = getData('tables');
    const updatedTables = allTables.map(t =>
      t.id === selectedOrder.tableId
        ? { 
            ...t, 
            status: TABLE_STATUS.EMPTY, 
            currentOrderId: null,
            lastPaidAt: new Date().toISOString()
          }
        : t
    );
    saveData('tables', updatedTables);

    addNotification({
      type: 'success',
      title: 'تم الدفع',
      message: `تم تسجيل الدفع بنجاح - الباقي: ${change.toFixed(2)} DH`
    });

    setSelectedOrder(null);
    setAmountReceived('');
    loadData();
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

  return (
    <div className="p-6" dir="rtl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">💳 الدفع والمعاملات</h1>
        <p className="text-gray-600">معالجة دفعات الطلبات الجاهزة</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">طلبات جاهزة للدفع</div>
          <div className="text-2xl font-bold text-gray-800">{orders.length}</div>
        </div>
        <div className="bg-green-50 rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">إجمالي المبالغ</div>
          <div className="text-2xl font-bold text-green-600">
            {formatPrice(orders.reduce((sum, o) => sum + o.total, 0))}
          </div>
        </div>
        <div className="bg-blue-50 rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">معاملات اليوم</div>
          <div className="text-2xl font-bold text-blue-600">
            {getData('transactions').filter(t => {
              const today = new Date().toDateString();
              const tDate = new Date(t.createdAt).toDateString();
              return today === tDate;
            }).length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Orders List */}
        <div className="col-span-2">
          <h2 className="text-xl font-bold text-gray-800 mb-4">الطلبات الجاهزة</h2>
          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <div className="text-4xl mb-2">✓</div>
                <p className="text-gray-600">لا توجد طلبات جاهزة للدفع</p>
              </div>
            ) : (
              orders.map(order => (
                <div
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className={`bg-white rounded-lg shadow p-4 cursor-pointer transition-all ${
                    selectedOrder?.id === order.id
                      ? 'ring-2 ring-blue-500 shadow-lg'
                      : 'hover:shadow-md'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-mono text-sm font-bold text-blue-600 mb-1">
                        {order.ref}
                      </div>
                      <div className="text-lg font-bold text-gray-800">
                        طاولة {getTableNumber(order.tableId)}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        النادل: {order.serverName}
                      </div>
                      <div className="text-xs text-gray-600">
                        {order.items.length} منتج
                      </div>
                    </div>
                    <div className="text-left">
                      <div className="text-2xl font-bold text-green-600">
                        {formatPrice(order.total)}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        {new Date(order.createdAt).toLocaleTimeString('ar-MA', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Payment Panel */}
        <div>
          <h2 className="text-xl font-bold text-gray-800 mb-4">معالجة الدفع</h2>
          <div className="bg-white rounded-lg shadow p-4">
            {!selectedOrder ? (
              <div className="text-center py-12 text-gray-500">
                <div className="text-4xl mb-2">💳</div>
                <p>اختر طلباً لمعالجة الدفع</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Order Details */}
                <div className="border-b pb-4">
                  <div className="font-mono text-sm font-bold text-blue-600 mb-2">
                    {selectedOrder.ref}
                  </div>
                  <div className="text-xl font-bold text-gray-800 mb-2">
                    طاولة {getTableNumber(selectedOrder.tableId)}
                  </div>
                  <div className="space-y-1 text-sm text-gray-600">
                    <div>النادل: {selectedOrder.serverName}</div>
                    <div>{selectedOrder.items.length} منتج</div>
                  </div>
                </div>

                {/* Items */}
                <div className="border-b pb-4">
                  <h4 className="font-bold text-gray-700 mb-2">العناصر:</h4>
                  <div className="space-y-1 text-sm">
                    {selectedOrder.items.map(item => (
                      <div key={item.id} className="flex justify-between">
                        <span>{item.productName} × {item.quantity}</span>
                        <span>{formatPrice(item.priceEach * item.quantity)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totals */}
                <div className="border-b pb-4 space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>المجموع الفرعي:</span>
                    <span>{formatPrice(selectedOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>الضريبة:</span>
                    <span>{formatPrice(selectedOrder.tax)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold pt-2 border-t">
                    <span>الإجمالي:</span>
                    <span className="text-green-600">{formatPrice(selectedOrder.total)}</span>
                  </div>
                </div>

                {/* Payment Method */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    طريقة الدفع:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.values(PAYMENT_METHODS).map(method => (
                      <button
                        key={method}
                        onClick={() => setPaymentMethod(method)}
                        className={`py-2 px-3 rounded-lg text-sm font-bold transition-colors ${
                          paymentMethod === method
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {getPaymentMethodLabel(method)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Amount Received (for cash only) */}
                {paymentMethod === PAYMENT_METHODS.CASH && (
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      المبلغ المستلم:
                    </label>
                    <input
                      type="number"
                      value={amountReceived}
                      onChange={(e) => setAmountReceived(e.target.value)}
                      placeholder={selectedOrder.total.toFixed(2)}
                      className="w-full border rounded-lg p-2 text-lg"
                      step="0.01"
                    />
                    {amountReceived && parseFloat(amountReceived) >= selectedOrder.total && (
                      <div className="mt-2 p-2 bg-green-50 rounded text-sm">
                        <span className="font-bold">الباقي: </span>
                        <span className="text-green-600">
                          {(parseFloat(amountReceived) - selectedOrder.total).toFixed(2)} DH
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Quick Amount Buttons (for cash) */}
                {paymentMethod === PAYMENT_METHODS.CASH && (
                  <div className="grid grid-cols-3 gap-2">
                    {[50, 100, 200, 500].map(amount => (
                      <button
                        key={amount}
                        onClick={() => setAmountReceived(amount.toString())}
                        className="bg-gray-100 hover:bg-gray-200 py-2 rounded text-sm font-bold"
                      >
                        {amount} DH
                      </button>
                    ))}
                  </div>
                )}

                {/* Process Button */}
                <button
                  onClick={handleProcessPayment}
                  className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 font-bold text-lg"
                >
                  ✓ تأكيد الدفع
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentView;
