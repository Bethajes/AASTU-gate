import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import {
  Bell, ChartColumn, ChevronDown, Download, KeyRound, Laptop, LayoutDashboard, LogOut, Menu, PanelLeft, Plus,
  ScrollText, Search, Settings, ShieldAlert, Users, X,
} from 'lucide-react'
import API from '../api/axios'
import AASTULogo from '../components/AASTULogo'
import Alert from '../components/student/Alert'
import Modal from '../components/ui/Modal'
import Pagination from '../components/ui/Pagination'
import { formatDateTime } from '../utils/time'
import StudentsTab from './StudentsTab'
import BulkUploadModal from './BulkUploadModal'
import BulkPhotoUploadModal from './BulkPhotoUploadModal'
import AddStudentModal from './AddStudentModal'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area
} from 'recharts'

// ─── Constants ────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard, title: 'Overview' },
  { id: 'students', label: 'Students', Icon: Users, title: 'Students' },
  { id: 'laptops', label: 'Laptops', Icon: Laptop, title: 'Laptops' },
  { id: 'lostStolen', label: 'Lost & Stolen', Icon: ShieldAlert, title: 'Lost and stolen laptops' },
  { id: 'logs', label: 'Gate Logs', Icon: ScrollText, title: 'Gate log' },
  { id: 'analytics', label: 'Analytics', Icon: ChartColumn, title: 'Analytics' },
  { id: 'reports', label: 'Reports', Icon: Download, title: 'Reports' },
  { id: 'settings', label: 'Settings', Icon: Settings, title: 'Settings' },
]

const PAGE_SIZE = 20

// ─── Custom Hook ──────────────────────────────────────────────────────────────

