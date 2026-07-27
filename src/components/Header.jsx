import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { safeGetStorage, safeSetStorage } from '../utils/storageHelpers';
import {
  Cloud,
  Search,
  LayoutGrid,
  List,
  Server,
  LogOut,
  FolderSync,
  Menu,
  Palette,
  Sun,
  Moon,
  Check,
  SlidersHorizontal
} from 'lucide-react';

const Header = forwardRef(function Header({
  searchQuery,
  setSearchQuery,
  viewMode,
  setViewMode,
  connectionStatus,
  onOpenLogin,
  onDisconnect,
  onRefresh,
  onToggleMobileMenu
}, ref) {
  // Theme & Mode states initialized from localStorage safely
  const [colorTheme, setColorTheme] = useState(() => {
    return safeGetStorage('dcism_color_theme', 'usc');
  });

  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedMode = safeGetStorage('dcism_mode');
    if (savedMode !== null) return savedMode === 'dark';
    return true; // Default dark mode
  });

  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const themeMenuRef = useRef(null);

  const [showQuickSettings, setShowQuickSettings] = useState(false);
  const quickSettingsRef = useRef(null);

  const searchInputRef = useRef(null);
  useImperativeHandle(ref, () => ({
    focusSearch: () => searchInputRef.current?.focus()
  }));

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Apply theme & dark mode classes to html document element
  useEffect(() => {
    const root = document.documentElement;

    // Mode
    if (isDarkMode) {
      root.classList.add('dark');
      safeSetStorage('dcism_mode', 'dark');
    } else {
      root.classList.remove('dark');
      safeSetStorage('dcism_mode', 'light');
    }

    // Color Theme
    root.classList.remove('color-theme-usc', 'color-theme-dcism');
    root.classList.add(`color-theme-${colorTheme}`);
    safeSetStorage('dcism_color_theme', colorTheme);
  }, [colorTheme, isDarkMode]);

  // Click outside to close menus
  useEffect(() => {
    function handleClickOutside(e) {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target)) {
        setShowThemeMenu(false);
      }
      if (quickSettingsRef.current && !quickSettingsRef.current.contains(e.target)) {
        setShowQuickSettings(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const isMac = typeof window !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const shortcutText = isMac ? '⌘K' : 'Ctrl+K';

  return (
    <header className="shrink-0 z-40 w-full flex flex-col relative">
      <div className="h-16 w-full glass-panel border-b border-[hsl(var(--border))] px-4 md:px-6 flex items-center justify-between gap-4">
        {/* Brand & Logo */}
        <div className="flex items-center gap-3 min-w-[180px]">
          <button
            onClick={onToggleMobileMenu}
            className="p-1.5 text-muted-foreground hover:text-foreground md:hidden rounded-lg hover:bg-muted transition"
            title="Open Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-700 shadow-md shadow-emerald-500/20">
            <Cloud className="w-6 h-6 text-white stroke-[2.5]" />
            <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-amber-400 rounded-full border-2 border-background flex items-center justify-center">
              <span className="w-1 h-1 bg-black rounded-full animate-ping" />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-lg font-black tracking-tight text-foreground">DCISM</h1>
              <span className="px-1.5 py-0.5 text-[10px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30 rounded-md">
                DRIVE
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground font-medium tracking-wide">
              School Storage GUI
            </p>
          </div>
          
          <button
            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
            className="md:hidden ml-auto p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition"
            title="Toggle Search"
          >
            <Search className="w-5 h-5" />
          </button>
        </div>

        {/* Center: Global Drive Search Bar */}
        <div className="flex-1 max-w-2xl hidden md:block">
          <div className="relative flex items-center">
            <Search className="absolute left-3.5 w-4 h-4 text-muted-foreground" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search files, folders, and assignments in DCISM Drive..."
              className="w-full pl-10 pr-16 py-2 bg-card border border-border rounded-full text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 text-sm transition-all shadow-inner"
            />
            {!searchQuery && (
              <div className="absolute right-3.5 flex items-center pointer-events-none">
                <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground bg-muted border border-border rounded whitespace-nowrap shadow-sm">
                  {shortcutText}
                </kbd>
              </div>
            )}
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 text-xs text-muted-foreground hover:text-foreground"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 md:gap-3">
          {/* Mobile Overflow Quick-Actions Menu */}
          <div className="relative sm:hidden" ref={quickSettingsRef}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowQuickSettings((prev) => !prev);
              }}
              className="p-2 text-muted-foreground hover:text-foreground bg-card hover:bg-muted border border-border rounded-xl transition cursor-pointer"
              title="Mobile Quick Actions"
            >
              <SlidersHorizontal className="w-4 h-4 text-primary" />
            </button>

            {showQuickSettings && (
              <div className="absolute right-0 top-12 z-50 w-56 glass-modal border border-border rounded-2xl shadow-2xl p-2 animate-in fade-in zoom-in-95 space-y-2 bg-card">
                <div className="px-2 py-1 text-[10px] font-bold text-muted-foreground uppercase tracking-wider border-b border-border/50">
                  Quick Settings
                </div>

                {/* Theme Toggle */}
                <div className="flex items-center justify-between px-2 py-1">
                  <span className="text-xs font-semibold text-foreground">Theme Palette</span>
                  <div className="flex items-center gap-1 bg-muted p-1 rounded-lg">
                    <button
                      onClick={() => setColorTheme('usc')}
                      className={`px-2 py-0.5 text-[10px] font-bold rounded cursor-pointer ${colorTheme === 'usc' ? 'bg-emerald-500 text-white' : 'text-muted-foreground'}`}
                    >
                      USC
                    </button>
                    <button
                      onClick={() => setColorTheme('dcism')}
                      className={`px-2 py-0.5 text-[10px] font-bold rounded cursor-pointer ${colorTheme === 'dcism' ? 'bg-blue-500 text-white' : 'text-muted-foreground'}`}
                    >
                      DCISM
                    </button>
                  </div>
                </div>

                {/* Mode Toggle */}
                <button
                  onClick={() => setIsDarkMode(!isDarkMode)}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl text-foreground hover:bg-muted transition cursor-pointer"
                >
                  <span>Appearance</span>
                  <div className="flex items-center gap-1 text-muted-foreground">
                    {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-600" />}
                    <span>{isDarkMode ? 'Dark' : 'Light'}</span>
                  </div>
                </button>

                {/* View Mode */}
                <div className="flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl text-foreground hover:bg-muted transition">
                  <span>View Layout</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`p-1 rounded cursor-pointer ${viewMode === 'grid' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`p-1 rounded cursor-pointer ${viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Refresh */}
                <button
                  onClick={() => {
                    setShowQuickSettings(false);
                    onRefresh();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted rounded-xl transition cursor-pointer"
                >
                  <FolderSync className="w-3.5 h-3.5 text-primary" />
                  <span>Refresh Directory</span>
                </button>

                {/* Disconnect / Sign Out */}
                {connectionStatus?.isConnected && (
                  <button
                    onClick={() => {
                      setShowQuickSettings(false);
                      onDisconnect();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 rounded-xl transition cursor-pointer border-t border-border/50"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Desktop Controls (hidden on small mobile) */}
          <div className="hidden sm:flex items-center gap-2 md:gap-3">
            {/* Color Theme Selector */}
            <div className="relative" ref={themeMenuRef}>
              <button
                onClick={() => setShowThemeMenu(!showThemeMenu)}
                title="Choose Color Theme"
                className="p-2 text-muted-foreground hover:text-foreground bg-card hover:bg-muted border border-border rounded-xl transition cursor-pointer"
              >
                <Palette className="w-4 h-4 text-primary" />
              </button>

              {showThemeMenu && (
                <div className="absolute right-0 top-12 z-50 w-52 glass-modal border border-border rounded-2xl shadow-2xl p-2 animate-in fade-in zoom-in-95 space-y-1">
                  <div className="px-2 py-1 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                    Select Theme Palette
                  </div>
                  <button
                    onClick={() => {
                      setColorTheme('usc');
                      setShowThemeMenu(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition cursor-pointer ${
                      colorTheme === 'usc'
                        ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-emerald-500 border border-amber-400" />
                      <span>USC (Green & Gold)</span>
                    </div>
                    {colorTheme === 'usc' && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                  </button>

                  <button
                    onClick={() => {
                      setColorTheme('dcism');
                      setShowThemeMenu(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition cursor-pointer ${
                      colorTheme === 'dcism'
                        ? 'bg-blue-500/15 text-blue-500 border border-blue-500/30'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-blue-500 border border-sky-400" />
                      <span>DCISM (Blue & Sky)</span>
                    </div>
                    {colorTheme === 'dcism' && <Check className="w-3.5 h-3.5 text-blue-500" />}
                  </button>
                </div>
              )}
            </div>

            {/* Light / Dark Mode Toggle Button */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2 text-muted-foreground hover:text-foreground bg-card hover:bg-muted border border-border rounded-xl transition cursor-pointer"
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

            {/* Refresh Button */}
            <button
              onClick={onRefresh}
              title="Refresh Directory"
              className="p-2 text-muted-foreground hover:text-foreground bg-card hover:bg-muted border border-border rounded-xl transition cursor-pointer"
            >
              <FolderSync className="w-4 h-4" />
            </button>

            {/* Layout View Switcher */}
            <div className="flex items-center p-1 bg-card border border-border rounded-xl">
              <button
                onClick={() => setViewMode('grid')}
                title="Grid View"
                className={`p-1.5 rounded-lg transition ${
                  viewMode === 'grid'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                title="List View"
                className={`p-1.5 rounded-lg transition ${
                  viewMode === 'list'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Connection Status Pill */}
          {connectionStatus?.isConnected ? (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-card border border-border rounded-full text-xs font-medium text-foreground">
              <span className="flex items-center gap-1.5 text-primary font-semibold">
                <Server className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {connectionStatus.sessionConfig?.username ? `${connectionStatus.sessionConfig.username} @ ${connectionStatus.sessionConfig.host}` : (connectionStatus.sessionConfig?.host || 'SFTP Connected')}
                </span>
              </span>
              <button
                onClick={onDisconnect}
                title="Sign Out"
                className="hidden sm:block ml-1 p-1 hover:bg-muted text-muted-foreground hover:text-red-400 rounded-full transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenLogin}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 rounded-full text-xs font-semibold transition cursor-pointer"
            >
              <Server className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Connect SFTP</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="md:hidden w-full bg-card border-b border-[hsl(var(--border))] p-3 animate-slide-up relative">
          <div className="relative flex items-center">
            <Search className="absolute left-3.5 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search files..."
              className="w-full pl-10 pr-10 py-2 bg-background border border-border rounded-full text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 text-sm transition-all"
              autoFocus
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 text-xs text-muted-foreground hover:text-foreground"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
});

export default Header;
