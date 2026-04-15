import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus, Briefcase, GraduationCap, Users } from 'lucide-react';

const API_URL = "http://localhost:5000/api";

function Register() {
  const [role, setRole] = useState('STUDENT');
  const [subRole, setSubRole] = useState('');
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleRoleChange = (e) => {
    setRole(e.target.value);
    setSubRole('');
    setFormData({}); // Reset forms
  };

  const handleSubRoleChange = (e) => {
    setSubRole(e.target.value);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (formData.password && formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    try {
      const payload = { role, subRole, ...formData };
      delete payload.confirmPassword;
      await axios.post(`${API_URL}/auth/register`, payload);
      alert("Registration Successful. Please Login.");
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const renderFields = () => {
    const isIEEE = subRole === 'IEEE Student' || subRole === 'IEEE Faculty Advisor';
    const isVisitor = role === 'VISITOR';
    const needsPassword = !isIEEE;

    return (
      <div className="space-y-4 mt-6 animate-in fade-in run-in">
        <div>
          <label className="block text-sm font-medium mb-1">Full Name</label>
          <input name="name" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2 focus:ring-blue-500" />
        </div>

        {isVisitor ? (
           <>
            <div><label className="block text-sm font-medium mb-1">Email</label><input type="email" name="email" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
            <div><label className="block text-sm font-medium mb-1">Contact No</label><input name="contactNo" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
            <div><label className="block text-sm font-medium mb-1">Designation</label><input name="designation" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
           </>
        ) : isIEEE ? (
           <>
             <div><label className="block text-sm font-medium mb-1">IEEE Membership ID</label><input name="membershipId" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
           </>
        ) : (
           <>
             {/* Non-IEEE requires extensive info */}
             <div><label className="block text-sm font-medium mb-1">Email</label><input type="email" name="email" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
             <div><label className="block text-sm font-medium mb-1">Contact No</label><input name="contactNo" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
             {role === 'STUDENT' && (
                <>
                <div><label className="block text-sm font-medium mb-1">Enrollment No</label><input name="enrollmentNo" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium mb-1">College</label><input name="college" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
                  <div><label className="block text-sm font-medium mb-1">Branch</label><input name="branch" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
                  <div><label className="block text-sm font-medium mb-1">Semester</label><input name="semester" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
                  <div><label className="block text-sm font-medium mb-1">Division</label><input name="division" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
                </div>
                </>
             )}
              {role === 'FACULTY' && (
                <div><label className="block text-sm font-medium mb-1">Branch</label><input name="branch" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
             )}
             <div><label className="block text-sm font-medium mb-1">Password</label><input type="password" name="password" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
             <div><label className="block text-sm font-medium mb-1">Confirm Password</label><input type="password" name="confirmPassword" required onChange={handleChange} className="w-full px-4 py-2 rounded-lg border bg-white/50 dark:bg-gray-800/50 focus:ring-2" /></div>
           </>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center justify-center my-10 animate-in fade-in">
      <div className="glass-panel p-10 rounded-3xl w-full max-w-2xl shadow-xl">
        <div className="flex items-center gap-3 mb-8 border-b pb-4 dark:border-gray-700">
           <UserPlus className="w-8 h-8 text-blue-600 dark:text-blue-400" />
           <h2 className="text-3xl font-bold dark:text-white">Account Registration</h2>
        </div>
        
        {error && <div className="mb-4 bg-red-100 text-red-600 p-3 rounded-lg text-sm border border-red-200">{error}</div>}

        <form onSubmit={handleSubmit}>
           <div className="space-y-4">
               <div>
                   <label className="block text-sm font-medium mb-1">Select Role</label>
                   <div className="grid grid-cols-3 gap-3">
                      {['STUDENT', 'FACULTY', 'VISITOR'].map(r => (
                        <button 
                            key={r} type="button" onClick={() => handleRoleChange({target: {value: r}})}
                            className={`py-3 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all ${role === r ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-500 shadow-inner' : 'hover:bg-gray-50 dark:border-gray-700 text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-800'}`}
                        >
                            {r === 'STUDENT' && <GraduationCap className="w-6 h-6"/>}
                            {r === 'FACULTY' && <Briefcase className="w-6 h-6"/>}
                            {r === 'VISITOR' && <Users className="w-6 h-6"/>}
                            <span className="text-xs font-bold">{r}</span>
                        </button>
                      ))}
                   </div>
               </div>

               {role === 'STUDENT' && (
                   <div className="animate-in slide-in-from-top-2">
                       <label className="block text-sm font-medium mb-1 mt-4">Student Category</label>
                       <select value={subRole} onChange={handleSubRoleChange} required className="w-full px-4 py-3 rounded-xl border bg-white/50 dark:bg-gray-800/50">
                           <option value="" disabled>Select Category</option>
                           <option value="IEEE Student">IEEE Student</option>
                           <option value="Non-IEEE Student">Non-IEEE Student</option>
                       </select>
                   </div>
               )}

               {role === 'FACULTY' && (
                   <div className="animate-in slide-in-from-top-2">
                       <label className="block text-sm font-medium mb-1 mt-4">Faculty Category</label>
                       <select value={subRole} onChange={handleSubRoleChange} required className="w-full px-4 py-3 rounded-xl border bg-white/50 dark:bg-gray-800/50">
                           <option value="" disabled>Select Category</option>
                           <option value="IEEE Faculty Advisor">IEEE Faculty Advisor</option>
                           <option value="SOU Professor">SOU Professor</option>
                       </select>
                   </div>
               )}
           </div>

           {(subRole || role === 'VISITOR') && renderFields()}

           {(subRole || role === 'VISITOR') && (
               <button 
                disabled={loading}
                className="w-full py-4 mt-8 rounded-xl font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 shadow-xl shadow-blue-500/20 hover:-translate-y-1 active:translate-y-0 transition-all text-lg"
               >
                 {loading ? "Registering..." : `Register as ${role}`}
               </button>
           )}
        </form>
      </div>
    </div>
  );
}

export default Register;
