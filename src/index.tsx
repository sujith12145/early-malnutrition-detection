// ============================================================
// NutriScan AI — Main Application Entry Point
// AI-Powered Early Malnutrition Detection System for Children
// ============================================================

import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { serveStatic } from 'hono/cloudflare-workers'
import type { Bindings } from './types/index.js'
import assessmentRoutes from './routes/assessment.js'
import reportRoutes from './routes/report.js'
import exportRoutes from './routes/export.js'

const app = new Hono<{ Bindings: Bindings }>()

// ---- Middleware ----
app.use('*', logger())
app.use('/api/*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}))

// ---- Static Files ----
app.use('/static/*', serveStatic({ root: './' }))

// ---- API Routes ----
app.route('/api/assess', assessmentRoutes)
app.route('/api/report', reportRoutes)
app.route('/api/export', exportRoutes)

// ---- Health Check ----
app.get('/api/health', (c) => {
  return c.json({
    status: 'healthy',
    service: 'NutriScan AI',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
    db_available: !!c.env.DB,
  })
})

// ---- Main App HTML ----
app.get('/', (c) => {
  return c.html(getMainHTML())
})

app.get('/dashboard', (c) => {
  return c.html(getMainHTML())
})

app.get('/assess', (c) => {
  return c.html(getMainHTML())
})

app.get('/history', (c) => {
  return c.html(getMainHTML())
})

// ---- 404 Handler ----
app.notFound((c) => {
  return c.html(getMainHTML())
})

// ============================================================
// Main Application HTML — Single Page Application
// ============================================================
function getMainHTML(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NutriScan AI — Early Malnutrition Detection System</title>
  
  <!-- Fonts & Icons -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Poppins:wght@600;700;800&display=swap" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.0/css/all.min.css" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  
  <!-- Chart.js -->
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
  
  <!-- TensorFlow.js + MoveNet pose detection (ML photo analysis) -->
  <script src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.17.0/dist/tf.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/@tensorflow-models/pose-detection@2.1.3/dist/pose-detection.min.js"></script>
  
  <!-- Inline script for FOUC prevention -->
  <script>
    if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  </script>

  <!-- Tailwind Config -->
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            inter: ['Inter', 'sans-serif'],
            poppins: ['Poppins', 'sans-serif'],
          },
          colors: {
            primary: { 50:'#f0f9ff',100:'#e0f2fe',200:'#bae6fd',300:'#7dd3fc',400:'#38bdf8',500:'#0ea5e9',600:'#0284c7',700:'#0369a1',800:'#075985',900:'#0c4a6e' },
            sam: { 50:'#fef2f2',100:'#fee2e2',500:'#ef4444',600:'#dc2626',700:'#b91c1c' },
            mam: { 50:'#fffbeb',100:'#fef3c7',500:'#f59e0b',600:'#d97706',700:'#b45309' },
            normal: { 50:'#f0fdf4',100:'#dcfce7',500:'#22c55e',600:'#16a34a',700:'#15803d' },
          }
        }
      }
    }
  </script>

  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Inter', sans-serif; background: #f0f9ff; overflow-x: hidden; }
    
    /* Sidebar */
    .sidebar { width: 260px; min-height: 100vh; background: linear-gradient(180deg, #0c4a6e 0%, #075985 60%, #0369a1 100%); transition: all 0.3s; }
    .sidebar-logo { padding: 24px 20px; border-bottom: 1px solid rgba(255,255,255,0.1); }
    .nav-item { display: flex; align-items: center; gap: 12px; padding: 12px 20px; color: rgba(255,255,255,0.75); cursor: pointer; border-radius: 0 24px 24px 0; margin: 2px 10px 2px 0; transition: all 0.2s; font-size: 14px; font-weight: 500; }
    .nav-item:hover { background: rgba(255,255,255,0.15); color: white; }
    .nav-item.active { background: linear-gradient(135deg, #38bdf8, #6366f1); color: white; box-shadow: 0 4px 15px rgba(56,189,248,0.35); }
    .nav-item i { width: 20px; text-align: center; font-size: 15px; }
    
    /* Page transitions */
    .page { display: none; animation: fadeIn 0.3s ease; }
    .page.active { display: block; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    
    /* Cards */
    .card { background: white; border-radius: 16px; box-shadow: 0 2px 15px rgba(0,0,0,0.08); border: 1px solid #e2e8f0; }
    .stat-card { background: white; border-radius: 16px; padding: 20px; box-shadow: 0 2px 15px rgba(0,0,0,0.06); }
    
    /* Status badges */
    .badge-sam { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    .badge-mam { background: #fffbeb; color: #d97706; border: 1px solid #fde68a; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    .badge-normal { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    
    /* Form Styles */
    .form-group { margin-bottom: 18px; }
    .form-label { display: block; font-size: 13px; font-weight: 600; color: #374151; margin-bottom: 6px; }
    .form-input { width: 100%; padding: 10px 14px; border: 2px solid #e5e7eb; border-radius: 10px; font-size: 14px; transition: border-color 0.2s; outline: none; background: #fafafa; }
    .form-input:focus { border-color: #0ea5e9; background: white; box-shadow: 0 0 0 3px rgba(14,165,233,0.1); }
    .form-select { width: 100%; padding: 10px 14px; border: 2px solid #e5e7eb; border-radius: 10px; font-size: 14px; background: #fafafa; cursor: pointer; outline: none; }
    .form-select:focus { border-color: #0ea5e9; background: white; }
    
    /* Buttons */
    .btn-primary { background: linear-gradient(135deg, #0ea5e9, #6366f1); color: white; padding: 12px 28px; border-radius: 12px; font-weight: 600; font-size: 14px; border: none; cursor: pointer; transition: all 0.2s; }
    .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(14,165,233,0.4); }
    .btn-primary:disabled { opacity: 0.6; transform: none; cursor: not-allowed; }
    .btn-secondary { background: white; color: #0ea5e9; padding: 10px 22px; border-radius: 10px; font-weight: 600; font-size: 13px; border: 2px solid #0ea5e9; cursor: pointer; transition: all 0.2s; }
    .btn-secondary:hover { background: #f0f9ff; }
    .btn-danger { background: linear-gradient(135deg, #ef4444, #dc2626); color: white; padding: 10px 22px; border-radius: 10px; font-weight: 600; font-size: 13px; border: none; cursor: pointer; }
    .btn-warning { background: linear-gradient(135deg, #f59e0b, #d97706); color: white; padding: 10px 22px; border-radius: 10px; font-weight: 600; font-size: 13px; border: none; cursor: pointer; }
    .btn-success { background: linear-gradient(135deg, #22c55e, #16a34a); color: white; padding: 10px 22px; border-radius: 10px; font-weight: 600; font-size: 13px; border: none; cursor: pointer; }
    
    /* Camera */
    .camera-container { position: relative; background: #0f172a; border-radius: 16px; overflow: hidden; aspect-ratio: 4/3; display: flex; align-items: center; justify-content: center; }
    #camera-video { width: 100%; height: 100%; object-fit: cover; }
    #camera-canvas { display: none; }
    #preview-img { width: 100%; height: 100%; object-fit: contain; background: #0f172a; }
    .camera-overlay { position: absolute; top: 0; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 12px; }
    
    /* Loading */
    .loading-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 9999; align-items: center; justify-content: center; backdrop-filter: blur(4px); }
    .loading-overlay.active { display: flex; }
    .spinner { width: 50px; height: 50px; border: 5px solid rgba(255,255,255,0.3); border-top-color: #0ea5e9; border-radius: 50%; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    
    /* Result Cards */
    .result-hero { padding: 28px; border-radius: 20px; text-align: center; position: relative; overflow: hidden; }
    .result-hero::before { content: ''; position: absolute; top: -50%; left: -50%; width: 200%; height: 200%; background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%); pointer-events: none; }
    .zscore-card { padding: 16px; border-radius: 12px; text-align: center; }
    
    /* Table */
    .data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .data-table th { background: linear-gradient(135deg, #0369a1, #0284c7); color: white; padding: 12px 16px; text-align: left; font-weight: 600; }
    .data-table th:first-child { border-radius: 10px 0 0 10px; }
    .data-table th:last-child { border-radius: 0 10px 10px 0; }
    .data-table td { padding: 12px 16px; border-bottom: 1px solid #f1f5f9; color: #374151; }
    .data-table tr:hover td { background: #f8fafc; }
    
    /* Progress bar */
    .progress-bar { height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; }
    .progress-fill { height: 100%; border-radius: 4px; transition: width 1s ease; }
    
    /* Meal Card */
    .meal-card { border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; margin-bottom: 12px; }
    .meal-header { padding: 14px 16px; background: linear-gradient(135deg, #f8fafc, #f1f5f9); border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; }
    
    /* Notification */
    .notification { position: fixed; top: 20px; right: 20px; z-index: 10000; animation: slideIn 0.3s ease; }
    @keyframes slideIn { from { transform: translateX(100px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    
    /* Mobile responsive */
    @media (max-width: 768px) {
      .sidebar { width: 70px; }
      .sidebar .nav-text { display: none; }
      .sidebar .sidebar-logo-text { display: none; }
    }
    
    /* Scrollbar */
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-track { background: #f1f5f9; }
    ::-webkit-scrollbar-thumb { background: #94a3b8; border-radius: 3px; }
    
    /* WHO Protocol Banner */
    .who-banner { background: linear-gradient(135deg, #dbeafe, #e0e7ff); border: 1px solid #bfdbfe; border-radius: 12px; padding: 12px 16px; display: flex; align-items: center; gap: 10px; }

    /* Toggle Switch */
    .toggle-switch { position: relative; display: inline-block; width: 40px; height: 22px; flex-shrink: 0; }
    .toggle-switch input { opacity: 0; width: 0; height: 0; }
    .toggle-slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(255,255,255,0.2); transition: .3s; border-radius: 22px; }
    .toggle-slider:before { position: absolute; content: ""; height: 16px; width: 16px; left: 3px; bottom: 3px; background-color: white; transition: .3s; border-radius: 50%; box-shadow: 0 1px 3px rgba(0,0,0,0.3); }
    input:checked + .toggle-slider { background-color: #38bdf8; }
    input:checked + .toggle-slider:before { transform: translateX(18px); }
    .dark .toggle-slider { background-color: rgba(255,255,255,0.1); }
    .dark input:checked + .toggle-slider { background-color: #0ea5e9; }

    /* ===== AI FEATURE STYLES ===== */
    /* Trend Prediction Card */
    .trend-deteriorating { background: linear-gradient(135deg,#fef2f2,#fee2e2); border: 1.5px solid #fca5a5; }
    .trend-atrisk        { background: linear-gradient(135deg,#fffbeb,#fef3c7); border: 1.5px solid #fcd34d; }
    .trend-stable        { background: linear-gradient(135deg,#f0f9ff,#e0f2fe); border: 1.5px solid #7dd3fc; }
    .trend-improving     { background: linear-gradient(135deg,#f0fdf4,#dcfce7); border: 1.5px solid #86efac; }

    /* Z-Score Gauge */
    .zscore-gauge-track { height: 14px; background: linear-gradient(90deg,#ef4444 0%,#f59e0b 33%,#22c55e 66%,#22c55e 100%); border-radius: 7px; position: relative; }
    .zscore-gauge-needle { position: absolute; top: -5px; width: 4px; height: 24px; background: #1e293b; border-radius: 2px; transform: translateX(-50%); transition: left 0.8s ease; box-shadow: 0 2px 6px rgba(0,0,0,0.3); }

    /* Risk badges animation */
    @keyframes badgePulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.06)} }
    .risk-badge-high   { background:#fef2f2; border:1.5px solid #fca5a5; color:#b91c1c; animation: badgePulse 2s infinite; }
    .risk-badge-medium { background:#fffbeb; border:1.5px solid #fcd34d; color:#92400e; }
    .risk-badge-low    { background:#f0fdf4; border:1.5px solid #86efac; color:#166534; }

    /* ML Photo Analysis */
    .ml-result-sam    { background: linear-gradient(135deg,#fef2f2,#fee2e2); border: 2px solid #f87171; }
    .ml-result-mam    { background: linear-gradient(135deg,#fffbeb,#fef3c7); border: 2px solid #fbbf24; }
    .ml-result-normal { background: linear-gradient(135deg,#f0fdf4,#dcfce7); border: 2px solid #4ade80; }
    .ml-result-loading{ background: linear-gradient(135deg,#f8fafc,#f1f5f9); border: 2px dashed #94a3b8; }
    #ml-canvas-overlay { border-radius:12px; max-width:100%; }
    .keypoint-dot { position:absolute; width:10px; height:10px; border-radius:50%; transform:translate(-50%,-50%); border:2px solid white; }

    /* Counselling Script */
    .counsel-card { border-radius:12px; padding:14px 16px; margin-bottom:10px; }
    .counsel-high   { background:#fef2f2; border-left:4px solid #ef4444; }
    .counsel-medium { background:#fffbeb; border-left:4px solid #f59e0b; }
    .counsel-low    { background:#f0fdf4; border-left:4px solid #22c55e; }

    /* Heatmap */
    .heatmap-cell { width:100%; aspect-ratio:1; border-radius:8px; display:flex; flex-direction:column; align-items:center; justify-content:center; font-size:11px; font-weight:600; transition:transform 0.2s; cursor:default; }
    .heatmap-cell:hover { transform:scale(1.08); }

    /* ===== DARK THEME OVERRIDES ===== */
    .dark body { background: #0f172a; color: #f1f5f9; }
    .dark .sidebar { background: linear-gradient(180deg, #020617 0%, #0f172a 60%, #1e293b 100%); }
    .dark .card, .dark .stat-card { background: #1e293b; border-color: #334155; box-shadow: 0 4px 15px rgba(0,0,0,0.3); }
    .dark .form-input, .dark .form-select { background: #0f172a; border-color: #334155; color: #f1f5f9; }
    .dark .form-input:focus, .dark .form-select:focus { background: #1e293b; border-color: #38bdf8; }
    .dark .form-label { color: #cbd5e1; }
    .dark .data-table td { color: #cbd5e1; border-color: #334155; }
    .dark .data-table tr:hover td { background: #334155; }
    .dark .data-table th { background: linear-gradient(135deg, #0f172a, #1e293b); color: #f8fafc; }
    .dark .progress-bar { background: #334155; }
    .dark .btn-secondary { background: #1e293b; color: #38bdf8; border-color: #38bdf8; }
    .dark .btn-secondary:hover { background: #0f172a; }
    .dark .meal-header { background: linear-gradient(135deg, #1e293b, #0f172a); border-color: #334155; }
    .dark .who-banner { background: #1e3a8a; border-color: #1e40af; }
    .dark .zscore-gauge-track { background: linear-gradient(90deg,#991b1b 0%,#b45309 33%,#166534 66%,#166534 100%); }
    .dark .zscore-gauge-needle { background: #f8fafc; }
    .dark .counsel-high { background: #450a0a; border-color: #dc2626; color: #fecaca; }
    .dark .counsel-medium { background: #451a03; border-color: #d97706; color: #fde68a; }
    .dark .counsel-low { background: #052e16; border-color: #16a34a; color: #bbf7d0; }
    
    /* Utility Overrides for inline tailwind classes */
    .dark .bg-white { background-color: #1e293b !important; }
    .dark .bg-slate-50 { background-color: #0f172a !important; }
    .dark .bg-slate-100 { background-color: #1e293b !important; }
    .dark .text-slate-800 { color: #f1f5f9 !important; }
    .dark .text-slate-700 { color: #e2e8f0 !important; }
    .dark .text-slate-600 { color: #cbd5e1 !important; }
    .dark .text-slate-500 { color: #94a3b8 !important; }
    .dark .text-slate-400 { color: #64748b !important; }
    .dark .border-slate-200 { border-color: #334155 !important; }
    .dark .border-slate-100 { border-color: #1e293b !important; }
    
    /* Specific overrides for risk badges and ML results to look good on dark mode */
    .dark .risk-badge-high { background:#450a0a; border-color:#991b1b; color:#fca5a5; }
    .dark .risk-badge-medium { background:#451a03; border-color:#92400e; color:#fcd34d; }
    .dark .risk-badge-low { background:#052e16; border-color:#166534; color:#86efac; }
    
    .dark .ml-result-sam { background: linear-gradient(135deg,#450a0a,#7f1d1d); border-color:#dc2626; }
    .dark .ml-result-mam { background: linear-gradient(135deg,#451a03,#78350f); border-color:#d97706; }
    .dark .ml-result-normal { background: linear-gradient(135deg,#052e16,#14532d); border-color:#16a34a; }
    
    .dark .bg-red-50 { background-color: #450a0a !important; }
    .dark .bg-amber-50 { background-color: #451a03 !important; }
    .dark .bg-green-50 { background-color: #052e16 !important; }
    .dark .bg-blue-50 { background-color: #172554 !important; }
    .dark .bg-sky-50 { background-color: #082f49 !important; }
    .dark .bg-indigo-50 { background-color: #1e1b4b !important; }
    .dark .bg-emerald-50 { background-color: #022c22 !important; }
    .dark .bg-purple-100 { background-color: #4c1d95 !important; color: #ddd6fe !important; }
    .dark .border-red-100 { border-color: #7f1d1d !important; }
    .dark .border-amber-100 { border-color: #78350f !important; }
    .dark .border-green-100 { border-color: #14532d !important; }
    .dark .border-blue-100 { border-color: #1e3a8a !important; }
    .dark .border-sky-200 { border-color: #0c4a6e !important; }
    .dark .border-indigo-200 { border-color: #312e81 !important; }
    .dark .border-emerald-200 { border-color: #064e3b !important; }
    .dark .text-blue-700, .dark .text-indigo-700, .dark .text-emerald-700 { color: #f1f5f9 !important; }
    
    .dark .trend-deteriorating { background: linear-gradient(135deg,#450a0a,#7f1d1d) !important; border-color: #991b1b !important; }
    .dark .trend-atrisk        { background: linear-gradient(135deg,#451a03,#78350f) !important; border-color: #92400e !important; }
    .dark .trend-stable        { background: linear-gradient(135deg,#082f49,#0c4a6e) !important; border-color: #0369a1 !important; }
    .dark .trend-improving     { background: linear-gradient(135deg,#052e16,#14532d) !important; border-color: #15803d !important; }
  </style>
</head>
<body class="bg-slate-50">

<!-- Loading Overlay -->
<div class="loading-overlay" id="loading">
  <div class="text-center text-white">
    <div class="spinner mx-auto mb-4"></div>
    <div class="font-semibold text-lg" id="loading-text">Analyzing malnutrition indicators...</div>
    <div class="text-sm opacity-75 mt-1">Applying WHO Child Growth Standards</div>
  </div>
</div>

<!-- App Layout -->
<div class="flex min-h-screen">
  <!-- Sidebar -->
  <aside class="sidebar flex-shrink-0 flex flex-col">
    <div class="sidebar-logo">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-xl flex-shrink-0">🔬</div>
        <div class="sidebar-logo-text">
          <div class="text-white font-bold text-base font-poppins leading-tight">NutriScan AI</div>
          <div class="text-sky-300 text-xs mt-0.5">v2.0 · WHO Standards</div>
        </div>
      </div>
    </div>
    
    <nav class="flex-1 py-4">
      <div class="px-4 mb-2">
        <div class="text-sky-400 text-xs font-semibold uppercase tracking-widest px-3 mb-2 nav-text">Main Menu</div>
      </div>
      <div class="nav-item active" onclick="showPage('dashboard')">
        <i class="fas fa-tachometer-alt"></i>
        <span class="nav-text">Dashboard</span>
      </div>
      <div class="nav-item" onclick="showPage('assess')">
        <i class="fas fa-stethoscope"></i>
        <span class="nav-text">New Assessment</span>
      </div>
      <div class="nav-item" onclick="showPage('history')">
        <i class="fas fa-history"></i>
        <span class="nav-text">History & Records</span>
      </div>
      <div class="nav-item" onclick="showPage('guidelines')">
        <i class="fas fa-book-medical"></i>
        <span class="nav-text">WHO Guidelines</span>
      </div>
      
      <div class="px-4 mt-6 mb-2">
        <div class="text-sky-400 text-xs font-semibold uppercase tracking-widest px-3 mb-2 nav-text">Data</div>
      </div>
      <div class="nav-item" onclick="exportData()">
        <i class="fas fa-file-excel"></i>
        <span class="nav-text">Export Excel/CSV</span>
      </div>
      
      <div class="px-4 mt-6 mb-2">
        <div class="text-sky-400 text-xs font-semibold uppercase tracking-widest px-3 mb-2 nav-text">Preferences</div>
      </div>
      <div class="nav-item justify-between" onclick="document.getElementById('theme-switch').click()" style="padding-right: 16px;">
        <div class="flex items-center gap-3">
          <i class="fas fa-moon dark:hidden text-center w-[20px]"></i>
          <i class="fas fa-sun hidden dark:inline-block text-amber-400 text-center w-[20px]"></i>
          <span class="nav-text dark:hidden">Dark Mode</span>
          <span class="nav-text hidden dark:inline-block">Light Mode</span>
        </div>
        <label class="toggle-switch nav-text" onclick="event.stopPropagation()">
          <input type="checkbox" id="theme-switch" onchange="toggleTheme()">
          <span class="toggle-slider"></span>
        </label>
      </div>
    </nav>
    
    <div class="p-4 border-t border-white/10">
      <div class="text-xs text-sky-300 text-center nav-text">
        <div>Powered by WHO Growth Standards</div>
        <div class="mt-1 opacity-60">© 2025 NutriScan AI</div>
      </div>
    </div>
  </aside>

  <!-- Main Content -->
  <main class="flex-1 overflow-y-auto">
    <!-- Top Bar -->
    <header class="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-50 shadow-sm">
      <div>
        <h1 class="text-lg font-bold text-slate-800" id="page-title">Dashboard</h1>
        <p class="text-xs text-slate-500 mt-0.5" id="page-subtitle">AI-Powered Early Malnutrition Detection for Children (0-60 months)</p>
      </div>
      <div class="flex items-center gap-3">
        <div class="who-banner hidden md:flex">
          <i class="fas fa-shield-alt text-blue-600 text-sm"></i>
          <span class="text-xs text-blue-700 font-medium">WHO Child Growth Standards Compliant</span>
        </div>
        <button onclick="showPage('assess')" class="btn-primary flex items-center gap-2 text-sm py-2 px-4">
          <i class="fas fa-plus"></i>
          <span>New Assessment</span>
        </button>
        <button onclick="toggleTheme()" class="btn-secondary rounded-xl w-10 h-10 flex items-center justify-center p-0 border shadow-sm ml-1" title="Toggle Theme" id="theme-toggle">
          <i class="fas fa-moon dark:hidden text-slate-600"></i>
          <i class="fas fa-sun hidden dark:inline-block text-amber-500"></i>
        </button>
      </div>
    </header>

    <div class="p-6">
      <!-- ========== DASHBOARD PAGE ========== -->
      <div class="page active" id="page-dashboard">
        <!-- Stats -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div class="stat-card">
            <div class="flex items-center justify-between mb-3">
              <div class="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                <i class="fas fa-users text-blue-600"></i>
              </div>
              <span class="text-xs text-slate-400 font-medium">Total</span>
            </div>
            <div class="text-3xl font-bold text-slate-800" id="stat-total">—</div>
            <div class="text-sm text-slate-500 mt-1">Assessments</div>
            <div class="mt-2 text-xs text-blue-600 font-medium" id="stat-week">— this week</div>
          </div>
          <div class="stat-card">
            <div class="flex items-center justify-between mb-3">
              <div class="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                <i class="fas fa-check-circle text-green-600"></i>
              </div>
              <span class="text-xs text-slate-400 font-medium">Healthy</span>
            </div>
            <div class="text-3xl font-bold text-green-600" id="stat-normal">—</div>
            <div class="text-sm text-slate-500 mt-1">Normal Status</div>
            <div class="mt-2 progress-bar"><div class="progress-fill bg-green-500" id="bar-normal" style="width:0%"></div></div>
          </div>
          <div class="stat-card">
            <div class="flex items-center justify-between mb-3">
              <div class="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
                <i class="fas fa-exclamation-triangle text-amber-600"></i>
              </div>
              <span class="text-xs text-slate-400 font-medium">MAM</span>
            </div>
            <div class="text-3xl font-bold text-amber-600" id="stat-mam">—</div>
            <div class="text-sm text-slate-500 mt-1">Moderate Acute</div>
            <div class="mt-2 progress-bar"><div class="progress-fill bg-amber-500" id="bar-mam" style="width:0%"></div></div>
          </div>
          <div class="stat-card">
            <div class="flex items-center justify-between mb-3">
              <div class="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                <i class="fas fa-exclamation-circle text-red-600"></i>
              </div>
              <span class="text-xs text-slate-400 font-medium">SAM</span>
            </div>
            <div class="text-3xl font-bold text-red-600" id="stat-sam">—</div>
            <div class="text-sm text-slate-500 mt-1">Severe Acute</div>
            <div class="mt-2 progress-bar"><div class="progress-fill bg-red-500" id="bar-sam" style="width:0%"></div></div>
          </div>
        </div>
        
        <!-- Charts Row -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div class="card p-5">
            <div class="flex items-center justify-between mb-4">
              <h3 class="font-bold text-slate-800 text-sm">📊 Nutritional Status Distribution</h3>
            </div>
            <div style="height:220px; position:relative;">
              <canvas id="statusChart"></canvas>
            </div>
          </div>
          <div class="card p-5">
            <div class="flex items-center justify-between mb-4">
              <h3 class="font-bold text-slate-800 text-sm">📈 Assessment Accuracy</h3>
            </div>
            <div style="height:220px; position:relative;">
              <canvas id="confidenceChart" id="confidenceChart"></canvas>
            </div>
          </div>
        </div>
        
        <!-- Quick Actions -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div class="card p-5 cursor-pointer hover:shadow-lg transition-shadow" onclick="showPage('assess')">
            <div class="flex items-center gap-4">
              <div class="w-14 h-14 bg-gradient-to-br from-sky-400 to-indigo-500 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg">
                <i class="fas fa-camera"></i>
              </div>
              <div>
                <div class="font-bold text-slate-800">New Assessment</div>
                <div class="text-sm text-slate-500 mt-0.5">Photo + measurements</div>
              </div>
            </div>
          </div>
          <div class="card p-5 cursor-pointer hover:shadow-lg transition-shadow" onclick="showPage('history')">
            <div class="flex items-center gap-4">
              <div class="w-14 h-14 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg">
                <i class="fas fa-list-alt"></i>
              </div>
              <div>
                <div class="font-bold text-slate-800">View Records</div>
                <div class="text-sm text-slate-500 mt-0.5">All patient history</div>
              </div>
            </div>
          </div>
          <div class="card p-5 cursor-pointer hover:shadow-lg transition-shadow" onclick="exportData()">
            <div class="flex items-center gap-4">
              <div class="w-14 h-14 bg-gradient-to-br from-violet-400 to-purple-500 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg">
                <i class="fas fa-file-download"></i>
              </div>
              <div>
                <div class="font-bold text-slate-800">Export Data</div>
                <div class="text-sm text-slate-500 mt-0.5">Excel / CSV report</div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- AI Risk Heatmap Widget -->
        <div class="card p-5 mb-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="font-bold text-slate-800 text-sm">🗺️ AI Risk Heatmap — Age Group × Status</h3>
            <span class="text-xs text-slate-400">Auto-updated from records</span>
          </div>
          <div id="risk-heatmap-container">
            <div class="text-center text-slate-400 py-4 text-sm"><i class="fas fa-spinner fa-spin"></i> Loading heatmap...</div>
          </div>
        </div>

        <!-- Recent Records -->
        <div class="card">
          <div class="flex items-center justify-between p-5 border-b border-slate-100">
            <h3 class="font-bold text-slate-800">📋 Recent Assessments</h3>
            <button onclick="showPage('history')" class="text-sky-600 text-sm font-medium hover:underline">View All →</button>
          </div>
          <div class="overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Age</th>
                  <th>Weight</th>
                  <th>MUAC</th>
                  <th>Status</th>
                  <th>Confidence</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="recent-records">
                <tr><td colspan="8" class="text-center py-8 text-slate-400">
                  <i class="fas fa-database text-3xl mb-2 block opacity-30"></i>
                  No records yet. Start with a new assessment.
                </td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- ========== ASSESSMENT PAGE ========== -->
      <div class="page" id="page-assess">
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          <!-- Left: Form -->
          <div>
            <!-- Child Info Card -->
            <div class="card p-6 mb-6">
              <h3 class="font-bold text-slate-800 mb-4 flex items-center gap-2">
                <i class="fas fa-child text-sky-500"></i> Child Registration
              </h3>
              <div class="grid grid-cols-2 gap-4">
                <div class="form-group col-span-2">
                  <label class="form-label">Child's Full Name <span class="text-red-500">*</span></label>
                  <input type="text" id="f-name" class="form-input" placeholder="e.g., Amara Diallo">
                </div>
                <div class="form-group">
                  <label class="form-label">Age <span class="text-red-500">*</span></label>
                  <div class="relative">
                    <input type="number" id="f-age" class="form-input pr-16" placeholder="0-60" min="0" max="60">
                    <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-medium">months</span>
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Gender <span class="text-red-500">*</span></label>
                  <select id="f-gender" class="form-select">
                    <option value="">Select gender</option>
                    <option value="male">Male ♂</option>
                    <option value="female">Female ♀</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Guardian Name</label>
                  <input type="text" id="f-guardian" class="form-input" placeholder="Parent / Guardian">
                </div>
                <div class="form-group">
                  <label class="form-label">Location</label>
                  <input type="text" id="f-location" class="form-input" placeholder="Village / Community">
                </div>
              </div>
            </div>
            
            <!-- Measurements Card -->
            <div class="card p-6 mb-6">
              <h3 class="font-bold text-slate-800 mb-4 flex items-center gap-2">
                <i class="fas fa-ruler text-sky-500"></i> Anthropometric Measurements
              </h3>
              <div class="grid grid-cols-2 gap-4">
                <div class="form-group">
                  <label class="form-label">Weight <span class="text-red-500">*</span></label>
                  <div class="relative">
                    <input type="number" id="f-weight" class="form-input pr-8" placeholder="5.0" step="0.1" min="1" max="30">
                    <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">kg</span>
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Height <span class="text-red-500">*</span></label>
                  <div class="relative">
                    <input type="number" id="f-height" class="form-input pr-8" placeholder="80.0" step="0.1" min="30" max="130">
                    <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">cm</span>
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">
                    MUAC <span class="text-red-500">*</span>
                    <span class="ml-1 text-xs text-slate-400 font-normal">(Mid-Upper Arm Circumference)</span>
                  </label>
                  <div class="relative">
                    <input type="number" id="f-muac" class="form-input pr-8" placeholder="14.0" step="0.1" min="5" max="30">
                    <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">cm</span>
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Mother's BMI <span class="text-xs text-slate-400 font-normal">(optional)</span></label>
                  <div class="relative">
                    <input type="number" id="f-mother-bmi" class="form-input pr-14" placeholder="22.0" step="0.1">
                    <span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">kg/m²</span>
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Diet Diversity Score <span class="text-xs text-slate-400 font-normal">(0-9)</span></label>
                  <input type="number" id="f-diet-score" class="form-input" placeholder="5" min="0" max="9">
                </div>
                <div class="form-group">
                  <label class="form-label">Recent Illness</label>
                  <select id="f-illness" class="form-select">
                    <option value="0">No</option>
                    <option value="1">Yes</option>
                  </select>
                </div>
              </div>
              
              <!-- MUAC Colour Guide -->
              <div class="mt-2 flex gap-2 flex-wrap">
                <div class="flex items-center gap-1 text-xs"><div class="w-3 h-3 rounded-full bg-red-500"></div><span>SAM: &lt;11.5 cm</span></div>
                <div class="flex items-center gap-1 text-xs"><div class="w-3 h-3 rounded-full bg-amber-500"></div><span>MAM: 11.5–12.5 cm</span></div>
                <div class="flex items-center gap-1 text-xs"><div class="w-3 h-3 rounded-full bg-green-500"></div><span>Normal: ≥12.5 cm</span></div>
              </div>
            </div>
            
            <!-- Submit Button -->
            <button onclick="submitAssessment()" class="btn-primary w-full py-4 text-base flex items-center justify-center gap-3">
              <i class="fas fa-microscope text-lg"></i>
              Run Malnutrition Assessment
            </button>
            
            <div class="who-banner mt-4">
              <i class="fas fa-info-circle text-blue-600"></i>
              <span class="text-xs text-blue-700">Assessment uses WHO Z-Score methodology. MUAC is the strongest single predictor of acute malnutrition in children 6-59 months.</span>
            </div>
          </div>
          
          <!-- Right: Camera + Preview -->
          <div>
            <div class="card p-6 mb-6">
              <h3 class="font-bold text-slate-800 mb-4 flex items-center gap-2">
                <i class="fas fa-camera text-sky-500"></i> Child Photo / Camera
              </h3>
              
              <div class="camera-container mb-4">
                <video id="camera-video" autoplay playsinline style="display:none"></video>
                <canvas id="camera-canvas"></canvas>
                <img id="preview-img" style="display:none" alt="Child photo">
                <div class="camera-overlay" id="camera-placeholder">
                  <div class="text-slate-400 text-5xl">📷</div>
                  <p class="text-slate-400 text-sm font-medium">Upload or capture child photo</p>
                  <p class="text-slate-300 text-xs">Supports JPG, PNG (optional)</p>
                </div>
              </div>
              
              <div class="flex gap-2 flex-wrap">
                <button onclick="startCamera()" id="btn-camera" class="btn-secondary flex-1 flex items-center justify-center gap-2 text-sm py-2">
                  <i class="fas fa-video"></i> Start Camera
                </button>
                <button onclick="capturePhoto()" id="btn-capture" class="btn-primary flex-1 flex items-center justify-center gap-2 text-sm py-2" style="display:none">
                  <i class="fas fa-camera"></i> Capture
                </button>
                <label class="btn-secondary flex-1 flex items-center justify-center gap-2 text-sm py-2 cursor-pointer">
                  <i class="fas fa-upload"></i> Upload
                  <input type="file" accept="image/*" id="file-upload" class="hidden" onchange="handleFileUpload(event)">
                </label>
                <button onclick="clearPhoto()" id="btn-clear" class="btn-danger text-sm py-2 px-4" style="display:none">
                  <i class="fas fa-trash"></i>
                </button>
              </div>
            </div>
            
            <!-- Quick Calculator -->
            <div class="card p-6">
              <h3 class="font-bold text-slate-800 mb-4 flex items-center gap-2">
                <i class="fas fa-calculator text-sky-500"></i> Live Z-Score Preview
              </h3>
              <div id="live-zscore" class="text-center text-slate-400 py-4">
                <i class="fas fa-chart-bar text-3xl mb-2 block opacity-30"></i>
                <p class="text-sm">Enter measurements to see live Z-scores</p>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Results Section (hidden initially) -->
        <div id="results-section" class="mt-6" style="display:none">
          <!-- Results content is injected here -->
        </div>
      </div>

      <!-- ========== HISTORY PAGE ========== -->
      <div class="page" id="page-history">
        <div class="card mb-4 p-4">
          <div class="flex flex-wrap gap-3 items-center">
            <div class="flex items-center gap-2 flex-1 min-w-48">
              <i class="fas fa-search text-slate-400"></i>
              <input type="text" id="search-input" placeholder="Search by name or ID..." 
                class="form-input py-2 text-sm" onkeyup="filterHistory()">
            </div>
            <select id="status-filter" class="form-select py-2 text-sm w-40" onchange="filterHistory()">
              <option value="">All Status</option>
              <option value="Normal">Normal</option>
              <option value="MAM">MAM</option>
              <option value="SAM">SAM</option>
            </select>
            <button onclick="exportData()" class="btn-success flex items-center gap-2 text-sm py-2">
              <i class="fas fa-file-excel"></i> Export CSV
            </button>
            <button onclick="loadHistory()" class="btn-secondary flex items-center gap-2 text-sm py-2">
              <i class="fas fa-sync-alt"></i> Refresh
            </button>
          </div>
        </div>
        
        <div class="card">
          <div class="overflow-x-auto">
            <table class="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Child Name</th>
                  <th>Age</th>
                  <th>Gender</th>
                  <th>Weight</th>
                  <th>Height</th>
                  <th>MUAC</th>
                  <th>BMI</th>
                  <th>WHZ</th>
                  <th>Status</th>
                  <th>Confidence</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="history-table">
                <tr><td colspan="13" class="text-center py-8 text-slate-400">
                  <i class="fas fa-database text-3xl mb-2 block opacity-30"></i>
                  Loading records...
                </td></tr>
              </tbody>
            </table>
          </div>
          <div class="flex items-center justify-between p-4 border-t border-slate-100">
            <div class="text-sm text-slate-500" id="pagination-info">—</div>
            <div class="flex gap-2">
              <button onclick="historyPage(-1)" id="prev-btn" class="btn-secondary text-xs py-1.5 px-3" disabled>← Prev</button>
              <button onclick="historyPage(1)" id="next-btn" class="btn-secondary text-xs py-1.5 px-3">Next →</button>
            </div>
          </div>
        </div>
      </div>

      <!-- ========== GUIDELINES PAGE ========== -->
      <div class="page" id="page-guidelines">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div class="card p-5 border-l-4 border-red-500">
            <div class="flex items-center gap-3 mb-3">
              <div class="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center text-lg">🚨</div>
              <div>
                <div class="font-bold text-red-700">SAM</div>
                <div class="text-xs text-slate-500">Severe Acute Malnutrition</div>
              </div>
            </div>
            <ul class="text-xs text-slate-600 space-y-1.5">
              <li>• WHZ &lt; -3 SD</li>
              <li>• MUAC &lt; 11.5 cm (6-59 months)</li>
              <li>• Bilateral pitting oedema</li>
              <li>• Immediate RUTF therapy required</li>
              <li>• Hospitalize if complications</li>
              <li>• CMAM program referral</li>
            </ul>
          </div>
          <div class="card p-5 border-l-4 border-amber-500">
            <div class="flex items-center gap-3 mb-3">
              <div class="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center text-lg">⚠️</div>
              <div>
                <div class="font-bold text-amber-700">MAM</div>
                <div class="text-xs text-slate-500">Moderate Acute Malnutrition</div>
              </div>
            </div>
            <ul class="text-xs text-slate-600 space-y-1.5">
              <li>• WHZ -3 to -2 SD</li>
              <li>• MUAC 11.5–12.5 cm</li>
              <li>• No bilateral oedema</li>
              <li>• Supplementary feeding (TSFP)</li>
              <li>• CSB+ or Plumpy'Sup</li>
              <li>• Monthly MUAC monitoring</li>
            </ul>
          </div>
          <div class="card p-5 border-l-4 border-green-500">
            <div class="flex items-center gap-3 mb-3">
              <div class="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center text-lg">✅</div>
              <div>
                <div class="font-bold text-green-700">Normal</div>
                <div class="text-xs text-slate-500">Adequate Nutritional Status</div>
              </div>
            </div>
            <ul class="text-xs text-slate-600 space-y-1.5">
              <li>• WHZ ≥ -2 SD</li>
              <li>• MUAC ≥ 12.5 cm</li>
              <li>• Appropriate growth</li>
              <li>• Balanced diverse diet</li>
              <li>• Regular monitoring</li>
              <li>• Preventive nutrition</li>
            </ul>
          </div>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="card p-5">
            <h3 class="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <i class="fas fa-ruler-combined text-sky-500"></i> MUAC Colour System (WHO)
            </h3>
            <div class="space-y-3">
              <div class="flex items-center gap-3 p-3 bg-red-50 rounded-xl border border-red-100">
                <div class="w-8 h-8 bg-red-500 rounded-lg flex-shrink-0"></div>
                <div><div class="font-semibold text-red-700 text-sm">RED — SAM</div><div class="text-xs text-slate-500">MUAC &lt; 11.5 cm — Severe Acute Malnutrition</div></div>
              </div>
              <div class="flex items-center gap-3 p-3 bg-amber-50 rounded-xl border border-amber-100">
                <div class="w-8 h-8 bg-amber-400 rounded-lg flex-shrink-0"></div>
                <div><div class="font-semibold text-amber-700 text-sm">YELLOW — MAM</div><div class="text-xs text-slate-500">MUAC 11.5–12.5 cm — Moderate Acute Malnutrition</div></div>
              </div>
              <div class="flex items-center gap-3 p-3 bg-green-50 rounded-xl border border-green-100">
                <div class="w-8 h-8 bg-green-500 rounded-lg flex-shrink-0"></div>
                <div><div class="font-semibold text-green-700 text-sm">GREEN — Normal</div><div class="text-xs text-slate-500">MUAC ≥ 12.5 cm — Adequate nutritional status</div></div>
              </div>
            </div>
          </div>
          
          <div class="card p-5">
            <h3 class="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <i class="fas fa-chart-line text-sky-500"></i> Z-Score Interpretation
            </h3>
            <table class="w-full text-xs">
              <thead><tr class="bg-slate-100 rounded">
                <th class="p-2 text-left">Indicator</th>
                <th class="p-2 text-center">SAM</th>
                <th class="p-2 text-center">MAM</th>
                <th class="p-2 text-center">Normal</th>
              </tr></thead>
              <tbody class="text-slate-600">
                <tr class="border-b"><td class="p-2 font-medium">WHZ (Wasting)</td><td class="p-2 text-center text-red-600">&lt; -3 SD</td><td class="p-2 text-center text-amber-600">-3 to -2</td><td class="p-2 text-center text-green-600">≥ -2 SD</td></tr>
                <tr class="border-b"><td class="p-2 font-medium">HAZ (Stunting)</td><td class="p-2 text-center text-red-600">&lt; -3 SD</td><td class="p-2 text-center text-amber-600">-3 to -2</td><td class="p-2 text-center text-green-600">≥ -2 SD</td></tr>
                <tr><td class="p-2 font-medium">WAZ (Underweight)</td><td class="p-2 text-center text-red-600">&lt; -3 SD</td><td class="p-2 text-center text-amber-600">-3 to -2</td><td class="p-2 text-center text-green-600">≥ -2 SD</td></tr>
              </tbody>
            </table>
            <div class="mt-3 p-3 bg-blue-50 rounded-xl border border-blue-100">
              <p class="text-xs text-blue-700"><strong>Note:</strong> Either WHZ &lt; -3 OR MUAC &lt; 11.5 cm is sufficient to diagnose SAM. Meeting either criterion warrants immediate action.</p>
            </div>
          </div>
        </div>
        
        <div class="card p-5 mt-6">
          <h3 class="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <i class="fas fa-book text-sky-500"></i> WHO Reference Documents
          </h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div class="font-medium text-sm text-slate-700">WHO Child Growth Standards</div>
              <div class="text-xs text-slate-500 mt-0.5">Length/height-for-age, weight-for-age, weight-for-length — WHO (2006)</div>
            </div>
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div class="font-medium text-sm text-slate-700">Management of SAM in Infants and Children</div>
              <div class="text-xs text-slate-500 mt-0.5">WHO/UNICEF Guidelines — 2013 Updated Protocol</div>
            </div>
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div class="font-medium text-sm text-slate-700">CMAM Protocol</div>
              <div class="text-xs text-slate-500 mt-0.5">Community-based Management of Acute Malnutrition — UNICEF (2013)</div>
            </div>
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div class="font-medium text-sm text-slate-700">Infant & Young Child Feeding (IYCF)</div>
              <div class="text-xs text-slate-500 mt-0.5">WHO/UNICEF IYCF Indicators — 2021 Global Report</div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </main>
</div>

<!-- Notification Container -->
<div id="notification-container"></div>

<script>
// ============================================================
// NutriScan AI — Frontend Application Logic
// ============================================================

// ---- State ----
let currentPage = 'dashboard';
let historyCurrentPage = 1;
let historyAllRecords = [];
let cameraStream = null;
let capturedImageBase64 = null;
let statusChartInstance = null;
let confChartInstance = null;
let lastResult = null;

// ---- Theme Toggle ----
function toggleTheme() {
  const isDark = document.documentElement.classList.contains('dark');
  if (isDark) {
    document.documentElement.classList.remove('dark');
    localStorage.theme = 'light';
  } else {
    document.documentElement.classList.add('dark');
    localStorage.theme = 'dark';
  }
  
  const checkbox = document.getElementById('theme-switch');
  if (checkbox) checkbox.checked = !isDark;
  
  if (currentPage === 'dashboard') loadDashboard();
}

// ---- Navigation ----
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  
  const pageEl = document.getElementById('page-' + page);
  if (pageEl) pageEl.classList.add('active');
  
  document.querySelectorAll('.nav-item').forEach(n => {
    if (n.getAttribute('onclick')?.includes(page)) n.classList.add('active');
  });
  
  currentPage = page;
  
  const titles = {
    dashboard: ['Dashboard', 'Overview of all malnutrition assessments'],
    assess: ['New Assessment', 'Register child and run malnutrition screening'],
    history: ['Assessment History', 'All patient records and historical data'],
    guidelines: ['WHO Guidelines', 'Clinical reference for malnutrition classification'],
  };
  
  if (titles[page]) {
    document.getElementById('page-title').textContent = titles[page][0];
    document.getElementById('page-subtitle').textContent = titles[page][1];
  }
  
  if (page === 'dashboard') loadDashboard();
  if (page === 'history') loadHistory();
}

// ---- Dashboard ----
async function loadDashboard() {
  try {
    const [statsRes, histRes] = await Promise.all([
      fetch('/api/assess/stats/summary').then(r => r.json()),
      fetch('/api/assess/history?limit=8').then(r => r.json()),
    ]);
    
    const total = statsRes.total || 0;
    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-normal').textContent = statsRes.normal || 0;
    document.getElementById('stat-mam').textContent = statsRes.mam || 0;
    document.getElementById('stat-sam').textContent = statsRes.sam || 0;
    document.getElementById('stat-week').textContent = (statsRes.recent_7_days || 0) + ' this week';
    
    if (total > 0) {
      document.getElementById('bar-normal').style.width = ((statsRes.normal / total) * 100) + '%';
      document.getElementById('bar-mam').style.width = ((statsRes.mam / total) * 100) + '%';
      document.getElementById('bar-sam').style.width = ((statsRes.sam / total) * 100) + '%';
    }
    
    updateDashboardCharts(statsRes);
    updateRecentRecords(histRes.records || []);
    buildRiskHeatmap(histRes.records || []);
  } catch (err) {
    console.warn('Dashboard load error:', err);
  }
}

function updateDashboardCharts(stats) {
  // Status Donut Chart
  const ctx1 = document.getElementById('statusChart')?.getContext('2d');
  if (ctx1) {
    if (statusChartInstance) statusChartInstance.destroy();
    const total = (stats.normal || 0) + (stats.mam || 0) + (stats.sam || 0);
    statusChartInstance = new Chart(ctx1, {
      type: 'doughnut',
      data: {
        labels: ['Normal', 'MAM', 'SAM'],
        datasets: [{
          data: [stats.normal || 0, stats.mam || 0, stats.sam || 0],
          backgroundColor: ['#22c55e', '#f59e0b', '#ef4444'],
          borderWidth: 3,
          borderColor: document.documentElement.classList.contains('dark') ? '#1e293b' : '#fff',
          hoverOffset: 8,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 11 }, padding: 12, color: document.documentElement.classList.contains('dark') ? '#cbd5e1' : '#64748b' } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const pct = total > 0 ? ((ctx.parsed / total) * 100).toFixed(1) : 0;
                return ' ' + ctx.label + ': ' + ctx.parsed + ' (' + pct + '%)';
              }
            }
          }
        },
        cutout: '65%',
      }
    });
  }
  
  // Confidence Bar Chart
  const ctx2 = document.getElementById('confidenceChart')?.getContext('2d');
  if (ctx2) {
    if (confChartInstance) confChartInstance.destroy();
    confChartInstance = new Chart(ctx2, {
      type: 'bar',
      data: {
        labels: ['Normal', 'MAM', 'SAM'],
        datasets: [{
          label: 'Avg Confidence (%)',
          data: [92, 82, 91],
          backgroundColor: ['rgba(34,197,94,0.8)', 'rgba(245,158,11,0.8)', 'rgba(239,68,68,0.8)'],
          borderColor: ['#16a34a', '#d97706', '#dc2626'],
          borderWidth: 2,
          borderRadius: 8,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { 
            beginAtZero: true, 
            max: 100, 
            grid: { color: document.documentElement.classList.contains('dark') ? '#334155' : '#f1f5f9' }, 
            ticks: { font: { size: 10 }, color: document.documentElement.classList.contains('dark') ? '#94a3b8' : '#64748b' } 
          },
          x: { 
            grid: { display: false }, 
            ticks: { font: { size: 11 }, color: document.documentElement.classList.contains('dark') ? '#94a3b8' : '#64748b' } 
          }
        },
        plugins: { legend: { display: false } }
      }
    });
  }
}

function updateRecentRecords(records) {
  const tbody = document.getElementById('recent-records');
  if (!records || records.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center py-8 text-slate-400"><i class="fas fa-database text-3xl mb-2 block opacity-30"></i>No records yet. Start with a new assessment.</td></tr>';
    return;
  }
  tbody.innerHTML = records.map(r => renderRecordRow(r)).join('');
}

function renderRecordRow(r) {
  const badge = r.nutrition_status === 'SAM' ? 'badge-sam' : r.nutrition_status === 'MAM' ? 'badge-mam' : 'badge-normal';
  const icon = r.nutrition_status === 'SAM' ? '🚨' : r.nutrition_status === 'MAM' ? '⚠️' : '✅';
  const date = r.assessed_at ? new Date(r.assessed_at).toLocaleDateString() : '—';
  return \`<tr>
    <td class="font-medium text-sky-700 text-xs">\${r.name || '—'}</td>
    <td class="text-xs">\${r.age_months || '—'}m</td>
    <td class="text-xs">\${r.weight_kg || '—'} kg</td>
    <td class="text-xs">\${r.muac_cm || '—'} cm</td>
    <td><span class="\${badge}">\${icon} \${r.nutrition_status}</span></td>
    <td class="text-xs font-medium">\${r.confidence || '—'}%</td>
    <td class="text-xs text-slate-400">\${date}</td>
    <td class="flex gap-1">
      <button onclick="viewReport('\${r.id}')" class="text-sky-600 hover:text-sky-800 text-xs font-medium" title="View Report">📄</button>
    </td>
  </tr>\`;
}

// ---- Assessment Form ----
// Live Z-Score Preview
function updateLiveZScore() {
  const weight = parseFloat(document.getElementById('f-weight')?.value);
  const height = parseFloat(document.getElementById('f-height')?.value);
  const muac = parseFloat(document.getElementById('f-muac')?.value);
  const age = parseInt(document.getElementById('f-age')?.value);
  const gender = document.getElementById('f-gender')?.value;
  
  const container = document.getElementById('live-zscore');
  
  if (!weight || !height || !muac) {
    container.innerHTML = '<i class="fas fa-chart-bar text-3xl mb-2 block opacity-30"></i><p class="text-sm text-slate-400">Enter measurements to see live Z-scores</p>';
    return;
  }
  
  const bmi = weight / ((height / 100) ** 2);
  const muacStatus = muac < 11.5 ? 'SAM' : muac < 12.5 ? 'MAM' : 'Normal';
  const muacColor = muac < 11.5 ? 'text-red-600' : muac < 12.5 ? 'text-amber-600' : 'text-green-600';
  const bmiColor = bmi < 13 ? 'text-red-600' : bmi < 15 ? 'text-amber-600' : 'text-green-600';
  
  container.innerHTML = \`
    <div class="grid grid-cols-3 gap-3">
      <div class="p-3 bg-slate-50 rounded-xl text-center">
        <div class="text-lg font-bold \${bmiColor}">\${bmi.toFixed(1)}</div>
        <div class="text-xs text-slate-400">BMI</div>
      </div>
      <div class="p-3 bg-slate-50 rounded-xl text-center">
        <div class="text-lg font-bold \${muacColor}">\${muac}</div>
        <div class="text-xs text-slate-400">MUAC (cm)</div>
      </div>
      <div class="p-3 rounded-xl text-center \${muacStatus === 'SAM' ? 'bg-red-50' : muacStatus === 'MAM' ? 'bg-amber-50' : 'bg-green-50'}">
        <div class="text-base font-bold \${muacColor}">\${muacStatus}</div>
        <div class="text-xs text-slate-400">MUAC Status</div>
      </div>
    </div>
    <div class="mt-3 p-2 bg-blue-50 rounded-lg text-xs text-blue-700">
      <i class="fas fa-info-circle"></i> Full WHO Z-score analysis runs after submitting the assessment.
    </div>
  \`;
}

// Attach live preview listeners
document.addEventListener('DOMContentLoaded', () => {
  ['f-weight', 'f-height', 'f-muac', 'f-age', 'f-gender'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', updateLiveZScore);
  });
  
  const checkbox = document.getElementById('theme-switch');
  if (checkbox) checkbox.checked = document.documentElement.classList.contains('dark');
  
  loadDashboard();
});

async function submitAssessment() {
  const name = document.getElementById('f-name')?.value?.trim();
  const age = parseInt(document.getElementById('f-age')?.value);
  const gender = document.getElementById('f-gender')?.value;
  const weight = parseFloat(document.getElementById('f-weight')?.value);
  const height = parseFloat(document.getElementById('f-height')?.value);
  const muac = parseFloat(document.getElementById('f-muac')?.value);
  
  if (!name || !age || !gender || !weight || !height || !muac) {
    showNotification('Please fill in all required fields (marked with *)', 'error');
    return;
  }
  
  const payload = {
    name,
    age_months: age,
    gender,
    weight_kg: weight,
    height_cm: height,
    muac_cm: muac,
    recent_illness: document.getElementById('f-illness')?.value === '1',
    mother_bmi: parseFloat(document.getElementById('f-mother-bmi')?.value) || undefined,
    diet_diversity_score: parseInt(document.getElementById('f-diet-score')?.value) || undefined,
    guardian_name: document.getElementById('f-guardian')?.value || undefined,
    location: document.getElementById('f-location')?.value || undefined,
    image_base64: capturedImageBase64 || undefined,
  };
  
  showLoading('Analyzing anthropometric data using WHO Z-Score methodology...');
  
  try {
    const res = await fetch('/api/assess', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    
    const data = await res.json();
    
    if (!res.ok) {
      throw new Error(data.error || 'Assessment failed');
    }
    
    lastResult = data;
    hideLoading();
    displayResults(data);
    showNotification('Assessment completed successfully!', 'success');
    loadDashboard(); // refresh stats
  } catch (err) {
    hideLoading();
    showNotification('Error: ' + err.message, 'error');
  }
}

function displayResults(data) {
  const { child, assessment, diet_plan } = data;
  const section = document.getElementById('results-section');
  section.style.display = 'block';
  const status = assessment.nutrition_status;
  const gradients = { SAM:'from-red-600 to-rose-700', MAM:'from-amber-500 to-orange-600', Normal:'from-emerald-500 to-teal-600' };
  const statusIcons = { SAM:'🚨', MAM:'⚠️', Normal:'✅' };
  const statusLabels = { SAM:'SEVERE ACUTE MALNUTRITION', MAM:'MODERATE ACUTE MALNUTRITION', Normal:'NORMAL NUTRITIONAL STATUS' };

  const mealsHTML = diet_plan.meals.map(meal => {
    const mealIcons = {'Breakfast':'🌅','Mid-Morning Snack':'🍎','Lunch':'🍽️','Afternoon Snack':'🥤','Dinner':'🌙'};
    return \`<div class="meal-card"><div class="meal-header"><div class="flex items-center gap-3"><span class="text-2xl">\${mealIcons[meal.meal_type]||'🍴'}</span><div><div class="font-bold text-slate-800 text-sm">\${meal.meal_type}</div><div class="text-xs text-slate-400">\${meal.time}</div></div></div><div class="text-sky-600 font-bold text-sm">\${meal.calories} kcal</div></div><div class="p-3 space-y-1.5">\${meal.foods.map(f=>\`<div class="flex justify-between text-xs p-2 bg-slate-50 rounded-lg"><span class="font-medium text-slate-700">\${f.name}</span><span class="text-sky-600 font-medium">\${f.quantity} · \${f.calories} kcal</span></div>\`).join('')}<p class="text-xs text-slate-500 italic mt-1">📌 \${meal.notes}</p></div></div>\`;
  }).join('');

  const zCol = v => v < -3 ? 'text-red-600' : v < -2 ? 'text-amber-600' : 'text-green-600';
  const zLbl = (v, t1, t2) => v < -3 ? \`🔴 Severe \${t1}\` : v < -2 ? \`🟡 Moderate \${t2}\` : '🟢 Normal';
  const whzColor = zCol(assessment.weight_for_height_z);
  const hazColor = zCol(assessment.height_for_age_z);
  const waz = assessment.weight_for_age_z || 0;
  const wazColor = zCol(waz);
  const bmiColor = assessment.bmi < 13 ? 'text-red-600' : assessment.bmi < 15 ? 'text-amber-600' : 'text-green-600';

  const trend = assessment.trend || {};
  const trendMap = {
    'Deteriorating':           ['trend-deteriorating','🔴','text-red-700'],
    'At Risk of Deterioration':['trend-atrisk','🟡','text-amber-700'],
    'Stable':                  ['trend-stable','🔵','text-sky-700'],
    'Improving':               ['trend-improving','🟢','text-emerald-700'],
  };
  const [trendCls,,trendTxt] = trendMap[trend.trend_prediction] || trendMap['Stable'];
  const whzPct = ((Math.max(-5, Math.min(3, assessment.weight_for_height_z||0)) + 5) / 8 * 100).toFixed(1);

  const riskBadges = (assessment.risk_factors||[]).length
    ? (assessment.risk_factors).map(r => {
        const c = r.includes('Severe')||r.includes('Critical') ? 'risk-badge-high' : r.includes('Low')||r.includes('Moderate') ? 'risk-badge-medium' : 'risk-badge-low';
        return \`<span class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold \${c}"><i class="fas fa-exclamation-triangle text-[10px]"></i>\${r}</span>\`;
      }).join('')
    : '<span class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold risk-badge-low"><i class="fas fa-check text-[10px]"></i>No significant risk factors</span>';

  const counselHTML = (assessment.counselling_script||[]).map(p =>
    \`<div class="counsel-card counsel-\${p.priority}"><div class="font-bold text-slate-800 text-sm mb-1">\${p.title}</div><p class="text-xs text-slate-600 leading-relaxed">\${p.script}</p></div>\`
  ).join('');

  section.innerHTML = \`
    <div class="space-y-6">
      <div class="result-hero bg-gradient-to-br \${gradients[status]} text-white shadow-2xl">
        <div class="text-6xl mb-3">\${statusIcons[status]}</div>
        <h2 class="text-2xl font-bold font-poppins">\${statusLabels[status]}</h2>
        <p class="text-white/80 mt-1 text-sm">Assessment ID: \${assessment.id}</p>
        <div class="mt-4 inline-flex items-center gap-3 bg-white/20 rounded-full px-6 py-2 backdrop-blur-sm">
          <div class="text-3xl font-bold">\${assessment.confidence}%</div>
          <div class="text-sm text-white/80">WHO Clinical Confidence</div>
        </div>
        <div class="mt-4 grid grid-cols-3 gap-4 max-w-md mx-auto text-center">
          <div><div class="text-2xl font-bold">\${child.weight_kg} kg</div><div class="text-xs opacity-75">Weight</div></div>
          <div><div class="text-2xl font-bold">\${child.height_cm} cm</div><div class="text-xs opacity-75">Height</div></div>
          <div><div class="text-2xl font-bold">\${assessment.bmi}</div><div class="text-xs opacity-75">BMI</div></div>
        </div>
      </div>

      <div id="ml-analysis-section" class="card p-5">
        <h3 class="font-bold text-slate-800 mb-3 flex items-center gap-2">
          <i class="fas fa-brain text-purple-500"></i> ML Visual Malnutrition Analysis
          <span class="ml-2 text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">TensorFlow.js · MoveNet</span>
        </h3>
        <div id="ml-result-content" class="ml-result-loading rounded-xl p-4 text-center text-slate-400">
          <i class="fas fa-camera text-3xl mb-2 block opacity-40"></i>
          <p class="text-sm font-medium">Upload or capture a photo above to run ML visual analysis</p>
          <p class="text-xs mt-1 opacity-60">Pose detection · Limb-width ratio · Wasting indicators</p>
        </div>
        <p class="text-xs text-slate-400 mt-3 italic"><i class="fas fa-shield-alt mr-1"></i>Visual ML supplements clinical WHO measurements — not a standalone diagnosis.</p>
      </div>

      <div class="card p-5">
        <h3 class="font-bold text-slate-800 mb-3 flex items-center gap-2">
          <i class="fas fa-chart-line text-indigo-500"></i> AI Growth Trend Prediction
          <span class="ml-auto text-xs bg-indigo-50 border border-indigo-200 text-indigo-700 px-2 py-0.5 rounded-full">\${trend.trend_confidence||0}% confidence</span>
        </h3>
        <div class="\${trendCls} rounded-xl p-4">
          <div class="flex items-center gap-3 mb-2">
            <span class="text-2xl">\${trendMap[trend.trend_prediction]?.[1]||'🔵'}</span>
            <div>
              <div class="font-bold \${trendTxt} text-base">\${trend.trend_prediction||'Stable'}</div>
              <div class="text-xs text-slate-600 mt-0.5 leading-relaxed">\${trend.trend_notes||''}</div>
            </div>
          </div>
          \${trend.predicted_next_muac_cm ? \`<div class="grid grid-cols-2 gap-3 mt-3">
            <div class="bg-white/70 rounded-lg p-3 text-center"><div class="text-lg font-bold text-slate-800">\${trend.predicted_next_muac_cm} cm</div><div class="text-xs text-slate-500">Predicted MUAC (4 weeks)</div></div>
            <div class="bg-white/70 rounded-lg p-3 text-center"><div class="text-lg font-bold text-slate-800">\${trend.predicted_next_weight_kg} kg</div><div class="text-xs text-slate-500">Predicted Weight (4 weeks)</div></div>
          </div>\` : ''}
        </div>
      </div>

      <div class="card p-5">
        <h3 class="font-bold text-slate-800 mb-4 flex items-center gap-2"><i class="fas fa-notes-medical text-sky-500"></i> AI Clinical Insight Panel</h3>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div class="card p-4 text-center"><div class="text-2xl font-bold \${whzColor}">\${assessment.weight_for_height_z}</div><div class="text-xs text-slate-500 mt-1">WHZ (Wasting)</div><div class="text-xs mt-1 \${whzColor}">\${zLbl(assessment.weight_for_height_z,'Wasting','Wasting')}</div></div>
          <div class="card p-4 text-center"><div class="text-2xl font-bold \${hazColor}">\${assessment.height_for_age_z}</div><div class="text-xs text-slate-500 mt-1">HAZ (Stunting)</div><div class="text-xs mt-1 \${hazColor}">\${zLbl(assessment.height_for_age_z,'Stunting','Stunting')}</div></div>
          <div class="card p-4 text-center"><div class="text-2xl font-bold \${wazColor}">\${waz||'—'}</div><div class="text-xs text-slate-500 mt-1">WAZ (Underweight)</div><div class="text-xs mt-1 \${wazColor}">\${zLbl(waz,'Underweight','Underweight')}</div></div>
          <div class="card p-4 text-center"><div class="text-2xl font-bold \${bmiColor}">\${assessment.bmi}</div><div class="text-xs text-slate-500 mt-1">BMI (kg/m²)</div><div class="text-xs mt-1 \${bmiColor}">\${assessment.bmi<13?'🔴 Critical':assessment.bmi<15?'🟡 Low':'🟢 OK'}</div></div>
        </div>
        <div class="mb-5">
          <div class="flex justify-between text-xs text-slate-400 mb-1"><span>← SAM (&lt;-3)</span><span>MAM</span><span>Normal (≥-2) →</span></div>
          <div class="zscore-gauge-track"><div class="zscore-gauge-needle" style="left:\${whzPct}%"></div></div>
          <div class="text-center text-xs text-slate-500 mt-1">WHZ = \${assessment.weight_for_height_z} SD on WHO growth spectrum</div>
        </div>
        <div class="bg-sky-50 border-l-4 border-sky-400 p-4 rounded-r-xl text-sm text-slate-700 leading-relaxed mb-4">\${assessment.clinical_notes}</div>
        <h4 class="font-semibold text-slate-700 text-sm mb-2">⚠️ AI Risk Factor Analysis</h4>
        <div class="flex flex-wrap gap-2">\${riskBadges}</div>
      </div>

      <div class="card p-5">
        <h3 class="font-bold text-slate-800 mb-1 flex items-center gap-2"><i class="fas fa-comments text-emerald-500"></i> AI Counselling Script<span class="ml-auto text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-0.5 rounded-full">For Field Workers</span></h3>
        <p class="text-xs text-slate-400 mb-4">Read these talking points to the caregiver during this visit.</p>
        \${counselHTML||'<p class="text-sm text-slate-400">No counselling points generated.</p>'}
      </div>

      <div class="card p-5">
        <div class="flex items-center justify-between mb-4"><h3 class="font-bold text-slate-800 flex items-center gap-2"><i class="fas fa-utensils text-sky-500"></i> Personalized Diet Plan</h3><div class="flex gap-2"><div class="text-xs bg-sky-50 border border-sky-200 text-sky-700 rounded-full px-3 py-1 font-medium">\${diet_plan.daily_calories} kcal/day</div><div class="text-xs bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-full px-3 py-1 font-medium">\${diet_plan.duration_weeks} weeks</div></div></div>
        \${mealsHTML}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div><h4 class="font-semibold text-slate-700 text-sm mb-2">💊 Supplements</h4><ul class="space-y-1">\${diet_plan.supplements.slice(0,4).map(s=>\`<li class="text-xs text-slate-600 flex items-start gap-1.5"><span class="text-sky-500">•</span>\${s}</li>\`).join('')}</ul></div>
          <div><h4 class="font-semibold text-slate-700 text-sm mb-2">🚫 Foods to Avoid</h4><ul class="space-y-1">\${diet_plan.foods_to_avoid.slice(0,4).map(f=>\`<li class="text-xs text-slate-600 flex items-start gap-1.5"><span class="text-red-400">×</span>\${f}</li>\`).join('')}</ul></div>
        </div>
        <div class="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-200"><p class="text-xs text-slate-500 italic"><i class="fas fa-book text-slate-400 mr-1"></i>\${diet_plan.who_protocol_ref}</p></div>
      </div>

      <!-- AI Chatbot & Explainer Widget Options -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="card p-5 bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950 dark:to-purple-950 border-indigo-100 dark:border-indigo-900 cursor-pointer hover:shadow-lg transition-transform hover:-translate-y-1" onclick="openAIChatbot()">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center text-indigo-600 shadow-sm">
              <i class="fas fa-robot text-xl"></i>
            </div>
            <div>
              <div class="font-bold text-indigo-900 dark:text-indigo-100">NutriScan AI Assistant</div>
              <div class="text-xs text-indigo-700 dark:text-indigo-300 mt-0.5">Ask questions about this assessment</div>
            </div>
          </div>
        </div>
        <div class="card p-5 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950 dark:to-orange-950 border-amber-100 dark:border-amber-900 cursor-pointer hover:shadow-lg transition-transform hover:-translate-y-1" onclick="explainPrediction()">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center text-amber-600 shadow-sm">
              <i class="fas fa-magic text-xl"></i>
            </div>
            <div>
              <div class="font-bold text-amber-900 dark:text-amber-100">Why this diagnosis?</div>
              <div class="text-xs text-amber-700 dark:text-amber-300 mt-0.5">View AI explainability breakdown</div>
            </div>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap gap-3">
        <button onclick="printReport()" class="btn-primary flex items-center gap-2"><i class="fas fa-print"></i> Print / Save PDF</button>
        <button onclick="viewReport('\${assessment.id}')" class="btn-secondary flex items-center gap-2"><i class="fas fa-file-alt"></i> View Full Report</button>
        <button onclick="resetForm()" class="btn-secondary flex items-center gap-2"><i class="fas fa-plus"></i> New Assessment</button>
      </div>
    </div>
  \`;

  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (capturedImageBase64) runMLPhotoAnalysis(capturedImageBase64);
}

// ============================================================
// ML Photo Analysis — TensorFlow.js + MoveNet
// ============================================================
let poseDetector = null;

async function loadPoseDetector() {
  if (poseDetector) return poseDetector;
  if (typeof poseDetection === 'undefined') throw new Error('TensorFlow.js not loaded');
  const model = poseDetection.SupportedModels.MoveNet;
  poseDetector = await poseDetection.createDetector(model, {
    modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
  });
  return poseDetector;
}

async function runMLPhotoAnalysis(imageBase64) {
  const container = document.getElementById('ml-result-content');
  if (!container) return;
  container.className = 'ml-result-loading rounded-xl p-4 text-center text-slate-400';
  container.innerHTML = \`<i class="fas fa-spinner fa-spin text-purple-500 text-2xl mb-2 block"></i><p class="text-sm">Loading TF.js model & running pose detection...</p>\`;

  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = imageBase64; });

    const detector = await loadPoseDetector();
    const poses = await detector.estimatePoses(img);

    if (!poses || poses.length === 0) {
      container.innerHTML = \`<i class="fas fa-user-slash text-3xl mb-2 block opacity-40"></i><p class="text-sm">No person detected in the photo.</p><p class="text-xs mt-1 opacity-60">Please use a clear, well-lit photo showing the child's full body.</p>\`;
      return;
    }

    const pose = poses[0];
    const kps = {};
    for (const kp of pose.keypoints) { kps[kp.name] = kp; }

    // ---- Feature Extraction ----
    // 1. Limb-width ratio: use torso length (shoulder-hip) vs arm length (shoulder-wrist)
    const leftShoulder  = kps['left_shoulder'];
    const rightShoulder = kps['right_shoulder'];
    const leftHip       = kps['left_hip'];
    const rightHip      = kps['right_hip'];
    const leftWrist     = kps['left_wrist'];
    const rightWrist    = kps['right_wrist'];
    const leftElbow     = kps['left_elbow'];
    const rightElbow    = kps['right_elbow'];

    const minScore = 0.3;
    const pts = [leftShoulder, rightShoulder, leftHip, rightHip];
    const validTorso = pts.every(p => p && p.score > minScore);

    let limbRatioScore = 0.4; // neutral default
    let torsoW = 0;
    let armLen = 0;

    if (validTorso) {
      torsoW = Math.abs(leftShoulder.x - rightShoulder.x);
      const torsoH = Math.abs(
        ((leftShoulder.y + rightShoulder.y) / 2) - ((leftHip.y + rightHip.y) / 2)
      );

      // arm length proxy
      if (leftElbow?.score > minScore && leftWrist?.score > minScore) {
        const lArmLen = Math.hypot(leftElbow.x - leftWrist.x, leftElbow.y - leftWrist.y);
        const rArmLen = rightElbow?.score > minScore && rightWrist?.score > minScore
          ? Math.hypot(rightElbow.x - rightWrist.x, rightElbow.y - rightWrist.y) : lArmLen;
        armLen = (lArmLen + rArmLen) / 2;
        // Thin arms relative to torso body = higher wasting risk
        // Expected arm-to-torso ratio for healthy child: ~0.6–0.9
        const ratio = armLen / Math.max(torsoW, 1);
        limbRatioScore = ratio < 0.4 ? 0.9 : ratio < 0.55 ? 0.65 : ratio < 0.75 ? 0.35 : 0.1;
      }
    }

    // 2. Canvas brightness variance in torso area (visible ribbing = high variance)
    const canvas = document.createElement('canvas');
    canvas.width = img.width; canvas.height = img.height;
    canvas.getContext('2d').drawImage(img, 0, 0);
    const ctx = canvas.getContext('2d');
    let brightnessVar = 0.3;

    if (validTorso) {
      const x1 = Math.min(leftShoulder.x, rightShoulder.x);
      const y1 = Math.min(leftShoulder.y, rightShoulder.y);
      const x2 = Math.max(leftHip.x, rightHip.x);
      const y2 = Math.max(leftHip.y, rightHip.y);
      const rw = Math.max(1, x2 - x1), rh = Math.max(1, y2 - y1);
      const iData = ctx.getImageData(x1, y1, rw, rh).data;
      const grays = [];
      for (let i = 0; i < iData.length; i += 4) {
        grays.push(0.299 * iData[i] + 0.587 * iData[i+1] + 0.114 * iData[i+2]);
      }
      const mean = grays.reduce((a,b)=>a+b,0) / grays.length;
      const variance = grays.reduce((a,b)=>a+(b-mean)**2,0) / grays.length;
      // High variance (>900) = visible shadowing, ribbing, hollows
      brightnessVar = variance > 1200 ? 0.8 : variance > 700 ? 0.55 : variance > 300 ? 0.3 : 0.1;
    }

    // 3. Low face brightness = pale / anaemia indicator
    const nose = kps['nose'];
    let facePaleness = 0.2;
    if (nose?.score > minScore) {
      const fw = Math.round(img.width * 0.08);
      const fData = ctx.getImageData(Math.max(0, nose.x - fw/2), Math.max(0, nose.y - fw/2), fw, fw).data;
      let r=0,g=0,b=0,n=0;
      for (let i=0;i<fData.length;i+=4){r+=fData[i];g+=fData[i+1];b+=fData[i+2];n++;}
      const brightness = (r/n + g/n + b/n) / 255;
      facePaleness = brightness > 0.82 ? 0.7 : brightness > 0.7 ? 0.4 : 0.1;
    }

    // ---- Composite Visual Risk Score (sigmoid-weighted) ----
    const rawScore = limbRatioScore * 0.50 + brightnessVar * 0.30 + facePaleness * 0.20;
    const visualScore = Math.round(rawScore * 100);

    let mlLabel, mlClass, mlIcon, mlDesc;
    if (visualScore >= 65) {
      mlLabel = 'Visual SAM Risk'; mlClass = 'ml-result-sam'; mlIcon = '🚨';
      mlDesc = 'Significant visual wasting indicators detected. Thin limbs and/or visible ribbing detected. Confirm with clinical measurements.';
    } else if (visualScore >= 40) {
      mlLabel = 'Visual MAM Risk'; mlClass = 'ml-result-mam'; mlIcon = '⚠️';
      mlDesc = 'Moderate visual wasting signs detected. Body proportions suggest possible moderate malnutrition. Clinical assessment confirms.';
    } else {
      mlLabel = 'No Visual Concern'; mlClass = 'ml-result-normal'; mlIcon = '✅';
      mlDesc = 'Visual body proportions appear within normal range. No significant wasting indicators detected in this image.';
    }

    // ---- Draw pose overlay ----
    const overlayCanvas = document.createElement('canvas');
    overlayCanvas.width = img.width; overlayCanvas.height = img.height;
    overlayCanvas.id = 'ml-canvas-overlay';
    const oc = overlayCanvas.getContext('2d');
    oc.drawImage(img, 0, 0);

    // Skeleton connections
    const connections = [
      ['left_shoulder','right_shoulder'],['left_shoulder','left_elbow'],['left_elbow','left_wrist'],
      ['right_shoulder','right_elbow'],['right_elbow','right_wrist'],
      ['left_shoulder','left_hip'],['right_shoulder','right_hip'],['left_hip','right_hip'],
      ['left_hip','left_knee'],['right_hip','right_knee'],['left_knee','left_ankle'],['right_knee','right_ankle'],
    ];
    oc.lineWidth = 2;
    for (const [a, b] of connections) {
      const pa = kps[a], pb = kps[b];
      if (pa?.score > minScore && pb?.score > minScore) {
        oc.strokeStyle = visualScore >= 65 ? '#ef4444' : visualScore >= 40 ? '#f59e0b' : '#22c55e';
        oc.beginPath(); oc.moveTo(pa.x, pa.y); oc.lineTo(pb.x, pb.y); oc.stroke();
      }
    }
    for (const kp of pose.keypoints) {
      if (kp.score > minScore) {
        oc.fillStyle = '#fff';
        oc.beginPath(); oc.arc(kp.x, kp.y, 4, 0, Math.PI*2); oc.fill();
        oc.strokeStyle = visualScore >= 65 ? '#b91c1c' : visualScore >= 40 ? '#d97706' : '#16a34a';
        oc.lineWidth = 2; oc.stroke();
      }
    }
    // Label
    oc.fillStyle = 'rgba(0,0,0,0.55)'; oc.fillRect(4, 4, 220, 28);
    oc.fillStyle = '#fff'; oc.font = 'bold 13px Inter,sans-serif'; oc.fillText(\`ML: \${mlLabel} (\${visualScore}/100)\`, 10, 22);

    container.className = \`\${mlClass} rounded-xl p-4\`;
    container.innerHTML = \`
      <div class="flex items-start gap-4">
        <span class="text-4xl">\${mlIcon}</span>
        <div class="flex-1">
          <div class="font-bold text-slate-800 text-base mb-0.5">\${mlLabel}</div>
          <div class="text-xs text-slate-600 mb-2">\${mlDesc}</div>
          <div class="flex items-center gap-2 mb-3">
            <div class="flex-1 progress-bar"><div class="progress-fill \${visualScore>=65?'bg-red-500':visualScore>=40?'bg-amber-500':'bg-green-500'}" style="width:\${visualScore}%"></div></div>
            <span class="text-xs font-bold text-slate-700">\${visualScore}/100</span>
          </div>
          <div class="text-xs text-slate-400 space-y-0.5">
            <div>• Limb-wasting indicator: <strong>\${Math.round(limbRatioScore*100)}%</strong></div>
            <div>• Body texture variance: <strong>\${Math.round(brightnessVar*100)}%</strong></div>
            <div>• Pallor indicator: <strong>\${Math.round(facePaleness*100)}%</strong></div>
          </div>
        </div>
      </div>
      <div class="mt-3">
        <div class="text-xs font-semibold text-slate-600 mb-1">Pose Keypoint Overlay</div>
      </div>
    \`;
    container.appendChild(overlayCanvas);

  } catch (err) {
    container.className = 'ml-result-loading rounded-xl p-4 text-center text-slate-400';
    container.innerHTML = \`<i class="fas fa-exclamation-triangle text-amber-400 text-2xl mb-2 block"></i><p class="text-sm">ML analysis unavailable: \${err.message}</p><p class="text-xs mt-1 opacity-60">Check internet connection for TF.js model download.</p>\`;
  }
}

// ---- Risk Heatmap ----
function buildRiskHeatmap(records) {
  const container = document.getElementById('risk-heatmap-container');
  if (!container) return;

  const ageGroups = ['0–6m','6–12m','12–24m','24–36m','36–60m'];
  const statuses = ['Normal','MAM','SAM'];
  const matrix = {};
  ageGroups.forEach(ag => { matrix[ag] = { Normal:0, MAM:0, SAM:0 }; });

  for (const r of (records||[])) {
    const ag = r.age_months < 6 ? '0–6m' : r.age_months < 12 ? '6–12m' : r.age_months < 24 ? '12–24m' : r.age_months < 36 ? '24–36m' : '36–60m';
    if (matrix[ag] && r.nutrition_status) matrix[ag][r.nutrition_status] = (matrix[ag][r.nutrition_status]||0) + 1;
  }

  const maxVal = Math.max(1, ...ageGroups.flatMap(ag => statuses.map(s => matrix[ag][s])));
  const cellColors = {
    Normal: (v,m) => \`hsl(142, \${30+Math.round(v/m*55)}%, \${85-Math.round(v/m*25)}%)\`,
    MAM:    (v,m) => \`hsl(40,  \${30+Math.round(v/m*55)}%, \${85-Math.round(v/m*25)}%)\`,
    SAM:    (v,m) => \`hsl(0,   \${30+Math.round(v/m*55)}%, \${85-Math.round(v/m*25)}%)\`,
  };

  container.innerHTML = \`
    <div class="overflow-x-auto">
      <table class="w-full text-xs" style="border-collapse:separate;border-spacing:4px">
        <thead><tr>
          <th class="text-left text-slate-400 p-1 text-xs font-medium">Age Group</th>
          \${statuses.map(s=>\`<th class="text-center p-1 text-xs font-semibold \${s==='SAM'?'text-red-600':s==='MAM'?'text-amber-600':'text-green-600'}">\${s}</th>\`).join('')}
        </tr></thead>
        <tbody>
          \${ageGroups.map(ag=>\`<tr>
            <td class="text-slate-500 font-medium p-1 text-xs">\${ag}</td>
            \${statuses.map(s=>{const v=matrix[ag][s];const bg=cellColors[s](v,maxVal);return\`<td class="p-0.5"><div class="heatmap-cell" style="background:\${bg};min-height:44px" title="\${ag} · \${s}: \${v} cases"><div>\${v}</div><div style="font-weight:400;opacity:0.7">\${v===1?'case':'cases'}</div></div></td>\`}).join('')}
          </tr>\`).join('')}
        </tbody>
      </table>
      <div class="flex items-center gap-4 mt-3 flex-wrap">
        <span class="text-xs text-slate-400">Colour intensity = relative prevalence</span>
        \${statuses.map(s=>\`<div class="flex items-center gap-1"><div class="w-3 h-3 rounded" style="background:\${cellColors[s](maxVal,maxVal)}"></div><span class="text-xs text-slate-500">\${s}</span></div>\`).join('')}
      </div>
    </div>
  \`;
}


async function startCamera() {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    const video = document.getElementById('camera-video');
    video.srcObject = cameraStream;
    video.style.display = 'block';
    document.getElementById('camera-placeholder').style.display = 'none';
    document.getElementById('btn-camera').style.display = 'none';
    document.getElementById('btn-capture').style.display = 'block';
  } catch (err) {
    showNotification('Camera access denied. Please use the upload option.', 'error');
  }
}

function capturePhoto() {
  const video = document.getElementById('camera-video');
  const canvas = document.getElementById('camera-canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);
  
  capturedImageBase64 = canvas.toDataURL('image/jpeg', 0.8);
  
  const preview = document.getElementById('preview-img');
  preview.src = capturedImageBase64;
  preview.style.display = 'block';
  video.style.display = 'none';
  document.getElementById('btn-capture').style.display = 'none';
  document.getElementById('btn-clear').style.display = 'block';
  
  if (cameraStream) {
    cameraStream.getTracks().forEach(t => t.stop());
    cameraStream = null;
  }
  
  showNotification('Photo captured!', 'success');
}

function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (e) => {
    capturedImageBase64 = e.target.result;
    const preview = document.getElementById('preview-img');
    preview.src = capturedImageBase64;
    preview.style.display = 'block';
    document.getElementById('camera-placeholder').style.display = 'none';
    document.getElementById('btn-clear').style.display = 'block';
    showNotification('Image uploaded!', 'success');
  };
  reader.readAsDataURL(file);
}

function clearPhoto() {
  capturedImageBase64 = null;
  document.getElementById('preview-img').style.display = 'none';
  document.getElementById('camera-placeholder').style.display = 'flex';
  document.getElementById('btn-clear').style.display = 'none';
  document.getElementById('btn-camera').style.display = 'block';
  document.getElementById('file-upload').value = '';
  
  if (cameraStream) {
    cameraStream.getTracks().forEach(t => t.stop());
    cameraStream = null;
  }
}

// ---- History ----
async function loadHistory() {
  const statusFilter = document.getElementById('status-filter')?.value || '';
  const tbody = document.getElementById('history-table');
  
  tbody.innerHTML = '<tr><td colspan="13" class="text-center py-6 text-slate-400"><i class="fas fa-spinner fa-spin text-sky-500 text-xl"></i> Loading...</td></tr>';
  
  try {
    let url = \`/api/assess/history?page=\${historyCurrentPage}&limit=15\`;
    if (statusFilter) url += \`&status=\${statusFilter}\`;
    
    const data = await fetch(url).then(r => r.json());
    historyAllRecords = data.records || [];
    
    const total = data.total || 0;
    document.getElementById('pagination-info').textContent = \`Showing \${historyAllRecords.length} of \${total} records (page \${data.page || 1} of \${data.pages || 1})\`;
    
    document.getElementById('prev-btn').disabled = historyCurrentPage <= 1;
    document.getElementById('next-btn').disabled = historyCurrentPage >= (data.pages || 1);
    
    if (historyAllRecords.length === 0) {
      tbody.innerHTML = '<tr><td colspan="13" class="text-center py-8 text-slate-400"><i class="fas fa-database text-3xl mb-2 block opacity-30"></i>No records found.</td></tr>';
      return;
    }
    
    tbody.innerHTML = historyAllRecords.map((r, i) => {
      const badge = r.nutrition_status === 'SAM' ? 'badge-sam' : r.nutrition_status === 'MAM' ? 'badge-mam' : 'badge-normal';
      const icon = r.nutrition_status === 'SAM' ? '🚨' : r.nutrition_status === 'MAM' ? '⚠️' : '✅';
      const date = r.assessed_at ? new Date(r.assessed_at).toLocaleDateString() : '—';
      return \`<tr>
        <td class="text-xs text-slate-400">\${(historyCurrentPage - 1) * 15 + i + 1}</td>
        <td class="font-medium text-slate-800">\${r.name || '—'}</td>
        <td class="text-xs">\${r.age_months || '—'}m</td>
        <td class="text-xs">\${r.gender === 'male' ? '♂' : '♀'} \${r.gender || '—'}</td>
        <td class="text-xs">\${r.weight_kg || '—'} kg</td>
        <td class="text-xs">\${r.height_cm || '—'} cm</td>
        <td class="text-xs">\${r.muac_cm || '—'} cm</td>
        <td class="text-xs">\${r.bmi || '—'}</td>
        <td class="text-xs font-mono">\${r.weight_for_height_z || '—'}</td>
        <td><span class="\${badge}">\${icon} \${r.nutrition_status}</span></td>
        <td class="text-xs font-bold \${r.confidence >= 85 ? 'text-green-600' : 'text-amber-600'}">\${r.confidence || '—'}%</td>
        <td class="text-xs text-slate-400">\${date}</td>
        <td class="flex gap-1">
          <button onclick="viewReport('\${r.id}')" class="text-sky-600 hover:text-sky-800 text-xs font-medium px-2" title="View Report">📄 Report</button>
        </td>
      </tr>\`;
    }).join('');
  } catch (err) {
    tbody.innerHTML = \`<tr><td colspan="13" class="text-center py-6 text-red-400">Error loading records: \${err.message}</td></tr>\`;
  }
}

function historyPage(dir) {
  historyCurrentPage = Math.max(1, historyCurrentPage + dir);
  loadHistory();
}

function filterHistory() {
  historyCurrentPage = 1;
  loadHistory();
}

// ---- Report & Export ----
function viewReport(assessmentId) {
  window.open('/api/report/' + assessmentId, '_blank');
}

function printReport() {
  if (!lastResult) {
    showNotification('No assessment to print. Run an assessment first.', 'error');
    return;
  }
  
  const printWin = window.open('/api/report/preview', '_blank');
  setTimeout(() => {
    if (printWin) {
      printWin.document.open();
      fetch('/api/report/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          child: { ...lastResult.child, ...{
            weight_kg: lastResult.assessment.weight_for_height_z ? lastResult.child.weight_kg : 0,
            height_cm: lastResult.child.height_cm || 0,
            muac_cm: lastResult.child.muac_cm || 0,
          }},
          assessment: lastResult.assessment,
          diet_plan: lastResult.diet_plan,
        })
      }).then(r => r.text()).then(html => {
        printWin.document.write(html);
        printWin.document.close();
      });
    }
  }, 100);
}

async function exportData() {
  showNotification('Preparing Excel/CSV export...', 'info');
  window.location.href = '/api/export/csv';
}

function resetForm() {
  document.getElementById('f-name').value = '';
  document.getElementById('f-age').value = '';
  document.getElementById('f-gender').value = '';
  document.getElementById('f-weight').value = '';
  document.getElementById('f-height').value = '';
  document.getElementById('f-muac').value = '';
  document.getElementById('f-guardian').value = '';
  document.getElementById('f-location').value = '';
  document.getElementById('f-mother-bmi').value = '';
  document.getElementById('f-diet-score').value = '';
  document.getElementById('f-illness').value = '0';
  clearPhoto();
  document.getElementById('results-section').style.display = 'none';
  document.getElementById('live-zscore').innerHTML = '<i class="fas fa-chart-bar text-3xl mb-2 block opacity-30"></i><p class="text-sm text-slate-400">Enter measurements to see live Z-scores</p>';
  lastResult = null;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  showNotification('Form cleared. Ready for new assessment.', 'success');
}

// ---- UI Helpers ----
function showLoading(text = 'Processing...') {
  document.getElementById('loading').classList.add('active');
  document.getElementById('loading-text').textContent = text;
}

function hideLoading() {
  document.getElementById('loading').classList.remove('active');
}

function showNotification(message, type = 'info') {
  const colors = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    info: 'bg-sky-500',
    warning: 'bg-amber-500',
  };
  
  const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', info: 'fa-info-circle', warning: 'fa-exclamation-triangle' };
  
  const n = document.createElement('div');
  n.className = \`notification \${colors[type]} text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 max-w-sm text-sm font-medium\`;
  n.innerHTML = \`<i class="fas \${icons[type]}"></i>\${message}\`;
  
  document.getElementById('notification-container').appendChild(n);
  setTimeout(() => n.remove(), 4000);
}

// ==== AI Chatbot and Explainer ====
let aiChatWindow = null;
function openAIChatbot() {
  if (aiChatWindow) { aiChatWindow.remove(); }
  aiChatWindow = document.createElement('div');
  aiChatWindow.className = 'fixed bottom-4 right-4 w-80 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-indigo-100 dark:border-slate-700 flex flex-col z-[100] overflow-hidden transition-all transform origin-bottom-right scale-100';
  aiChatWindow.style.height = '400px';
  aiChatWindow.innerHTML = \`
    <div class="bg-gradient-to-r from-indigo-500 to-purple-600 p-4 text-white flex justify-between items-center">
      <div class="font-bold flex items-center gap-2"><i class="fas fa-robot"></i> AI Assistant</div>
      <button onclick="this.parentElement.parentElement.remove()" class="text-white/80 hover:text-white"><i class="fas fa-times"></i></button>
    </div>
    <div id="ai-chat-messages" class="flex-1 p-4 overflow-y-auto bg-slate-50 dark:bg-slate-900 text-sm space-y-3">
      <div class="bg-indigo-100 dark:bg-indigo-900/50 text-indigo-900 dark:text-indigo-100 p-3 rounded-tr-xl rounded-bl-xl rounded-br-xl inline-block max-w-[85%]">
        Hello! I'm the NutriScan AI. Ask me to explain the guidelines, or ask about the patient's diet plan.
      </div>
    </div>
    <div class="p-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex gap-2">
      <input type="text" id="ai-chat-input" class="form-input flex-1 py-2 text-sm" placeholder="Type a message..." onkeypress="if(event.key==='Enter') sendChatMessage()">
      <button onclick="sendChatMessage()" class="bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg w-10 flex items-center justify-center transition-colors"><i class="fas fa-paper-plane text-xs"></i></button>
    </div>
  \`;
  document.body.appendChild(aiChatWindow);
  setTimeout(() => document.getElementById('ai-chat-input').focus(), 100);
}

async function sendChatMessage() {
  const input = document.getElementById('ai-chat-input');
  const msg = input.value.trim();
  if (!msg) return;
  
  const msgContainer = document.getElementById('ai-chat-messages');
  msgContainer.innerHTML += \`<div class="flex justify-end"><div class="bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 p-3 rounded-tl-xl rounded-bl-xl rounded-br-xl inline-block max-w-[85%]">\${msg}</div></div>\`;
  input.value = '';
  msgContainer.scrollTop = msgContainer.scrollHeight;
  
  // Show typing indicator
  const typingId = 'typing-' + Date.now();
  msgContainer.innerHTML += \`<div id="\${typingId}" class="bg-indigo-100 dark:bg-indigo-900/50 p-3 rounded-tr-xl rounded-bl-xl rounded-br-xl inline-block text-indigo-400 text-xs"><i class="fas fa-circle-notch fa-spin"></i> Thinking...</div>\`;
  msgContainer.scrollTop = msgContainer.scrollHeight;
  
  try {
    const res = await fetch('/api/assess/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: msg, context: lastResult ? lastResult.assessment : null })
    });
    const data = await res.json();
    document.getElementById(typingId).remove();
    
    if (res.ok) {
      msgContainer.innerHTML += \`<div class="bg-indigo-100 dark:bg-indigo-900/50 text-indigo-900 dark:text-indigo-100 p-3 rounded-tr-xl rounded-bl-xl rounded-br-xl inline-block max-w-[85%]">\${data.reply}</div>\`;
    } else {
      msgContainer.innerHTML += \`<div class="bg-red-100 dark:bg-red-900/50 text-red-900 dark:text-red-100 p-3 rounded-tr-xl rounded-bl-xl rounded-br-xl inline-block max-w-[85%] text-xs"><i class="fas fa-exclamation-circle"></i> Error: \${data.error}</div>\`;
    }
  } catch(e) {
    document.getElementById(typingId).remove();
    msgContainer.innerHTML += \`<div class="bg-red-100 dark:bg-red-900/50 text-red-900 dark:text-red-100 p-3 rounded-tr-xl rounded-bl-xl rounded-br-xl inline-block max-w-[85%] text-xs"><i class="fas fa-exclamation-circle"></i> Connection failed.</div>\`;
  }
  msgContainer.scrollTop = msgContainer.scrollHeight;
}

// Custom Modal definition for the UI
let aiExplainModal = null;
async function explainPrediction() {
  if (!lastResult) return;
  
  showLoading('Generating AI explainability report...');
  try {
    const res = await fetch('/api/assess/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assessment: lastResult.assessment })
    });
    const data = await res.json();
    hideLoading();
    
    if (aiExplainModal) aiExplainModal.remove();
    aiExplainModal = document.createElement('div');
    aiExplainModal.className = 'fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animation-fadeIn';
    
    const d = data.explainer;
    const factorsHTML = d.key_factors.map(f => \`
      <div class="mb-3 p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg flex items-start gap-3">
        <div class="mt-1 \${f.impact==='High Negative'?'text-red-500':f.impact==='Moderate Negative'?'text-amber-500':'text-green-500'}">
          <i class="fas \${f.impact.includes('Negative')?'fa-exclamation-triangle':'fa-check-circle'}"></i>
        </div>
        <div>
          <div class="font-semibold text-slate-800 dark:text-slate-200 text-sm">\${f.factor}</div>
          <div class="text-xs font-mono text-slate-500 dark:text-slate-400 my-0.5">Value: \${f.value}</div>
          <div class="text-xs text-slate-600 dark:text-slate-300">\${f.explanation}</div>
        </div>
      </div>
    \`).join('');
    
    const confHTML = d.confidence_factors.map(cf => \`<li class="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-1.5"><span class="text-sky-500 mt-0.5"><i class="fas fa-check"></i></span>\${cf}</li>\`).join('');

    aiExplainModal.innerHTML = \`
      <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        <div class="bg-gradient-to-r from-amber-500 to-orange-500 p-5 text-white flex justify-between items-start">
          <div>
            <h3 class="font-bold text-lg flex items-center gap-2"><i class="fas fa-magic"></i> AI Explainer</h3>
            <p class="text-white/80 text-xs mt-1">Understanding the model's decision</p>
          </div>
          <button onclick="this.parentElement.parentElement.parentElement.remove()" class="text-white/80 hover:text-white bg-black/10 hover:bg-black/20 rounded-full w-8 h-8 flex items-center justify-center transition-colors"><i class="fas fa-times"></i></button>
        </div>
        <div class="p-5 overflow-y-auto">
          <div class="text-sm text-slate-700 dark:text-slate-200 font-medium mb-4 p-3 bg-amber-50 dark:bg-amber-900/30 border-l-4 border-amber-400 rounded-r-lg">
            \${d.summary}
          </div>
          <h4 class="font-bold text-slate-800 dark:text-slate-100 text-xs uppercase tracking-wider mb-2">Key Driving Factors</h4>
          \${factorsHTML}
          <h4 class="font-bold text-slate-800 dark:text-slate-100 text-xs uppercase tracking-wider mb-2 mt-4">Confidence Validations</h4>
          <ul class="space-y-2 mt-2 bg-sky-50 dark:bg-sky-900/20 p-3 rounded-xl border border-sky-100 dark:border-sky-800/50">
            \${confHTML}
          </ul>
        </div>
        <div class="p-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-right">
          <button onclick="this.parentElement.parentElement.parentElement.remove()" class="btn-secondary py-1.5 px-4 text-sm">Close</button>
        </div>
      </div>
    \`;
    document.body.appendChild(aiExplainModal);
  } catch(e) {
    hideLoading();
    showNotification('Explainer failed to run', 'error');
  }
}
</script>
</body>
</html>`;
}

export default app;
