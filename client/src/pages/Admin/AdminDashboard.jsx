import { useCallback, useEffect, useState } from 'react';
import Sidebar from '../../components/layout/Sidebar';
import StudentForm from '../../components/students/StudentForm';
import StudentFilters from '../../components/students/StudentFilters';
import StudentTable from '../../components/students/StudentTable';
import StaffForm from '../../components/staff/StaffForm';
import StaffFilters from '../../components/staff/StaffFilters';
import StaffTable from '../../components/staff/StaffTable';
import Toast from '../../components/common/Toast';
import ConfirmModal from '../../components/common/ConfirmModal';
import './AdminDashboard.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const EMPTY_STUDENT_FORM = {
  name: '',
  joiningYear: '',
  department: '',
  year: '',
  rollNo: '',
  email: '',
  phone: '',
  residenceType: '',
  busType: '',
};

const EMPTY_DROPDOWNS = {
  joiningYear: [],
  studyYear: [],
  residenceType: [],
  busType: [],
  staffRole: [],
};

function previewRollNumber(deptCode, joiningYear, existingStudents) {
  if (!deptCode || !joiningYear) return '';
  const yearPrefix = String(joiningYear).slice(-2);
  const matchingCount = existingStudents.filter(
    (student) =>
      student.department === deptCode &&
      String(student.joiningYear) === String(joiningYear)
  ).length;
  const sequence = String(matchingCount + 1).padStart(3, '0');
  return `${yearPrefix}${deptCode}${sequence}`;
}

function previewEmail(rollNo) {
  if (!rollNo) return '';
  return `${rollNo.toLowerCase()}@smartcampus365.edu`;
}

const ROLE_PREFIX_MAP = {
  COLLEGE_ADMIN: 'ADM',
  ACCOUNTS_STAFF: 'ACC',
  SYSTEM_ADMIN: 'SYS',
  ADMIN: 'ADM',
  ACCOUNTANT: 'ACC',
};

function previewStaffId(role, existingStaff, staffRoles) {
  if (!role) return '';
  const roleDoc = staffRoles.find((r) => r.value === role);
  const rawValue = String(roleDoc?.value || role).trim().toUpperCase().replace(/\s+/g, '_');
  const prefix = roleDoc?.prefix
    ? String(roleDoc.prefix).trim().toUpperCase()
    : ROLE_PREFIX_MAP[rawValue] || rawValue.slice(0, 3);
  const count = existingStaff.filter((member) => member.role === role).length;
  const sequence = String(count + 1).padStart(3, '0');
  return `${prefix}${sequence}`;
}

function AdminDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('students');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const [departments, setDepartments] = useState([]);
  const [dropdowns, setDropdowns] = useState(EMPTY_DROPDOWNS);
  const [students, setStudents] = useState([]);
  const [staffList, setStaffList] = useState([]);

  const [studentForm, setStudentForm] = useState(EMPTY_STUDENT_FORM);
  const [editingStudentId, setEditingStudentId] = useState(null);

  const [filters, setFilters] = useState({
    search: '',
    department: '',
    joiningYear: '',
    residenceType: '',
    busType: '',
  });

  const [staffForm, setStaffForm] = useState({
    name: '',
    staffId: '',
    role: '',
    joiningYear: '',
    email: '',
    phone: '',
  });
  const [editingStaffId, setEditingStaffId] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    type: '',
    id: null,
    label: '',
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const [staffFilters, setStaffFilters] = useState({
    search: '',
    role: '',
    joiningYear: '',
  });

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const [deptRes, dropRes, studentRes, staffRes] = await Promise.all([
        fetch(`${API_BASE_URL}/departments`),
        fetch(`${API_BASE_URL}/dropdowns`),
        fetch(`${API_BASE_URL}/students`),
        fetch(`${API_BASE_URL}/staff`),
      ]);

      if (!deptRes.ok || !dropRes.ok || !studentRes.ok || !staffRes.ok) {
        throw new Error('Failed to load data from server');
      }

      const [deptData, dropData, studentData, staffData] = await Promise.all([
        deptRes.json(),
        dropRes.json(),
        studentRes.json(),
        staffRes.json(),
      ]);

      setDepartments(Array.isArray(deptData) ? deptData : []);
      setDropdowns({
        joiningYear: dropData?.joiningYear || [],
        studyYear: dropData?.studyYear || [],
        residenceType: dropData?.residenceType || [],
        busType: dropData?.busType || [],
        staffRole: dropData?.staffRole || [],
      });
      setStudents(Array.isArray(studentData) ? studentData : []);
      setStaffList(Array.isArray(staffData) ? staffData : []);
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

  const updatePreview = (deptCode, joiningYear) => {
    if (editingStudentId !== null) return {};
    const rollNo = previewRollNumber(deptCode, joiningYear, students);
    return { rollNo, email: previewEmail(rollNo) };
  };

  const handleDepartmentChange = (deptCode) => {
    setStudentForm((prev) => ({
      ...prev,
      department: deptCode,
      ...updatePreview(deptCode, prev.joiningYear),
    }));
  };

  const handleJoiningYearChange = (joiningYear) => {
    setStudentForm((prev) => ({
      ...prev,
      joiningYear,
      ...updatePreview(prev.department, joiningYear),
    }));
  };

  const handleResidenceChange = (value) => {
    setStudentForm((prev) => ({
      ...prev,
      residenceType: value,
      busType: value === 'Day Scholar' ? prev.busType : '',
    }));
  };

  const handleSubmitStudent = async (event) => {
    event.preventDefault();
    setApiError('');

    const trimmedPhone = studentForm.phone.trim();
    if (!/^[0-9]{10}$/.test(trimmedPhone)) {
      setApiError('Phone number must be exactly 10 digits');
      return;
    }

    if (studentForm.residenceType === 'Day Scholar' && !studentForm.busType) {
      setApiError('Please select transport type (College Bus / Out Bus)');
      return;
    }

    const payload = {
      name: studentForm.name.trim().toUpperCase(),
      joiningYear: studentForm.joiningYear,
      department: studentForm.department,
      year: studentForm.year,
      phone: trimmedPhone,
      residenceType: studentForm.residenceType,
      busType: studentForm.residenceType === 'Day Scholar' ? studentForm.busType : '',
    };

    try {
      const isEdit = editingStudentId !== null;
      const response = await fetch(
        isEdit ? `${API_BASE_URL}/students/${editingStudentId}` : `${API_BASE_URL}/students`,
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to save student');
      }

      if (isEdit) {
        setStudents((prev) => prev.map((s) => (s._id === data._id ? data : s)));
        setEditingStudentId(null);
        showToast('Student updated successfully');
      } else {
        setStudents((prev) => [data, ...prev]);
        showToast('Student added successfully');
      }

      setStudentForm(EMPTY_STUDENT_FORM);
    } catch (error) {
      setApiError(error.message);
      showToast(error.message, 'error');
    }
  };

  const handleEditStudent = (student) => {
    setEditingStudentId(student._id);
    setStudentForm({
      name: student.name || '',
      joiningYear: student.joiningYear || '',
      department: student.department || '',
      year: student.year || '',
      rollNo: student.rollNo || '',
      email: student.email || '',
      phone: student.phone || '',
      residenceType: student.residenceType || '',
      busType: student.busType || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingStudentId(null);
    setStudentForm(EMPTY_STUDENT_FORM);
  };

  const handleDeleteStudent = (id) => {
    const target = students.find((s) => s._id === id);
    setConfirmState({
      isOpen: true,
      type: 'student',
      id,
      label: target ? `${target.name} (${target.rollNo})` : 'this student',
    });
  };

  const handleRoleChange = (role) => {
    if (editingStaffId !== null) return;
    const staffId = previewStaffId(role, staffList, dropdowns.staffRole);
    setStaffForm((prev) => ({
      ...prev,
      role,
      staffId,
      email: previewEmail(staffId),
    }));
  };

  const handleSubmitStaff = async (event) => {
    event.preventDefault();
    setApiError('');

    const trimmedPhone = staffForm.phone.trim();
    if (!/^[0-9]{10}$/.test(trimmedPhone)) {
      setApiError('Mobile number must be exactly 10 digits');
      return;
    }

    try {
      const isEdit = editingStaffId !== null;
      const response = await fetch(
        isEdit ? `${API_BASE_URL}/staff/${editingStaffId}` : `${API_BASE_URL}/staff`,
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: staffForm.name.trim().toUpperCase(),
            role: staffForm.role,
            joiningYear: staffForm.joiningYear,
            phone: trimmedPhone,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to save staff');
      }
      if (isEdit) {
        setStaffList((prev) => prev.map((m) => (m._id === data._id ? data : m)));
        setEditingStaffId(null);
        showToast('Staff updated successfully');
      } else {
        setStaffList((prev) => [data, ...prev]);
        showToast('Staff added successfully');
      }
      setStaffForm({
        name: '',
        staffId: '',
        role: '',
        joiningYear: '',
        email: '',
        phone: '',
      });
    } catch (error) {
      setApiError(error.message);
      showToast(error.message, 'error');
    }
  };

  const handleEditStaff = (member) => {
    setEditingStaffId(member._id);
    setStaffForm({
      name: member.name || '',
      staffId: member.staffId || '',
      role: member.role || '',
      joiningYear: member.joiningYear || '',
      email: member.email || '',
      phone: member.phone || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelStaffEdit = () => {
    setEditingStaffId(null);
    setStaffForm({
      name: '',
      staffId: '',
      role: '',
      joiningYear: '',
      email: '',
      phone: '',
    });
  };

  const handleDeleteStaff = (id) => {
    const target = staffList.find((m) => m._id === id);
    setConfirmState({
      isOpen: true,
      type: 'staff',
      id,
      label: target ? `${target.name} (${target.staffId})` : 'this staff member',
    });
  };

  const handleConfirmDelete = async () => {
    const { type, id } = confirmState;
    setConfirmState({ isOpen: false, type: '', id: null, label: '' });
    setApiError('');

    try {
      const endpoint = type === 'student' ? 'students' : 'staff';
      const response = await fetch(`${API_BASE_URL}/${endpoint}/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || `Failed to delete ${type}`);
      }

      if (type === 'student') {
        setStudents((prev) => prev.filter((item) => item._id !== id));
        if (editingStudentId === id) handleCancelEdit();
        showToast('Student deleted successfully');
      } else {
        setStaffList((prev) => prev.filter((item) => item._id !== id));
        if (editingStaffId === id) handleCancelStaffEdit();
        showToast('Staff deleted successfully');
      }
    } catch (error) {
      setApiError(error.message);
      showToast(error.message, 'error');
    }
  };

  const filteredStudents = students.filter((student) => {
    const query = filters.search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      student.name?.toLowerCase().includes(query) ||
      student.rollNo?.toLowerCase().includes(query) ||
      student.email?.toLowerCase().includes(query);

    const matchesDept =
      !filters.department || student.department === filters.department;

    const matchesJoinYear =
      !filters.joiningYear || String(student.joiningYear) === filters.joiningYear;

    const matchesResidence =
      !filters.residenceType || student.residenceType === filters.residenceType;

    const matchesBusType =
      !filters.busType || student.busType === filters.busType;

    return (
      matchesSearch &&
      matchesDept &&
      matchesJoinYear &&
      matchesResidence &&
      matchesBusType
    );
  });

  const filteredStaff = staffList.filter((member) => {
    const query = staffFilters.search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      member.name?.toLowerCase().includes(query) ||
      member.staffId?.toLowerCase().includes(query) ||
      member.email?.toLowerCase().includes(query);

    const matchesRole = !staffFilters.role || member.role === staffFilters.role;

    const matchesJoinYear =
      !staffFilters.joiningYear ||
      String(member.joiningYear) === staffFilters.joiningYear;

    return matchesSearch && matchesRole && matchesJoinYear;
  });

  const tabTitle = activeTab === 'students' ? 'Manage Students' : 'Manage Staff';

  return (
    <div className="admin-layout">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        studentCount={students.length}
        staffCount={staffList.length}
        onLogout={onLogout}
      />

      <main className="admin-main">
        <div className="admin-topbar">
          <div>
            <h1>{tabTitle}</h1>
            <p>Logged in as {user?.userId}</p>
          </div>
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
            {activeTab === 'students' && (
              <>
                <StudentForm
                  form={studentForm}
                  isEditing={editingStudentId !== null}
                  departments={departments}
                  dropdowns={dropdowns}
                  onChange={(patch) => setStudentForm((prev) => ({ ...prev, ...patch }))}
                  onDepartmentChange={handleDepartmentChange}
                  onJoiningYearChange={handleJoiningYearChange}
                  onResidenceChange={handleResidenceChange}
                  onSubmit={handleSubmitStudent}
                  onCancel={handleCancelEdit}
                />

                <section className="admin-card">
                  <h3>Student List ({filteredStudents.length})</h3>
                  <StudentFilters
                    filters={filters}
                    departments={departments}
                    dropdowns={dropdowns}
                    onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
                  />
                  <StudentTable
                    students={filteredStudents}
                    totalCount={students.length}
                    onEdit={handleEditStudent}
                    onDelete={handleDeleteStudent}
                  />
                </section>
              </>
            )}

            {activeTab === 'staff' && (
              <>
                <StaffForm
                  form={staffForm}
                  isEditing={editingStaffId !== null}
                  dropdowns={dropdowns}
                  onChange={(patch) => setStaffForm((prev) => ({ ...prev, ...patch }))}
                  onRoleChange={handleRoleChange}
                  onSubmit={handleSubmitStaff}
                  onCancel={handleCancelStaffEdit}
                />

                <section className="admin-card">
                  <h3>Staff List ({filteredStaff.length})</h3>
                  <StaffFilters
                    filters={staffFilters}
                    dropdowns={dropdowns}
                    onChange={(patch) => setStaffFilters((prev) => ({ ...prev, ...patch }))}
                  />
                  <StaffTable
                    staffList={filteredStaff}
                    totalCount={staffList.length}
                    onEdit={handleEditStaff}
                    onDelete={handleDeleteStaff}
                  />
                </section>
              </>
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
        onCancel={() => setConfirmState({ isOpen: false, type: '', id: null, label: '' })}
      />
    </div>
  );
}

export default AdminDashboard;
