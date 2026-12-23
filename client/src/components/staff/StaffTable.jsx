function StaffTable({ staffList, totalCount, onEdit, onDelete }) {
  if (staffList.length === 0) {
    return (
      <div className="empty-state">
        {totalCount === 0
          ? 'No staff added yet.'
          : 'No staff match the selected filters.'}
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Staff ID</th>
            <th>Name</th>
            <th>Role</th>
            <th>Join Year</th>
            <th>Email</th>
            <th>Mobile</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {staffList.map((member) => (
            <tr key={member._id}>
              <td>{member.staffId}</td>
              <td>{member.name}</td>
              <td>{member.role}</td>
              <td>{member.joiningYear}</td>
              <td>{member.email}</td>
              <td>{member.phone}</td>
              <td>
                <div className="action-group">
                  <button
                    type="button"
                    className="admin-btn-edit"
                    onClick={() => onEdit(member)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="admin-btn-danger"
                    onClick={() => onDelete(member._id)}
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

export default StaffTable;
