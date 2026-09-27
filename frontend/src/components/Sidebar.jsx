import { Link } from 'react-router-dom'

function Sidebar() {
  return (
    <aside>
      <h3>Menu</h3>

      <ul>
        <li>
          <Link to="/">Dashboard</Link>
        </li>

        <li>
          <Link to="/students">Students</Link>
        </li>

        <li>
          <Link to="/rooms">Rooms</Link>
        </li>

        <li>
          <Link to="/fees">Fees</Link>
        </li>

        <li>
          <Link to="/complaints">Complaints</Link>
        </li>

        <li>
          <Link to="/notices">Notices</Link>
        </li>
      </ul>
    </aside>
  )
}

export default Sidebar