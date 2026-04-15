import React, { useState } from 'react';
import axios from 'axios';
import Cookies from 'js-cookie';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn, User, CircleCheck } from 'lucide-react';

const API_URL = "http://localhost:5000/api";

function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    // Determine if email or membership id
    const isEmail = identifier.includes('@');
    const payload = isEmail ? { email: identifier } : { membershipId: identifier };
    
    if (password) {
        payload.password = password;
    }

    try {
      const res = await axios.post(`${API_URL}/auth/login`, payload);
      Cookies.set("token", res.data.token, { expires: 1/24 }); // 1 hour expiry
      Cookies.set("user", JSON.stringify(res.data.user), { expires: 1/24 });
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center min-h-[70vh] justify-center animate-in slide-in-from-bottom-8 duration-700">
      <div className="glass-panel p-10 rounded-3xl w-full max-w-md shadow-2xl">
        <div className="flex justify-center mb-6">
           <div className="bg-blue-100 dark:bg-blue-900/30 p-4 rounded-2xl text-blue-600 dark:text-blue-400">
              <User className="w-8 h-8" />
           </div>
        </div>
        <h2 className="text-3xl font-extrabold text-center mb-8 text-gray-800 dark:text-white">Welcome Back</h2>
        
        {error && <div className="mb-4 bg-red-100 text-red-600 p-3 rounded-lg text-sm text-center border border-red-200">{error}</div>}
        
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Email or Membership ID</label>
            <input 
              type="text" 
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border bg-white/50 dark:bg-gray-800/50 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
              placeholder="e.g. john@sou.edu or 953421"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Password (If applicable)</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border bg-white/50 dark:bg-gray-800/50 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
              placeholder="••••••••"
            />
          </div>

          <button 
            disabled={loading}
            className="w-full py-3 mt-4 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 transition flex justify-center items-center gap-2 shadow-lg hover:shadow-blue-500/30"
          >
            {loading ? "Authenticating..." : <><LogIn className="w-5 h-5"/> Sign In</>}
          </button>

          <p className="text-center text-sm mt-6 text-gray-500 dark:text-gray-400">
             New here? <Link to="/register" className="text-blue-600 font-semibold hover:underline">Create an account</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Login;
