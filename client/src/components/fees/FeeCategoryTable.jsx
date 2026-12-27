function FeeCategoryTable({ categories, onEdit, onDelete }) {
  if (categories.length === 0) {
    return <div className="empty-state">No fee categories added yet.</div>;
  }

  return (
    <div className="table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Code</th>
            <th>Category Name</th>
            <th>Scope</th>
            <th>Order</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((cat) => (
            <tr key={cat._id}>
              <td>
                <strong>{cat.code}</strong>
              </td>
              <td>{cat.name}</td>
              <td>
                {cat.scope === 'dept_year' ? 'Department & Year Wise' : 'Common for All'}
              </td>
              <td>{cat.sortOrder ?? 0}</td>
              <td>
                <div className="action-group">
                  <button
                    type="button"
                    className="admin-btn-edit"
                    onClick={() => onEdit(cat)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="admin-btn-danger"
                    onClick={() => onDelete(cat._id)}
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

export default FeeCategoryTable;
