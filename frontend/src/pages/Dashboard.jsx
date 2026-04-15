import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Cookies from 'js-cookie';
import { LogIn, LogOut, Clock, Activity, LogOut as LogoutIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_URL = "http://localhost:5000/api";

function Dashboard() {
  const [activeSession, setActiveSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [duration, setDuration] = useState("00:00:00");
  const navigate = useNavigate();

  const token = Cookies.get("token");

  useEffect(() => {
    if (!token) return navigate("/login");
    fetchStatus();
  }, []);

  useEffect(() => {
    let interval;
    if (activeSession) {
      interval = setInterval(() => {
        const start = new Date(activeSession.checkInTime).getTime();
        const now = new Date().getTime();
        const diff = new Date(now - start);
        const hh = String(diff.getUTCHours()).padStart(2, '0');
        const mm = String(diff.getUTCMinutes()).padStart(2, '0');
        const ss = String(diff.getUTCSeconds()).padStart(2, '0');
        setDuration(`${hh}:${mm}:${ss}`);
      }, 1000);
    } else {
      setDuration("00:00:00");
    }
    return () => clearInterval(interval);
  }, [activeSession]);

  const fetchStatus = async () => {
    try {
      const res = await axios.get(`${API_URL}/attendance/status`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setActiveSession(res.data.session);
    } catch (err) {
      if (err.response?.status === 401) {
        Cookies.remove("token");
        navigate("/login");
      }
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    setLoading(true);
    try {
      await axios.post(`${API_URL}/attendance/check-in`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchStatus();
    } catch (err) {
      alert(err.response?.data?.message || "Check-in failed");
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setLoading(true);
    try {
      await axios.post(`${API_URL}/attendance/check-out`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setActiveSession(null);
    } catch (err) {
      alert(err.response?.data?.message || "Check-out failed");
    } finally {
        setLoading(false);
    }
  };

  const logout = () => {
    Cookies.remove("token");
    Cookies.remove("user");
    navigate("/");
  };

  if (loading) {
    return <div className="text-center py-20 animate-pulse text-xl text-blue-500">Loading Dashboard...</div>;
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-8 animate-in fade-in duration-500">
      
      <div className="w-full flex justify-end">
         <button onClick={logout} className="flex gap-2 items-center text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 px-4 py-2 rounded-lg font-medium transition-colors">
            <LogoutIcon className="w-5 h-5"/> Logout
         </button>
      </div>

      <div className="glass-panel p-10 rounded-3xl w-full max-w-xl shadow-2xl flex flex-col items-center border-t-4 border-t-blue-500 relative overflow-hidden">
        
        {/* Glow behind */}
        <div className={`absolute top-0 w-full h-full bg-gradient-to-b ${activeSession ? 'from-green-500/10' : 'from-blue-500/10'} to-transparent pointer-events-none transition-colors duration-1000`} />

        <div className="z-10 flex flex-col items-center w-full">
            <div className={`p-4 rounded-full mb-4 shadow-lg ${activeSession ? 'bg-green-500 shadow-green-500/50' : 'bg-gray-200 dark:bg-gray-800'}`}>
               <Activity className={`w-8 h-8 ${activeSession ? 'text-white animate-pulse' : 'text-gray-400'}`} />
            </div>

            <h2 className="text-3xl font-extrabold mb-2 text-gray-800 dark:text-gray-100">
                {activeSession ? "Session Active" : "Ready to log"}
            </h2>
            <p className="text-gray-500 mb-8 max-w-sm text-center">
                {activeSession 
                ? "Your time is being recorded. Do not forget to mark OUT before leaving." 
                : "Press Mark IN when you sit down at your workspace to start recording."}
            </p>

            {activeSession && (
                <div className="text-5xl font-mono font-bold tracking-tight text-blue-600 dark:text-blue-400 mb-8 drop-shadow-md">
                    {duration}
                </div>
            )}

            <div className="grid grid-cols-2 gap-4 w-full">
            <button 
                onClick={handleCheckIn}
                disabled={activeSession}
                className={`py-4 flex flex-col items-center justify-center gap-2 rounded-2xl font-bold transition-all ${
                activeSession 
                ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 cursor-not-allowed border border-gray-200 dark:border-gray-700' 
                : 'bg-green-500 hover:bg-green-600 text-white shadow-xl shadow-green-500/30 hover:-translate-y-1 active:scale-95'
                }`}
            >
                <LogIn className="w-6 h-6" /> Mark IN
            </button>
            <button 
                onClick={handleCheckOut}
                disabled={!activeSession}
                className={`py-4 flex flex-col items-center justify-center gap-2 rounded-2xl font-bold transition-all ${
                !activeSession 
                ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 cursor-not-allowed border border-gray-200 dark:border-gray-700' 
                : 'bg-red-500 hover:bg-red-600 text-white shadow-xl shadow-red-500/30 hover:-translate-y-1 active:scale-95'
                }`}
            >
                <LogOut className="w-6 h-6" /> Mark OUT
            </button>
            </div>
        </div>
      </div>

    </div>
  );
}

export default Dashboard;
