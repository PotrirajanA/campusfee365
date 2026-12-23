function CourseTable({ courses, onEdit, onDelete }) {
  if (courses.length === 0) {
    return <div className="empty-state">No courses added yet.</div>;
  }

  return (
    <div className="table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Code</th>
            <th>Course Name</th>
            <th>Duration</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((course) => (
            <tr key={course._id}>
              <td>{course.code}</td>
              <td>{course.name}</td>
              <td>
                {course.durationYears} {course.durationYears === 1 ? 'Year' : 'Years'}
              </td>
              <td>
                <div className="action-group">
                  <button
                    type="button"
                    className="admin-btn-edit"
                    onClick={() => onEdit(course)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="admin-btn-danger"
                    onClick={() => onDelete(course._id)}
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

export default CourseTable;
