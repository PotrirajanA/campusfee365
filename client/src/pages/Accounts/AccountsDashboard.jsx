import { useCallback, useEffect, useState } from 'react';
import DeptYearFeeSection from '../../components/fees/DeptYearFeeSection';
import CommonFeeSection from '../../components/fees/CommonFeeSection';
import FeeSummaryCards from '../../components/fees/FeeSummaryCards';
import Toast from '../../components/common/Toast';
import ConfirmModal from '../../components/common/ConfirmModal';
import { API_BASE_URL, getAuthHeaders } from '../../services/api';
import '../Admin/AdminDashboard.css';

const TABS = [
  { key: 'summary', label: 'Fee Summary' },
  { key: 'tuition', label: 'Tuition Fees' },
  { key: 'exam', label: 'Exam Fees' },
  { key: 'hostel', label: 'Hostel Fees' },
  { key: 'bus', label: 'Bus Fees' },
];

function AccountsDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('summary');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const [departments, setDepartments] = useState([]);
  const [studyYears, setStudyYears] = useState([]);
  const [tuitionFees, setTuitionFees] = useState([]);
  const [examFees, setExamFees] = useState([]);
  const [hostelFees, setHostelFees] = useState([]);
  const [busFees, setBusFees] = useState([]);

  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    endpoint: '',
    id: null,
    label: '',
  });

  const showToast = (message, type = 'success') => setToast({ message, type });

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const headers = getAuthHeaders();
      const [deptRes, dropRes, tuitionRes, examRes, hostelRes, busRes] =
        await Promise.all([
          fetch(`${API_BASE_URL}/departments`, { headers }),
          fetch(`${API_BASE_URL}/dropdowns`, { headers }),
          fetch(`${API_BASE_URL}/fees/tuition`, { headers }),
          fetch(`${API_BASE_URL}/fees/exam`, { headers }),
          fetch(`${API_BASE_URL}/fees/hostel`, { headers }),
          fetch(`${API_BASE_URL}/fees/bus`, { headers }),
        ]);

      if (
        !deptRes.ok ||
        !dropRes.ok ||
        !tuitionRes.ok ||
        !examRes.ok ||
        !hostelRes.ok ||
        !busRes.ok
      ) {
        throw new Error('Failed to load fee data from server');
      }

      const [deptData, dropData, tuitionData, examData, hostelData, busData] =
        await Promise.all([
          deptRes.json(),
          dropRes.json(),
          tuitionRes.json(),
          examRes.json(),
          hostelRes.json(),
          busRes.json(),
        ]);

      setDepartments(Array.isArray(deptData) ? deptData : []);
      setStudyYears(dropData?.studyYear || []);
      setTuitionFees(Array.isArray(tuitionData) ? tuitionData : []);
      setExamFees(Array.isArray(examData) ? examData : []);
      setHostelFees(Array.isArray(hostelData) ? hostelData : []);
      setBusFees(Array.isArray(busData) ? busData : []);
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

  const createBulkSaveHandler = (endpoint, setter, label) => async (payload) => {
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
      const response = await fetch(`${API_BASE_URL}/fees/${endpoint}/bulk`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || `Failed to add ${label}`);
      }

      setter((prev) => [...data.created, ...prev]);
      const msg =
        data.skipped > 0
          ? `${data.created.length} ${label} added (${data.skipped} already set skipped)`
          : `${data.created.length} ${label} added successfully`;
      showToast(msg);
      return true;
    } catch (error) {
      setApiError(error.message);
      showToast(error.message, 'error');
      return false;
    }
  };

  const createUpdateHandler = (endpoint, setter, label) => async (id, payload) => {
    setApiError('');
    try {
      const response = await fetch(`${API_BASE_URL}/fees/${endpoint}/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || `Failed to update ${label}`);
      }
      setter((prev) => prev.map((item) => (item._id === data._id ? data : item)));
      showToast(`${label} updated successfully`);
      return true;
    } catch (error) {
      setApiError(error.message);
      showToast(error.message, 'error');
      return false;
    }
  };

  const createSaveHandler = (endpoint, setter, label) => async (payload, editingId) => {
    setApiError('');
    try {
      const isEdit = editingId !== null;
      const response = await fetch(
        isEdit
          ? `${API_BASE_URL}/fees/${endpoint}/${editingId}`
          : `${API_BASE_URL}/fees/${endpoint}`,
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || `Failed to save ${label}`);
      }

      if (isEdit) {
        setter((prev) => prev.map((item) => (item._id === data._id ? data : item)));
        showToast(`${label} updated successfully`);
      } else {
        setter((prev) => [data, ...prev]);
        showToast(`${label} added successfully`);
      }
      return true;
    } catch (error) {
      setApiError(error.message);
      showToast(error.message, 'error');
      return false;
    }
  };

  const askDelete = (endpoint, id, label) => {
    setConfirmState({ isOpen: true, endpoint, id, label });
  };

  const handleConfirmDelete = async () => {
    const { endpoint, id } = confirmState;
    setConfirmState({ isOpen: false, endpoint: '', id: null, label: '' });
    setApiError('');

    try {
      const response = await fetch(`${API_BASE_URL}/fees/${endpoint}/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to delete fee record');
      }

      const setterMap = {
        tuition: setTuitionFees,
        exam: setExamFees,
        hostel: setHostelFees,
        bus: setBusFees,
      };
      setterMap[endpoint]((prev) => prev.filter((item) => item._id !== id));
      showToast('Fee record deleted successfully');
    } catch (error) {
      setApiError(error.message);
      showToast(error.message, 'error');
    }
  };

  const currentTabLabel = TABS.find((t) => t.key === activeTab)?.label || 'Fees';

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
            Manage fee summaries, tuition, exam, hostel, and bus fee structures.
          </p>

          <nav className="underline-tabs">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`underline-tab-btn ${activeTab === tab.key ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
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
        ) : (
          <>
            {activeTab === 'summary' && (
              <FeeSummaryCards departments={departments} studyYears={studyYears} />
            )}
            {activeTab === 'tuition' && (
              <DeptYearFeeSection
                title="Tuition Fee"
                fees={tuitionFees}
                departments={departments}
                studyYears={studyYears}
                onBulkSave={createBulkSaveHandler('tuition', setTuitionFees, 'Tuition Fee')}
                onUpdate={createUpdateHandler('tuition', setTuitionFees, 'Tuition Fee')}
                onDelete={(fee) =>
                  askDelete('tuition', fee._id, `Tuition Fee for ${fee.department} - ${fee.year}`)
                }
              />
            )}

            {activeTab === 'exam' && (
              <DeptYearFeeSection
                title="Exam Fee"
                fees={examFees}
                departments={departments}
                studyYears={studyYears}
                onBulkSave={createBulkSaveHandler('exam', setExamFees, 'Exam Fee')}
                onUpdate={createUpdateHandler('exam', setExamFees, 'Exam Fee')}
                onDelete={(fee) =>
                  askDelete('exam', fee._id, `Exam Fee for ${fee.department} - ${fee.year}`)
                }
              />
            )}

            {activeTab === 'hostel' && (
              <CommonFeeSection
                title="Hostel Fee"
                defaultDescription="Common Hostel Fee"
                fees={hostelFees}
                onSave={createSaveHandler('hostel', setHostelFees, 'Hostel Fee')}
                onDelete={(fee) => askDelete('hostel', fee._id, fee.description)}
              />
            )}

            {activeTab === 'bus' && (
              <CommonFeeSection
                title="Bus Fee"
                defaultDescription="Common College Bus Fee"
                fees={busFees}
                onSave={createSaveHandler('bus', setBusFees, 'Bus Fee')}
                onDelete={(fee) => askDelete('bus', fee._id, fee.description)}
              />
            )}
          </>
        )}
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
        onCancel={() => setConfirmState({ isOpen: false, endpoint: '', id: null, label: '' })}
      />
    </div>
  );
}

export default AccountsDashboard;
