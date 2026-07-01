import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Landing } from './pages/Landing';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Workspace } from './pages/Workspace';
import { NewDecision } from './pages/NewDecision';
import { Settings } from './pages/Settings';
import { Advisor } from './pages/Advisor';
import { StrategyHub } from './pages/StrategyHub';
import { Team } from './pages/Team';
import { SharedView } from './pages/SharedView';
import { Register } from './pages/Register';
import { DecisionHealth } from './pages/DecisionHealth';
import { ReviewQueue } from './pages/ReviewQueue';
import { Portfolio } from './pages/Portfolio';
import { LaunchReadiness } from './pages/LaunchReadiness';
import { AdminDashboard } from './pages/AdminDashboard';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminRoute } from './components/AdminRoute';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/decisions/new" element={<ProtectedRoute><NewDecision /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="/advisor" element={<ProtectedRoute><Advisor /></ProtectedRoute>} />
        <Route path="/strategy" element={<ProtectedRoute><StrategyHub /></ProtectedRoute>} />
        <Route path="/team" element={<ProtectedRoute><Team /></ProtectedRoute>} />
        <Route path="/decision-health" element={<ProtectedRoute><DecisionHealth /></ProtectedRoute>} />
        <Route path="/reviews" element={<ProtectedRoute><ReviewQueue /></ProtectedRoute>} />
        <Route path="/portfolio" element={<ProtectedRoute><Portfolio /></ProtectedRoute>} />
        <Route path="/launch-readiness" element={<ProtectedRoute><LaunchReadiness /></ProtectedRoute>} />
        <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/share/:token" element={<SharedView />} />
        <Route path="/workspace/new" element={<Navigate to="/decisions/new" replace />} />
        <Route path="/workspace/:id" element={<ProtectedRoute><Workspace /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
