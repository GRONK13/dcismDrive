import React, { useState, useEffect } from 'react';
import { safeGetStorage, safeSetStorage } from '../utils/storageHelpers';
import { formatAuthError } from '../utils/fileHelpers';
import { Cloud, Lock, User, ShieldCheck, ArrowRight, HardDrive, Upload, FileCode, CheckCircle2, Moon, Sun, Palette } from 'lucide-react';
import { motion } from 'framer-motion';

export default function LandingPage({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Read theme from localStorage safely
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = safeGetStorage('dcism_mode');
    if (saved !== null) return saved === 'dark';
    return true;
  });
  const [colorTheme, setColorTheme] = useState(() => safeGetStorage('dcism_color_theme', 'usc'));

  // Apply to html element
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDarkMode);
    safeSetStorage('dcism_mode', isDarkMode ? 'dark' : 'light');
    root.classList.remove('color-theme-usc', 'color-theme-dcism');
    root.classList.add(`color-theme-${colorTheme}`);
    safeSetStorage('dcism_color_theme', colorTheme);
  }, [colorTheme, isDarkMode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await onLogin({ username: username.trim(), password });
    } catch (err) {
      setError(formatAuthError(err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col justify-between selection:bg-primary selection:text-primary-foreground relative overflow-y-auto">
      {/* Dynamic Background Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-secondary/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Top Navbar */}
      <header className="w-full h-20 px-6 md:px-12 flex items-center justify-between border-b border-border glass-panel z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary shadow-lg shadow-primary/25">
            <Cloud className="w-6 h-6 text-primary-foreground stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xl font-black tracking-tight text-foreground">DCISM</span>
              <span className="px-2 py-0.5 text-[10px] font-extrabold bg-secondary/15 text-secondary border border-secondary/30 rounded-md">
                DRIVE
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground font-medium tracking-wide">
              University of San Carlos • DCISM Storage
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setColorTheme(t => t === 'usc' ? 'dcism' : 'usc')}
              className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors"
              title="Toggle Color Theme"
            >
              <Palette className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIsDarkMode(d => !d)}
              className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors"
              title="Toggle Dark Mode"
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-foreground/80 bg-card px-3.5 py-1.5 rounded-full border border-border">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span>Server Online: data.dcism.org</span>
          </div>
        </div>
      </header>

      {/* Main Hero & Login Portal Section */}
      <main className="w-full max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center z-10 my-auto">
        {/* Left Column: Hero Text & Features */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="lg:col-span-7 space-y-8"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/25 text-primary text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-secondary" />
            <span>USC Carolinian Dedicated Data Storage</span>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-foreground tracking-tight leading-[1.1]">
              Your School Files, <br />
              <span className="bg-gradient-to-r from-primary via-primary to-secondary bg-clip-text text-transparent">
                Simplified & Accessible
              </span>
            </h1>
            <p className="text-base md:text-lg text-muted-foreground font-normal leading-relaxed max-w-xl">
              Access your DCISM school server storage with a Google Drive experience. View, preview, download, and manage your academic files easily.
            </p>
          </div>

          {/* Feature Badges Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="p-4 glass-card rounded-2xl border border-border flex items-start gap-3.5"
            >
              <div className="p-2.5 bg-primary/10 text-primary rounded-xl border border-primary/20 shrink-0">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground">Sandboxed Access</h4>
                <p className="text-xs text-muted-foreground mt-0.5">Direct SFTP link isolated strictly to your student drive.</p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="p-4 glass-card rounded-2xl border border-border flex items-start gap-3.5"
            >
              <div className="p-2.5 bg-secondary/10 text-secondary rounded-xl border border-secondary/20 shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground">Instant Drag & Drop</h4>
                <p className="text-xs text-muted-foreground mt-0.5">Upload assignments and folders directly from your desktop.</p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="p-4 glass-card rounded-2xl border border-border flex items-start gap-3.5"
            >
              <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20 shrink-0">
                <FileCode className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground">In-Browser Previews</h4>
                <p className="text-xs text-muted-foreground mt-0.5">View PDF, code, images, and text files without downloading.</p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
              className="p-4 glass-card rounded-2xl border border-border flex items-start gap-3.5"
            >
              <div className="p-2.5 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20 shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground">Directory ZIP Downloads</h4>
                <p className="text-xs text-muted-foreground mt-0.5">Download full folders or multiple files in a single ZIP archive.</p>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Right Column: Student SFTP Login Form */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="lg:col-span-5"
        >
          <div className="glass-modal rounded-3xl p-8 border border-border shadow-2xl space-y-6 relative overflow-hidden bg-card/95">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-2xl pointer-events-none" />

            <div className="space-y-1">
              <span className="text-xs font-bold text-secondary uppercase tracking-wider">Authentication</span>
              <h3 className="text-2xl font-bold text-foreground">Student Sign In</h3>
              <p className="text-xs text-muted-foreground">Enter your DCISM server student credentials to continue.</p>
            </div>

            {error && (
              <div className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-500 font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground/80 uppercase tracking-wider">
                  Username
                </label>
                <div className="relative flex items-center">
                  <User className="absolute left-3.5 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. [REMOVED_USERNAME]"
                    className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 text-sm transition"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground/80 uppercase tracking-wider">
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-3.5 w-4 h-4 text-muted-foreground" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 text-sm transition"
                  />
                </div>
              </div>

              <div className="p-3 bg-card border border-border rounded-xl text-[11px] text-muted-foreground flex items-center justify-between">
                <span className="text-muted-foreground font-medium">Server Host & Port:</span>
                <span className="font-mono text-foreground">data.dcism.org:22074</span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 btn-drive-primary rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg disabled:opacity-50 mt-2"
              >
                {loading ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <span>Connecting to SFTP...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Drive</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="w-full py-6 text-center text-xs text-muted-foreground border-t border-border glass-panel z-10">
        <p>© 2026 Department of Computer & Information Sciences and Mathematics — University of San Carlos</p>
      </footer>
    </div>
  );
}
