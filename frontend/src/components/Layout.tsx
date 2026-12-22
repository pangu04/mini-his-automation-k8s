import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div>
      <header className="navbar">
        <div className="nav-left">
          <span className="brand-mark">🏥 Mini HIS</span>
          <nav className="nav-links" aria-label="Điều hướng chính">
            <NavLink
              to="/patients"
              data-testid="nav-patients"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Bệnh nhân
            </NavLink>
            <NavLink
              to="/appointments"
              data-testid="nav-appointments"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Lịch khám
            </NavLink>
          </nav>
        </div>

        <div className="nav-right">
          <span data-testid="current-user-name">{user?.fullName}</span>
          <span className="role-chip" data-testid="current-user-role">
            {user?.role === 'RECEPTIONIST' ? 'Lễ tân' : 'Bác sĩ'}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            data-testid="logout-button"
            onClick={handleLogout}
          >
            Đăng xuất
          </button>
        </div>
      </header>

      <main className="container">
        <Outlet />
      </main>
    </div>
  );
}
