import { NavLink } from 'react-router-dom';
import './Menu.css';

const menuItems = [
  { path: '/', label: 'Dashboard', end: true },
  { path: '/students', label: 'Students' },
  { path: '/rooms', label: 'Rooms' },
  { path: '/allocation', label: 'Room Allocation' },
  { path: '/fees', label: 'Fees' },
  { path: '/complaints', label: 'Complaints' },
  { path: '/notices', label: 'Notices' },
  { path: '/staff', label: 'Staff Management' },
  { path: '/expenses', label: 'Expenses & Budget' },
  { path: '/staff-attendance', label: 'Staff Attendance' },
  { path: '/inventory', label: 'Inventory & Assets' },
  { path: '/reports', label: 'Reports & Analytics' },
];

function Sidebar() {
  return (
    <aside className="sidebar">
      <h3 className="sidebar-title">Main Menu</h3>

      <ul className="sidebar-menu">
        {menuItems.map((item) => (
          <li key={item.path}>
            <NavLink
              to={item.path}
              end={item.end}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </aside>
  );
}

export default Sidebar;