function useDashboardData() {
  const [laptops, setLaptops] = useState([])
  const [logs, setLogs]       = useState([])
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  // `loading` covers the first load only, so a refresh keeps the open tab and its filters.
  const fetchAllData = useCallback(async () => {
    try {
      const [laptopsRes, logsRes, reportsRes] = await Promise.all([
        API.get('/laptops/all'),
        API.get('/gate/logs'),
        API.get('/laptops/lost-stolen-reports'),
      ])
      setLaptops(laptopsRes.data)
      setLogs(logsRes.data)
      setReports(reportsRes.data)
      setError(null)
    } catch (err) {
      setError(err?.response?.data?.message ?? 'Failed to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchAllData() }, [fetchAllData])
  return { laptops, logs, reports, loading, error, refetch: fetchAllData }
}

// ─── Pure Helpers ─────────────────────────────────────────────────────────────

function buildChartData(logs, laptops) {
  const now = new Date()
  const last24h = new Date(now - 24 * 60 * 60 * 1000)

  const hourlyMap = {}
  logs.forEach(log => {
    const d = new Date(log.scanned_at)
    if (d >= last24h) hourlyMap[d.getHours()] = (hourlyMap[d.getHours()] || 0) + 1
  })
  const hourly = Array.from({ length: 24 }, (_, i) => {
    const hour = (now.getHours() + 1 + i) % 24
    return { hour: `${hour}h`, scans: hourlyMap[hour] || 0 }
  })

  const daily = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i))
    return {
      day: date.toLocaleDateString('en-GB', { weekday: 'short' }),
      scans: logs.filter(log => isSameDay(new Date(log.scanned_at), date)).length,
    }
  })

  const weekMs = 7 * 24 * 60 * 60 * 1000
  const weekly = ['3 weeks ago', '2 weeks ago', 'Last week', 'This week'].map((week, i) => {
    const age = 3 - i
    return {
      week,
      scans: logs.filter(log => Math.floor((now - new Date(log.scanned_at)) / weekMs) === age).length,
    }
  })

  const onCampus  = laptops.filter(l => l.is_in_campus).length
  const offCampus = laptops.length - onCampus
  const statusDistribution = [
    { name: 'On Campus',  value: onCampus,  color: '#0033A0' },
    { name: 'Off Campus', value: offCampus, color: '#94a3b8' },
  ]

  const studentMap = {}
  laptops.forEach(l => { studentMap[l.owner_name] = (studentMap[l.owner_name] || 0) + 1 })
  const topStudents = Object.entries(studentMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  return { hourly, daily, weekly, statusDistribution, topStudents }
}

// Export laptops to CSV (with student ID)
function csvEscape(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`
}

function downloadCSV(filename, header, rows) {
  const csv = [header, ...rows].map(r => r.map(csvEscape).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url  = URL.createObjectURL(blob)
  const a    = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click(); URL.revokeObjectURL(url)
}

function exportLaptopsToCSV(laptops) {
  const header = ['Owner', 'Student ID', 'Brand', 'Model', 'Serial Number', 'Campus Status', 'Security Status', 'Registered']
  const rows = laptops.map(l => [
    l.owner_name,
    l.student_id || '',
    l.brand,
    l.model,
    l.serial_number,
    l.is_in_campus ? 'On Campus' : 'Off Campus',
    l.security_status || 'ACTIVE',
    l.registered_at ? new Date(l.registered_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : ''
  ])
  downloadCSV(`laptops-${todayISO()}.csv`, header, rows)
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

const isToday = (value) => isSameDay(new Date(value), new Date())

/** Local date for file names, e.g. 2026-01-31. */
function todayISO() { return new Date().toLocaleDateString('en-CA') }

// ─── CSS-in-JS Global Styles ──────────────────────────────────────────────────

const globalCSS = `
  :root {
    --navy-950: #060d1f;
    --navy-900: #061746;
    --navy-800: #0f1f4a;
    --navy-700: #162552;
    --navy-600: #1d3060;
    --slate-50: #f8fafc;
    --blue-500: #0033a0;
    --blue-400: #3b66c4;
    --blue-300: #93c5fd;
    --slate-100: #f1f5f9;
    --slate-200: #e2e8f0;
    --slate-300: #cbd5e1;
    --slate-400: #94a3b8;
    --slate-500: #64748b;
    --slate-600: #475569;
    --slate-700: #334155;
    --slate-800: #1e293b;
    --green-500: #10b981;
    --green-100: #d1fae5;
    --red-500: #f43f5e;
    --red-100: #ffe4e6;
    --amber-500: #f59e0b;
    --amber-100: #fef3c7;
    --font-main: 'Inter', system-ui, sans-serif;
    --font-mono: ui-monospace, 'Courier New', monospace;
    --shadow-sm: 0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04);
    --shadow-md: 0 4px 12px rgba(0,0,0,.08), 0 2px 4px rgba(0,0,0,.04);
    --shadow-lg: 0 12px 32px rgba(0,0,0,.12), 0 4px 8px rgba(0,0,0,.06);
    --radius-sm: 6px;
    --radius-md: 10px;
    --radius-lg: 14px;
    --transition: 0.18s cubic-bezier(0.4, 0, 0.2, 1);
  }

  body { font-family: var(--font-main); background: var(--slate-100); color: var(--slate-800); -webkit-font-smoothing: antialiased; }

  /* Sidebar */
  .aastu-sidebar {
    position: fixed; inset: 0 auto 0 0; width: 236px;
    background: var(--navy-900); color: #fff;
    display: flex; flex-direction: column; z-index: 100;
  }
  .aastu-sidebar.collapsed { width: 68px; }
  .sidebar-logo { display: flex; align-items: center; justify-content: space-between; min-height: 64px; padding: 0 14px; }
  .sidebar-logo .logo-badge { height: 38px; max-height: 38px; padding: 4px 8px; background: #fff; border-radius: 8px; }
  .sidebar-nav { flex: 1; padding: 8px 10px; overflow-y: auto; }
  .sidebar-item {
    display: flex; align-items: center; gap: 12px; width: 100%; min-height: 46px;
    padding: 0 13px; margin-bottom: 2px; border-radius: 9px;
    color: rgba(255,255,255,0.8); font-size: 15px; font-weight: 500; white-space: nowrap; text-align: left;
  }
  .sidebar-item svg { flex-shrink: 0; }
  .sidebar-item:hover { background: rgba(255,255,255,0.09); color: #fff; }
  .sidebar-item[aria-current] { background: #fff; color: var(--navy-900); font-weight: 600; }
  .aastu-sidebar :focus-visible { outline-color: #f4b400; }
  .sidebar-collapse { padding: 8px 10px 14px; }
  .sidebar-close, .sidebar-backdrop, .topbar-menu { display: none; }

  /* Topbar */
  .aastu-topbar {
    position: fixed; top: 0; left: 236px; right: 0; height: 64px; z-index: 90;
    display: flex; align-items: center; gap: 6px; padding: 0 28px;
    background: #fff; border-bottom: 1px solid var(--slate-200);
  }
  .aastu-topbar.sidebar-collapsed { left: 68px; }
  .topbar-title { flex: 1; min-width: 0; font-size: 20px; font-weight: 700; color: #0f172a; }
  .topbar-badge {
    position: absolute; top: 9px; right: 9px; width: 9px; height: 9px;
    border-radius: 50%; background: #be123c; border: 1.5px solid #fff;
  }
  .topbar-profile {
    display: flex; align-items: center; gap: 9px; min-height: 44px; padding: 0 8px;
    border-radius: 9px; font-size: 14px; font-weight: 600; color: var(--slate-700);
  }
  .topbar-profile:hover { background: var(--slate-100); }
  .topbar-avatar {
    width: 34px; height: 34px; border-radius: 50%; background: var(--blue-500);
    display: grid; place-items: center; font-size: 13px; font-weight: 700; color: #fff;
  }
  .topbar-popover {
    position: absolute; top: calc(100% + 8px); right: 0; z-index: 220;
    background: #fff; border: 1px solid var(--slate-200); border-radius: 12px; box-shadow: var(--shadow-lg);
  }
  .topbar-notifications { width: 360px; max-height: min(460px, 75vh); overflow-y: auto; }

  /* Main Content */
  .aastu-main {
    margin-left: 236px; padding: 88px 28px 28px; min-height: 100vh; min-height: 100dvh;
  }
  .aastu-main.sidebar-collapsed { margin-left: 68px; }

  /* Stat Cards */
  .stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin-bottom: 20px; }
  .stat-card { background: #fff; border-radius: 14px; padding: 18px 20px; border: 1px solid var(--slate-200); }
  .stat-value { font-size: 28px; font-weight: 700; color: #0f172a; line-height: 1.15; font-variant-numeric: tabular-nums; }
  .stat-label { font-size: 14px; color: var(--slate-600); }

  /* Content Card */
  .content-card {
    background: #fff; border-radius: var(--radius-lg);
    border: 1px solid var(--slate-200); overflow: hidden; min-width: 0;
  }
  .card-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 18px 22px; border-bottom: 1px solid var(--slate-100);
    flex-wrap: wrap; gap: 12px;
  }
  .card-title { font-size: 16px; font-weight: 700; color: var(--slate-800); }
  .card-subtitle { font-size: 12px; color: var(--slate-500); margin-top: 1px; }
  .card-body { padding: 22px; }
  .card-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

  /* Chart Grid */
  .chart-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; margin-top: 20px; }
  @media (max-width: 1000px) { .chart-grid-2 { grid-template-columns: minmax(0, 1fr); } }

  .admin-filters { display: flex; flex-direction: column; gap: 10px; padding: 14px 22px; border-bottom: 1px solid var(--slate-200); }
  .admin-empty { padding: 48px 20px; text-align: center; color: var(--slate-600); }

  /* Tables */
  .table-wrapper { overflow-x: auto; }
  table.data-table { width: 100%; border-collapse: collapse; font-size: 14px; }
  table.data-table thead tr { background: var(--slate-50); }
  table.data-table thead th {
    padding: 11px 14px; text-align: left;
    font-size: 13px; font-weight: 600; color: var(--slate-600);
    border-bottom: 1px solid var(--slate-200);
    white-space: nowrap; position: sticky; top: 0;
    background: var(--slate-50); z-index: 1;
  }
  table.data-table tbody tr {
    border-bottom: 1px solid var(--slate-100);
    transition: background var(--transition);
  }
  table.data-table tbody tr:hover { background: var(--slate-50); }
  table.data-table tbody tr:last-child { border-bottom: none; }
  table.data-table td { padding: 12px 14px; color: var(--slate-700); vertical-align: middle; }
  table.data-table tr.is-selected { background: #eff4ff; }
  body.admin-dense table.data-table td { padding: 8px 10px; }
  body.admin-dense table.data-table th { padding: 8px 10px; }

  /* Badges */
  .badge {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 3px 9px; border-radius: 6px; font-size: 13px; font-weight: 600;
    white-space: nowrap;
  }
  .badge-green  { background: var(--green-100); color: #065f46; }
  .badge-red    { background: var(--red-100);   color: #9f1239; }
  .badge-yellow { background: #fef3c7; color: #92400e; }
  .badge-blue   { background: #dbeafe; color: #1e40af; }
  .badge-amber  { background: var(--amber-100); color: #92400e; }
  .badge-slate  { background: var(--slate-100); color: var(--slate-600); }

  /* Buttons */
  .btn {
    display: inline-flex; align-items: center; gap: 6px;
    min-height: 44px; padding: 0 16px; border-radius: 8px;
    font-family: var(--font-main); font-size: 14px; font-weight: 600;
    cursor: pointer; transition: all var(--transition);
    border: none; white-space: nowrap;
  }
  .btn-primary {
    background: var(--blue-500); color: #fff;
  }
  .btn-primary:hover { background: #00256f; }
  .btn-outline {
    background: transparent; color: var(--slate-600);
    border: 1px solid var(--slate-200);
  }
  .btn-outline:hover { background: var(--slate-50); border-color: var(--slate-300); color: var(--slate-700); }
  .btn-ghost {
    background: transparent; color: var(--slate-500); border: none;
  }
  .btn-ghost:hover { background: var(--slate-100); color: var(--slate-700); }
  .btn-danger-outline {
    background: transparent; color: var(--red-500);
    border: 1px solid currentColor;
  }
  .btn-danger-outline:hover { background: var(--red-100); }
  .btn-icon { width: 32px; height: 32px; padding: 0; justify-content: center; }

  /* Search & Filter Bar */
  .filter-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .search-input-wrap { position: relative; flex: 1; min-width: 220px; max-width: 380px; }
  .search-icon { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--slate-500); pointer-events: none; }
  .search-input {
    width: 100%; min-height: 44px; padding: 0 12px 0 38px;
    border: 1px solid var(--slate-300); border-radius: var(--radius-sm);
    font-family: var(--font-main); font-size: 14px; color: var(--slate-800);
    background: #fff; outline: none;
    transition: border-color var(--transition), box-shadow var(--transition);
  }
  .search-input:focus { border-color: var(--blue-400); box-shadow: 0 0 0 3px rgba(37,99,235,0.1); background: #fff; }
  .search-input::placeholder { color: var(--slate-500); }

  .filter-chip {
    min-height: 40px; padding: 0 14px; border-radius: 20px; font-size: 14px; font-weight: 500; white-space: nowrap;
    cursor: pointer; transition: all var(--transition); border: 1px solid var(--slate-300);
    background: #fff; color: var(--slate-700); font-family: var(--font-main);
  }
  .filter-chip:hover { background: var(--slate-200); color: var(--slate-700); }
  .filter-chip.active { background: var(--navy-900); color: #fff; border-color: var(--navy-900); }

  /* Loading */
  @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
  .skeleton {
    background: linear-gradient(90deg, var(--slate-200) 25%, var(--slate-100) 50%, var(--slate-200) 75%);
    background-size: 200% 100%;
    animation: shimmer 1.5s infinite;
    border-radius: var(--radius-sm);
  }

  .cell-strong { font-weight: 600; color: var(--slate-800); }

  /* Recharts custom */
  .recharts-tooltip-wrapper .recharts-default-tooltip {
    border: 1px solid var(--slate-200) !important;
    border-radius: var(--radius-sm) !important;
    box-shadow: var(--shadow-md) !important;
    font-family: var(--font-main) !important;
    font-size: 12px !important;
  }

  /* Tablets and phones: the sidebar becomes a drawer. */
  @media (max-width: 1023px) {
    .aastu-sidebar, .aastu-sidebar.collapsed {
      width: min(280px, 84vw); z-index: 130; visibility: hidden; transform: translateX(-100%);
      transition: transform .2s ease, visibility .2s;
    }
    .aastu-sidebar.is-open { visibility: visible; transform: none; }
    .sidebar-backdrop.is-open { display: block; position: fixed; inset: 0; z-index: 120; background: rgba(6,13,31,.55); }
    .sidebar-close, .topbar-menu { display: grid; }
    .sidebar-collapse { display: none; }
    .aastu-topbar, .aastu-topbar.sidebar-collapsed { left: 0; height: 58px; padding: 0 8px; }
    .aastu-main, .aastu-main.sidebar-collapsed { margin-left: 0; padding: 76px 18px 24px; }
    .topbar-title { font-size: 18px; }
    .topbar-profile-name { display: none; }
    .stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  }

  @media (max-width: 900px) {
    .aastu-main, .aastu-main.sidebar-collapsed { padding: 72px 12px 20px; }
    .topbar-notifications { position: fixed; top: 64px; left: 12px; right: 12px; width: auto; }
    .stat-card { padding: 13px 15px; }
    .stat-value { font-size: 24px; }
    .card-header { padding: 14px 16px; }
    .card-body { padding: 14px 10px; }
    .admin-filters { padding: 14px 16px; }
    .search-input-wrap { flex: 1 1 100%; max-width: none; }
    .chip-row { flex-wrap: nowrap !important; overflow-x: auto; margin: 0 -16px; padding: 0 16px 4px; }
    .chip-row > * { flex: 0 0 auto; }

    /* Each table row becomes a card with its column names beside the values. */
    table.data-table, table.data-table tbody { display: block; }
    table.data-table thead { display: none; }
    table.data-table tbody tr { display: block; padding: 13px 16px; border-bottom: 1px solid var(--slate-200); }
    table.data-table td, body.admin-dense table.data-table td {
      display: flex; justify-content: space-between; align-items: baseline; gap: 16px;
      padding: 3px 0; text-align: right; overflow-wrap: anywhere;
    }
    table.data-table td { max-width: none !important; }
    table.data-table td[data-label]::before { content: attr(data-label); flex: 0 0 auto; color: var(--slate-600); text-align: left; }
    table.data-table td.cell-main { display: block; padding-bottom: 6px; text-align: left; font-size: 16px; }
    table.data-table td.cell-actions { display: block; padding-top: 8px; }
    .student-table tbody tr { position: relative; }
    .student-table td.cell-check { position: absolute; top: 22px; right: 16px; }
    .student-table td.cell-check input { width: 22px; height: 22px; }
    .student-table td.cell-main { padding-right: 44px; }
  }

  /* Fade-in */
  @keyframes fadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  .fade-up { animation: fadeUp 0.2s ease; }
`

// ─── Sub-components ───────────────────────────────────────────────────────────

function GlobalStyles() {
  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = globalCSS
    document.head.appendChild(style)
    return () => document.head.removeChild(style)
  }, [])
  return null
}

function Sidebar({ activeTab, onTab, collapsed, onToggle, open, onClose }) {
  return (
    <>
      <div className={`sidebar-backdrop${open ? ' is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`aastu-sidebar${collapsed ? ' collapsed' : ''}${open ? ' is-open' : ''}`}>
        <div className="sidebar-logo">
          {(!collapsed || open) && (
            <AASTULogo orientation="horizontal" showText={false} tone="onDark" className="logo-badge" />
          )}
          <button type="button" className="sidebar-close w-11 h-11 place-items-center rounded-lg" onClick={onClose} aria-label="Close menu">
            <X size={22} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Administration">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="sidebar-item"
              aria-current={activeTab === tab.id ? 'page' : undefined}
              aria-label={tab.label}
              title={collapsed ? tab.label : undefined}
              onClick={() => onTab(tab.id)}
            >
              <tab.Icon size={20} aria-hidden="true" />
              {(!collapsed || open) && <span>{tab.label}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-collapse">
          <button type="button" className="sidebar-item" onClick={onToggle} aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}>
            <PanelLeft size={20} aria-hidden="true" />
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>
    </>
  )
}

function Topbar({ user, onLogout, title, collapsed, onOpenMenu, onChangePassword }) {
  const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'AD'
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const dropdownRef = useRef(null)
  const notificationsRef = useRef(null)

  const loadNotifications = useCallback(async () => {
    try {
      const res = await API.get('/gate/notifications')
      setNotifications(Array.isArray(res.data) ? res.data : [])
    } catch {
      setNotifications([])
    }
  }, [])

  useEffect(() => {
    // Initial fetch + polling: this synchronises with a remote server, and the
    // setState happens in the promise callback rather than in the effect body.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadNotifications()
    const interval = setInterval(loadNotifications, 30000)
    return () => clearInterval(interval)
  }, [loadNotifications])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
      if (notificationsRef.current && !notificationsRef.current.contains(e.target)) {
        setNotificationsOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const toggleNotifications = async () => {
    const next = !notificationsOpen
    setNotificationsOpen(next)
    setDropdownOpen(false)
    if (next) {
      await loadNotifications()
      try {
        await API.post('/gate/notifications/mark-read')
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
      } catch { /* ignore */ }
    }
  }

  const unreadCount = notifications.filter(n => !n.isRead).length

  return (
    <header className={`aastu-topbar${collapsed ? ' sidebar-collapsed' : ''}`}>
      <button type="button" className="topbar-menu w-11 h-11 place-items-center rounded-lg text-slate-700" onClick={onOpenMenu} aria-label="Open menu">
        <Menu size={23} />
      </button>
      <h1 className="topbar-title truncate">{title}</h1>

      <div ref={notificationsRef} className="relative">
        <button
          type="button"
          className="ui-icon-btn"
          onClick={toggleNotifications}
          aria-expanded={notificationsOpen}
          aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        >
          <Bell size={21} />
          {unreadCount > 0 && <span className="topbar-badge" />}
        </button>
        {notificationsOpen && (
          <div className="topbar-popover topbar-notifications">
            <p className="px-4 py-3 border-b border-slate-200 font-bold">Notifications</p>
            {notifications.length === 0 ? (
              <p className="px-4 py-6 text-sm text-slate-600">No notifications yet.</p>
            ) : notifications.map(n => (
              <div key={n.id} className="px-4 py-3 border-b border-slate-100 text-sm">
                <p className={`font-semibold ${n.type === 'LAPTOP_STOLEN' ? 'text-rose-800' : 'text-slate-900'}`}>{n.title}</p>
                <p className="text-slate-600 break-words">{n.body}</p>
                <p className="text-slate-500 mt-0.5">{formatDateTime(n.createdAt)}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div ref={dropdownRef} className="relative">
        <button type="button" className="topbar-profile" onClick={() => setDropdownOpen(o => !o)} aria-expanded={dropdownOpen} aria-label="Account">
          <span className="topbar-avatar">{initials}</span>
          <span className="topbar-profile-name">{user?.name || 'Admin'}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
        {dropdownOpen && (
          <div className="topbar-popover w-60 p-1.5">
            <div className="px-3 py-2 text-sm">
              <p className="font-semibold text-slate-900">{user?.name || 'Admin'}</p>
              <p className="text-slate-600 break-all">{user?.email || 'Administrator'}</p>
            </div>
            <button type="button" className="ui-btn w-full !justify-start text-slate-700 hover:bg-slate-100" onClick={() => { setDropdownOpen(false); onChangePassword() }}>
              <KeyRound size={17} aria-hidden="true" /> Change password
            </button>
            <button type="button" className="ui-btn w-full !justify-start text-rose-700 hover:bg-rose-50" onClick={onLogout}>
              <LogOut size={17} aria-hidden="true" /> Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}

function ChangePasswordModal({ onClose }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match')
      return
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters')
      return
    }
    setLoading(true)
    try {
      await API.post('/auth/change-password', { currentPassword, newPassword })
      setSuccess('Password changed successfully')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal title="Change password" onClose={onClose} busy={loading}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {[
          { id: 'current', label: 'Current password', value: currentPassword, setter: setCurrentPassword, autoComplete: 'current-password' },
          { id: 'new', label: 'New password', value: newPassword, setter: setNewPassword, autoComplete: 'new-password' },
          { id: 'confirm', label: 'Repeat new password', value: confirmPassword, setter: setConfirmPassword, autoComplete: 'new-password' },
        ].map(({ id, label, value, setter, autoComplete }) => (
          <div key={id}>
            <label htmlFor={`password-${id}`} className="ui-label">{label}</label>
            <input
              id={`password-${id}`}
              type="password"
              value={value}
              onChange={e => setter(e.target.value)}
              autoComplete={autoComplete}
              required
              className="ui-input"
            />
          </div>
        ))}
        {error && <Alert>{error}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" className="ui-btn ui-btn-plain" onClick={onClose} disabled={loading}>{success ? 'Close' : 'Cancel'}</button>
          <button type="submit" className="ui-btn ui-btn-primary" disabled={loading}>{loading ? 'Saving…' : 'Save password'}</button>
        </div>
      </form>
    </Modal>
  )
}

function StatGrid({ items }) {
  return (
    <dl className="stat-grid">
      {items.map(({ label, value }) => (
        <div key={label} className="stat-card">
          <dt className="stat-label">{label}</dt>
          <dd className="stat-value">{value.toLocaleString()}</dd>
        </div>
      ))}
    </dl>
  )
}

function StatCards({ laptops, logs }) {
  const items = useMemo(() => [
    { label: 'Registered laptops', value: laptops.length },
    { label: 'On campus now', value: laptops.filter(l => l.is_in_campus).length },
    { label: 'Gate scans today', value: logs.filter(l => isToday(l.scanned_at)).length },
    { label: 'Gate scans in total', value: logs.length },
  ], [laptops, logs])

  return <StatGrid items={items} />
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

const CHART_COLORS = { primary: '#0033A0', secondary: '#0033A0', accent: '#0033A0', warm: '#0033A0' }

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '8px 12px', fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
      <p style={{ fontWeight: 600, color: '#334155', marginBottom: 3 }}>{label}</p>
      {payload.map(p => (
        <p key={p.dataKey}>{p.dataKey === 'count' ? 'Laptops' : 'Scans'}: <strong>{p.value}</strong></p>
      ))}
    </div>
  )
}

function OverviewTab({ chartData }) {
  const { hourly, daily, weekly, statusDistribution, topStudents } = chartData

  return (
    <div className="fade-up">
      <div className="content-card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
              <h2 className="card-title">Gate scans, last 24 hours</h2>
              <div className="card-subtitle">By hour, up to now</div>
          </div>
        </div>
        <div className="card-body">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={hourly} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
              <defs>
                <linearGradient id="scanGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="10%" stopColor={CHART_COLORS.primary} stopOpacity={0.15} />
                  <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="hour" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="scans" stroke={CHART_COLORS.primary} strokeWidth={2} fill="url(#scanGrad)" dot={false} activeDot={{ r: 4, fill: CHART_COLORS.primary }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="chart-grid-2">
        <div className="content-card">
          <div className="card-header">
            <div>
                <h2 className="card-title">Gate scans, last 7 days</h2>
                <div className="card-subtitle">By day</div>
            </div>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={daily} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="scans" fill={CHART_COLORS.accent} radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="content-card">
          <div className="card-header">
            <div>
                <h2 className="card-title">Campus Presence</h2>
                <div className="card-subtitle">Laptops on and off campus</div>
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={statusDistribution} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value"
                  label={({ value }) => (value > 0 ? value : '')} labelLine={false}
                >
                  {statusDistribution.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name) => [value, name]} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 14 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="chart-grid-2" style={{ marginTop: 20 }}>
        <div className="content-card">
          <div className="card-header">
            <div>
                <h2 className="card-title">Gate scans, last 4 weeks</h2>
                <div className="card-subtitle">By week</div>
            </div>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={weekly} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="scans" stroke={CHART_COLORS.warm} strokeWidth={2.5} dot={{ r: 5, fill: CHART_COLORS.warm, strokeWidth: 0 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="content-card">
          <div className="card-header">
            <div>
                <h2 className="card-title">Students with the most laptops</h2>
                <div className="card-subtitle">Number of registered laptops</div>
            </div>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={topStudents} layout="vertical" margin={{ top: 4, right: 20, bottom: 0, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill={CHART_COLORS.secondary} radius={[0, 4, 4, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Laptops Tab ──────────────────────────────────────────────────────────────

// ─── Time Range Filter ────────────────────────────────────────────────────────

const TIME_PRESETS = [
  { id: 'ALL',   label: 'Any time' },
  { id: 'TODAY', label: 'Today' },
  { id: '7D',    label: 'Last 7 days' },
  { id: '30D',   label: 'Last 30 days' },
  { id: 'CUSTOM', label: 'Choose dates' },
]

function getPresetRange(preset) {
  const now = new Date()
  if (preset === 'TODAY') {
    const start = new Date(now); start.setHours(0, 0, 0, 0)
    return { start, end: now }
  }
  if (preset === '7D') return { start: new Date(now - 7 * 86400000), end: now }
  if (preset === '30D') return { start: new Date(now - 30 * 86400000), end: now }
  return null
}

function TimeRangeFilter({ preset, onPreset, dateFrom, dateTo, onDateFrom, onDateTo }) {
  return (
    <div className="filter-bar chip-row">
      {TIME_PRESETS.map(p => (
        <button
          key={p.id}
          className={`filter-chip${preset === p.id ? ' active' : ''}`}
          onClick={() => onPreset(p.id)}
        >
          {p.label}
        </button>
      ))}
      {preset === 'CUSTOM' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={e => onDateFrom(e.target.value)}
            style={dateInputStyle}
          />
          <span>to</span>
          <input
            type="date"
            aria-label="To date"
            value={dateTo}
            onChange={e => onDateTo(e.target.value)}
            style={dateInputStyle}
          />
        </div>
      )}
    </div>
  )
}

const dateInputStyle = {
  minHeight: 40, padding: '0 10px', borderRadius: 8, border: '1px solid #cbd5e1',
  fontSize: 14, color: '#334155', fontFamily: 'inherit', outline: 'none',
  cursor: 'pointer',
}

function applyTimeFilter(items, dateField, preset, dateFrom, dateTo) {
  if (preset === 'ALL') return items
  if (preset === 'CUSTOM') {
    const start = dateFrom ? new Date(dateFrom + 'T00:00:00') : null
    const end   = dateTo   ? new Date(dateTo   + 'T23:59:59') : null
    return items.filter(item => {
      const d = new Date(item[dateField])
      if (start && d < start) return false
      if (end   && d > end)   return false
      return true
    })
  }
  const range = getPresetRange(preset)
  if (!range) return items
  return items.filter(item => {
    const d = new Date(item[dateField])
    return d >= range.start && d <= range.end
  })
}

function LaptopsTab({ laptops, onExport }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [timePreset, setTimePreset] = useState('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    const timeFiltered = applyTimeFilter(laptops, 'registered_at', timePreset, dateFrom, dateTo)
    return timeFiltered.filter(l => {
      const matchStatus = statusFilter === 'ALL' || (statusFilter === 'ON' ? l.is_in_campus : !l.is_in_campus)
      const matchSearch = !q || l.owner_name?.toLowerCase().includes(q) || l.brand?.toLowerCase().includes(q) || l.serial_number?.toLowerCase().includes(q) || l.student_id?.toLowerCase().includes(q)
      return matchStatus && matchSearch
    })
  }, [laptops, search, statusFilter, timePreset, dateFrom, dateTo])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const resetPage = () => setPage(1)

  return (
    <div className="content-card fade-up">
      <div className="card-header">
        <div>
            <h2 className="card-title">Registered Laptops</h2>
            <div className="card-subtitle">{filtered.length} of {laptops.length} devices shown</div>
        </div>
        <div className="card-actions">
          <button className="btn btn-outline" onClick={onExport}>Export CSV</button>
        </div>
      </div>

      {/* Filters row */}
      <div className="admin-filters">
        <div className="filter-bar">
          <div className="search-input-wrap">
            <Search size={17} className="search-icon" aria-hidden="true" />
            <input className="search-input" type="search" aria-label="Search" placeholder="Owner, ID, brand or serial" value={search}
              onChange={e => { setSearch(e.target.value); resetPage() }} />
          </div>
          <div className="filter-bar chip-row">
          {['ALL', 'ON', 'OFF'].map(v => (
            <button key={v} className={`filter-chip${statusFilter === v ? ' active' : ''}`}
              onClick={() => { setStatusFilter(v); resetPage() }}>
              {v === 'ALL' ? 'All laptops' : v === 'ON' ? 'On campus' : 'Off campus'}
            </button>
          ))}
          </div>
        </div>
        <TimeRangeFilter
          preset={timePreset} onPreset={v => { setTimePreset(v); resetPage() }}
          dateFrom={dateFrom} dateTo={dateTo}
          onDateFrom={v => { setDateFrom(v); resetPage() }}
          onDateTo={v => { setDateTo(v); resetPage() }}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="admin-empty">
          {search ? 'No laptops match your search.' : 'No laptops registered yet.'}
        </div>
      ) : (
        <>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  {['Owner', 'Student ID', 'Laptop', 'Serial', 'Campus', 'Security', 'Registered'].map(h => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map(laptop => (
                  <tr key={laptop.id}>
                    <td className="cell-main cell-strong">{laptop.owner_name}</td>
                    <td data-label="Student ID">{laptop.student_id || '—'}</td>
                    <td data-label="Laptop">{laptop.brand} {laptop.model}</td>
                    <td data-label="Serial">{laptop.serial_number}</td>
                    <td data-label="Campus">
                      <span className={`badge ${laptop.is_in_campus ? 'badge-blue' : 'badge-slate'}`}>
                        {laptop.is_in_campus ? 'On campus' : 'Off campus'}
                      </span>
                    </td>
                    <td data-label="Security"><SecurityBadge status={laptop.security_status} /></td>
                    <td data-label="Registered">{formatDate(laptop.registered_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} total={filtered.length} pageSize={PAGE_SIZE} onPage={setPage} />
        </>
      )}
    </div>
  )
}

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

function SecurityBadge({ status }) {
  if (status === 'STOLEN') return <span className="badge badge-red">Stolen</span>
  if (status === 'LOST') return <span className="badge badge-amber">Lost</span>
  return <span className="badge badge-green">No report</span>
}

function LostStolenReportsTab({ reports, onRecovered }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [timePreset, setTimePreset] = useState('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [recovering, setRecovering] = useState(null)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    const timeFiltered = applyTimeFilter(reports, 'reported_at', timePreset, dateFrom, dateTo)
    return timeFiltered.filter(r => {
      const matchStatus = statusFilter === 'ALL' || r.security_status === statusFilter
      const matchSearch = !q ||
        r.owner_name?.toLowerCase().includes(q) ||
        r.student_id?.toLowerCase().includes(q) ||
        r.brand?.toLowerCase().includes(q) ||
        r.model?.toLowerCase().includes(q) ||
        r.serial_number?.toLowerCase().includes(q) ||
        r.report_reason?.toLowerCase().includes(q)
      return matchStatus && matchSearch
    })
  }, [reports, search, statusFilter, timePreset, dateFrom, dateTo])

  return (
    <div className="content-card fade-up">
      <div className="card-header">
        <div>
            <h2 className="card-title">Lost & Stolen Reports</h2>
            <div className="card-subtitle">{filtered.length} of {reports.length} reports shown</div>
        </div>
      </div>

      <div className="admin-filters">
        <div className="filter-bar">
          <div className="search-input-wrap">
            <Search size={17} className="search-icon" aria-hidden="true" />
            <input className="search-input" type="search" aria-label="Search" placeholder="Owner, ID, serial or reason" value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="filter-bar chip-row">
          {['ALL', 'LOST', 'STOLEN', 'ACTIVE'].map(v => (
            <button key={v} className={`filter-chip${statusFilter === v ? ' active' : ''}`}
              onClick={() => setStatusFilter(v)}>
              {{ ALL: 'All reports', LOST: 'Lost', STOLEN: 'Stolen', ACTIVE: 'Recovered' }[v]}
            </button>
          ))}
          </div>
        </div>
        <TimeRangeFilter
          preset={timePreset}
          onPreset={setTimePreset}
          dateFrom={dateFrom}
          dateTo={dateTo}
          onDateFrom={setDateFrom}
          onDateTo={setDateTo}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="admin-empty">
          No lost or stolen reports match this view.
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                {['Laptop', 'Status', 'Owner', 'Student ID', 'Serial', 'Reason', 'Reported', 'Recovered', ''].map(h => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {filtered.map(report => (
                <tr key={report.id}>
                  <td className="cell-main cell-strong">{report.brand} {report.model}</td>
                  <td data-label="Status">
                    {report.security_status === 'ACTIVE'
                      ? <span className="badge badge-green">Recovered</span>
                      : <SecurityBadge status={report.security_status} />}
                  </td>
                  <td data-label="Owner">{report.owner_name}</td>
                  <td data-label="Student ID">{report.student_id || '—'}</td>
                  <td data-label="Serial">{report.serial_number}</td>
                  <td data-label="Reason" style={{ maxWidth: 260 }}>{report.report_reason || '—'}</td>
                  <td data-label="Reported">{report.reported_at ? formatDateTime(report.reported_at) : '—'}</td>
                  <td data-label="Recovered">{report.recovered_at ? formatDateTime(report.recovered_at) : '—'}</td>
                  <td className="cell-actions">
                    {report.security_status !== 'ACTIVE' && (
                      <button type="button" className="ui-btn ui-btn-plain w-full" onClick={() => setRecovering(report)}>
                        Mark recovered
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {recovering && (
        <RecoverModal
          report={recovering}
          onClose={() => setRecovering(null)}
          onRecovered={() => { setRecovering(null); onRecovered() }}
        />
      )}
    </div>
  )
}

function RecoverModal({ report, onClose, onRecovered }) {
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await API.post(`/laptops/${report.id}/recover`, { note: note.trim() })
      onRecovered()
    } catch (err) {
      setError(err.response?.data?.message || 'The laptop could not be marked as recovered.')
      setSaving(false)
    }
  }

  return (
    <Modal title="Mark as recovered" onClose={onClose} busy={saving}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-slate-700">
          The {report.brand} {report.model} of {report.owner_name} can use the gate again.
        </p>
        <div>
          <label htmlFor="recover-note" className="ui-label">Note for the record</label>
          <textarea id="recover-note" className="ui-input py-2.5" rows={3} value={note} onChange={e => setNote(e.target.value)} />
        </div>
        {error && <Alert>{error}</Alert>}
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" className="ui-btn ui-btn-plain" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="ui-btn ui-btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Mark recovered'}</button>
        </div>
      </form>
    </Modal>
  )
}

// ─── Logs Tab ─────────────────────────────────────────────────────────────────

const LOG_EVENTS = {
  ENTRY: { label: 'Entry', badge: 'badge-blue' },
  EXIT: { label: 'Exit', badge: 'badge-amber' },
  DENIED: { label: 'Denied', badge: 'badge-red' },
}

function logEvent(log) {
  if (LOG_EVENTS[log.action]) return log.action
  return log.scan_type === 'IN' ? 'ENTRY' : 'EXIT'
}

/** Guest and student records keep the owner and device in different fields. */
function logDevice(log) {
  return log.type === 'guest'
    ? { owner: log.guest_name, brand: log.guest_brand, serial: log.guest_serial }
    : { owner: log.owner_name, brand: log.brand, serial: log.serial_number }
}

function LogsTab({ logs }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [timePreset, setTimePreset] = useState('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    const timeFiltered = applyTimeFilter(logs, 'scanned_at', timePreset, dateFrom, dateTo)
    return timeFiltered.filter(l => {
      const matchType   = filter === 'ALL' || logEvent(l) === filter
      const matchSearch = !q || [...Object.values(logDevice(l)), l.scanned_by_name].some(value => value?.toLowerCase().includes(q))
      return matchType && matchSearch
    })
  }, [logs, search, filter, timePreset, dateFrom, dateTo])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const resetPage = () => setPage(1)

  return (
    <div className="content-card fade-up">
      <div className="card-header">
        <div>
            <h2 className="card-title">Gate Scan History</h2>
            <div className="card-subtitle">{filtered.length} of {logs.length} scan events shown</div>
        </div>
      </div>

      {/* Filters row */}
      <div className="admin-filters">
        <div className="filter-bar">
          <div className="search-input-wrap">
            <Search size={17} className="search-icon" aria-hidden="true" />
            <input className="search-input" type="search" aria-label="Search" placeholder="Owner, device, serial or guard" value={search}
              onChange={e => { setSearch(e.target.value); resetPage() }} />
          </div>
          <div className="filter-bar chip-row">
          {['ALL', 'ENTRY', 'EXIT', 'DENIED'].map(v => (
            <button key={v} className={`filter-chip${filter === v ? ' active' : ''}`}
              onClick={() => { setFilter(v); resetPage() }}>
              {v === 'ALL' ? 'All events' : LOG_EVENTS[v].label}
            </button>
          ))}
          </div>
        </div>
        <TimeRangeFilter
          preset={timePreset} onPreset={v => { setTimePreset(v); resetPage() }}
          dateFrom={dateFrom} dateTo={dateTo}
          onDateFrom={v => { setDateFrom(v); resetPage() }}
          onDateTo={v => { setDateTo(v); resetPage() }}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="admin-empty">
          {search || filter !== 'ALL' ? 'No records match your filter.' : 'No scan events yet.'}
        </div>
      ) : (
        <>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  {['Owner', 'Event', 'Time', 'Device', 'Serial', 'Guard'].map(h => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map(log => {
                  const device = logDevice(log)
                  return (
                    <tr key={log.id}>
                      <td className="cell-main cell-strong">
                        {device.owner || '—'}{log.type === 'guest' ? ' (guest)' : ''}
                      </td>
                      <td data-label="Event">
                        <span className={`badge ${LOG_EVENTS[logEvent(log)].badge}`}>{LOG_EVENTS[logEvent(log)].label}</span>
                      </td>
                      <td data-label="Time">{formatDateTime(log.scanned_at)}</td>
                      <td data-label="Device">{device.brand || '—'}</td>
                      <td data-label="Serial">{device.serial || '—'}</td>
                      <td data-label="Guard">{log.scanned_by_name || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} total={filtered.length} pageSize={PAGE_SIZE} onPage={setPage} />
        </>
      )}
    </div>
  )
}

// ─── Analytics Tab (reuses chart data in alternate layout) ────────────────────

function AnalyticsTab({ chartData, logs }) {
  const today = logs.filter(l => isToday(l.scanned_at))
  const lastWeek = chartData.daily.reduce((sum, day) => sum + day.scans, 0)

  return (
    <div className="fade-up">
      <StatGrid
        items={[
          { label: 'Entries today', value: today.filter(l => logEvent(l) === 'ENTRY').length },
          { label: 'Exits today', value: today.filter(l => logEvent(l) === 'EXIT').length },
          { label: 'Scans in 7 days', value: lastWeek },
          { label: 'Average per day', value: Math.round((lastWeek / 7) * 10) / 10 },
        ]}
      />

      <div className="content-card">
        <div className="card-header">
          <div>
              <h2 className="card-title">Busiest hours</h2>
              <div className="card-subtitle">Gate scans in the last 24 hours</div>
          </div>
        </div>
        <div className="card-body">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData.hourly} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="hour" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => [v, 'Scans']} />
              <Bar dataKey="scans" fill={CHART_COLORS.primary} radius={[4, 4, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

function ReportsTab({ laptops, logs, reports, chartData }) {
  const today = todayISO()
  const exportLogs = () => downloadCSV(
    `gate-logs-${today}.csv`,
    ['Date', 'Event', 'Type', 'Owner/Guest', 'Brand', 'Serial', 'Guard'],
    logs.map(l => [
      l.scanned_at ? new Date(l.scanned_at).toLocaleString() : '',
      l.action || l.scan_type,
      l.type || 'laptop',
      l.type === 'guest' ? l.guest_name : l.owner_name,
      l.type === 'guest' ? l.guest_brand : l.brand,
      l.type === 'guest' ? l.guest_serial : l.serial_number,
      l.scanned_by_name,
    ])
  )

  const exportLostStolen = () => downloadCSV(
    `lost-stolen-reports-${today}.csv`,
    ['Status', 'Owner', 'Student ID', 'Laptop', 'Serial', 'Reason', 'Reported', 'Recovered'],
    reports.map(r => [
      r.security_status,
      r.owner_name,
      r.student_id,
      `${r.brand} ${r.model}`,
      r.serial_number,
      r.report_reason,
      r.reported_at ? new Date(r.reported_at).toLocaleString() : '',
      r.recovered_at ? new Date(r.recovered_at).toLocaleString() : '',
    ])
  )

  const exportSummary = () => {
    const active = laptops.filter(l => (l.security_status || 'ACTIVE') === 'ACTIVE').length
    const lost = laptops.filter(l => l.security_status === 'LOST').length
    const stolen = laptops.filter(l => l.security_status === 'STOLEN').length
    downloadCSV(
      `security-summary-${today}.csv`,
      ['Metric', 'Value'],
      [
        ['Registered Laptops', laptops.length],
        ['On Campus Now', laptops.filter(l => l.is_in_campus).length],
        ['Gate Logs', logs.length],
        ['Lost Reports', lost],
        ['Stolen Reports', stolen],
        ['Active Devices', active],
        ['Scans Last 7 days', chartData?.daily?.reduce((sum, d) => sum + d.scans, 0) || 0],
      ]
    )
  }

  const cards = [
    { title: 'Laptop Registry', body: 'Every registered laptop with its owner, campus and security status.', action: () => exportLaptopsToCSV(laptops), button: 'Download laptops' },
    { title: 'Gate Activity', body: 'Every entry and exit with the guard and device.', action: exportLogs, button: 'Download gate log' },
    { title: 'Lost & Stolen', body: 'All reports with reasons, including recovered laptops.', action: exportLostStolen, button: 'Download reports' },
    { title: 'Security Summary', body: 'The main totals on one page.', action: exportSummary, button: 'Download summary' },
  ]

  return (
    <div className="content-card fade-up">
      <div className="card-header">
        <div>
            <h2 className="card-title">Reports</h2>
            <div className="card-subtitle">Download the current data as CSV files</div>
        </div>
      </div>
      <div style={{ padding: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))', gap: 16 }}>
        {cards.map(card => (
          <div key={card.title} style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#fff' }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>{card.title}</div>
            <div style={{ fontSize: 14, color: '#475569', lineHeight: 1.45 }}>{card.body}</div>
            <button className="btn btn-outline" style={{ marginTop: 16 }} onClick={card.action}>
              {card.button}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

function SettingsTab({ user, preferences, onPreference, onRefresh, onChangePassword, onLogout }) {
  return (
    <div className="content-card fade-up">
      <div className="card-header">
        <div>
            <h2 className="card-title">Settings</h2>
            <div className="card-subtitle">Your account and this dashboard</div>
        </div>
      </div>

      <div style={{ padding: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 18 }}>
        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18 }}>
          <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>Account</div>
          <div style={{ fontSize: 14, color: '#475569', marginBottom: 14 }}>
            Signed in as <strong>{user?.name || 'Admin'}</strong><br />
            {user?.email || 'No email available'}
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={onChangePassword}>Change Password</button>
            <button className="btn btn-outline" onClick={onLogout}>Sign Out</button>
          </div>
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18 }}>
          <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>Dashboard</div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, fontSize: 15, color: '#334155' }}>
            <input type="checkbox" checked={preferences.adminAutoRefresh} onChange={e => onPreference('adminAutoRefresh', e.target.checked)} />
            Refresh the data every minute
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, fontSize: 15, color: '#334155', marginBottom: 8 }}>
            <input type="checkbox" checked={preferences.adminDenseTables} onChange={e => onPreference('adminDenseTables', e.target.checked)} />
            Compact tables
          </label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-outline" onClick={onRefresh}>Refresh Data</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Shared ───────────────────────────────────────────────────────────────────

function LoadingSkeleton() {
  return (
    <div aria-label="Loading">
      <div className="stat-grid">
        {[0, 1, 2, 3].map(i => <div key={i} style={{ height: 86 }} className="skeleton" />)}
      </div>
      <div style={{ height: 320 }} className="skeleton" />
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab]         = useState('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [showUploadModal, setShowUploadModal]   = useState(false)
  const [showPhotoUploadModal, setShowPhotoUploadModal] = useState(false)
  const [showAddStudentModal, setShowAddStudentModal] = useState(false)
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false)
  const [studentsKey, setStudentsKey]     = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [preferences, setPreferences] = useState(() => ({
    adminAutoRefresh: localStorage.getItem('adminAutoRefresh') === 'true',
    adminDenseTables: localStorage.getItem('adminDenseTables') === 'true',
  }))

  const { laptops, logs, reports, loading, error, refetch } = useDashboardData()

  const chartData = useMemo(() => buildChartData(logs, laptops), [logs, laptops])

  useEffect(() => {
    document.body.classList.toggle('admin-dense', preferences.adminDenseTables)
    return () => document.body.classList.remove('admin-dense')
  }, [preferences.adminDenseTables])

  useEffect(() => {
    if (!preferences.adminAutoRefresh) return undefined
    const interval = setInterval(refetch, 60000)
    return () => clearInterval(interval)
  }, [preferences.adminAutoRefresh, refetch])

  useEffect(() => {
    if (!menuOpen) return undefined
    const handleKeyDown = (e) => { if (e.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  const handlePreference = (key, value) => {
    localStorage.setItem(key, String(value))
    setPreferences(current => ({ ...current, [key]: value }))
  }

  const handleTab = (tab) => {
    setActiveTab(tab)
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }

  const handleLogout = () => { logout(); navigate('/login') }
  // Export laptops for the laptops tab
  const handleExportLaptops = useCallback(() => exportLaptopsToCSV(laptops), [laptops])

  const current = TABS.find(tab => tab.id === activeTab)

  return (
    <>
      <GlobalStyles />

      <Sidebar
        activeTab={activeTab}
        onTab={handleTab}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(c => !c)}
      />

      <Topbar
        user={user}
        onLogout={handleLogout}
        title={current.title}
        collapsed={sidebarCollapsed}
        onOpenMenu={() => setMenuOpen(true)}
        onChangePassword={() => setShowChangePasswordModal(true)}
      />

      <main className={`aastu-main${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
        {error && <div className="mb-4"><Alert onRetry={refetch}>{error}</Alert></div>}

        {/* Tab Content */}
        {loading ? <LoadingSkeleton /> : (
          <>
            {activeTab === 'overview'  && (
              <>
                <StatCards laptops={laptops} logs={logs} />
                <OverviewTab chartData={chartData} />
              </>
            )}
            {activeTab === 'laptops'   && <LaptopsTab laptops={laptops} onExport={handleExportLaptops} />}
            {activeTab === 'lostStolen' && <LostStolenReportsTab reports={reports} onRecovered={refetch} />}
            {activeTab === 'logs'      && <LogsTab logs={logs} />}
            {activeTab === 'analytics' && <AnalyticsTab chartData={chartData} logs={logs} />}
            {activeTab === 'reports'   && <ReportsTab laptops={laptops} logs={logs} reports={reports} chartData={chartData} />}
            {activeTab === 'settings'  && (
              <SettingsTab
                user={user}
                preferences={preferences}
                onPreference={handlePreference}
                onRefresh={refetch}
                onChangePassword={() => setShowChangePasswordModal(true)}
                onLogout={handleLogout}
              />
            )}
            {activeTab === 'students'  && (
              <div className="content-card fade-up">
                <div className="card-header">
                  <div>
                      <h2 className="card-title">All students</h2>
                      <div className="card-subtitle">Records, photos and laptops</div>
                  </div>
                  <div className="card-actions">
                    <button type="button" className="ui-btn ui-btn-primary" onClick={() => setShowAddStudentModal(true)}>
                      <Plus size={17} aria-hidden="true" /> Add student
                    </button>
                  </div>
                </div>
                <div>
                  <StudentsTab
                    key={studentsKey}
                    onUploadFile={() => setShowUploadModal(true)}
                    onUploadPhotos={() => setShowPhotoUploadModal(true)}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {showChangePasswordModal && (
        <ChangePasswordModal onClose={() => setShowChangePasswordModal(false)} />
      )}
      {showAddStudentModal && (
        <AddStudentModal
          onSuccess={() => setStudentsKey(k => k + 1)}
          onClose={() => setShowAddStudentModal(false)}
        />
      )}
      {showUploadModal && (
        <BulkUploadModal
          onSuccess={() => setStudentsKey(k => k + 1)}
          onClose={() => setShowUploadModal(false)}
        />
      )}
      {showPhotoUploadModal && (
        <BulkPhotoUploadModal
          onSuccess={() => setStudentsKey(k => k + 1)}
          onClose={() => setShowPhotoUploadModal(false)}
        />
      )}
    </>
  )
}
