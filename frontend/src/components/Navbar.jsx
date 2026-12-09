import { useNavigate } from 'react-router-dom';
import { getCurrentUser } from '../utils/api';

function Navbar() {
const navigate = useNavigate();
const user = getCurrentUser();

const handleLogout = () => {
localStorage.removeItem('token');
localStorage.removeItem('user');
navigate('/login', { replace: true });
};

return ( <header className="navbar"> <div className="navbar-brand"> <h2>Hostel Management System</h2> </div>


  <div className="navbar-user">
    <span>{user?.name || user?.email || 'Admin'}</span>
    <button type="button" onClick={handleLogout}>
      Logout
    </button>
  </div>
</header>


);
}

export default Navbar;
