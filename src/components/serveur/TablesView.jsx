import { useState, useEffect } from 'react';
import { getData, saveData, TABLE_STATUS } from '../../data/initialData';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';

const TablesView = ({ onSelectTable }) => {
  const [tables, setTables] = useState([]);
  const [selectedZone, setSelectedZone] = useState('all');
  const { user } = useAuth();
  const { addNotification } = useNotifications();

  useEffect(() => {
    loadTables();
  }, []);

  const loadTables = () => {
    const tablesData = getData('tables');
    setTables(tablesData);
  };

  const zones = ['all', ...new Set(tables.map(t => t.zone))];
  
  const filteredTables = selectedZone === 'all' 
    ? tables 
    : tables.filter(t => t.zone === selectedZone);

  const getTableColor = (status) => {
    switch (status) {
      case TABLE_STATUS.EMPTY:
        return 'bg-white border-2 border-gray-300 hover:border-blue-400';
      case TABLE_STATUS.OCCUPIED:
        return 'bg-red-500 text-white border-2 border-red-600 hover:border-red-700';
      case TABLE_STATUS.RESERVED:
        return 'bg-blue-500 text-white border-2 border-blue-600 hover:border-blue-700';
      default:
        return 'bg-gray-200';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case TABLE_STATUS.EMPTY:
        return 'متاحة';
      case TABLE_STATUS.OCCUPIED:
        return 'محجوزة';
      case TABLE_STATUS.RESERVED:
        return 'محجوزة مسبقاً';
      default:
        return '';
    }
  };

  const handleTableClick = (table) => {
    if (table.status === TABLE_STATUS.EMPTY) {
      // فتح نافذة طلب جديد
      onSelectTable?.(table);
    } else if (table.status === TABLE_STATUS.OCCUPIED) {
      // عرض تفاصيل الطلب الحالي
      onSelectTable?.(table);
    }
  };

  const handleReserveTable = (tableId) => {
    const customerName = prompt('اسم العميل:');
    if (!customerName) return;

    const updatedTables = tables.map(t =>
      t.id === tableId
        ? {
            ...t,
            status: TABLE_STATUS.RESERVED,
            reservedFor: customerName,
            reservedAt: new Date().toISOString()
          }
        : t
    );
    setTables(updatedTables);
    saveData('tables', updatedTables);
    addNotification({
      type: 'success',
      title: 'تم الحجز',
      message: `تم حجز الطاولة ${tables.find(t => t.id === tableId)?.number} لـ ${customerName}`
    });
  };

  const stats = {
    total: tables.length,
    empty: tables.filter(t => t.status === TABLE_STATUS.EMPTY).length,
    occupied: tables.filter(t => t.status === TABLE_STATUS.OCCUPIED).length,
    reserved: tables.filter(t => t.status === TABLE_STATUS.RESERVED).length
  };

  return (
    <div className="p-6" dir="rtl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">🪑 إدارة الطاولات</h1>
        <p className="text-gray-600">عرض وإدارة حالة الطاولات</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">إجمالي الطاولات</div>
          <div className="text-2xl font-bold text-gray-800">{stats.total}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">متاحة</div>
          <div className="text-2xl font-bold text-green-600">{stats.empty}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">محجوزة</div>
          <div className="text-2xl font-bold text-red-600">{stats.occupied}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">محجوزة مسبقاً</div>
          <div className="text-2xl font-bold text-blue-600">{stats.reserved}</div>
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

      {/* Tables Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredTables.map(table => (
          <div
            key={table.id}
            onClick={() => handleTableClick(table)}
            className={`${getTableColor(table.status)} rounded-lg p-6 cursor-pointer transition-all transform hover:scale-105 shadow-lg`}
          >
            <div className="text-center">
              <div className="text-4xl font-bold mb-2">{table.number}</div>
              <div className="text-sm mb-2">
                {table.capacity} {table.capacity > 2 ? 'مقاعد' : 'مقعدين'}
              </div>
              <div className="text-xs opacity-90 mb-2">{getStatusText(table.status)}</div>
              {table.status === TABLE_STATUS.RESERVED && table.reservedFor && (
                <div className="text-xs mt-2 p-2 bg-white bg-opacity-20 rounded">
                  {table.reservedFor}
                </div>
              )}
              {table.status === TABLE_STATUS.EMPTY && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleReserveTable(table.id);
                  }}
                  className="mt-2 text-xs bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600"
                >
                  حجز مسبق
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="mt-6 bg-white rounded-lg shadow p-4">
        <h3 className="font-bold text-gray-800 mb-3">مفتاح الألوان:</h3>
        <div className="flex gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-white border-2 border-gray-300 rounded"></div>
            <span className="text-sm text-gray-700">متاحة (خالية)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-red-500 rounded"></div>
            <span className="text-sm text-gray-700">محجوزة (عامرة)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-blue-500 rounded"></div>
            <span className="text-sm text-gray-700">محجوزة مسبقاً</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TablesView;
