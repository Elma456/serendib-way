import { useEffect, useState } from "react";
import api from "../../api/axios";
import "./Admin.css";

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ activeUsers: 0, deactivatedUsers: 0, deletedUsers: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    api
      .get("/admin/users")
      .then(({ data }) => {
        setUsers(data.users);
        setStats(data.stats);
      })
      .catch((err) => setError(err.response?.data?.message || "Failed to load users"))
      .finally(() => setLoading(false));
  }, []);

  // sends one change to an account, then updates the table and counters
  const change = async (user, request, update, failure) => {
    try {
      setBusyId(user._id);
      setError("");
      const { data } = await request();
      setUsers((prev) => update(prev, data));
      setStats(data.stats); // counters come back from the server
    } catch (err) {
      setError(err.response?.data?.message || failure);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggle = (user) => {
    const isActive = user.isActive === false;
    const question = `Deactivate ${user.name} (${user.email})? This account cannot be signed in to until you activate it again.`;
    if (!isActive && !window.confirm(question)) return;

    change(
      user,
      () => api.patch(`/admin/users/${user._id}`, { isActive }),
      (list) => list.map((u) => (u._id === user._id ? { ...u, isActive } : u)),
      "Failed to update user"
    );
  };

  const handleDelete = (user) => {
    if (!window.confirm(`Delete ${user.name} (${user.email})?`)) return;

    change(
      user,
      () => api.delete(`/admin/users/${user._id}`),
      (list) => list.filter((u) => u._id !== user._id),
      "Failed to delete user"
    );
  };

  return (
    <section className="mu-page">
      <h1 className="mu-title">Manage Users</h1>

      <div className="mu-stats">
        <div className="mu-card">
          <span className="mu-card-label">Active users</span>
          <span className="mu-card-value">{stats.activeUsers}</span>
        </div>
        <div className="mu-card">
          <span className="mu-card-label">Deactivated users</span>
          <span className="mu-card-value">{stats.deactivatedUsers}</span>
        </div>
        <div className="mu-card mu-card-deleted">
          <span className="mu-card-label">Deleted users</span>
          <span className="mu-card-value">{stats.deletedUsers}</span>
        </div>
      </div>

      {error && <p className="mu-error">{error}</p>}

      {loading ? (
        <p>Loading users...</p>
      ) : users.length === 0 ? (
        <p>No users found.</p>
      ) : (
        <div className="mu-table-wrap">
          <table className="mu-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Email</th>
                <th>Joined</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user, index) => {
                const active = user.isActive !== false;
                const busy = busyId === user._id;
                return (
                  <tr key={user._id}>
                    <td>{index + 1}</td>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                    <td>
                      <span className={`badge ${active ? "badge--on" : "badge--off"}`}>
                        {active ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="mu-actions">
                      <button
                        type="button"
                        className="mu-toggle-btn"
                        onClick={() => handleToggle(user)}
                        disabled={busy}
                      >
                        {active ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button"
                        className="mu-delete-btn"
                        onClick={() => handleDelete(user)}
                        disabled={busy}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
