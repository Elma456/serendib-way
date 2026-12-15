import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import './Admin.css';

export default function Dashboard() {
  const [stats, setStats] = useState({ places: null, hidden: null });

  useEffect(() => {
    api
      .get('/admin/places')
      .then(({ data }) =>
        setStats({
          places: data.count,
          hidden: data.places.filter((p) => !p.isActive).length,
        })
      )
      .catch(() => {});
  }, []);

  return (
    <main className="container admin" style={{ padding: '120px 24px' }}>
      <div className="admin__inner">
        <h1>Admin Dashboard</h1>
        <p className="admin__sub">Manage destinations and users.</p>

        <div className="admin__stats">
          <div className="stat">
            <strong>{stats.places ?? '–'}</strong>
            <span>Total places</span>
          </div>
          <div className="stat">
            <strong>{stats.hidden ?? '–'}</strong>
            <span>Hidden places</span>
          </div>
        </div>

        <div className="admin__cards">
          <Link to="/admin/places" className="acard">
            <h3>Manage Places</h3>
            <p>Add, edit or delete destinations and their photos.</p>
            <span>Open →</span>
          </Link>
          <Link to="/admin/users" className="acard">
            <h3>Manage Users</h3>
            <p>View, deactivate and delete user accounts.</p>
            <span>Open →</span>
          </Link>
        </div>
      </div>
    </main>
  );
}