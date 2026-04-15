import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, UserRound, KeyRound, Mail, ArrowRight } from "lucide-react";
import { api } from "../lib/api";
import { clearAuth, getStoredUser, saveAuth } from "../lib/auth";
import { roleOptions, subRoleOptions } from "../lib/constants";

const initialForms = {
  name: "",
  email: "",
  membershipId: "",
  password: "",
  confirmPassword: "",
  enrollmentNo: "",
  contactNo: "",
  college: "",
  branch: "",
  semester: "",
  division: "",
  designation: "",
  otp: "",
};

const roleLabelMap = {
  STUDENT: "Student",
  FACULTY: "Faculty",
  VISITOR: "Visitor",
};

function AuthPortal() {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState("STUDENT");
  const [selectedSubRole, setSelectedSubRole] = useState("IEEE Student");
  const [mode, setMode] = useState("login");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotStep, setForgotStep] = useState("request");
  const [formData, setFormData] = useState(initialForms);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const user = getStoredUser();
    if (user?.isAdmin) {
      navigate("/admin");
      return;
    }
    if (user) {
      navigate("/dashboard");
    }
  }, [navigate]);

  useEffect(() => {
    if (selectedRole === "VISITOR") {
      setMode("register");
      setSelectedSubRole("");
      return;
    }

    const defaults = subRoleOptions[selectedRole];
    if (!defaults.some((item) => item.value === selectedSubRole)) {
      setSelectedSubRole(defaults[0]?.value || "");
    }
  }, [selectedRole, selectedSubRole]);

  const subRoles = useMemo(() => subRoleOptions[selectedRole], [selectedRole]);
  const membershipOnlyAccount =
    selectedSubRole === "IEEE Student" || selectedSubRole === "IEEE Faculty Advisor";
  const emailPasswordAccount =
    selectedSubRole === "Non-IEEE Student" || selectedSubRole === "SOU Professor";
  const visitorAccount = selectedRole === "VISITOR";

  const handleInputChange = (event) => {
    setFormData((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const resetMessages = () => {
    setError("");
    setSuccess("");
  };

  const resetAuthState = () => {
    setFormData(initialForms);
    setShowForgotPassword(false);
    setForgotStep("request");
    resetMessages();
  };

  const persistAndRoute = (payload) => {
    saveAuth(payload);
    if (payload.user?.isAdmin) {
      navigate("/admin");
      return;
    }
    navigate("/dashboard");
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      const payload = membershipOnlyAccount
        ? { membershipId: formData.membershipId }
        : { email: formData.email, password: formData.password };

      const response = await api.post("/auth/login", payload);
      persistAndRoute(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      const payload = {
        role: selectedRole,
        subRole: visitorAccount ? undefined : selectedSubRole,
        ...formData,
      };

      const response = await api.post("/auth/register", payload);
      persistAndRoute(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordRequest = async (event) => {
    event.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      await api.post("/auth/forgot-password", { email: formData.email });
      setSuccess("OTP sent. Check your email and enter it below.");
      setForgotStep("reset");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to start password reset");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordReset = async (event) => {
    event.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      await api.post("/auth/reset-password", {
        email: formData.email,
        otp: formData.otp,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });
      setSuccess("Password reset successful. You can sign in now.");
      setShowForgotPassword(false);
      setForgotStep("request");
      setMode("login");
      setFormData((current) => ({
        ...initialForms,
        email: current.email,
      }));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to reset password");
    } finally {
      setLoading(false);
    }
  };

  const renderField = (label, name, type = "text", required = true, placeholder = "") => (
    <label className="grid gap-2">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <input
        className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-200"
        name={name}
        type={type}
        value={formData[name]}
        onChange={handleInputChange}
        required={required}
        placeholder={placeholder}
      />
    </label>
  );

  const renderRegisterFields = () => {
    if (visitorAccount) {
      return (
        <>
          {renderField("Name", "name")}
          {renderField("Email", "email", "email")}
          {renderField("Contact No", "contactNo")}
          {renderField("Designation", "designation")}
        </>
      );
    }

    if (membershipOnlyAccount) {
      return (
        <>
          {renderField("Name", "name")}
          {renderField("Membership ID", "membershipId")}
        </>
      );
    }

    return (
      <>
        {renderField("Name", "name")}
        {selectedRole === "STUDENT" && renderField("Enrollment No", "enrollmentNo")}
        {renderField("Email", "email", "email")}
        {renderField("Password", "password", "password")}
        {renderField("Confirm Password", "confirmPassword", "password")}
        {renderField("Contact No", "contactNo")}
        {selectedRole === "STUDENT" && renderField("College", "college")}
        {renderField("Branch", "branch")}
        {selectedRole === "STUDENT" && renderField("Semester", "semester")}
        {selectedRole === "STUDENT" && renderField("Division", "division")}
      </>
    );
  };

  const renderLoginFields = () => {
    if (membershipOnlyAccount) {
      return renderField("Membership ID", "membershipId");
    }

    return (
      <>
        {renderField("Email", "email", "email")}
        {renderField("Password", "password", "password")}
      </>
    );
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.25),_transparent_30%),linear-gradient(135deg,_#f8fafc,_#e2e8f0_48%,_#cffafe)] px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="rounded-[2rem] border border-white/70 bg-slate-950 px-6 py-8 text-white shadow-[0_30px_80px_rgba(15,23,42,0.3)] sm:px-8">
          <div className="flex items-center gap-3 text-cyan-300">
            <ShieldCheck className="h-6 w-6" />
            <span className="text-sm font-semibold uppercase tracking-[0.3em]">
              IEEE Attendance Log Portal
            </span>
          </div>

          <div className="mt-10 space-y-4">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300/80">Step 1</p>
            <h1 className="font-display text-4xl leading-tight sm:text-5xl">
              Who are you?
            </h1>
            <p className="max-w-xl text-base text-slate-300 sm:text-lg">
              Select Your Role, continue with the right authentication flow, and mark your
              attendance from any screen size.
            </p>
          </div>

          <div className="mt-10 grid gap-5">
            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-300">Role</span>
              <select
                value={selectedRole}
                onChange={(event) => {
                  clearAuth();
                  resetAuthState();
                  setSelectedRole(event.target.value);
                }}
                className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-900"
              >
                {roleOptions.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </label>

            {selectedRole !== "VISITOR" && (
              <label className="grid gap-2">
                <span className="text-sm font-medium text-slate-300">Sub-role</span>
                <select
                  value={selectedSubRole}
                  onChange={(event) => {
                    resetAuthState();
                    setSelectedSubRole(event.target.value);
                  }}
                  className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-900"
                >
                  {subRoles.map((subRole) => (
                    <option key={subRole.value} value={subRole.value}>
                      {subRole.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="mt-10 grid gap-4 rounded-[1.75rem] border border-white/10 bg-white/5 p-5 text-sm text-slate-200">
            <div className="flex items-center gap-3">
              <UserRound className="h-5 w-5 text-cyan-300" />
              <span>
                {roleLabelMap[selectedRole]}
                {selectedSubRole ? ` • ${selectedSubRole}` : ""}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <KeyRound className="h-5 w-5 text-cyan-300" />
              <span>
                {visitorAccount
                  ? "Visitor registration only"
                  : membershipOnlyAccount
                    ? "Membership ID based access"
                    : "Email + password access"}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-cyan-300" />
              <span>Google Sheets sync happens after checkout from the server side.</span>
            </div>
          </div>

          <div className="mt-10 text-sm text-slate-400">
            Admin access is database-backed. Use an admin email account to reach the live control
            panel after sign-in.
          </div>
        </section>

        <section className="rounded-[2rem] border border-slate-200/70 bg-white/90 p-6 shadow-[0_24px_60px_rgba(14,116,144,0.14)] backdrop-blur sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-700">Step 2</p>
              <h2 className="mt-3 font-display text-3xl text-slate-950">
                {showForgotPassword
                  ? "Reset your password"
                  : visitorAccount
                    ? "Register as Visitor"
                    : mode === "login"
                      ? "Sign in"
                      : "Create your account"}
              </h2>
            </div>

            {!visitorAccount && !showForgotPassword && (
              <div className="grid grid-cols-2 rounded-2xl bg-slate-100 p-1 text-sm font-semibold">
                {["login", "register"].map((currentMode) => (
                  <button
                    key={currentMode}
                    type="button"
                    onClick={() => {
                      resetMessages();
                      setMode(currentMode);
                    }}
                    className={`rounded-2xl px-4 py-2 transition ${
                      mode === currentMode
                        ? "bg-slate-950 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {currentMode === "login" ? "Login" : "Register"}
                  </button>
                ))}
              </div>
            )}
          </div>

          {(error || success) && (
            <div
              className={`mt-6 rounded-2xl border px-4 py-3 text-sm ${
                error
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {error || success}
            </div>
          )}

          {!showForgotPassword && (
            <form
              onSubmit={mode === "login" && !visitorAccount ? handleLogin : handleRegister}
              className="mt-8 grid gap-4"
            >
              {mode === "login" && !visitorAccount ? renderLoginFields() : renderRegisterFields()}

              <button
                type="submit"
                disabled={loading}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <span>
                  {loading
                    ? "Please wait..."
                    : mode === "login" && !visitorAccount
                      ? "Continue to dashboard"
                      : "Create account and continue"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {!visitorAccount && emailPasswordAccount && mode === "login" && (
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    setShowForgotPassword(true);
                    setForgotStep("request");
                  }}
                  className="justify-self-start text-sm font-medium text-cyan-700 hover:text-cyan-900"
                >
                  Forgot password?
                </button>
              )}
            </form>
          )}

          {showForgotPassword && (
            <form
              onSubmit={
                forgotStep === "request"
                  ? handleForgotPasswordRequest
                  : handleForgotPasswordReset
              }
              className="mt-8 grid gap-4"
            >
              {renderField("Email", "email", "email")}
              {forgotStep === "reset" && (
                <>
                  {renderField("OTP", "otp")}
                  {renderField("New Password", "password", "password")}
                  {renderField("Confirm Password", "confirmPassword", "password")}
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? "Please wait..." : forgotStep === "request" ? "Send OTP" : "Reset Password"}
              </button>

              <button
                type="button"
                onClick={() => {
                  resetMessages();
                  setShowForgotPassword(false);
                  setForgotStep("request");
                }}
                className="justify-self-start text-sm font-medium text-slate-500 hover:text-slate-700"
              >
                Back to sign in
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

export default AuthPortal;
