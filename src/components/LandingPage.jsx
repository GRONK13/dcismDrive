import React, { useState } from 'react';
import { Cloud, Lock, User, ShieldCheck, ArrowRight, HardDrive, Upload, FileCode, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function LandingPage({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await onLogin({ username: username.trim(), password });
    } catch (err) {
      setError(err.message || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[hsl(156,45%,5%)] text-slate-100 flex flex-col justify-between selection:bg-[hsl(156,65%,40%)] selection:text-[hsl(156,45%,4%)] relative overflow-hidden">
      {/* Dynamic Background Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[hsl(156,65%,40%)]/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-[hsl(44,90%,50%)]/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Top Navbar */}
      <header className="w-full h-20 px-6 md:px-12 flex items-center justify-between border-b border-[hsl(156,25%,14%)] glass-panel z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[hsl(156,65%,40%)] to-[hsl(156,75%,28%)] shadow-lg shadow-[hsl(156,65%,40%)]/25">
            <Cloud className="w-6 h-6 text-[hsl(156,45%,4%)] stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xl font-black tracking-tight text-white">DCISM</span>
              <span className="px-2 py-0.5 text-[10px] font-extrabold bg-[hsl(44,90%,50%)]/15 text-[hsl(44,90%,50%)] border border-[hsl(44,90%,50%)]/30 rounded-md">
                DRIVE
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium tracking-wide">
              University of San Carlos • DCISM Storage
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 bg-slate-900/80 px-3.5 py-1.5 rounded-full border border-slate-800">
          <span className="w-2 h-2 rounded-full bg-[hsl(156,65%,40%)] animate-pulse" />
          <span>Server Online: data.dcism.org</span>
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
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[hsl(156,65%,40%)]/10 border border-[hsl(156,65%,40%)]/25 text-[hsl(156,65%,40%)] text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-[hsl(44,90%,50%)]" />
            <span>USC Carolinian Dedicated Data Storage</span>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-slate-100 tracking-tight leading-[1.1]">
              Your School Files, <br />
              <span className="bg-gradient-to-r from-[hsl(156,65%,40%)] via-[hsl(156,70%,45%)] to-[hsl(44,90%,50%)] bg-clip-text text-transparent">
                Simplified & Accessible
              </span>
            </h1>
            <p className="text-base md:text-lg text-slate-400 font-normal leading-relaxed max-w-xl">
              Access your DCISM school server storage with a Google Drive experience. View, preview, download, and manage your academic files easily.
            </p>
          </div>

          {/* Feature Badges Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="p-4 glass-card rounded-2xl border border-[hsl(156,25%,14%)] flex items-start gap-3.5"
            >
              <div className="p-2.5 bg-[hsl(156,65%,40%)]/10 text-[hsl(156,65%,40%)] rounded-xl border border-[hsl(156,65%,40%)]/20 shrink-0">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-100">Sandboxed Access</h4>
                <p className="text-xs text-slate-400 mt-0.5">Direct SFTP link isolated strictly to your student drive.</p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="p-4 glass-card rounded-2xl border border-[hsl(156,25%,14%)] flex items-start gap-3.5"
            >
              <div className="p-2.5 bg-[hsl(44,90%,50%)]/10 text-[hsl(44,90%,50%)] rounded-xl border border-[hsl(44,90%,50%)]/20 shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-100">Instant Drag & Drop</h4>
                <p className="text-xs text-slate-400 mt-0.5">Upload assignments and folders directly from your desktop.</p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="p-4 glass-card rounded-2xl border border-[hsl(156,25%,14%)] flex items-start gap-3.5"
            >
              <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20 shrink-0">
                <FileCode className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-100">In-Browser Previews</h4>
                <p className="text-xs text-slate-400 mt-0.5">View PDF, code, images, and text files without downloading.</p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
              className="p-4 glass-card rounded-2xl border border-[hsl(156,25%,14%)] flex items-start gap-3.5"
            >
              <div className="p-2.5 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20 shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-100">Directory ZIP Downloads</h4>
                <p className="text-xs text-slate-400 mt-0.5">Download full folders or multiple files in a single ZIP archive.</p>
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
          <div className="glass-modal rounded-3xl p-8 border border-[hsl(156,25%,14%)] shadow-2xl space-y-6 relative overflow-hidden bg-[hsl(156,35%,7%)]/95">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[hsl(156,65%,40%)]/10 rounded-full blur-2xl pointer-events-none" />

            <div className="space-y-1">
              <span className="text-xs font-bold text-[hsl(44,90%,50%)] uppercase tracking-wider">Authentication</span>
              <h3 className="text-2xl font-bold text-slate-100">Student Sign In</h3>
              <p className="text-xs text-slate-400">Enter your DCISM server student credentials to continue.</p>
            </div>

            {error && (
              <div className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-300 font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Username
                </label>
                <div className="relative flex items-center">
                  <User className="absolute left-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. [REMOVED_USERNAME]"
                    className="w-full pl-10 pr-4 py-3 bg-slate-900/90 border border-slate-700/80 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[hsl(156,65%,40%)] focus:ring-1 focus:ring-[hsl(156,65%,40%)]/30 text-sm transition"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-3.5 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-3 bg-slate-900/90 border border-slate-700/80 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[hsl(156,65%,40%)] focus:ring-1 focus:ring-[hsl(156,65%,40%)]/30 text-sm transition"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
                <span className="text-slate-400 font-medium">Server Host & Port:</span>
                <span className="font-mono text-slate-200">data.dcism.org:22074</span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 btn-drive-primary rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg disabled:opacity-50 mt-2"
              >
                {loading ? (
                  <span>Connecting to SFTP...</span>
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
      <footer className="w-full py-6 text-center text-xs text-slate-400 border-t border-[hsl(156,25%,14%)] glass-panel z-10">
        <p>© 2026 Department of Computer & Information Sciences and Mathematics — University of San Carlos</p>
      </footer>
    </div>
  );
}
