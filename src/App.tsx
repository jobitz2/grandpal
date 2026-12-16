import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider, useApp } from './app/AppContext'
import { Layout } from './components/Layout'
import { AdminHome, Feedback, Screening } from './pages/Admin'
import { Ask } from './pages/Ask'
import { FamilyHome } from './pages/FamilyHome'
import { HelperHome } from './pages/HelperHome'
import { Helpers } from './pages/Helpers'
import { OpenRequests } from './pages/OpenRequests'
import { OrgHome } from './pages/OrgHome'
import { Profile } from './pages/Profile'
import { Schedule } from './pages/Schedule'
import { SeniorHome } from './pages/SeniorHome'
import { Welcome } from './pages/Welcome'

function Home() {
  const { me } = useApp()
  switch (me!.role) {
    case 'senior': return <SeniorHome senior={me!} />
    case 'family': return <FamilyHome />
    case 'helper': return <HelperHome />
    case 'admin': return <AdminHome />
    case 'org_admin': return <OrgHome />
  }
}

function Routed() {
  const { me, loading } = useApp()
  if (loading) return <Layout><p>Loading…</p></Layout>
  if (!me) return <Layout><Welcome /></Layout>
  const r = me.role
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/profile" element={<Profile />} />
        {(r === 'senior' || r === 'family') && <Route path="/ask" element={<Ask />} />}
        {(r === 'senior' || r === 'family') && <Route path="/helpers" element={<Helpers />} />}
        {r === 'helper' && <Route path="/requests" element={<OpenRequests />} />}
        {r !== 'admin' && <Route path="/schedule" element={<Schedule />} />}
        {r === 'admin' && <Route path="/screening" element={<Screening />} />}
        {r === 'admin' && <Route path="/feedback" element={<Feedback />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}><Routed /></BrowserRouter>
    </AppProvider>
  )
}
