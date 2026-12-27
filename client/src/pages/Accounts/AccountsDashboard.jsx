import { useCallback, useEffect, useState } from 'react';
import DeptYearFeeSection from '../../components/fees/DeptYearFeeSection';
import CommonFeeSection from '../../components/fees/CommonFeeSection';
import FeeSummaryCards from '../../components/fees/FeeSummaryCards';
import Toast from '../../components/common/Toast';
import ConfirmModal from '../../components/common/ConfirmModal';
import { API_BASE_URL, getAuthHeaders } from '../../services/api';
import '../Admin/AdminDashboard.css';

function AccountsDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('summary');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const [departments, setDepartments] = useState([]);
  const [studyYears, setStudyYears] = useState([]);
  const [categories, setCategories] = useState([]);
  const [feesByCode, setFeesByCode] = useState({});

  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    code: '',
    id: null,
    label: '',
  });

  const showToast = (message, type = 'success') => setToast({ message, type });

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const headers = getAuthHeaders();
      const [deptRes, dropRes, catRes] = await Promise.all([
        fetch(`${API_BASE_URL}/departments`, { headers }),
        fetch(`${API_BASE_URL}/dropdowns`, { headers }),
        fetch(`${API_BASE_URL}/fees/categories`, { headers }),
      ]);

      if (!deptRes.ok || !dropRes.ok || !catRes.ok) {
        throw new Error('Failed to load fee data from server');
      }

      const [deptData, dropData, catData] = await Promise.all([
        deptRes.json(),
        dropRes.json(),
        catRes.json(),
      ]);

      const catList = Array.isArray(catData) ? catData : [];
      const feeEntries = await Promise.all(
        catList.map(async (cat) => {
          const res = await fetch(`${API_BASE_URL}/fees/structures/${cat.code}`, { headers });
          const data = res.ok ? await res.json() : [];
          return [cat.code, Array.isArray(data) ? data : []];
        })
      );

      setDepartments(Array.isArray(deptData) ? deptData : []);
      setStudyYears(dropData?.studyYear || []);
      setCategories(catList);
      setFeesByCode(Object.fromEntries(feeEntries));
    } catch (error) {
      setApiError(
        `Database/Server connection failed (${error.message}). Make sure backend & MongoDB are running.`
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleBulkSave = (cat) => async (payload) => {
    setApiError('');
    if (!payload.departments?.length) {
      const msg = 'Please select at least one department';
      setApiError(msg);
      showToast(msg, 'error');
      return false;
    }
    if (!payload.years?.length) {
      const msg = 'Please select at least one year';
      setApiError(msg);
      showToast(msg, 'error');
      return false;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/fees/structures/${cat.code}/bulk`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || `Failed to add ${cat.name}`);

      setFeesByCode((prev) => ({
        ...prev,
        [cat.code]: [...data.created, ...(prev[cat.code] || [])],
      }));
      const msg =
        data.skipped > 0
          ? `${data.created.length} ${cat.name} added (${data.skipped} already set skipped)`
          : `${data.created.length} ${cat.name} added successfully`;
      showToast(msg);
      return true;
    } catch (error) {
      setApiError(error.message);
      showToast(error.message, 'error');
      return false;
    }
  };

  const handleUpdate = (cat) => async (id, payload) => {
    setApiError('');
    try {
      const response = await fetch(`${API_BASE_URL}/fees/structures/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || `Failed to update ${cat.name}`);

      setFeesByCode((prev) => ({
        ...prev,
        [cat.code]: (prev[cat.code] || []).map((item) =>
          item._id === data._id ? data : item
        ),
      }));
      showToast(`${cat.name} updated successfully`);
      return true;
    } catch (error) {
      setApiError(error.message);
      showToast(error.message, 'error');
      return false;
    }
  };

  const handleCommonSave = (cat) => async (payload, editingId) => {
    setApiError('');
    try {
      const isEdit = editingId !== null;
      const response = await fetch(
        isEdit
          ? `${API_BASE_URL}/fees/structures/${editingId}`
          : `${API_BASE_URL}/fees/structures/${cat.code}`,
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || `Failed to save ${cat.name}`);

      setFeesByCode((prev) => ({
        ...prev,
        [cat.code]: isEdit
          ? (prev[cat.code] || []).map((item) => (item._id === data._id ? data : item))
          : [data, ...(prev[cat.code] || [])],
      }));
      showToast(`${cat.name} ${isEdit ? 'updated' : 'added'} successfully`);
      return true;
    } catch (error) {
      setApiError(error.message);
      showToast(error.message, 'error');
      return false;
    }
  };

  const askDelete = (code, id, label) => {
    setConfirmState({ isOpen: true, code, id, label });
  };

  const handleConfirmDelete = async () => {
    const { code, id } = confirmState;
    setConfirmState({ isOpen: false, code: '', id: null, label: '' });
    setApiError('');

    try {
      const response = await fetch(`${API_BASE_URL}/fees/structures/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to delete fee record');
      }

      setFeesByCode((prev) => ({
        ...prev,
        [code]: (prev[code] || []).filter((item) => item._id !== id),
      }));
      showToast('Fee record deleted successfully');
    } catch (error) {
      setApiError(error.message);
      showToast(error.message, 'error');
    }
  };

  const activeCategory = categories.find((c) => c.code === activeTab) || null;
  const currentTabLabel = activeTab === 'summary' ? 'Fee Summary' : activeCategory?.name || 'Fees';

  return (
    <div className="admin-layout">
      <header className="topbar-nav">
        <div className="topbar-inner">
          <div className="topbar-brand">
            <div className="topbar-logo">SC</div>
            <span className="topbar-title">Smart Campus 365</span>
          </div>

          <div className="topbar-user">
            <div className="topbar-user-info">
              <div className="topbar-user-name">{user?.name || 'Accounts Staff'}</div>
              <div className="topbar-user-id">{user?.userId}</div>
            </div>
            <span className="role-pill">{user?.roleLabel || 'Accounts Staff'}</span>
            <span className="topbar-divider" />
            <button type="button" className="signout-btn" onClick={onLogout}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="page-header-band">
        <div className="page-header-inner">
          <h1 className="page-heading">Accounts &amp; Fee Settings</h1>
          <p className="page-subheading">
            Manage fee summaries and all dynamic fee categories from the database.
          </p>

          <nav className="underline-tabs">
            <button
              type="button"
              className={`underline-tab-btn ${activeTab === 'summary' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('summary');
                setApiError('');
              }}
            >
              Fee Summary
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                className={`underline-tab-btn ${activeTab === cat.code ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(cat.code);
                  setApiError('');
                }}
              >
                {cat.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <main className="admin-main">
        <div className="admin-topbar">
          <h1>{currentTabLabel}</h1>
          <button type="button" className="admin-btn-secondary" onClick={fetchAllData}>
            Refresh from DB
          </button>
        </div>

        {apiError && (
          <div
            className="admin-card"
            style={{
              background: '#fef2f2',
              borderColor: '#fecaca',
              color: '#b91c1c',
              padding: '0.9rem 1.25rem',
            }}
          >
            {apiError}
          </div>
        )}

        {loading ? (
          <div className="admin-card empty-state">Loading data from database...</div>
        ) : activeTab === 'summary' ? (
          <FeeSummaryCards departments={departments} studyYears={studyYears} />
        ) : activeCategory ? (
          activeCategory.scope === 'dept_year' ? (
            <DeptYearFeeSection
              key={activeCategory.code}
              title={activeCategory.name}
              fees={feesByCode[activeCategory.code] || []}
              departments={departments}
              studyYears={studyYears}
              onBulkSave={handleBulkSave(activeCategory)}
              onUpdate={handleUpdate(activeCategory)}
              onDelete={(fee) =>
                askDelete(
                  activeCategory.code,
                  fee._id,
                  `${activeCategory.name} for ${fee.department} - ${fee.year}`
                )
              }
            />
          ) : (
            <CommonFeeSection
              key={activeCategory.code}
              title={activeCategory.name}
              defaultDescription={`Common ${activeCategory.name}`}
              fees={feesByCode[activeCategory.code] || []}
              onSave={handleCommonSave(activeCategory)}
              onDelete={(fee) => askDelete(activeCategory.code, fee._id, fee.description)}
            />
          )
        ) : null}
      </main>

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      <ConfirmModal
        isOpen={confirmState.isOpen}
        title="Confirm Delete"
        message={`Are you sure you want to delete ${confirmState.label}? This action cannot be undone.`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmState({ isOpen: false, code: '', id: null, label: '' })}
      />
    </div>
  );
}

export default AccountsDashboard;
