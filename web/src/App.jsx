import './App.css'
import { Routes, Route } from 'react-router-dom';

import NotFound from './pages/System/NotFound';
import MainPage from './pages/LandingPage/MainPage';
import Login from './pages/Auth/Login';
import ForgotPassword from './pages/Auth/ForgotPassword';
import Register from './pages/Auth/Register';

import MasterDashboard from './pages/Dashboard/Master/MasterDashboard';
import PlayerDashboard from './pages/Dashboard/Player/PlayerDashboard';

import CampaignMasterDashboard from './pages/Dashboard/Master/Campaign/CampaignMasterDashboard';

function App() {

  return (
    <Routes>
      <Route path="/" element={<MainPage />} />
      <Route path="*" element={<NotFound />} /> 

      <Route path="/login" element={<Login />} />
      <Route path="/recuperar-senha" element={<ForgotPassword />} />
      <Route path="/cadastro" element={<Register />} />

      <Route path="/dashboard/mestre" element={<MasterDashboard />} />
      <Route path="/dashboard/jogador" element={<PlayerDashboard />} />

      <Route path="/dashboard/mestre/:id" element={<CampaignMasterDashboard />} />
    </Routes>
  )
}

export default App
