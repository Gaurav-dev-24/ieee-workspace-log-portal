import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, LogIn, LogOut, Clock3, ShieldAlert } from "lucide-react";
import { api } from "../lib/api";
import { clearAuth, getStoredUser, getToken } from "../lib/auth";

function Dashboard() {
  const navigate = useNavigate();
  const [portalStatus, setPortalStatus] = useState("Checked Out");
  const [activeAttendance, setActiveAttendance] = useState(null);
  const [currentTimeIst, setCurrentTimeIst] = useState("--:--:--");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const user = getStoredUser();

  const loadDashboard = async () => {
    try {
      const [statusResponse, historyResponse] = await Promise.all([
        api.get("/attendance/status"),
        api.get("/attendance/history"),
      ]);
      setPortalStatus(statusResponse.data.status);
      setActiveAttendance(statusResponse.data.activeAttendance);
      setCurrentTimeIst(statusResponse.data.currentTimeIst);
      setHistory(historyResponse.data.records || []);
    } catch (error) {
      if (error.response?.status === 401) {
        clearAuth();
        navigate("/");
        return;
      }
      setMessage(error.response?.data?.message || "Unable to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!getToken()) {
      navigate("/");
      return;
    }

    if (user?.isAdmin) {
      navigate("/admin");
      return;
    }

    void loadDashboard();
  }, [navigate]);

  useEffect(() => {
    const timer = setInterval(() => {
      const formatter = new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        timeZone: "Asia/Kolkata",
      });
      setCurrentTimeIst(formatter.format(new Date()));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleAttendanceAction = async (endpoint) => {
    setSubmitting(true);
    setMessage("");

    try {
      const response = await api.post(endpoint);
      setMessage(response.data.message);
      await loadDashboard();
    } catch (error) {
      if (error.response?.status === 401) {
        clearAuth();
        navigate("/");
        return;
      }
      setMessage(error.response?.data?.message || "Attendance update failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Local cleanup is still required even if the network request fails.
    } finally {
      clearAuth();
      navigate("/");
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-950 text-white">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[linear-gradient(145deg,_#ecfeff,_#f8fafc_38%,_#e2e8f0)] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-[2rem] bg-slate-950 p-6 text-white shadow-[0_30px_80px_rgba(15,23,42,0.24)] sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-3">
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Attendance Dashboard</p>
              <h1 className="font-display text-4xl">{user?.name}</h1>
              <p className="text-slate-300">
                {user?.role} {user?.subRole ? `• ${user.subRole}` : ""}
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:border-cyan-300 hover:text-cyan-200"
            >
              Logout
            </button>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-[2rem] bg-white p-6 shadow-[0_24px_60px_rgba(14,116,144,0.12)] sm:p-8">
            <div className="flex items-center gap-3 text-cyan-700">
              <Activity className="h-6 w-6" />
              <span className="text-sm font-semibold uppercase tracking-[0.3em]">Live status</span>
            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div className="rounded-[1.5rem] bg-slate-950 p-6 text-white">
                <div className="flex items-center gap-2 text-sm text-cyan-300">
                  <Clock3 className="h-4 w-4" />
                  Current time (IST)
                </div>
                <div className="mt-4 font-display text-4xl">{currentTimeIst}</div>
              </div>

              <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-6">
                <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Status</p>
                <div className="mt-4 text-3xl font-semibold text-slate-950">{portalStatus}</div>
                <p className="mt-3 text-sm text-slate-600">
                  {activeAttendance
                    ? `Checked in at ${new Date(activeAttendance.checkInTime).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}`
                    : "No active attendance session right now."}
                </p>
              </div>
            </div>

            {message && (
              <div className="mt-6 rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-cyan-800">
                {message}
              </div>
            )}

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                disabled={Boolean(activeAttendance) || submitting}
                onClick={() => handleAttendanceAction("/attendance/check-in")}
                className="flex min-h-32 items-center justify-center gap-3 rounded-[1.75rem] bg-emerald-500 px-6 py-5 text-lg font-semibold text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-emerald-200"
              >
                <LogIn className="h-6 w-6" />
                Mark IN
              </button>

              <button
                type="button"
                disabled={!activeAttendance || submitting}
                onClick={() => handleAttendanceAction("/attendance/check-out")}
                className="flex min-h-32 items-center justify-center gap-3 rounded-[1.75rem] bg-rose-500 px-6 py-5 text-lg font-semibold text-white transition hover:bg-rose-400 disabled:cursor-not-allowed disabled:bg-rose-200"
              >
                <LogOut className="h-6 w-6" />
                Mark OUT
              </button>
            </div>
          </div>

          <aside className="rounded-[2rem] bg-white p-6 shadow-[0_24px_60px_rgba(15,23,42,0.08)] sm:p-8">
            <div className="flex items-center gap-3 text-slate-700">
              <ShieldAlert className="h-5 w-5 text-cyan-700" />
              <span className="text-sm font-semibold uppercase tracking-[0.3em]">Recent activity</span>
            </div>

            <div className="mt-6 space-y-4">
              {history.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">
                  Your attendance history will appear here after your first check-out.
                </div>
              )}

              {history.map((entry) => (
                <div key={entry.id} className="rounded-2xl border border-slate-200 px-4 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {new Date(entry.checkInTime).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                        })}
                      </p>
                      <p className="mt-2 text-sm text-slate-600">
                        {entry.checkOutTime
                          ? `Out: ${new Date(entry.checkOutTime).toLocaleString("en-IN", {
                              timeZone: "Asia/Kolkata",
                            })}`
                          : "Still active"}
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">
                      {entry.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </section>
      </div>
    </div>
  );
}

export default Dashboard;
