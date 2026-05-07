import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

export default function LoginPage() {
  const [tab, setTab] = useState("login");
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState(null);
  const turnstileRef = useRef(null);
  const { login, register, loginWithGoogle, user } = useAuth();
  const navigate = useNavigate();

  if (user) {
    navigate("/select", { replace: true });
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (tab === "register" && !turnstileToken) {
      setError("请完成人机验证");
      return;
    }
    setLoading(true);
    try {
      if (tab === "login") {
        await login(form.email, form.password);
      } else {
        await register(form.username, form.email, form.password, turnstileToken);
      }
      navigate("/select");
    } catch (err) {
      setError(err.message);
      setTurnstileToken(null);
    } finally {
      setLoading(false);
    }
  };

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  useEffect(() => {
    if (tab !== "register" || !TURNSTILE_SITE_KEY || !turnstileRef.current) return;
    setTurnstileToken(null);
    let widgetId;
    const tryRender = () => {
      if (window.turnstile) {
        widgetId = window.turnstile.render(turnstileRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          callback: (token) => setTurnstileToken(token),
        });
      } else {
        const timer = setTimeout(tryRender, 200);
        return () => clearTimeout(timer);
      }
    };
    tryRender();
    return () => {
      if (widgetId !== undefined && window.turnstile) {
        window.turnstile.remove(widgetId);
      }
    };
  }, [tab]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#FAF6F3] via-[#F5EDE8] to-[#FFF0ED] relative overflow-hidden">
      {/* 背景装饰 */}
      <div className="absolute top-[-120px] right-[-120px] w-[400px] h-[400px] rounded-full bg-[#F4A4B8] opacity-20 blur-[80px]" />
      <div className="absolute bottom-[-100px] left-[-100px] w-[300px] h-[300px] rounded-full bg-primary opacity-10 blur-[80px]" />

      <div className="w-full max-w-[400px] mx-6 relative z-10">
        <div className="bg-white/90 backdrop-blur-[10px] rounded-[14px] shadow-lg p-10">
          {/* Logo */}
          <h1 className="font-heading text-2xl text-warm-text text-center tracking-wide">心语</h1>
          <p className="text-sm text-warm-text-secondary text-center mt-1 mb-8">你的专属陪伴</p>

          {/* Google 登录 */}
          <button
            type="button"
            onClick={loginWithGoogle}
            className="w-full h-11 rounded-[10px] bg-white border border-warm-border flex items-center justify-center gap-2 text-sm text-warm-text hover:bg-warm-surface transition-colors"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            使用 Google 登录
          </button>

          {/* 分隔线 */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-warm-divider" />
            <span className="text-xs text-warm-text-hint">或</span>
            <div className="flex-1 h-px bg-warm-divider" />
          </div>

          {/* Tab */}
          <div className="flex border-b border-warm-divider mb-6">
            <button
              onClick={() => { setTab("login"); setError(""); setTurnstileToken(null); }}
              className={`flex-1 pb-3 text-sm transition-colors relative ${tab === "login" ? "text-warm-text font-semibold" : "text-warm-text-hint"}`}
            >
              登录
              {tab === "login" && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-primary rounded" />}
            </button>
            <button
              onClick={() => { setTab("register"); setError(""); setTurnstileToken(null); }}
              className={`flex-1 pb-3 text-sm transition-colors relative ${tab === "register" ? "text-warm-text font-semibold" : "text-warm-text-hint"}`}
            >
              注册
              {tab === "register" && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-primary rounded" />}
            </button>
          </div>

          {/* 表单 */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === "register" && (
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-warm-text-secondary text-sm">👤</span>
                <input
                  type="text"
                  placeholder="用户名"
                  value={form.username}
                  onChange={update("username")}
                  className="w-full h-11 rounded-[10px] border border-warm-border bg-warm-surface pl-10 pr-4 text-sm focus:border-primary focus:outline-none transition-colors"
                  required={tab === "register"}
                />
              </div>
            )}

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-warm-text-secondary text-sm">✉️</span>
              <input
                type={tab === "login" ? "text" : "email"}
                placeholder={tab === "login" ? "邮箱或用户名" : "邮箱"}
                value={form.email}
                onChange={update("email")}
                className="w-full h-11 rounded-[10px] border border-warm-border bg-warm-surface pl-10 pr-4 text-sm focus:border-primary focus:outline-none transition-colors"
                required
              />
            </div>

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-warm-text-secondary text-sm">🔒</span>
              <input
                type="password"
                placeholder="密码"
                value={form.password}
                onChange={update("password")}
                className="w-full h-11 rounded-[10px] border border-warm-border bg-warm-surface pl-10 pr-4 text-sm focus:border-primary focus:outline-none transition-colors"
                required
              />
            </div>

            {tab === "register" && TURNSTILE_SITE_KEY && (
              <div ref={turnstileRef} className="flex justify-center min-h-[65px]" />
            )}

            {error && <p className="text-error text-xs text-center">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-[10px] bg-gradient-to-r from-primary to-primary-light text-white text-base font-semibold transition-all hover:scale-[1.01] hover:shadow-md active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "请稍候..." : tab === "login" ? "登录" : "注册"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
