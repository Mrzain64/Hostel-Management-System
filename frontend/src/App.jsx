import { Routes, Route } from 'react-router-dom'

import Navbar from './components/Navbar'
import Sidebar from './components/Sidebar'

import Dashboard from './pages/Dashboard'
import Students from './pages/Students'

import Rooms from './pages/Rooms'
import Fees from './pages/Fees'
import Complaints from './pages/Complaints'
import Notices from './pages/Notices'


function App() {
  return (
    <div>
      <Navbar />

      <div>
        <Sidebar />

        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/rooms" element={<Rooms />} />
<Route path="/fees" element={<Fees />} />
<Route path="/complaints" element={<Complaints />} />
<Route path="/notices" element={<Notices />} />
        </Routes>
      </div>
    </div>
  )
}

export default App