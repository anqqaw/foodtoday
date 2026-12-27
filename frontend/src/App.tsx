import React from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import HomeView from './components/HomeView';
import TodayView from './components/TodayView';
import LoginView from './components/LoginView';
import DinnerDetails from './components/DinnerDetails';
import DinnerList from './components/DinnerList';
import ShoppingList from './components/ShoppingList';
import SettingsView from './components/SettingsView';
import Layout from './components/Layout';
import { getToken } from './helpers/auth';

// Read the token on every navigation so logging in and out takes effect without a reload
const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  getToken() ? <>{children}</> : <Navigate to="/login" replace />;

const App: React.FC = () => (
  <Router>
    <Routes>
      <Route path="/login" element={<LoginView />} />

      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route path="/" element={<HomeView />} />
        <Route path="/today" element={<TodayView />} />
        <Route path="/dinner/:id" element={<DinnerDetails />} />
        <Route path="/dinners" element={<DinnerList />} />
        <Route path="/shoppinglist" element={<ShoppingList />} />
        <Route path="/settings" element={<SettingsView />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  </Router>
);

export default App;
