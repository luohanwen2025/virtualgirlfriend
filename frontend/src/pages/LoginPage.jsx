import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function LoginPage() {
  const [tab, setTab] = useState('login');
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register, user } = useAuth();
  const navigate = useNavigate();

  // 已登录则跳转
  if (user) {
    navigate('/select', { replace: true });
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // TURNSTILE token — 本地开发时传 null，由后端跳过验证
      const turnstileToken = window.turnstile?.getResponse?.() || null;
      if (tab === 'login') {
        await login(form.email, form.password, turnstileToken);
      } else {
        await register(form.username, form.email, form.password, turnstileToken);
      }
      navigate('/select');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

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

          {/* Tab */}
          <div className="flex border-b border-warm-divider mb-6">
            <button
              onClick={() => { setTab('login'); setError(''); }}
              className={`flex-1 pb-3 text-sm transition-colors relative ${tab === 'login' ? 'text-warm-text font-semibold' : 'text-warm-text-hint'}`}
            >
              登录
              {tab === 'login' && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-primary rounded" />}
            </button>
            <button
              onClick={() => { setTab('register'); setError(''); }}
              className={`flex-1 pb-3 text-sm transition-colors relative ${tab === 'register' ? 'text-warm-text font-semibold' : 'text-warm-text-hint'}`}
            >
              注册
              {tab === 'register' && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-primary rounded" />}
            </button>
          </div>

          {/* 表单 */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'register' && (
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-warm-text-secondary text-sm">👤</span>
                <input
                  type="text"
                  placeholder="用户名"
                  value={form.username}
                  onChange={update('username')}
                  className="w-full h-11 rounded-[10px] border border-warm-border bg-warm-surface pl-10 pr-4 text-sm focus:border-primary focus:outline-none transition-colors"
                  required={tab === 'register'}
                />
              </div>
            )}

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-warm-text-secondary text-sm">✉️</span>
              <input
                type={tab === 'login' ? 'text' : 'email'}
                placeholder={tab === 'login' ? '邮箱或用户名' : '邮箱'}
                value={form.email}
                onChange={update('email')}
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
                onChange={update('password')}
                className="w-full h-11 rounded-[10px] border border-warm-border bg-warm-surface pl-10 pr-4 text-sm focus:border-primary focus:outline-none transition-colors"
                required
              />
            </div>

            {/* TURNSTILE 占位 */}
            <div id="turnstile-container" className="flex justify-center min-h-[0px]" />

            {error && <p className="text-error text-xs text-center">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-[10px] bg-gradient-to-r from-primary to-primary-light text-white text-base font-semibold transition-all hover:scale-[1.01] hover:shadow-md active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '请稍候...' : tab === 'login' ? '登录' : '注册'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
