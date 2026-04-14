import React, { createContext, useContext, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { BookOpen, Search, BarChart2, Calendar, Moon, Sun, Download } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import NewEntry from './pages/NewEntry';
import SmartSearch from './pages/SmartSearch';
import WeeklySummary from './pages/WeeklySummary';
import ExportPage from './pages/ExportPage';
import './App.css';

export const ThemeContext = createContext();
export const useTheme = () => useContext(ThemeContext);

function App() {
  const [dark, setDark] = useState(() => {
    return localStorage.getItem('wd-dark') === 'true';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    localStorage.setItem('wd-dark', dark);
  }, [dark]);

  return (
    <ThemeContext.Provider value={{ dark, setDark }}>
      <BrowserRouter>
        <div className="app-shell">
          <Sidebar dark={dark} setDark={setDark} />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/new" element={<NewEntry />} />
              <Route path="/search" element={<SmartSearch />} />
              <Route path="/weekly" element={<WeeklySummary />} />
              <Route path="/export" element={<ExportPage />} />
            </Routes>
          </main>
        </div>
        <Toaster position="top-right" toastOptions={{
          style: { background: dark ? '#1e1e3f' : '#fff', color: dark ? '#e0e0ff' : '#1a1a2e' }
        }} />
      </BrowserRouter>
    </ThemeContext.Provider>
  );
}

function Sidebar({ dark, setDark }) {
  const navItems = [
    { to: '/', icon: <Calendar size={18} />, label: 'Dashboard' },
    { to: '/new', icon: <BookOpen size={18} />, label: 'New Entry' },
    { to: '/search', icon: <Search size={18} />, label: 'Smart Search' },
    { to: '/weekly', icon: <BarChart2 size={18} />, label: 'Weekly Summary' },
    { to: '/export', icon: <Download size={18} />, label: 'Export' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="logo-icon">📓</span>
        <span className="logo-text">WorkDiary</span>
      </div>
      <nav className="sidebar-nav">
        {navItems.map(item => (
          <NavLink key={item.to} to={item.to} className={({ isActive }) =>
            `nav-item ${isActive ? 'active' : ''}`} end={item.to === '/'}>
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button className="theme-toggle" onClick={() => setDark(!dark)}>
          {dark ? <Sun size={16} /> : <Moon size={16} />}
          <span>{dark ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
        <div className="sidebar-tag">IT Work Diary v1.0</div>
      </div>
    </aside>
  );
}

export default App;
