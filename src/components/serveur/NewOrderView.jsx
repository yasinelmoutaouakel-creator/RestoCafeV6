import { useState, useEffect } from 'react';
import { getData, saveData, generateOrderRef, ORDER_STATUS, TABLE_STATUS, ROLES } from '../../data/initialData';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';

const NewOrderView = ({ selectedTable, onBack }) => {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [cart, setCart] = useState([]);
  const [notes, setNotes] = useState('');
  const { user } = useAuth();
  const { addNotification } = useNotifications();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const categoriesData = getData('categories');
    const productsData = getData('products').filter(p => p.active);
    setCategories(categoriesData);
    setProducts(productsData);
    if (categoriesData.length > 0) {
      setSelectedCategory(categoriesData[0].id);
    }
  };

  const filteredProducts = selectedCategory
    ? products.filter(p => p.categoryId === selectedCategory)
    : products;

  const addToCart = (product) => {
    const existing = cart.find(item => item.productId === product.id);
    if (existing) {
      setCart(cart.map(item =>
        item.productId === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, {
        id: Date.now(),
        productId: product.id,
        productName: product.name,
        quantity: 1,
        priceEach: product.price,
        modifiers: [],
        targetRole: product.targetRole
      }]);
    }
    addNotification({
      type: 'success',
      title: 'تمت الإضافة',
      message: `تم إضافة ${product.name} إلى الطلب`
    });
  };

  const removeFromCart = (itemId) => {
    setCart(cart.filter(item => item.id !== itemId));
  };

  const updateQuantity = (itemId, newQuantity) => {
    if (newQuantity === 0) {
      removeFromCart(itemId);
      return;
    }
    setCart(cart.map(item =>
      item.id === itemId ? { ...item, quantity: newQuantity } : item
    ));
  };

  const addModifier = (itemId, modifier) => {
    setCart(cart.map(item =>
      item.id === itemId
        ? { ...item, modifiers: [modifier] }
        : item
    ));
  };

  const calculateSubtotal = () => {
    return cart.reduce((sum, item) => sum + (item.priceEach * item.quantity), 0);
  };

  const calculateTax = () => {
    return calculateSubtotal() * 0.2;
  };

  const calculateTotal = () => {
    return calculateSubtotal() + calculateTax();
  };

  const handleSubmitOrder = () => {
    if (cart.length === 0) {
      addNotification({
        type: 'error',
        title: 'خطأ',
        message: 'الرجاء إضافة منتجات للطلب'
      });
      return;
    }

    const orders = getData('orders');
    const tables = getData('tables');
    
    const newOrder = {
      id: orders.length + 1,
      ref: generateOrderRef(),
      tableId: selectedTable?.id,
      serverId: user.id,
      serverName: user.name,
      status: ORDER_STATUS.PENDING,
      items: cart,
      subtotal: calculateSubtotal(),
      tax: calculateTax(),
      total: calculateTotal(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      notes: notes
    };

    orders.push(newOrder);
    saveData('orders', orders);

    // تحديث حالة الطاولة
    const updatedTables = tables.map(t =>
      t.id === selectedTable?.id
        ? { ...t, status: TABLE_STATUS.OCCUPIED, currentOrderId: newOrder.id }
        : t
    );
    saveData('tables', updatedTables);

    // إرسال إشعارات للباريستا والطباخ
    const drinksItems = cart.filter(item => item.targetRole === ROLES.BARISTA);
    const foodItems = cart.filter(item => item.targetRole === ROLES.CUISINIER);

    if (drinksItems.length > 0) {
      addNotification({
        type: 'info',
        title: '🥤 طلب جديد للمشروبات',
        message: `طلب ${newOrder.ref} - طاولة ${selectedTable?.number}`,
        targetRole: ROLES.BARISTA
      });
    }

    if (foodItems.length > 0) {
      addNotification({
        type: 'info',
        title: '🍽️ طلب جديد للمطبخ',
        message: `طلب ${newOrder.ref} - طاولة ${selectedTable?.number}`,
        targetRole: ROLES.CUISINIER
      });
    }

    addNotification({
      type: 'success',
      title: 'تم إنشاء الطلب',
      message: `تم إنشاء الطلب ${newOrder.ref} بنجاح`
    });

    // العودة للصفحة السابقة
    onBack?.();
  };

  return (
    <div className="h-screen flex flex-col" dir="rtl">
      {/* Header */}
      <div className="bg-white shadow-sm p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="text-gray-600 hover:text-gray-800"
          >
            ← رجوع
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">طلب جديد</h1>
            {selectedTable && (
              <p className="text-sm text-gray-600">الطاولة {selectedTable.number}</p>
            )}
          </div>
        </div>
        <button
          onClick={handleSubmitOrder}
          className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 font-bold"
        >
          ✓ تأكيد الطلب
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Products Section */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
          {/* Categories */}
          <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                {cat.nameAr}
              </button>
            ))}
          </div>

          {/* Products Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.map(product => (
              <div
                key={product.id}
                onClick={() => addToCart(product)}
                className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow cursor-pointer p-4"
              >
                <div className="text-4xl text-center mb-2">{product.image}</div>
                <h3 className="font-bold text-gray-800 text-center mb-2">{product.name}</h3>
                <div className="text-blue-600 font-bold text-center text-lg">
                  {product.price.toFixed(2)} DH
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cart Section */}
        <div className="w-96 bg-white shadow-lg overflow-y-auto">
          <div className="p-4 border-b">
            <h2 className="text-xl font-bold text-gray-800">الطلب الحالي</h2>
            <p className="text-sm text-gray-600">{cart.length} منتج</p>
          </div>

          <div className="p-4 space-y-3">
            {cart.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <div className="text-4xl mb-2">🛒</div>
                <p>لم تتم إضافة منتجات بعد</p>
              </div>
            ) : (
              cart.map(item => {
                const product = products.find(p => p.id === item.productId);
                return (
                  <div key={item.id} className="bg-gray-50 rounded-lg p-3">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-800">{item.productName}</h4>
                        <p className="text-sm text-gray-600">
                          {item.priceEach.toFixed(2)} DH × {item.quantity}
                        </p>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        ✕
                      </button>
                    </div>

                    {/* Quantity Controls */}
                    <div className="flex items-center gap-2 mb-2">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-8 h-8 bg-gray-200 rounded hover:bg-gray-300"
                      >
                        -
                      </button>
                      <span className="w-8 text-center font-bold">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-8 h-8 bg-gray-200 rounded hover:bg-gray-300"
                      >
                        +
                      </button>
                    </div>

                    {/* Modifiers */}
                    {product?.modifiers && product.modifiers.length > 0 && (
                      <div className="flex gap-2 flex-wrap">
                        {product.modifiers.map(mod => (
                          <button
                            key={mod}
                            onClick={() => addModifier(item.id, mod)}
                            className={`text-xs px-2 py-1 rounded ${
                              item.modifiers.includes(mod)
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                            }`}
                          >
                            {mod}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="text-left text-sm font-bold text-gray-800 mt-2">
                      {(item.priceEach * item.quantity).toFixed(2)} DH
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Notes */}
          <div className="p-4 border-t">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ملاحظات (اختياري)..."
              className="w-full border rounded-lg p-2 text-sm"
              rows="2"
            />
          </div>

          {/* Totals */}
          <div className="p-4 border-t bg-gray-50">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">المجموع الفرعي:</span>
                <span className="font-bold">{calculateSubtotal().toFixed(2)} DH</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">الضريبة (20%):</span>
                <span className="font-bold">{calculateTax().toFixed(2)} DH</span>
              </div>
              <div className="flex justify-between text-lg font-bold border-t pt-2">
                <span>الإجمالي:</span>
                <span className="text-blue-600">{calculateTotal().toFixed(2)} DH</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewOrderView;
