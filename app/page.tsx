'use client'

import { useState, useCallback, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { FiMail, FiMessageSquare, FiSearch, FiUsers, FiBarChart2, FiPlus, FiCheck, FiClock, FiAlertTriangle, FiInbox, FiChevronRight, FiRefreshCw, FiActivity, FiX, FiChevronDown, FiChevronUp, FiUser, FiGrid } from 'react-icons/fi'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

// ─── Constants ─────────────────────────────────────────────────────────────────

const MANAGER_AGENT_ID = '6990528bf08787f6b6a41af9'
const SUB_AGENT_IDS = {
  priorityClassifier: '6990525f7db6592ef2dc726f',
  assignmentEngine: '6990525f5a597fb7f726faae',
}

// ─── Types ─────────────────────────────────────────────────────────────────────

interface IncomingTicket {
  id: string
  subject: string
  channel: 'email' | 'chat'
  message: string
  timestamp: string
  customer: string
  email: string
}

interface TeamMember {
  id: string
  name: string
  role: string
  seniority: 'senior' | 'mid' | 'junior'
  currentTickets: number
  maxTickets: number
  status: 'available' | 'busy'
  email: string
}

interface AssignedTicket {
  id: string
  ticketId: string
  subject: string
  channel: string
  priorityLevel: string
  priorityConfidence: number
  priorityReasoning: string
  assignedAgentName: string
  assignedAgentId: string
  assignmentReasoning: string
  agentSeniority: string
  status: string
  processingSummary: string
  customer: string
  timestamp: string
}

type ActiveView = 'dashboard' | 'team' | 'analytics'
type ChannelFilter = 'all' | 'email' | 'chat'

// ─── Initial Data ──────────────────────────────────────────────────────────────

const INITIAL_TICKETS: IncomingTicket[] = [
  { id: 'TKT-001', subject: 'Production database is down - urgent!', channel: 'email', message: 'Our production database has been unresponsive for 30 minutes. All customer-facing services are affected. This is causing significant revenue loss.', timestamp: '2 min ago', customer: 'John Davis', email: 'john@acmecorp.com' },
  { id: 'TKT-002', subject: 'How to reset my password?', channel: 'chat', message: 'Hi, I forgot my password and need help resetting it. Can you guide me through the process?', timestamp: '5 min ago', customer: 'Sarah Miller', email: 'sarah@example.com' },
  { id: 'TKT-003', subject: 'Feature request: Dark mode', channel: 'email', message: 'Would love to see a dark mode option in the application. It would be great for working late hours.', timestamp: '12 min ago', customer: 'Alex Chen', email: 'alex@techstart.io' },
  { id: 'TKT-004', subject: 'Billing discrepancy on last invoice', channel: 'email', message: 'I noticed I was charged twice for the premium plan this month. I need this resolved immediately as it is affecting our budget.', timestamp: '18 min ago', customer: 'Maria Garcia', email: 'maria@bigclient.com' },
  { id: 'TKT-005', subject: 'Cannot access dashboard after update', channel: 'chat', message: 'Since the latest update, I get a 403 error when trying to access my dashboard. This is blocking my entire team from working.', timestamp: '25 min ago', customer: 'Tom Wilson', email: 'tom@enterprise.co' },
  { id: 'TKT-006', subject: 'Feedback on new UI changes', channel: 'chat', message: 'Just wanted to say the new UI looks great! One suggestion though - could the font size be a bit larger?', timestamp: '32 min ago', customer: 'Emma Johnson', email: 'emma@freelance.dev' },
]

const INITIAL_TEAM: TeamMember[] = [
  { id: 'AGT-SR-001', name: 'Sarah Chen', role: 'Support Lead', seniority: 'senior', currentTickets: 3, maxTickets: 8, status: 'available', email: 'sarah@company.com' },
  { id: 'AGT-SR-002', name: 'Michael Torres', role: 'Senior Engineer', seniority: 'senior', currentTickets: 5, maxTickets: 8, status: 'available', email: 'michael@company.com' },
  { id: 'AGT-MD-001', name: 'Priya Patel', role: 'Support Specialist', seniority: 'mid', currentTickets: 4, maxTickets: 6, status: 'available', email: 'priya@company.com' },
  { id: 'AGT-MD-002', name: 'James Kim', role: 'Support Specialist', seniority: 'mid', currentTickets: 2, maxTickets: 6, status: 'busy', email: 'james@company.com' },
  { id: 'AGT-JR-001', name: 'Lisa Wang', role: 'Support Associate', seniority: 'junior', currentTickets: 1, maxTickets: 4, status: 'available', email: 'lisa@company.com' },
  { id: 'AGT-JR-002', name: 'David Brown', role: 'Support Associate', seniority: 'junior', currentTickets: 0, maxTickets: 4, status: 'available', email: 'david@company.com' },
]

// ─── Helper Functions ──────────────────────────────────────────────────────────

function getPriorityColor(priority: string): string {
  switch (priority?.toLowerCase()) {
    case 'critical': return 'bg-red-500 text-white'
    case 'high': return 'bg-orange-500 text-white'
    case 'medium': return 'bg-amber-400 text-gray-900'
    case 'low': return 'bg-emerald-500 text-white'
    default: return 'bg-gray-400 text-white'
  }
}

function getPriorityDot(priority: string): string {
  switch (priority?.toLowerCase()) {
    case 'critical': return 'bg-red-500'
    case 'high': return 'bg-orange-500'
    case 'medium': return 'bg-amber-400'
    case 'low': return 'bg-emerald-500'
    default: return 'bg-gray-400'
  }
}

function getSeniorityBadge(seniority: string): string {
  switch (seniority?.toLowerCase()) {
    case 'senior': return 'bg-purple-100 text-purple-700 border border-purple-200'
    case 'mid': return 'bg-blue-100 text-blue-700 border border-blue-200'
    case 'junior': return 'bg-teal-100 text-teal-700 border border-teal-200'
    default: return 'bg-gray-100 text-gray-700 border border-gray-200'
  }
}

function getStatusColor(status: string): string {
  switch (status?.toLowerCase()) {
    case 'assigned': return 'text-emerald-600'
    case 'escalated': return 'text-red-600'
    case 'pending': return 'text-amber-600'
    default: return 'text-gray-600'
  }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// ─── Sidebar Component ─────────────────────────────────────────────────────────

function Sidebar({
  activeView,
  setActiveView,
  ticketCount,
  assignedCount,
}: {
  activeView: ActiveView
  setActiveView: (v: ActiveView) => void
  ticketCount: number
  assignedCount: number
}) {
  const navItems: { key: ActiveView; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: 'dashboard', label: 'Ticket Queue', icon: <FiInbox size={20} />, badge: ticketCount },
    { key: 'team', label: 'Team', icon: <FiUsers size={20} /> },
    { key: 'analytics', label: 'Analytics', icon: <FiBarChart2 size={20} />, badge: assignedCount },
  ]

  return (
    <div className="w-64 min-h-screen flex flex-col border-r border-border/50" style={{ background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(16px)' }}>
      <div className="p-5 border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
            <FiGrid size={18} className="text-white" />
          </div>
          <div>
            <h1 className="font-semibold text-base tracking-tight text-foreground">ServiceHub</h1>
            <p className="text-xs text-muted-foreground">Omni-Channel Support</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.key}
            onClick={() => setActiveView(item.key)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${activeView === item.key ? 'bg-primary text-white shadow-md shadow-primary/20' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}
          >
            {item.icon}
            <span className="flex-1 text-left">{item.label}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${activeView === item.key ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary'}`}>
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-border/50">
        <div className="p-3 rounded-xl bg-secondary/60 space-y-2">
          <p className="text-xs font-medium text-foreground">AI Agents</p>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span className="text-[11px] text-muted-foreground truncate">Ticket Router Manager</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span className="text-[11px] text-muted-foreground truncate">Priority Classifier</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span className="text-[11px] text-muted-foreground truncate">Assignment Engine</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Incoming Ticket Card ──────────────────────────────────────────────────────

function IncomingTicketCard({
  ticket,
  onProcess,
  isProcessing,
}: {
  ticket: IncomingTicket
  onProcess: () => void
  isProcessing: boolean
}) {
  return (
    <div className="p-4 rounded-xl border border-border/50 transition-all duration-200 hover:shadow-md" style={{ background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(16px)' }}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            {ticket.channel === 'email' ? (
              <FiMail size={14} className="text-blue-500 flex-shrink-0" />
            ) : (
              <FiMessageSquare size={14} className="text-emerald-500 flex-shrink-0" />
            )}
            <span className="text-xs font-medium text-muted-foreground">{ticket.id}</span>
            <span className="text-xs text-muted-foreground/60 ml-auto flex-shrink-0 flex items-center gap-1">
              <FiClock size={11} />
              {ticket.timestamp}
            </span>
          </div>
          <h3 className="font-semibold text-sm text-foreground truncate mb-1">{ticket.subject}</h3>
          <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{ticket.message}</p>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <FiUser size={11} />
              {ticket.customer}
            </span>
          </div>
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <button
          onClick={onProcess}
          disabled={isProcessing}
          className="flex items-center gap-2 px-3.5 py-1.5 bg-primary text-white rounded-lg text-xs font-medium transition-all duration-200 hover:bg-primary/90 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isProcessing ? (
            <>
              <FiRefreshCw size={13} className="animate-spin" />
              <span>Analyzing & Routing...</span>
            </>
          ) : (
            <>
              <FiChevronRight size={13} />
              <span>Process & Assign</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}

// ─── Assigned Ticket Card ──────────────────────────────────────────────────────

function AssignedTicketCard({ ticket }: { ticket: AssignedTicket }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="p-4 rounded-xl border border-border/50 transition-all duration-200 hover:shadow-md" style={{ background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(16px)' }}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide ${getPriorityColor(ticket.priorityLevel)}`}>
              {ticket.priorityLevel || 'Unknown'}
            </span>
            <span className={`text-xs font-medium ${getStatusColor(ticket.status)}`}>
              {ticket.status || 'Unknown'}
            </span>
            <span className="text-xs text-muted-foreground ml-auto flex-shrink-0">{ticket.ticketId}</span>
          </div>
          <h3 className="font-semibold text-sm text-foreground mb-1">{ticket.subject}</h3>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              {ticket.channel === 'email' ? <FiMail size={11} /> : <FiMessageSquare size={11} />}
              {ticket.channel}
            </span>
            <span className="flex items-center gap-1">
              <FiUser size={11} />
              {ticket.assignedAgentName || 'Unassigned'}
            </span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${getSeniorityBadge(ticket.agentSeniority)}`}>
              {ticket.agentSeniority}
            </span>
          </div>
          {ticket.priorityConfidence > 0 && (
            <div className="mt-2 flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground">Confidence:</span>
              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden max-w-[120px]">
                <div className={`h-full rounded-full ${getPriorityDot(ticket.priorityLevel)}`} style={{ width: `${(ticket.priorityConfidence ?? 0) * 100}%` }} />
              </div>
              <span className="text-[10px] font-medium text-foreground">{Math.round((ticket.priorityConfidence ?? 0) * 100)}%</span>
            </div>
          )}
        </div>
      </div>

      <button
        onClick={() => setExpanded(!expanded)}
        className="mt-2 flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors"
      >
        {expanded ? <FiChevronUp size={12} /> : <FiChevronDown size={12} />}
        {expanded ? 'Hide Details' : 'View Details'}
      </button>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-border/50 space-y-3">
          {ticket.priorityReasoning && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Priority Reasoning</p>
              <div className="text-xs text-foreground/80">{renderMarkdown(ticket.priorityReasoning)}</div>
            </div>
          )}
          {ticket.assignmentReasoning && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Assignment Reasoning</p>
              <div className="text-xs text-foreground/80">{renderMarkdown(ticket.assignmentReasoning)}</div>
            </div>
          )}
          {ticket.processingSummary && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Processing Summary</p>
              <div className="text-xs text-foreground/80">{renderMarkdown(ticket.processingSummary)}</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Dashboard View ────────────────────────────────────────────────────────────

function DashboardView({
  incomingTickets,
  assignedTickets,
  processingId,
  channelFilter,
  setChannelFilter,
  searchQuery,
  setSearchQuery,
  onProcessTicket,
  statusMessage,
}: {
  incomingTickets: IncomingTicket[]
  assignedTickets: AssignedTicket[]
  processingId: string | null
  channelFilter: ChannelFilter
  setChannelFilter: (f: ChannelFilter) => void
  searchQuery: string
  setSearchQuery: (q: string) => void
  onProcessTicket: (ticket: IncomingTicket) => void
  statusMessage: string
}) {
  const filteredTickets = useMemo(() => {
    return incomingTickets.filter((t) => {
      const matchesChannel = channelFilter === 'all' || t.channel === channelFilter
      const matchesSearch = !searchQuery || t.subject.toLowerCase().includes(searchQuery.toLowerCase()) || t.customer.toLowerCase().includes(searchQuery.toLowerCase()) || t.message.toLowerCase().includes(searchQuery.toLowerCase())
      return matchesChannel && matchesSearch
    })
  }, [incomingTickets, channelFilter, searchQuery])

  return (
    <div className="flex-1 flex gap-5 min-h-0">
      {/* Left: Incoming Queue */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground tracking-tight">Incoming Queue</h2>
            <p className="text-xs text-muted-foreground">{filteredTickets.length} ticket{filteredTickets.length !== 1 ? 's' : ''} waiting</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-1 max-w-xs">
            <FiSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search tickets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border/60 bg-white/60 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
            />
          </div>
          <div className="flex rounded-lg border border-border/60 overflow-hidden">
            {(['all', 'email', 'chat'] as ChannelFilter[]).map((f) => (
              <button
                key={f}
                onClick={() => setChannelFilter(f)}
                className={`px-3 py-1.5 text-xs font-medium transition-all ${channelFilter === f ? 'bg-primary text-white' : 'bg-white/60 text-muted-foreground hover:bg-secondary'}`}
              >
                {f === 'all' ? 'All' : f === 'email' ? 'Email' : 'Chat'}
              </button>
            ))}
          </div>
        </div>

        {/* Status Message */}
        {statusMessage && (
          <div className="mb-3 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20 text-xs text-primary font-medium flex items-center gap-2">
            <FiActivity size={13} />
            {statusMessage}
          </div>
        )}

        {/* Ticket List */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1" style={{ maxHeight: 'calc(100vh - 240px)' }}>
          {filteredTickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <FiInbox size={40} className="mb-3 opacity-40" />
              <p className="text-sm font-medium">No tickets in queue</p>
              <p className="text-xs mt-1">All caught up!</p>
            </div>
          ) : (
            filteredTickets.map((ticket) => (
              <IncomingTicketCard
                key={ticket.id}
                ticket={ticket}
                onProcess={() => onProcessTicket(ticket)}
                isProcessing={processingId === ticket.id}
              />
            ))
          )}
        </div>
      </div>

      {/* Right: Assigned Tickets */}
      <div className="w-[420px] flex flex-col min-w-0">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground tracking-tight">Assigned</h2>
            <p className="text-xs text-muted-foreground">{assignedTickets.length} processed</p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs text-muted-foreground">AI Active</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1" style={{ maxHeight: 'calc(100vh - 200px)' }}>
          {assignedTickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground" style={{ background: 'rgba(255,255,255,0.5)', backdropFilter: 'blur(8px)', borderRadius: '0.875rem' }}>
              <FiCheck size={40} className="mb-3 opacity-40" />
              <p className="text-sm font-medium">No assigned tickets yet</p>
              <p className="text-xs mt-1 text-center px-4">Click &quot;Process &amp; Assign&quot; on incoming tickets to route them</p>
            </div>
          ) : (
            assignedTickets.map((ticket) => (
              <AssignedTicketCard key={ticket.id} ticket={ticket} />
            ))
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Team Management View ──────────────────────────────────────────────────────

function TeamView({
  teamMembers,
  setTeamMembers,
}: {
  teamMembers: TeamMember[]
  setTeamMembers: React.Dispatch<React.SetStateAction<TeamMember[]>>
}) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [newAgent, setNewAgent] = useState({ name: '', email: '', seniority: 'junior' as 'senior' | 'mid' | 'junior', role: '' })

  const handleAddAgent = () => {
    if (!newAgent.name.trim() || !newAgent.email.trim() || !newAgent.role.trim()) return
    const maxMap: Record<string, number> = { senior: 8, mid: 6, junior: 4 }
    const newMember: TeamMember = {
      id: `AGT-${Date.now()}`,
      name: newAgent.name,
      role: newAgent.role,
      seniority: newAgent.seniority,
      currentTickets: 0,
      maxTickets: maxMap[newAgent.seniority] ?? 4,
      status: 'available',
      email: newAgent.email,
    }
    setTeamMembers((prev) => [...prev, newMember])
    setNewAgent({ name: '', email: '', seniority: 'junior', role: '' })
    setShowAddForm(false)
  }

  const toggleStatus = (id: string) => {
    setTeamMembers((prev) => prev.map((m) => m.id === id ? { ...m, status: m.status === 'available' ? 'busy' : 'available' } : m))
  }

  return (
    <div className="flex-1 flex flex-col">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground tracking-tight">Team Management</h2>
          <p className="text-xs text-muted-foreground">{teamMembers.length} agents on roster</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition-all hover:shadow-md"
        >
          {showAddForm ? <FiX size={15} /> : <FiPlus size={15} />}
          {showAddForm ? 'Cancel' : 'Add Agent'}
        </button>
      </div>

      {/* Add Agent Form */}
      {showAddForm && (
        <div className="mb-5 p-4 rounded-xl border border-border/50" style={{ background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(16px)' }}>
          <h3 className="text-sm font-semibold text-foreground mb-3">New Agent</h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Full Name"
              value={newAgent.name}
              onChange={(e) => setNewAgent((prev) => ({ ...prev, name: e.target.value }))}
              className="px-3 py-2 text-sm rounded-lg border border-border/60 bg-white/60 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <input
              type="email"
              placeholder="Email"
              value={newAgent.email}
              onChange={(e) => setNewAgent((prev) => ({ ...prev, email: e.target.value }))}
              className="px-3 py-2 text-sm rounded-lg border border-border/60 bg-white/60 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <input
              type="text"
              placeholder="Role (e.g., Support Specialist)"
              value={newAgent.role}
              onChange={(e) => setNewAgent((prev) => ({ ...prev, role: e.target.value }))}
              className="px-3 py-2 text-sm rounded-lg border border-border/60 bg-white/60 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <select
              value={newAgent.seniority}
              onChange={(e) => setNewAgent((prev) => ({ ...prev, seniority: e.target.value as 'senior' | 'mid' | 'junior' }))}
              className="px-3 py-2 text-sm rounded-lg border border-border/60 bg-white/60 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="junior">Junior</option>
              <option value="mid">Mid</option>
              <option value="senior">Senior</option>
            </select>
          </div>
          <div className="flex justify-end mt-3">
            <button
              onClick={handleAddAgent}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-xs font-medium hover:bg-primary/90 transition-all"
            >
              <FiCheck size={13} />
              Save Agent
            </button>
          </div>
        </div>
      )}

      {/* Team Table */}
      <div className="rounded-xl border border-border/50 overflow-hidden" style={{ background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(16px)' }}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border/50 bg-secondary/30">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Agent</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Role</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Seniority</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Workload</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {teamMembers.map((member) => (
                <tr key={member.id} className="border-b border-border/30 hover:bg-secondary/20 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xs">
                        {member.name.split(' ').map((n) => n[0]).join('')}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{member.name}</p>
                        <p className="text-xs text-muted-foreground">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-foreground">{member.role}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md uppercase ${getSeniorityBadge(member.seniority)}`}>
                      {member.seniority}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden max-w-[100px]">
                        <div
                          className={`h-full rounded-full transition-all ${member.currentTickets / member.maxTickets > 0.8 ? 'bg-red-500' : member.currentTickets / member.maxTickets > 0.5 ? 'bg-amber-400' : 'bg-emerald-500'}`}
                          style={{ width: `${(member.currentTickets / member.maxTickets) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground font-medium">{member.currentTickets}/{member.maxTickets}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${member.status === 'available' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                      <span className="text-xs text-foreground capitalize">{member.status}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => toggleStatus(member.id)}
                      className={`text-xs px-3 py-1 rounded-lg font-medium transition-all ${member.status === 'available' ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                    >
                      {member.status === 'available' ? 'Set Busy' : 'Set Available'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─── Analytics View ────────────────────────────────────────────────────────────

function AnalyticsView({
  assignedTickets,
  teamMembers,
  incomingCount,
}: {
  assignedTickets: AssignedTicket[]
  teamMembers: TeamMember[]
  incomingCount: number
}) {
  const totalTickets = assignedTickets.length + incomingCount

  const channelBreakdown = useMemo(() => {
    const emailCount = assignedTickets.filter((t) => t.channel === 'email').length
    const chatCount = assignedTickets.filter((t) => t.channel === 'chat').length
    return { email: emailCount, chat: chatCount }
  }, [assignedTickets])

  const priorityDistribution = useMemo(() => {
    const counts: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0 }
    assignedTickets.forEach((t) => {
      const p = (t.priorityLevel || 'medium').toLowerCase()
      if (counts[p] !== undefined) counts[p]++
    })
    return [
      { name: 'Critical', count: counts.critical, color: '#ef4444' },
      { name: 'High', count: counts.high, color: '#f97316' },
      { name: 'Medium', count: counts.medium, color: '#f59e0b' },
      { name: 'Low', count: counts.low, color: '#10b981' },
    ]
  }, [assignedTickets])

  const teamPerformance = useMemo(() => {
    const performance: Record<string, { name: string; handled: number; status: string }> = {}
    teamMembers.forEach((m) => {
      performance[m.id] = { name: m.name, handled: 0, status: m.status }
    })
    assignedTickets.forEach((t) => {
      if (t.assignedAgentId && performance[t.assignedAgentId]) {
        performance[t.assignedAgentId].handled++
      }
    })
    return Object.values(performance)
  }, [assignedTickets, teamMembers])

  const chartData = useMemo(() => {
    return teamPerformance.filter((p) => p.handled > 0).map((p) => ({
      name: p.name.split(' ')[0],
      tickets: p.handled,
    }))
  }, [teamPerformance])

  const avgConfidence = useMemo(() => {
    if (assignedTickets.length === 0) return 0
    const sum = assignedTickets.reduce((acc, t) => acc + (t.priorityConfidence ?? 0), 0)
    return Math.round((sum / assignedTickets.length) * 100)
  }, [assignedTickets])

  const pieData = priorityDistribution.filter((d) => d.count > 0)

  return (
    <div className="flex-1 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 120px)' }}>
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-foreground tracking-tight">Analytics</h2>
        <p className="text-xs text-muted-foreground">Real-time ticket routing insights</p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="p-4 rounded-xl border border-border/50" style={{ background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(16px)' }}>
          <div className="flex items-center gap-2 mb-2">
            <FiInbox size={16} className="text-primary" />
            <span className="text-xs font-medium text-muted-foreground">Tickets Today</span>
          </div>
          <p className="text-2xl font-bold text-foreground">{totalTickets}</p>
          <div className="flex gap-3 mt-1.5">
            <span className="text-xs text-muted-foreground flex items-center gap-1"><FiMail size={10} /> {channelBreakdown.email} email</span>
            <span className="text-xs text-muted-foreground flex items-center gap-1"><FiMessageSquare size={10} /> {channelBreakdown.chat} chat</span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border/50" style={{ background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(16px)' }}>
          <div className="flex items-center gap-2 mb-2">
            <FiClock size={16} className="text-primary" />
            <span className="text-xs font-medium text-muted-foreground">Avg. Assignment</span>
          </div>
          <p className="text-2xl font-bold text-foreground">~2.3s</p>
          <p className="text-xs text-muted-foreground mt-1.5">AI-powered routing</p>
        </div>

        <div className="p-4 rounded-xl border border-border/50" style={{ background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(16px)' }}>
          <div className="flex items-center gap-2 mb-2">
            <FiCheck size={16} className="text-primary" />
            <span className="text-xs font-medium text-muted-foreground">Processed</span>
          </div>
          <p className="text-2xl font-bold text-foreground">{assignedTickets.length}</p>
          <p className="text-xs text-muted-foreground mt-1.5">{incomingCount} remaining</p>
        </div>

        <div className="p-4 rounded-xl border border-border/50" style={{ background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(16px)' }}>
          <div className="flex items-center gap-2 mb-2">
            <FiActivity size={16} className="text-primary" />
            <span className="text-xs font-medium text-muted-foreground">AI Confidence</span>
          </div>
          <p className="text-2xl font-bold text-foreground">{avgConfidence > 0 ? `${avgConfidence}%` : '--'}</p>
          <p className="text-xs text-muted-foreground mt-1.5">Priority accuracy</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-2 gap-5 mb-6">
        {/* Priority Distribution */}
        <div className="p-5 rounded-xl border border-border/50" style={{ background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(16px)' }}>
          <h3 className="text-sm font-semibold text-foreground mb-4">Priority Distribution</h3>
          {assignedTickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
              <FiBarChart2 size={32} className="mb-2 opacity-40" />
              <p className="text-xs">Process tickets to see distribution</p>
            </div>
          ) : (
            <div className="flex gap-6">
              <div className="w-[160px] h-[160px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={2} dataKey="count">
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 flex flex-col justify-center space-y-2.5">
                {priorityDistribution.map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: item.color }} />
                    <span className="text-xs text-foreground flex-1">{item.name}</span>
                    <span className="text-xs font-semibold text-foreground">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Agent Performance Chart */}
        <div className="p-5 rounded-xl border border-border/50" style={{ background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(16px)' }}>
          <h3 className="text-sm font-semibold text-foreground mb-4">Agent Performance</h3>
          {chartData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
              <FiUsers size={32} className="mb-2 opacity-40" />
              <p className="text-xs">Process tickets to see performance</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(160 28% 88%)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(160 25% 40%)" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="hsl(160 25% 40%)" />
                <Tooltip contentStyle={{ borderRadius: '0.5rem', border: '1px solid hsl(160 28% 88%)', fontSize: '12px' }} />
                <Bar dataKey="tickets" fill="hsl(160 85% 35%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Team Performance Table */}
      <div className="rounded-xl border border-border/50 overflow-hidden" style={{ background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(16px)' }}>
        <div className="px-5 py-3 border-b border-border/50 bg-secondary/20">
          <h3 className="text-sm font-semibold text-foreground">Team Performance</h3>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-border/30">
              <th className="text-left px-5 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Agent</th>
              <th className="text-left px-5 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Tickets Handled</th>
              <th className="text-left px-5 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody>
            {teamPerformance.map((agent, idx) => (
              <tr key={idx} className="border-b border-border/20 hover:bg-secondary/10 transition-colors">
                <td className="px-5 py-2.5 text-sm text-foreground">{agent.name}</td>
                <td className="px-5 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min((agent.handled / Math.max(assignedTickets.length, 1)) * 100, 100)}%` }} />
                    </div>
                    <span className="text-xs font-medium text-foreground">{agent.handled}</span>
                  </div>
                </td>
                <td className="px-5 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${agent.status === 'available' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    <span className="text-xs text-foreground capitalize">{agent.status}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Sample Data Toggle ────────────────────────────────────────────────────────

function SampleDataToggle({
  enabled,
  onChange,
}: {
  enabled: boolean
  onChange: (val: boolean) => void
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="text-xs text-muted-foreground font-medium">Sample Data</span>
      <button
        onClick={() => onChange(!enabled)}
        className={`relative w-9 h-5 rounded-full transition-all duration-200 ${enabled ? 'bg-primary' : 'bg-muted'}`}
      >
        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-200 ${enabled ? 'left-[18px]' : 'left-0.5'}`} />
      </button>
    </div>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function Page() {
  const [activeView, setActiveView] = useState<ActiveView>('dashboard')
  const [incomingTickets, setIncomingTickets] = useState<IncomingTicket[]>(INITIAL_TICKETS)
  const [assignedTickets, setAssignedTickets] = useState<AssignedTicket[]>([])
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(INITIAL_TEAM)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [sampleDataEnabled, setSampleDataEnabled] = useState(false)

  const SAMPLE_ASSIGNED: AssignedTicket[] = useMemo(() => [
    {
      id: 'A1', ticketId: 'TKT-S01', subject: 'Server outage in US-East region', channel: 'email',
      priorityLevel: 'critical', priorityConfidence: 0.97,
      priorityReasoning: 'Production outage affecting multiple customers with significant revenue impact. Keywords: outage, production, down.',
      assignedAgentName: 'Sarah Chen', assignedAgentId: 'AGT-SR-001',
      assignmentReasoning: 'Senior agent with expertise in infrastructure incidents and lowest current workload among senior staff.',
      agentSeniority: 'senior', status: 'escalated',
      processingSummary: 'Critical ticket escalated to senior agent Sarah Chen for immediate handling. Infrastructure outage requires urgent attention.',
      customer: 'Mike Reynolds', timestamp: '1 min ago',
    },
    {
      id: 'A2', ticketId: 'TKT-S02', subject: 'Need help with API integration', channel: 'chat',
      priorityLevel: 'medium', priorityConfidence: 0.82,
      priorityReasoning: 'Technical question about API integration. Not blocking but requires technical knowledge.',
      assignedAgentName: 'Priya Patel', assignedAgentId: 'AGT-MD-001',
      assignmentReasoning: 'Mid-level specialist with strong technical background in API support.',
      agentSeniority: 'mid', status: 'assigned',
      processingSummary: 'Medium priority ticket assigned to Priya Patel. API integration support within expected scope.',
      customer: 'Lisa Park', timestamp: '4 min ago',
    },
    {
      id: 'A3', ticketId: 'TKT-S03', subject: 'Subscription cancellation request', channel: 'email',
      priorityLevel: 'high', priorityConfidence: 0.88,
      priorityReasoning: 'Customer retention risk. Enterprise-level account requesting cancellation requires careful handling.',
      assignedAgentName: 'Michael Torres', assignedAgentId: 'AGT-SR-002',
      assignmentReasoning: 'Senior engineer experienced in customer retention and account management.',
      agentSeniority: 'senior', status: 'assigned',
      processingSummary: 'High priority retention case assigned to Michael Torres. Enterprise account requires senior handling.',
      customer: 'Rachel Adams', timestamp: '8 min ago',
    },
  ], [])

  const handleSampleDataToggle = useCallback((val: boolean) => {
    setSampleDataEnabled(val)
    if (val) {
      setAssignedTickets(SAMPLE_ASSIGNED)
    } else {
      setAssignedTickets([])
    }
  }, [SAMPLE_ASSIGNED])

  const handleProcessTicket = useCallback(async (ticket: IncomingTicket) => {
    if (processingId) return
    setProcessingId(ticket.id)
    setStatusMessage(`Routing ticket ${ticket.id}: Classifying priority & finding best agent...`)

    try {
      const availableTeam = teamMembers.filter((m) => m.status === 'available' && m.currentTickets < m.maxTickets)

      const message = `Process this customer ticket and assign it to the best available agent.

Ticket Details:
- Ticket ID: ${ticket.id}
- Subject: ${ticket.subject}
- Channel: ${ticket.channel}
- Customer Name: ${ticket.customer}
- Customer Email: ${ticket.email}
- Customer Message: ${ticket.message}
- Timestamp: ${ticket.timestamp}

Available Team Members:
${JSON.stringify(availableTeam.map((m) => ({
  id: m.id,
  name: m.name,
  role: m.role,
  seniority: m.seniority,
  currentTickets: m.currentTickets,
  maxTickets: m.maxTickets,
})), null, 2)}

Please classify the priority and assign to the most appropriate agent based on their seniority, expertise, and current workload.`

      const result = await callAIAgent(message, MANAGER_AGENT_ID)

      if (result?.success) {
        const agentResult = result?.response?.result
        const newAssigned: AssignedTicket = {
          id: `assigned-${Date.now()}`,
          ticketId: agentResult?.ticket_id ?? ticket.id,
          subject: agentResult?.ticket_subject ?? ticket.subject,
          channel: agentResult?.ticket_channel ?? ticket.channel,
          priorityLevel: agentResult?.priority_level ?? 'medium',
          priorityConfidence: agentResult?.priority_confidence ?? 0,
          priorityReasoning: agentResult?.priority_reasoning ?? '',
          assignedAgentName: agentResult?.assigned_agent_name ?? 'Unassigned',
          assignedAgentId: agentResult?.assigned_agent_id ?? '',
          assignmentReasoning: agentResult?.assignment_reasoning ?? '',
          agentSeniority: agentResult?.agent_seniority ?? '',
          status: agentResult?.status ?? 'assigned',
          processingSummary: agentResult?.processing_summary ?? '',
          customer: ticket.customer,
          timestamp: ticket.timestamp,
        }

        setAssignedTickets((prev) => [newAssigned, ...prev])
        setIncomingTickets((prev) => prev.filter((t) => t.id !== ticket.id))

        // Update team member workload
        if (newAssigned.assignedAgentId) {
          setTeamMembers((prev) =>
            prev.map((m) =>
              m.id === newAssigned.assignedAgentId
                ? { ...m, currentTickets: m.currentTickets + 1 }
                : m
            )
          )
        }

        setStatusMessage(`Ticket ${ticket.id} assigned to ${newAssigned.assignedAgentName} with ${newAssigned.priorityLevel} priority`)
        setTimeout(() => setStatusMessage(''), 5000)
      } else {
        setStatusMessage(`Failed to process ticket ${ticket.id}. Please try again.`)
        setTimeout(() => setStatusMessage(''), 5000)
      }
    } catch (err) {
      setStatusMessage(`Error processing ticket ${ticket.id}. Please try again.`)
      setTimeout(() => setStatusMessage(''), 5000)
    } finally {
      setProcessingId(null)
    }
  }, [processingId, teamMembers])

  return (
    <div className="flex h-screen font-sans" style={{ background: 'linear-gradient(135deg, hsl(160 40% 94%) 0%, hsl(180 35% 93%) 30%, hsl(160 35% 95%) 60%, hsl(140 40% 94%) 100%)', letterSpacing: '-0.01em', lineHeight: '1.55' }}>
      {/* Sidebar */}
      <Sidebar
        activeView={activeView}
        setActiveView={setActiveView}
        ticketCount={incomingTickets.length}
        assignedCount={assignedTickets.length}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/40" style={{ background: 'rgba(255,255,255,0.4)', backdropFilter: 'blur(12px)' }}>
          <div>
            <h1 className="text-xl font-bold text-foreground tracking-tight">
              {activeView === 'dashboard' && 'Ticket Queue'}
              {activeView === 'team' && 'Team Management'}
              {activeView === 'analytics' && 'Analytics'}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {activeView === 'dashboard' && 'Process and route incoming customer tickets'}
              {activeView === 'team' && 'Manage your support team roster and availability'}
              {activeView === 'analytics' && 'Monitor routing performance and team metrics'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <SampleDataToggle enabled={sampleDataEnabled} onChange={handleSampleDataToggle} />
            {activeView === 'dashboard' && (
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary/60">
                  <FiAlertTriangle size={12} className="text-amber-500" />
                  {incomingTickets.length} pending
                </span>
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-secondary/60">
                  <FiCheck size={12} className="text-emerald-500" />
                  {assignedTickets.length} assigned
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-6 overflow-hidden">
          {activeView === 'dashboard' && (
            <DashboardView
              incomingTickets={incomingTickets}
              assignedTickets={assignedTickets}
              processingId={processingId}
              channelFilter={channelFilter}
              setChannelFilter={setChannelFilter}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              onProcessTicket={handleProcessTicket}
              statusMessage={statusMessage}
            />
          )}
          {activeView === 'team' && (
            <TeamView teamMembers={teamMembers} setTeamMembers={setTeamMembers} />
          )}
          {activeView === 'analytics' && (
            <AnalyticsView
              assignedTickets={assignedTickets}
              teamMembers={teamMembers}
              incomingCount={incomingTickets.length}
            />
          )}
        </div>
      </div>
    </div>
  )
}
