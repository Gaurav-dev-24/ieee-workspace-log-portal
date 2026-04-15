import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, UsersRound, ListFilter, DoorOpen } from "lucide-react";
import { api } from "../lib/api";
import { clearAuth, getStoredUser, getToken } from "../lib/auth";
import { roleOptions, subRoleOptions } from "../lib/constants";

function AdminPanel() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const [filters, setFilters] = useState({
    date: "",
    role: "",
    subRole: "",
  });
  const [records, setRecords] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadAdminData = async () => {
    try {
      const params = {};
      if (filters.date) params.date = filters.date;
      if (filters.role) params.role = filters.role;
      if (filters.subRole) params.subRole = filters.subRole;

      const [attendanceResponse, activeUsersResponse] = await Promise.all([
        api.get("/admin/attendance", { params }),
        api.get("/admin/active-users"),
      ]);

      setRecords(attendanceResponse.data.records || []);
      setActiveUsers(activeUsersResponse.data.activeUsers || []);
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        clearAuth();
        navigate("/");
        return;
      }
      setMessage(error.response?.data?.message || "Unable to load admin data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!getToken() || !user?.isAdmin) {
      clearAuth();
      navigate("/");
      return;
    }

    void loadAdminData();
  }, [navigate, filters.date, filters.role, filters.subRole]);

  const handleForceCheckout = async (attendanceId) => {
    try {
      await api.post(`/admin/force-checkout/${attendanceId}`);
      setMessage("User force checked out successfully.");
      await loadAdminData();
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to force checkout");
    }
  };

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Local cleanup is still enough here.
    } finally {
      clearAuth();
      navigate("/");
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get("/admin/export.csv", {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data], { type: "text/csv" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "attendance.csv";
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to export CSV");
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-950 text-white">
        Loading admin panel...
      </div>
    );
  }

  const subRoleList = filters.role ? subRoleOptions[filters.role] || [] : [];

  return (
    <div className="min-h-screen bg-[linear-gradient(160deg,_#f8fafc,_#eef2ff_45%,_#ecfeff)] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="rounded-[2rem] bg-slate-950 p-6 text-white shadow-[0_30px_80px_rgba(15,23,42,0.24)] sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Admin Panel</p>
              <h1 className="mt-3 font-display text-4xl">Attendance control center</h1>
              <p className="mt-3 text-slate-300">
                Review logs, monitor active users, export CSV, and force check-out when needed.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:border-cyan-300 hover:text-cyan-200"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        {message && (
          <div className="rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-cyan-800">
            {message}
          </div>
        )}

        <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
          <div className="rounded-[2rem] bg-white p-6 shadow-[0_24px_60px_rgba(14,116,144,0.12)] sm:p-8">
            <div className="flex items-center gap-3 text-cyan-700">
              <ListFilter className="h-5 w-5" />
              <span className="text-sm font-semibold uppercase tracking-[0.3em]">Filters</span>
            </div>

            <div className="mt-6 grid gap-4">
              <label className="grid gap-2">
                <span className="text-sm font-medium text-slate-700">Date</span>
                <input
                  type="date"
                  value={filters.date}
                  onChange={(event) =>
                    setFilters((current) => ({ ...current, date: event.target.value }))
                  }
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3"
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-medium text-slate-700">Role</span>
                <select
                  value={filters.role}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      role: event.target.value,
                      subRole: "",
                    }))
                  }
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3"
                >
                  <option value="">All roles</option>
                  {roleOptions.map((role) => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-medium text-slate-700">Sub-role</span>
                <select
                  value={filters.subRole}
                  onChange={(event) =>
                    setFilters((current) => ({ ...current, subRole: event.target.value }))
                  }
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3"
                >
                  <option value="">All sub-roles</option>
                  {subRoleList.map((subRole) => (
                    <option key={subRole.value} value={subRole.value}>
                      {subRole.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="rounded-[2rem] bg-white p-6 shadow-[0_24px_60px_rgba(15,23,42,0.08)] sm:p-8">
            <div className="flex items-center gap-3 text-slate-700">
              <UsersRound className="h-5 w-5 text-cyan-700" />
              <span className="text-sm font-semibold uppercase tracking-[0.3em]">Live active users</span>
            </div>

            <div className="mt-6 space-y-4">
              {activeUsers.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">
                  No users are currently checked in.
                </div>
              )}

              {activeUsers.map((entry) => (
                <div key={entry.id} className="rounded-2xl border border-slate-200 px-4 py-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">{entry.user.name}</p>
                      <p className="mt-1 text-sm text-slate-600">
                        {entry.user.role} {entry.user.subRole ? `• ${entry.user.subRole}` : ""}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        In at{" "}
                        {new Date(entry.checkInTime).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                        })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleForceCheckout(entry.id)}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-400"
                    >
                      <DoorOpen className="h-4 w-4" />
                      Force checkout
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-[2rem] bg-white shadow-[0_24px_60px_rgba(14,116,144,0.12)]">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-5 sm:px-8">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-700">Attendance logs</p>
              <h2 className="mt-2 font-display text-2xl text-slate-950">Latest records</h2>
            </div>
            <div className="text-sm text-slate-500">{records.length} results</div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-left text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-semibold sm:px-8">Name</th>
                  <th className="px-6 py-4 font-semibold">Role</th>
                  <th className="px-6 py-4 font-semibold">Check In</th>
                  <th className="px-6 py-4 font-semibold">Check Out</th>
                  <th className="px-6 py-4 font-semibold">Duration</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((record) => (
                  <tr key={record.id} className="text-slate-700">
                    <td className="px-6 py-4 align-top sm:px-8">
                      <div className="font-semibold text-slate-950">{record.nameSnapshot}</div>
                      <div className="mt-1 text-xs text-slate-500">
                        {record.user.email || record.user.membershipId || record.user.contactNo || ""}
                      </div>
                    </td>
                    <td className="px-6 py-4 align-top">
                      {record.roleSnapshot}
                      <div className="mt-1 text-xs text-slate-500">{record.subRoleSnapshot || "-"}</div>
                    </td>
                    <td className="px-6 py-4 align-top">
                      {new Date(record.checkInTime).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}
                    </td>
                    <td className="px-6 py-4 align-top">
                      {record.checkOutTime
                        ? new Date(record.checkOutTime).toLocaleString("en-IN", {
                            timeZone: "Asia/Kolkata",
                          })
                        : "-"}
                    </td>
                    <td className="px-6 py-4 align-top">
                      {record.durationMinutes ? `${record.durationMinutes} min` : "-"}
                    </td>
                    <td className="px-6 py-4 align-top">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

export default AdminPanel;
