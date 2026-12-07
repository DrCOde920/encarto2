import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { LogoComponent } from './components.tsx';
import { api } from './apiClient.ts';

interface AuthPanelProps {
  onAuthSuccess: (userData: any) => void;
  onCancel?: () => void;
  initialMode?: 'login' | 'register';
  initialUsername?: string;
}

const AuthPanel: React.FC<AuthPanelProps> = ({ 
  onAuthSuccess, 
  onCancel, 
  initialMode = 'login',
  initialUsername = '',
}) => {
  const [isLogin, setIsLogin] = useState(initialMode !== 'register');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<'pilot' | 'admin' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    username: initialUsername || '',
    email: '',
    birthday: '',
    profilePic: '',
    bio: '',
    password: '',
    confirmPassword: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errorMessage) setErrorMessage(null);
    if (validationErrors[e.target.name]) {
      setValidationErrors((prev) => {
        const copy = { ...prev };
        delete copy[e.target.name];
        return copy;
      });
    }
  };

  const handleInstantDemoLogin = async (role: 'pilot' | 'admin') => {
    setDemoLoading(role);
    setErrorMessage(null);
    try {
      const res = await api.loginDemo(role);
      if (res.user) {
        onAuthSuccess(res.user);
      } else {
        setErrorMessage(res.error || "The demo could not open. Try again.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'The demo could not open. Try again.');
    } finally {
      setDemoLoading(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setValidationErrors({});

    if (!isLogin && formData.password !== formData.confirmPassword) {
      setErrorMessage("Passwords must match.");
      return;
    }

    if (!isLogin && formData.password.length < 8) {
      setErrorMessage("Use at least 8 characters for your password.");
      return;
    }

    setIsLoading(true);

    try {
      if (isLogin) {
        const res = await api.login({
          emailOrUsername: formData.email || formData.username,
          password: formData.password,
        });

        if (res.error) {
          setErrorMessage(res.error);
        } else if (res.user) {
          onAuthSuccess(res.user);
        } else {
          setErrorMessage('The server did not start a session. Try again.');
        }
      } else {
        const res = await api.register({
          username: formData.username,
          email: formData.email,
          password: formData.password,
          birthday: formData.birthday || undefined,
          bio: formData.bio || undefined,
          avatarUrl: formData.profilePic || undefined,
        });

        if (res.error) {
          setErrorMessage(res.error);
          if (res.details) {
            const fieldMap: Record<string, string> = {};
            res.details.forEach((d) => {
              fieldMap[d.field] = d.message;
            });
            setValidationErrors(fieldMap);
          }
        } else if (res.user) {
          onAuthSuccess(res.user);
        } else {
          setErrorMessage('The server did not start a session. Try again.');
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not reach Encarto. Check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };


  const pending = isLoading || demoLoading !== null;
  const fieldClass = 'mt-1 block min-h-11 w-full rounded-lg border border-slate-600 bg-[#0a0a18] px-3 py-2 text-sm text-white';

  return (
    <section className="mx-auto w-full max-w-lg px-4 py-6 sm:py-12">
      <div className="rounded-2xl border border-violet-400/25 bg-[#141426] p-5 text-white sm:p-8">
        <header className="mb-6 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <LogoComponent className="h-8 w-8 shrink-0" />
            <h1 className="text-2xl font-bold">{isLogin ? 'Sign in' : 'Create an account'}</h1>
          </div>
          {onCancel && (
            <button type="button" onClick={onCancel} disabled={pending} className="min-h-11 rounded-lg px-2 text-sm text-slate-300 hover:bg-white/10 disabled:opacity-60">Back</button>
          )}
        </header>

        {errorMessage && <p role="alert" className="mb-4 rounded-lg border border-rose-400/40 bg-rose-950/30 p-3 text-sm text-rose-200">{errorMessage}</p>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <label className="block text-sm">
              Username
              <input name="username" required autoComplete="username" value={formData.username} onChange={handleChange} className={fieldClass} aria-invalid={Boolean(validationErrors.username)} aria-describedby={validationErrors.username ? 'username-error' : undefined} />
              {validationErrors.username && <span id="username-error" className="mt-1 block text-rose-300">{validationErrors.username}</span>}
            </label>
          )}
          <label className="block text-sm">
            {isLogin ? 'Email or username' : 'Email'}
            <input name="email" type={isLogin ? 'text' : 'email'} required autoComplete={isLogin ? 'username' : 'email'} autoCapitalize="none" value={formData.email} onChange={handleChange} className={fieldClass} aria-invalid={Boolean(validationErrors.email)} aria-describedby={validationErrors.email ? 'email-error' : undefined} />
            {validationErrors.email && <span id="email-error" className="mt-1 block text-rose-300">{validationErrors.email}</span>}
          </label>
          <div>
            <label htmlFor="account-password" className="block text-sm">Password</label>
            <div className="relative">
              <input id="account-password" name="password" type={showPassword ? 'text' : 'password'} required minLength={isLogin ? undefined : 8} autoComplete={isLogin ? 'current-password' : 'new-password'} value={formData.password} onChange={handleChange} className={fieldClass + ' pr-12'} />
              <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-slate-300 hover:text-white">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {!isLogin && (
            <>
              <label className="block text-sm">
                Confirm password
                <input name="confirmPassword" type="password" required autoComplete="new-password" value={formData.confirmPassword} onChange={handleChange} className={fieldClass} />
              </label>
              <details className="rounded-lg border border-white/10 p-3">
                <summary className="cursor-pointer rounded text-sm text-slate-200">Optional profile details</summary>
                <div className="mt-3 space-y-3">
                  <label className="block text-sm">
                    Birthday
                    <input type="date" name="birthday" autoComplete="bday" value={formData.birthday} onChange={handleChange} className={fieldClass} />
                  </label>
                  <label className="block text-sm">
                    Avatar image URL
                    <input type="url" name="profilePic" value={formData.profilePic} onChange={handleChange} className={fieldClass} />
                  </label>
                  <label className="block text-sm">
                    Bio
                    <textarea name="bio" rows={2} value={formData.bio} onChange={handleChange} className={fieldClass} />
                  </label>
                </div>
              </details>
            </>
          )}
          <button type="submit" disabled={pending} className="min-h-11 w-full rounded-lg bg-cyan-300 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-200 disabled:opacity-60">
            {isLoading ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <button type="button" disabled={pending} onClick={() => {
          setIsLogin(!isLogin);
          setErrorMessage(null);
          setValidationErrors({});
          setShowPassword(false);
        }} className="mt-2 min-h-11 text-sm font-medium text-cyan-200 hover:underline disabled:opacity-60">
          {isLogin ? 'Create an account' : 'Sign in to your account'}
        </button>
        <div className="mt-3 flex flex-wrap gap-3 border-t border-white/10 pt-3">
          <button type="button" disabled={pending} onClick={() => handleInstantDemoLogin('pilot')} className="min-h-11 rounded-lg border border-slate-600 px-3 text-sm hover:bg-white/10 disabled:opacity-60">
            {demoLoading === 'pilot' ? 'Opening demo…' : 'Try player demo'}
          </button>
          <button type="button" disabled={pending} onClick={() => handleInstantDemoLogin('admin')} className="min-h-11 rounded-lg border border-slate-600 px-3 text-sm hover:bg-white/10 disabled:opacity-60">
            {demoLoading === 'admin' ? 'Opening demo…' : 'Try admin demo'}
          </button>
        </div>
      </div>
    </section>
  );
};

export default AuthPanel;
