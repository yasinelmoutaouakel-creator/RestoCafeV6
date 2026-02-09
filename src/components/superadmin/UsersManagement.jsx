import { useState, useEffect } from 'react';
import { getData, saveData, ROLES } from '../../data/initialData';
import { useNotifications } from '../../contexts/NotificationContext';

const UsersManagement = () => {
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    role: ROLES.SERVEUR,
    email: '',
    phone: '',
    active: true
  });
  const { addNotification } = useNotifications();

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = () => {
    const usersData = getData('users');
    setUsers(usersData);
  };

  const getRoleLabel = (role) => {
    const labels = {
      [ROLES.SUPERADMIN]: 'مدير عام',
      [ROLES.SERVEUR]: 'نادل',
      [ROLES.BARISTA]: 'باريستا',
      [ROLES.CUISINIER]: 'طباخ',
      [ROLES.CAISSIER]: 'أمين صندوق'
    };
    return labels[role] || role;
  };

  const getRoleBadgeColor = (role) => {
    const colors = {
      [ROLES.SUPERADMIN]: 'bg-purple-100 text-purple-800',
      [ROLES.SERVEUR]: 'bg-blue-100 text-blue-800',
      [ROLES.BARISTA]: 'bg-yellow-100 text-yellow-800',
      [ROLES.CUISINIER]: 'bg-green-100 text-green-800',
      [ROLES.CAISSIER]: 'bg-red-100 text-red-800'
    };
    return colors[role] || 'bg-gray-100 text-gray-800';
  };

  const handleOpenModal = (user = null) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        username: user.username,
        password: '',
        name: user.name,
        role: user.role,
        email: user.email,
        phone: user.phone,
        active: user.active
      });
    } else {
      setEditingUser(null);
      setFormData({
        username: '',
        password: '',
        name: '',
        role: ROLES.SERVEUR,
        email: '',
        phone: '',
        active: true
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingUser(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const allUsers = getData('users');
    
    if (editingUser) {
      // Update existing user
      const updatedUsers = allUsers.map(u =>
        u.id === editingUser.id
          ? {
              ...u,
              ...formData,
              password: formData.password || u.password // Keep old password if not changed
            }
          : u
      );
      saveData('users', updatedUsers);
      addNotification({
        type: 'success',
        title: 'تم التحديث',
        message: `تم تحديث بيانات ${formData.name}`
      });
    } else {
      // Create new user
      const newUser = {
        id: allUsers.length + 1,
        ...formData,
        createdAt: new Date().toISOString()
      };
      allUsers.push(newUser);
      saveData('users', allUsers);
      addNotification({
        type: 'success',
        title: 'تم الإضافة',
        message: `تم إضافة ${formData.name} بنجاح`
      });
    }
    
    loadUsers();
    handleCloseModal();
  };

  const toggleUserStatus = (userId) => {
    const allUsers = getData('users');
    const updatedUsers = allUsers.map(u =>
      u.id === userId ? { ...u, active: !u.active } : u
    );
    saveData('users', updatedUsers);
    loadUsers();
    
    const user = allUsers.find(u => u.id === userId);
    addNotification({
      type: 'info',
      title: user.active ? 'تم التعطيل' : 'تم التفعيل',
      message: `تم ${user.active ? 'تعطيل' : 'تفعيل'} حساب ${user.name}`
    });
  };

  const deleteUser = (userId) => {
    if (!confirm('هل أنت متأكد من حذف هذا المستخدم؟')) return;
    
    const allUsers = getData('users');
    const updatedUsers = allUsers.filter(u => u.id !== userId);
    saveData('users', updatedUsers);
    loadUsers();
    
    addNotification({
      type: 'warning',
      title: 'تم الحذف',
      message: 'تم حذف المستخدم'
    });
  };

  const stats = {
    total: users.length,
    active: users.filter(u => u.active).length,
    byRole: Object.values(ROLES).reduce((acc, role) => {
      acc[role] = users.filter(u => u.role === role).length;
      return acc;
    }, {})
  };

  return (
    <div className="p-6" dir="rtl">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">👥 إدارة المستخدمين</h1>
          <p className="text-gray-600">إضافة وتعديل وحذف حسابات المستخدمين</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-bold"
        >
          + إضافة مستخدم جديد
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-6 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">إجمالي المستخدمين</div>
          <div className="text-2xl font-bold text-gray-800">{stats.total}</div>
        </div>
        <div className="bg-green-50 rounded-lg shadow p-4">
          <div className="text-sm text-gray-600 mb-1">نشط</div>
          <div className="text-2xl font-bold text-green-600">{stats.active}</div>
        </div>
        {Object.entries(stats.byRole).map(([role, count]) => (
          <div key={role} className="bg-white rounded-lg shadow p-4">
            <div className="text-xs text-gray-600 mb-1">{getRoleLabel(role)}</div>
            <div className="text-2xl font-bold text-gray-800">{count}</div>
          </div>
        ))}
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">#</th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الاسم</th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">اسم المستخدم</th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الدور</th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">البريد</th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الهاتف</th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الحالة</th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-700 uppercase">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {users.map(user => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-600">{user.id}</td>
                <td className="px-4 py-3">
                  <div className="font-bold text-gray-800">{user.name}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-mono text-sm text-gray-600">{user.username}</div>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${getRoleBadgeColor(user.role)}`}>
                    {getRoleLabel(user.role)}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">{user.email}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{user.phone}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => toggleUserStatus(user.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      user.active
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {user.active ? '✓ نشط' : '✕ معطل'}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOpenModal(user)}
                      className="text-blue-600 hover:text-blue-800 text-sm font-bold"
                    >
                      تعديل
                    </button>
                    {user.role !== ROLES.SUPERADMIN && (
                      <button
                        onClick={() => deleteUser(user.id)}
                        className="text-red-600 hover:text-red-800 text-sm font-bold"
                      >
                        حذف
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              {editingUser ? 'تعديل مستخدم' : 'إضافة مستخدم جديد'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  الاسم الكامل
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  اسم المستخدم
                </label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full border rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  كلمة المرور {editingUser && '(اتركها فارغة للاحتفاظ بالحالية)'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full border rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  الدور الوظيفي
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full border rounded-lg p-2"
                >
                  {Object.values(ROLES).map(role => (
                    <option key={role} value={role}>{getRoleLabel(role)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full border rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  رقم الهاتف
                </label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full border rounded-lg p-2"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="active"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="w-4 h-4"
                />
                <label htmlFor="active" className="text-sm font-bold text-gray-700">
                  الحساب نشط
                </label>
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-bold"
                >
                  {editingUser ? 'تحديث' : 'إضافة'}
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400 font-bold"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersManagement;
