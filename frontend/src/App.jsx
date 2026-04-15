import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { User, LogIn, Settings, LogOut } from 'lucide-react';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-900 dark:to-gray-800 text-gray-900 dark:text-gray-100">

        {/* Dynamic Background Elements */}
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/20 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-500/20 rounded-full blur-[120px] pointer-events-none" />

        {/* Navigation */}
        <nav className="sticky top-0 z-50 glass-panel border-b border-white/20 dark:border-gray-700/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <Link to="/" className="flex items-center gap-2 no-underline hover:opacity-90 transition-opacity">

                <span className="font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400">
                  IEEE Workspace Portal
                </span>
              </Link>
              <div className="flex gap-4">
                <Link to="/login" className="px-4 py-2 rounded-md font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30 transition-all duration-200">
                  Sign In
                </Link>
                <Link to="/register" className="px-4 py-2 rounded-md font-medium text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/30 transition-all duration-200 active:scale-95">
                  Register
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10">
          <Routes>
            <Route path="/" element={<HomeOverview />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/admin" element={<Placeholder title="Admin Component" />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

function HomeOverview() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-8 animate-in fade-in zoom-in duration-700">
      <div className="space-y-4">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          IEEE Workspace Portal <br /> <span className="text-blue-600 dark:text-blue-400">Log System</span>
        </h1>
        <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
          Built securely for Students, Faculty, and Visitors. Integrated directly with Google Sheets for instantaneous reporting.
        </p>
      </div>
      <div className="glass-panel p-8 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col items-center">
        <Link to="/register" className="w-full py-4 rounded-xl font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg flex justify-center items-center gap-2">
          <User className="w-5 h-5" /> GET STARTED
        </Link>
      </div>
    </div>
  );
}

function Placeholder({ title }) {
  return (
    <div className="glass-panel p-12 rounded-3xl text-center shadow-xl flex flex-col items-center justify-center min-h-[400px]">
      <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-700 to-gray-500 dark:from-gray-300 dark:to-gray-100">
        {title}
      </h2>
      <p className="mt-4 text-gray-500">Component under construction.</p>
    </div>
  );
}

export default App;
