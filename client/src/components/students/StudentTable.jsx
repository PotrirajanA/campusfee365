function StudentTable({ students, totalCount, onEdit, onDelete }) {
  if (students.length === 0) {
    return (
      <div className="empty-state">
        {totalCount === 0
          ? 'No students added yet.'
          : 'No students match the selected filters.'}
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Roll No</th>
            <th>Name</th>
            <th>Join Year</th>
            <th>Department</th>
            <th>Year</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Type</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student._id}>
              <td>{student.rollNo}</td>
              <td>{student.name}</td>
              <td>{student.joiningYear}</td>
              <td>{student.department}</td>
              <td>{student.year}</td>
              <td>{student.email}</td>
              <td>{student.phone}</td>
              <td>
                {student.residenceType === 'Day Scholar' && student.busType
                  ? `Day Scholar (${student.busType})`
                  : student.residenceType}
              </td>
              <td>
                <div className="action-group">
                  <button
                    type="button"
                    className="admin-btn-edit"
                    onClick={() => onEdit(student)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="admin-btn-danger"
                    onClick={() => onDelete(student._id)}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default StudentTable;
