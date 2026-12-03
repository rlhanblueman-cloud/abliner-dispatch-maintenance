import React, { useState } from 'react';
import { Bus, Eye, EyeOff, Lock, ShieldCheck, User, Wifi, WifiOff } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginScreenProps {
  isOnline: boolean;
  onLogin: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ isOnline, onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await onLogin(username, password);
      if (!result.ok) {
        setError(result.error || 'Login failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A192F] px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Lockup */}
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#64FFDA]/30 bg-[#112240] shadow-lg">
            <Bus className="h-8 w-8 text-[#64FFDA]" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#E6F1FF] sm:text-3xl">
            A&amp;B LINER INC.
          </h1>
          <p className="mt-1 text-xs font-medium leading-relaxed text-[#8892B0]">
            BRGY. SISI, Guinayangan, Quezon
          </p>
          <p className="text-xs font-semibold text-[#64FFDA]">
            Alabang / Sampaloc / Cubao / PITX
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-[#1E3A5F] bg-[#112240] p-6 shadow-xl">
          <div className="mb-5 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#E6F1FF]">Terminal Master Login</h2>
              <p className="text-xs text-[#8892B0]">Dispatch Monitoring System</p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                isOnline
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              }`}
            >
              {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-username" className="mb-1.5 block text-xs font-semibold text-[#CCD6F6]">
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4a4a3a]" />
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  autoComplete="username"
                  autoCapitalize="none"
                  required
                  className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] pl-10 pr-4 text-base font-semibold text-[#1a1a1a] placeholder-[#6e6b53] focus:border-[#64FFDA] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-[#CCD6F6]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4a4a3a]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
                  className="min-h-[48px] w-full rounded-xl border-2 border-[#1E3A5F] bg-[#FFF9C4] pl-10 pr-12 text-base font-semibold text-[#1a1a1a] placeholder-[#6e6b53] focus:border-[#64FFDA] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#4a4a3a] hover:bg-black/10"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-xs font-medium text-red-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#64FFDA] px-5 text-base font-bold text-[#0A192F] shadow-lg transition hover:bg-[#52E8C4] active:scale-[0.98] disabled:opacity-60"
            >
              <ShieldCheck className="h-5 w-5" />
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          {/* Role Access Reference */}
          <div className="mt-5 rounded-xl border border-[#1E3A5F] bg-[#0A192F]/70 p-3.5 text-xs text-[#8892B0]">
            <p className="font-semibold text-[#CCD6F6]">Offline &amp; Terminal Access</p>
            <div className="mt-1.5 space-y-1.5">
              <p className="text-[11px] leading-relaxed text-[#8892B0]">
                Terminal Masters: Sign in with your assigned credentials.
              </p>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-amber-300">GUEST:</span>
                <span className="font-mono-tabular text-[11px] text-[#CCD6F6]">guest / guest</span>
                <span className="text-[11px] text-[#8892B0]">(View-only)</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-center">
          <PWAInstallButton variant="compact" />
        </div>
      </div>
    </div>
  );
};
