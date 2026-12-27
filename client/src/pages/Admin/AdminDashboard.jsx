import { useCallback, useEffect, useState } from 'react';
import Sidebar from '../../components/layout/Sidebar';
import StudentForm from '../../components/students/StudentForm';
import StudentFilters from '../../components/students/StudentFilters';
import StudentTable from '../../components/students/StudentTable';
import StaffForm from '../../components/staff/StaffForm';
import StaffFilters from '../../components/staff/StaffFilters';
import StaffTable from '../../components/staff/StaffTable';
import CourseForm from '../../components/courses/CourseForm';
import CourseTable from '../../components/courses/CourseTable';
import FeeSummaryCards from '../../components/fees/FeeSummaryCards';
import FeeCategoryForm from '../../components/fees/FeeCategoryForm';
import FeeCategoryTable from '../../components/fees/FeeCategoryTable';
import Toast from '../../components/common/Toast';
import ConfirmModal from '../../components/common/ConfirmModal';
import { API_BASE_URL, getAuthHeaders } from '../../services/api';
import './AdminDashboard.css';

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
  const [activeTab, setActiveTab] = useState('summary');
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
  const [courseForm, setCourseForm] = useState({ name: '', code: '', durationYears: '' });
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [feeCategories, setFeeCategories] = useState([]);
  const [feeCatForm, setFeeCatForm] = useState({ name: '', code: '', scope: '', sortOrder: '' });
  const [editingFeeCatId, setEditingFeeCatId] = useState(null);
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
      const headers = getAuthHeaders();
      const [deptRes, dropRes, studentRes, staffRes, feeCatRes] = await Promise.all([
        fetch(`${API_BASE_URL}/departments`, { headers }),
        fetch(`${API_BASE_URL}/dropdowns`, { headers }),
        fetch(`${API_BASE_URL}/students`, { headers }),
        fetch(`${API_BASE_URL}/staff`, { headers }),
        fetch(`${API_BASE_URL}/fees/categories`, { headers }),
      ]);

      if (!deptRes.ok || !dropRes.ok || !studentRes.ok || !staffRes.ok || !feeCatRes.ok) {
        throw new Error('Failed to load data from server');
      }

      const [deptData, dropData, studentData, staffData, feeCatData] = await Promise.all([
        deptRes.json(),
        dropRes.json(),
        studentRes.json(),
        staffRes.json(),
        feeCatRes.json(),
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
      setFeeCategories(Array.isArray(feeCatData) ? feeCatData : []);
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
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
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
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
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

  const handleSubmitCourse = async (event) => {
    event.preventDefault();
    setApiError('');
    try {
      const isEdit = editingCourseId !== null;
      const response = await fetch(
        isEdit
          ? `${API_BASE_URL}/departments/${editingCourseId}`
          : `${API_BASE_URL}/departments`,
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            name: courseForm.name.trim(),
            code: courseForm.code.trim().toUpperCase(),
            durationYears: Number(courseForm.durationYears),
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to save course');
      }
      if (isEdit) {
        setDepartments((prev) => prev.map((d) => (d._id === data._id ? data : d)));
        setEditingCourseId(null);
        showToast('Course updated successfully');
      } else {
        setDepartments((prev) => [...prev, data].sort((a, b) => a.code.localeCompare(b.code)));
        showToast('Course added successfully');
      }
      setCourseForm({ name: '', code: '', durationYears: '' });
    } catch (error) {
      setApiError(error.message);
      showToast(error.message, 'error');
    }
  };

  const handleEditCourse = (course) => {
    setEditingCourseId(course._id);
    setCourseForm({
      name: course.name || '',
      code: course.code || '',
      durationYears: String(course.durationYears || ''),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelCourseEdit = () => {
    setEditingCourseId(null);
    setCourseForm({ name: '', code: '', durationYears: '' });
  };

  const handleDeleteCourse = (id) => {
    const target = departments.find((d) => d._id === id);
    setConfirmState({
      isOpen: true,
      type: 'course',
      id,
      label: target ? `${target.code} — ${target.name}` : 'this course',
    });
  };

  const handleSubmitFeeCat = async (event) => {
    event.preventDefault();
    setApiError('');
    try {
      const isEdit = editingFeeCatId !== null;
      const response = await fetch(
        isEdit
          ? `${API_BASE_URL}/fees/categories/${editingFeeCatId}`
          : `${API_BASE_URL}/fees/categories`,
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            name: feeCatForm.name.trim(),
            code: feeCatForm.code.trim().toUpperCase(),
            scope: feeCatForm.scope,
            sortOrder: Number(feeCatForm.sortOrder) || 0,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to save fee category');
      }
      if (isEdit) {
        setFeeCategories((prev) => prev.map((c) => (c._id === data._id ? data : c)));
        setEditingFeeCatId(null);
        showToast('Fee category updated successfully');
      } else {
        setFeeCategories((prev) => [...prev, data].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)));
        showToast('Fee category added successfully');
      }
      setFeeCatForm({ name: '', code: '', scope: '', sortOrder: '' });
    } catch (error) {
      setApiError(error.message);
      showToast(error.message, 'error');
    }
  };

  const handleEditFeeCat = (cat) => {
    setEditingFeeCatId(cat._id);
    setFeeCatForm({
      name: cat.name || '',
      code: cat.code || '',
      scope: cat.scope || '',
      sortOrder: String(cat.sortOrder ?? ''),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelFeeCatEdit = () => {
    setEditingFeeCatId(null);
    setFeeCatForm({ name: '', code: '', scope: '', sortOrder: '' });
  };

  const handleDeleteFeeCat = (id) => {
    const target = feeCategories.find((c) => c._id === id);
    setConfirmState({
      isOpen: true,
      type: 'feeCategory',
      id,
      label: target ? `${target.code} — ${target.name}` : 'this fee category',
    });
  };

  const handleConfirmDelete = async () => {
    const { type, id } = confirmState;
    setConfirmState({ isOpen: false, type: '', id: null, label: '' });
    setApiError('');

    try {
      const endpointMap = {
        student: 'students',
        staff: 'staff',
        course: 'departments',
        feeCategory: 'fees/categories',
      };
      const endpoint = endpointMap[type];
      const response = await fetch(`${API_BASE_URL}/${endpoint}/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || `Failed to delete ${type}`);
      }

      if (type === 'student') {
        setStudents((prev) => prev.filter((item) => item._id !== id));
        if (editingStudentId === id) handleCancelEdit();
        showToast('Student deleted successfully');
      } else if (type === 'staff') {
        setStaffList((prev) => prev.filter((item) => item._id !== id));
        if (editingStaffId === id) handleCancelStaffEdit();
        showToast('Staff deleted successfully');
      } else if (type === 'feeCategory') {
        setFeeCategories((prev) => prev.filter((item) => item._id !== id));
        if (editingFeeCatId === id) handleCancelFeeCatEdit();
        showToast('Fee category deleted successfully');
      } else {
        setDepartments((prev) => prev.filter((item) => item._id !== id));
        if (editingCourseId === id) handleCancelCourseEdit();
        showToast('Course deleted successfully');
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

  const tabTitle = {
    summary: 'Fee Summary',
    students: 'Manage Students',
    staff: 'Manage Staff',
    courses: 'Manage Courses',
    feeCategories: 'Manage Fee Categories',
  }[activeTab];

  return (
    <div className="admin-layout">
      <Sidebar
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        studentCount={students.length}
        staffCount={staffList.length}
        courseCount={departments.length}
        onLogout={onLogout}
      />

      <main className="admin-main">
        <div className="admin-topbar">
          <h1>{tabTitle}</h1>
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
              <FeeSummaryCards
                departments={departments}
                studyYears={dropdowns.studyYear}
              />
            )}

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
            {activeTab === 'courses' && (
              <>
                <CourseForm
                  form={courseForm}
                  isEditing={editingCourseId !== null}
                  onChange={(patch) => setCourseForm((prev) => ({ ...prev, ...patch }))}
                  onSubmit={handleSubmitCourse}
                  onCancel={handleCancelCourseEdit}
                />

                <section className="admin-card">
                  <h3>Course List ({departments.length})</h3>
                  <CourseTable
                    courses={departments}
                    onEdit={handleEditCourse}
                    onDelete={handleDeleteCourse}
                  />
                </section>
              </>
            )}

            {activeTab === 'feeCategories' && (
              <>
                <FeeCategoryForm
                  form={feeCatForm}
                  isEditing={editingFeeCatId !== null}
                  onChange={(patch) => setFeeCatForm((prev) => ({ ...prev, ...patch }))}
                  onSubmit={handleSubmitFeeCat}
                  onCancel={handleCancelFeeCatEdit}
                />

                <section className="admin-card">
                  <h3>Fee Category List ({feeCategories.length})</h3>
                  <FeeCategoryTable
                    categories={feeCategories}
                    onEdit={handleEditFeeCat}
                    onDelete={handleDeleteFeeCat}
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
