import { useState, useEffect, useMemo } from 'react'
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal'
import DatePickerField from '../components/DatePickerField'
import api from '../utils/api'
import type { Page } from '../App'
import { useUser } from '../UserContext'
import {
  Calendar as CalendarIcon,
  Clock,
  Video,
  MapPin,
  Users,
  Bell,
  Plus,
  Search,
  Send,
  RefreshCw,
  CheckCircle2,
  XCircle,
  History,
  FileText,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Edit3,
  Trash2,
  X,
  Sparkles,
  List,
} from 'lucide-react'

type FilterTab = 'all' | 'upcoming' | 'today' | 'completed' | 'cancelled'
type ViewMode = 'list' | 'calendar' | 'history'
type CalendarMode = 'day' | 'week' | 'month'

export type MeetingType = 'Client Meeting' | 'Internal Meeting' | 'Demo' | 'Follow-up' | 'Review'
export type MeetingMode = 'Online' | 'Offline'
export type ReminderOption = '15 min' | '30 min' | '1 hour' | '1 day'
export type MeetingStatus = 'Scheduled' | 'Completed' | 'Cancelled' | 'Rescheduled'

export interface MeetingHistoryItem {
  action: string
  details: string
  timestamp: string
}

export interface MeetingRecord {
  id: string
  title: string
  meetingType: MeetingType
  relatedClient: string
  relatedLead: string
  meetingDate: string // YYYY-MM-DD
  startTime: string // HH:mm
  endTime: string // HH:mm
  meetingMode: MeetingMode
  meetingLink: string
  location: string
  assignedEmployee: string
  participants: string[]
  agenda: string
  reminder: ReminderOption
  status: MeetingStatus
  meetingNotes: string
  outcomes: string
  invitationSent: boolean
  history: MeetingHistoryItem[]
  createdAt?: string
}

interface MeetingsProps {
  onNavigate?: (page: Page) => void
}

const MEETING_TYPES: MeetingType[] = ['Client Meeting', 'Internal Meeting', 'Demo', 'Follow-up', 'Review']
const REMINDER_OPTIONS: ReminderOption[] = ['15 min', '30 min', '1 hour', '1 day']
const STATUS_OPTIONS: MeetingStatus[] = ['Scheduled', 'Completed', 'Cancelled', 'Rescheduled']

const LOCAL_META_KEY = 'nexora_meetings_extended_meta'

function getLocalMetaMap(): Record<string, Partial<MeetingRecord>> {
  try {
    const raw = localStorage.getItem(LOCAL_META_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveLocalMeta(id: string, patch: Partial<MeetingRecord>) {
  try {
    const map = getLocalMetaMap()
    map[id] = { ...(map[id] || {}), ...patch }
    localStorage.setItem(LOCAL_META_KEY, JSON.stringify(map))
  } catch {
    // ignore storage errors
  }
}

function removeLocalMeta(id: string) {
  try {
    const map = getLocalMetaMap()
    delete map[id]
    localStorage.setItem(LOCAL_META_KEY, JSON.stringify(map))
  } catch {
    // ignore
  }
}

function todayISO(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatDateReadable(iso: string): string {
  if (!iso) return '-'
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatTime12h(timeStr: string): string {
  if (!timeStr) return ''
  const [hStr, mStr] = timeStr.split(':')
  const h = Number(hStr)
  if (Number.isNaN(h)) return timeStr
  const suffix = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${mStr || '00'} ${suffix}`
}

function reminderToMinutes(rem: ReminderOption): number {
  switch (rem) {
    case '15 min': return 15
    case '30 min': return 30
    case '1 hour': return 60
    case '1 day': return 1440
    default: return 30
  }
}

function getMeetingDateTime(m: MeetingRecord): Date | null {
  if (!m.meetingDate) return null
  const timePart = m.startTime || '09:00'
  const dt = new Date(`${m.meetingDate}T${timePart}:00`)
  return Number.isNaN(dt.getTime()) ? null : dt
}

function computeDurationLabel(start: string, end: string): string {
  if (!start || !end) return '30 min'
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  if ([sh, sm, eh, em].some(Number.isNaN)) return '30 min'
  const diff = (eh * 60 + em) - (sh * 60 + sm)
  if (diff <= 0) return '30 min'
  if (diff >= 60) {
    const hrs = Math.floor(diff / 60)
    const mins = diff % 60
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs} hr${hrs > 1 ? 's' : ''}`
  }
  return `${diff} min`
}

function normalizeMeeting(raw: any): MeetingRecord {
  const local = getLocalMetaMap()[String(raw.id)] || {}
  const merged = { ...raw, ...local }
  const rawDate = merged.meetingDate || (typeof merged.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(merged.date) ? merged.date.slice(0, 10) : todayISO())
  const start = merged.startTime || merged.time || '10:00'
  const normalizedStart = /^\d{2}:\d{2}/.test(start) ? start.slice(0, 5) : '10:00'
  const end = merged.endTime || '10:30'
  const normalizedEnd = /^\d{2}:\d{2}/.test(end) ? end.slice(0, 5) : '10:30'

  return {
    id: String(merged.id),
    title: merged.title || 'Untitled Meeting',
    meetingType: (MEETING_TYPES.includes(merged.meetingType) ? merged.meetingType : (MEETING_TYPES.includes(merged.type) ? merged.type : 'Client Meeting')) as MeetingType,
    relatedClient: merged.relatedClient || merged.company || '',
    relatedLead: merged.relatedLead || '',
    meetingDate: rawDate,
    startTime: normalizedStart,
    endTime: normalizedEnd,
    meetingMode: (merged.meetingMode === 'Offline' ? 'Offline' : 'Online') as MeetingMode,
    meetingLink: merged.meetingLink || '',
    location: merged.location || '',
    assignedEmployee: merged.assignedEmployee || 'Sathishkumar A',
    participants: Array.isArray(merged.participants) ? merged.participants : [],
    agenda: merged.agenda || '',
    reminder: (REMINDER_OPTIONS.includes(merged.reminder) ? merged.reminder : '30 min') as ReminderOption,
    status: (STATUS_OPTIONS.includes(merged.status) ? merged.status : (merged.status === 'Upcoming' ? 'Scheduled' : 'Scheduled')) as MeetingStatus,
    meetingNotes: merged.meetingNotes || '',
    outcomes: merged.outcomes || '',
    invitationSent: Boolean(merged.invitationSent),
    history: Array.isArray(merged.history) ? merged.history : [],
    createdAt: merged.createdAt,
  }
}

const statusBadgeStyle: Record<MeetingStatus, { bg: string; color: string; border: string }> = {
  Scheduled: { bg: 'rgba(38, 155, 118, 0.14)', color: 'var(--color-secondary)', border: 'rgba(38, 155, 118, 0.34)' },
  Rescheduled: { bg: 'rgba(214, 154, 53, 0.14)', color: 'var(--color-warning)', border: 'rgba(214, 154, 53, 0.34)' },
  Completed: { bg: 'rgba(37, 134, 93, 0.14)', color: 'var(--color-success)', border: 'rgba(37, 134, 93, 0.34)' },
  Cancelled: { bg: 'rgba(217, 87, 87, 0.14)', color: 'var(--color-danger)', border: 'rgba(217, 87, 87, 0.34)' },
}

const typeBadgeColors: Record<MeetingType, string> = {
  'Client Meeting': 'var(--color-primary)',
  'Internal Meeting': 'var(--color-info)',
  Demo: 'var(--color-secondary)',
  'Follow-up': 'var(--color-highlight)',
  Review: 'var(--color-success)',
}

export default function Meetings({ onNavigate }: MeetingsProps) {
  const { profile } = useUser()
  const currentUserName = `${profile.firstName} ${profile.lastName}`.trim() || 'Sathishkumar A'

  const [meetings, setMeetings] = useState<MeetingRecord[]>([])
  const [clientsList, setClientsList] = useState<string[]>([])
  const [leadsList, setLeadsList] = useState<{ id: string; name: string; email?: string }[]>([])
  const [employeesList, setEmployeesList] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [pendingGmailDispatch, setPendingGmailDispatch] = useState<{
    recipients: string[]
    gmailComposeUrl: string
    reason?: string
    error?: string
  } | null>(null)

  const availableEmployees = useMemo(() => {
    return Array.from(new Set([currentUserName, ...employeesList].filter(Boolean)))
  }, [currentUserName, employeesList])

  const [activeTab, setActiveTab] = useState<FilterTab>('all')
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [calendarMode, setCalendarMode] = useState<CalendarMode>('month')
  const [calendarCursor, setCalendarCursor] = useState<Date>(() => new Date())
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('All')

  // Toast / feedback banner
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'info' | 'error' } | null>(null)
  const [dismissedReminders, setDismissedReminders] = useState<string[]>([])
  const [nowTick, setNowTick] = useState<number>(() => Date.now())

  // Add/Edit Meeting Modal
  const [showFormModal, setShowFormModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [participantInput, setParticipantInput] = useState('')
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const emptyForm = (): Omit<MeetingRecord, 'id' | 'history' | 'invitationSent'> => ({
    title: '',
    meetingType: 'Client Meeting',
    relatedClient: '',
    relatedLead: '',
    meetingDate: todayISO(),
    startTime: '10:00',
    endTime: '10:30',
    meetingMode: 'Online',
    meetingLink: '',
    location: '',
    assignedEmployee: currentUserName,
    participants: [],
    agenda: '',
    reminder: '30 min',
    status: 'Scheduled',
    meetingNotes: '',
    outcomes: '',
  })

  const [form, setForm] = useState(emptyForm)

  // Detail Drawer / Modal
  const [selectedMeeting, setSelectedMeeting] = useState<MeetingRecord | null>(null)
  const [notesDraft, setNotesDraft] = useState('')
  const [outcomesDraft, setOutcomesDraft] = useState('')

  // Reschedule Modal
  const [rescheduleTarget, setRescheduleTarget] = useState<MeetingRecord | null>(null)
  const [rescheduleForm, setRescheduleForm] = useState({ date: '', startTime: '', endTime: '', reason: '' })

  // Convert to Task Modal
  const [taskTarget, setTaskTarget] = useState<MeetingRecord | null>(null)
  const [taskForm, setTaskForm] = useState({ title: '', priority: 'High', dueDate: todayISO(), assignedTo: '' })

  const showToast = (msg: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 4000)
  }

  useEffect(() => {
    fetchAllData()
    if (sessionStorage.getItem('bms_quick_action') === 'meetings') {
      sessionStorage.removeItem('bms_quick_action')
      openAddModal()
    }
    const timer = setInterval(() => setNowTick(Date.now()), 30000)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fetchAllData = async () => {
    setLoading(true)
    try {
      const [meetingsRes, leadsRes, contactsRes, companiesRes, employeesRes] = await Promise.allSettled([
        api.get('/work/meetings'),
        api.get('/crm/leads'),
        api.get('/crm/contacts'),
        api.get('/crm/companies'),
        api.get('/admin/employees'),
      ])

      if (employeesRes.status === 'fulfilled' && employeesRes.value.data?.data) {
        const names = (employeesRes.value.data.data || [])
          .map((e: any) => String(e.fullName || e.name || '').trim())
          .filter(Boolean)
        setEmployeesList(names)
      }

      if (meetingsRes.status === 'fulfilled' && meetingsRes.value.data?.data) {
        setMeetings(meetingsRes.value.data.data.map(normalizeMeeting))
      }

      if (leadsRes.status === 'fulfilled' && leadsRes.value.data?.data) {
        setLeadsList(
          leadsRes.value.data.data.map((l: any) => ({
            id: String(l.id),
            name: l.name || `${l.firstName || ''} ${l.lastName || ''}`.trim() || l.email || 'Unnamed Lead',
            email: l.email ? String(l.email).trim() : '',
          }))
        )
      }

      const clientNames = new Set<string>()
      if (companiesRes.status === 'fulfilled' && companiesRes.value.data?.data) {
        companiesRes.value.data.data.forEach((c: any) => {
          if (c.name) clientNames.add(c.name)
        })
      }
      if (contactsRes.status === 'fulfilled' && contactsRes.value.data?.data) {
        contactsRes.value.data.data.forEach((c: any) => {
          const full = `${c.firstName || ''} ${c.lastName || ''}`.trim()
          if (full) clientNames.add(full)
        })
      }
      setClientsList(Array.from(clientNames))
    } catch (err) {
      console.error('Error loading meetings data', err)
    } finally {
      setLoading(false)
    }
  }

  // Automatic reminders computation
  const activeReminders = useMemo(() => {
    return meetings.filter((m) => {
      if (dismissedReminders.includes(m.id)) return false
      if (m.status !== 'Scheduled' && m.status !== 'Rescheduled') return false
      const dt = getMeetingDateTime(m)
      if (!dt) return false
      const diffMins = (dt.getTime() - nowTick) / 60000
      const windowMins = reminderToMinutes(m.reminder)
      return diffMins >= -15 && diffMins <= windowMins
    })
  }, [meetings, nowTick, dismissedReminders])

  const todayStr = todayISO()

  // Counts for the 5 top tabs
  const counts = useMemo(() => {
    const todayDate = new Date(`${todayStr}T00:00:00`)
    return {
      all: meetings.length,
      upcoming: meetings.filter((m) => {
        if (m.status === 'Cancelled' || m.status === 'Completed') return false
        const d = new Date(`${m.meetingDate}T00:00:00`)
        return d >= todayDate
      }).length,
      today: meetings.filter((m) => m.meetingDate === todayStr).length,
      completed: meetings.filter((m) => m.status === 'Completed').length,
      cancelled: meetings.filter((m) => m.status === 'Cancelled').length,
    }
  }, [meetings, todayStr])

  const filteredMeetings = useMemo(() => {
    const todayDate = new Date(`${todayStr}T00:00:00`)
    return meetings
      .filter((m) => {
        if (activeTab === 'upcoming') {
          if (m.status === 'Cancelled' || m.status === 'Completed') return false
          return new Date(`${m.meetingDate}T00:00:00`) >= todayDate
        }
        if (activeTab === 'today') return m.meetingDate === todayStr
        if (activeTab === 'completed') return m.status === 'Completed'
        if (activeTab === 'cancelled') return m.status === 'Cancelled'
        return true
      })
      .filter((m) => (typeFilter === 'All' ? true : m.meetingType === typeFilter))
      .filter((m) => {
        const q = searchQuery.trim().toLowerCase()
        if (!q) return true
        return (
          m.title.toLowerCase().includes(q) ||
          m.relatedClient.toLowerCase().includes(q) ||
          m.relatedLead.toLowerCase().includes(q) ||
          m.assignedEmployee.toLowerCase().includes(q) ||
          m.agenda.toLowerCase().includes(q) ||
          m.participants.some((p) => p.toLowerCase().includes(q))
        )
      })
      .sort((a, b) => `${a.meetingDate}T${a.startTime}`.localeCompare(`${b.meetingDate}T${b.startTime}`))
  }, [meetings, activeTab, typeFilter, searchQuery, todayStr])

  const openAddModal = (prefillDate?: string) => {
    setEditingId(null)
    setForm({
      ...emptyForm(),
      meetingDate: prefillDate || todayISO(),
    })
    setParticipantInput('')
    setFormErrors({})
    setShowFormModal(true)
  }

  const openEditModal = (m: MeetingRecord) => {
    setEditingId(m.id)
    setForm({
      title: m.title,
      meetingType: m.meetingType,
      relatedClient: m.relatedClient,
      relatedLead: m.relatedLead,
      meetingDate: m.meetingDate,
      startTime: m.startTime,
      endTime: m.endTime,
      meetingMode: m.meetingMode,
      meetingLink: m.meetingLink,
      location: m.location,
      assignedEmployee: m.assignedEmployee,
      participants: [...m.participants],
      agenda: m.agenda,
      reminder: m.reminder,
      status: m.status,
      meetingNotes: m.meetingNotes,
      outcomes: m.outcomes,
    })
    setParticipantInput('')
    setFormErrors({})
    setShowFormModal(true)
  }

  const addParticipant = () => {
    const val = participantInput.trim()
    if (!val) return
    const items = val.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean)
    const next = [...form.participants]
    for (const item of items) {
      if (!next.includes(item)) next.push(item)
    }
    setForm((prev) => ({ ...prev, participants: next }))
    setFormErrors((prev) => ({ ...prev, participants: '' }))
    setParticipantInput('')
  }

  const handleSaveMeeting = async (e: React.FormEvent) => {
    e.preventDefault()
    const typedParticipants = participantInput
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
    const finalParticipants = Array.from(new Set([...form.participants, ...typedParticipants]))
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    const validEmails = finalParticipants.filter((p) => emailRegex.test(p))

    const errs: Record<string, string> = {}
    if (!form.title.trim()) errs.title = 'Meeting title is required.'
    if (!form.meetingDate) errs.meetingDate = 'Meeting date is required.'
    if (!form.startTime) errs.startTime = 'Start time is required.'
    if (!form.endTime) errs.endTime = 'End time is required.'
    if (form.meetingMode === 'Online' && form.meetingLink && !/^https?:\/\//i.test(form.meetingLink)) {
      errs.meetingLink = 'Please enter a valid URL starting with http:// or https://'
    }
    if (validEmails.length === 0) {
      errs.participants = 'Please enter at least one valid participant email ID to send meeting details via Gmail.'
    }
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs)
      return
    }

    if (typedParticipants.length > 0) {
      setParticipantInput('')
    }

    setSaving(true)
    const nowIso = new Date().toISOString()
    const payload = {
      title: form.title.trim(),
      type: form.meetingType,
      meetingType: form.meetingType,
      company: form.relatedClient || form.relatedLead || 'Internal',
      relatedClient: form.relatedClient,
      relatedLead: form.relatedLead,
      date: form.meetingDate,
      meetingDate: form.meetingDate,
      time: form.startTime,
      startTime: form.startTime,
      endTime: form.endTime,
      duration: computeDurationLabel(form.startTime, form.endTime),
      meetingMode: form.meetingMode,
      meetingLink: form.meetingLink.trim(),
      location: '',
      assignedEmployee: form.assignedEmployee,
      participants: finalParticipants,
      agenda: form.agenda.trim(),
      reminder: form.reminder,
      status: form.status || 'Scheduled',
      outcomes: form.outcomes.trim(),
    }

    try {
      if (editingId) {
        const existing = meetings.find((m) => m.id === editingId)
        const updatedHistory: MeetingHistoryItem[] = [
          ...(existing?.history || []),
          {
            action: 'Meeting updated',
            details: `Status: ${form.status} • ${form.meetingDate} ${formatTime12h(form.startTime)}`,
            timestamp: nowIso,
          },
        ]
        const res = await api.put(`/work/meetings/${editingId}`, { ...payload, history: updatedHistory, sendEmail: true })
        const emailStatus = res.data?.emailStatus
        const extendedPatch: Partial<MeetingRecord> = {
          ...payload,
          history: updatedHistory,
          invitationSent: Boolean(emailStatus?.sent || existing?.invitationSent),
        }
        saveLocalMeta(editingId, extendedPatch)
        const saved = normalizeMeeting({ ...res.data.data, ...extendedPatch, id: editingId })
        setMeetings((prev) => prev.map((m) => (m.id === editingId ? saved : m)))
        if (selectedMeeting?.id === editingId) {
          setSelectedMeeting(saved)
          setNotesDraft(saved.meetingNotes)
          setOutcomesDraft(saved.outcomes)
        }
        if (emailStatus?.sent) {
          setPendingGmailDispatch(null)
          showToast(`Meeting updated & emailed via Gmail to ${emailStatus.recipients.join(', ')}`)
        } else if (emailStatus?.gmailComposeUrl) {
          setPendingGmailDispatch({
            recipients: emailStatus.recipients || validEmails,
            gmailComposeUrl: emailStatus.gmailComposeUrl,
            reason: emailStatus.reason,
            error: emailStatus.error,
          })
          showToast('Meeting updated! Click "Open Gmail to Send" above or configure Gmail SMTP in Settings.', 'info')
        } else {
          showToast('Meeting updated successfully')
        }
      } else {
        const initialHistory: MeetingHistoryItem[] = [
          {
            action: 'Meeting scheduled',
            details: `${form.meetingType} on ${form.meetingDate} at ${formatTime12h(form.startTime)}`,
            timestamp: nowIso,
          },
        ]
        const res = await api.post('/work/meetings', { ...payload, history: initialHistory })
        const emailStatus = res.data?.emailStatus
        const createdId = String(res.data.data?.id || Date.now())
        const extendedPatch: Partial<MeetingRecord> = {
          ...payload,
          history: res.data.data?.history || initialHistory,
          invitationSent: Boolean(emailStatus?.sent),
        }
        saveLocalMeta(createdId, extendedPatch)
        const created = normalizeMeeting({ ...res.data.data, ...extendedPatch, id: createdId })
        setMeetings((prev) => [created, ...prev])
        if (emailStatus?.sent) {
          setPendingGmailDispatch(null)
          showToast(`Meeting scheduled & sent via Gmail to ${emailStatus.recipients.join(', ')}`)
        } else if (emailStatus?.gmailComposeUrl) {
          setPendingGmailDispatch({
            recipients: emailStatus.recipients || validEmails,
            gmailComposeUrl: emailStatus.gmailComposeUrl,
            reason: emailStatus.reason,
            error: emailStatus.error,
          })
          showToast('Meeting saved & scheduled! Click "Open Gmail to Send" or connect Gmail in Settings.', 'info')
        } else {
          showToast('Meeting scheduled successfully')
        }
      }
      setShowFormModal(false)
    } catch (err: any) {
      console.error('Failed to save meeting', err)
      showToast(err.response?.data?.message || 'Failed to save meeting', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteMeeting = async (id: string) => {
    try {
      await api.delete(`/work/meetings/${id}`)
      removeLocalMeta(id)
      setMeetings((prev) => prev.filter((m) => m.id !== id))
      if (selectedMeeting?.id === id) setSelectedMeeting(null)
      showToast('Meeting deleted', 'info')
    } catch (err: any) {
      console.error(err)
      showToast(err.response?.data?.message || 'Failed to delete meeting', 'error')
    }
  }

  const handleOpenDetail = (m: MeetingRecord) => {
    setSelectedMeeting(m)
    setNotesDraft(m.meetingNotes || '')
    setOutcomesDraft(m.outcomes || '')
  }

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rescheduleTarget || !rescheduleForm.date || !rescheduleForm.startTime) return
    const nowIso = new Date().toISOString()
    try {
      const historyEntry: MeetingHistoryItem = {
        action: 'Meeting rescheduled',
        details: `Moved to ${rescheduleForm.date} (${formatTime12h(rescheduleForm.startTime)} - ${formatTime12h(rescheduleForm.endTime)})${rescheduleForm.reason ? ` — ${rescheduleForm.reason}` : ''}`,
        timestamp: nowIso,
      }
      const nextHistory = [...(rescheduleTarget.history || []), historyEntry]
      await api.post(`/work/meetings/${rescheduleTarget.id}/reschedule`, {
        meetingDate: rescheduleForm.date,
        startTime: rescheduleForm.startTime,
        endTime: rescheduleForm.endTime,
        reason: rescheduleForm.reason,
      })
      const patch: Partial<MeetingRecord> = {
        meetingDate: rescheduleForm.date,
        startTime: rescheduleForm.startTime,
        endTime: rescheduleForm.endTime,
        status: 'Rescheduled',
        history: nextHistory,
      }
      saveLocalMeta(rescheduleTarget.id, patch)
      setMeetings((prev) => prev.map((m) => (m.id === rescheduleTarget.id ? { ...m, ...patch } : m)))
      if (selectedMeeting?.id === rescheduleTarget.id) {
        setSelectedMeeting({ ...selectedMeeting, ...patch })
      }
      setRescheduleTarget(null)
      showToast('Meeting rescheduled and logged in history')
    } catch (err: any) {
      console.error(err)
      showToast(err.response?.data?.message || 'Failed to reschedule meeting', 'error')
    }
  }

  const handleSendInvitations = async (m: MeetingRecord) => {
    const nowIso = new Date().toISOString()
    try {
      const res = await api.post(`/work/meetings/${m.id}/invite`, {
        title: m.title,
        participants: m.participants,
        meeting: m,
      })
      const emailStatus = res.data?.emailStatus
      const historyEntry: MeetingHistoryItem = {
        action: emailStatus?.sent ? 'Invitations emailed via Gmail' : 'Invitation prepared for Gmail',
        details: m.participants.length > 0 ? `Prepared for ${m.participants.join(', ')}` : 'Invitation summary generated',
        timestamp: nowIso,
      }
      const patch: Partial<MeetingRecord> = {
        invitationSent: Boolean(emailStatus?.sent || m.invitationSent),
        history: [...(m.history || []), historyEntry],
      }
      saveLocalMeta(m.id, patch)
      setMeetings((prev) => prev.map((item) => (item.id === m.id ? { ...item, ...patch } : item)))
      if (selectedMeeting?.id === m.id) {
        setSelectedMeeting({ ...selectedMeeting, ...patch })
      }
      if (emailStatus?.sent) {
        setPendingGmailDispatch(null)
        showToast(`Meeting details emailed via Gmail to ${emailStatus.recipients.join(', ')}`, 'success')
      } else if (emailStatus?.gmailComposeUrl) {
        setPendingGmailDispatch({
          recipients: emailStatus.recipients || [],
          gmailComposeUrl: emailStatus.gmailComposeUrl,
          reason: emailStatus.reason,
          error: emailStatus.error,
        })
        window.open(emailStatus.gmailComposeUrl, '_blank', 'noopener,noreferrer')
        showToast('Opened Gmail compose with complete meeting details', 'info')
      } else {
        showToast('Add a valid participant email ID to send meeting details via Gmail.', 'info')
      }
    } catch (err: any) {
      console.error(err)
      showToast(err.response?.data?.message || 'Failed to send invitations', 'error')
    }
  }

  const handleSaveNotesAndOutcomes = async (markCompleted = false) => {
    if (!selectedMeeting) return
    const nowIso = new Date().toISOString()
    const nextStatus: MeetingStatus = markCompleted ? 'Completed' : selectedMeeting.status
    try {
      await api.post(`/work/meetings/${selectedMeeting.id}/notes`, {
        meetingNotes: notesDraft,
        outcomes: outcomesDraft,
        status: nextStatus,
      })
      const historyEntry: MeetingHistoryItem = {
        action: markCompleted ? 'Completed with outcomes' : 'Notes & outcomes updated',
        details: outcomesDraft ? `Outcome: ${outcomesDraft.slice(0, 80)}` : 'Meeting notes saved',
        timestamp: nowIso,
      }
      const patch: Partial<MeetingRecord> = {
        meetingNotes: notesDraft,
        outcomes: outcomesDraft,
        status: nextStatus,
        history: [...(selectedMeeting.history || []), historyEntry],
      }
      saveLocalMeta(selectedMeeting.id, patch)
      const updated = { ...selectedMeeting, ...patch }
      setSelectedMeeting(updated)
      setMeetings((prev) => prev.map((m) => (m.id === selectedMeeting.id ? updated : m)))
      showToast(markCompleted ? 'Meeting marked Completed with outcomes' : 'Meeting notes & outcomes saved')
    } catch (err: any) {
      console.error(err)
      showToast(err.response?.data?.message || 'Failed to save notes', 'error')
    }
  }

  const openConvertToTaskModal = (m: MeetingRecord) => {
    const baseText = m.outcomes?.trim() || m.agenda?.trim() || m.title
    setTaskTarget(m)
    setTaskForm({
      title: `Follow-up: ${baseText.slice(0, 80)}`,
      priority: 'High',
      dueDate: todayISO(),
      assignedTo: m.assignedEmployee || currentUserName,
    })
  }

  const handleConvertOutcomeToTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!taskTarget || !taskForm.title.trim()) return
    const nowIso = new Date().toISOString()
    try {
      await api.post(`/work/meetings/${taskTarget.id}/convert-task`, {
        title: taskForm.title.trim(),
        priority: taskForm.priority,
        dueDate: new Date(`${taskForm.dueDate}T09:00:00`).toISOString(),
        company: taskTarget.relatedClient || taskTarget.relatedLead || 'Client Follow-up',
        assignedTo: taskForm.assignedTo,
      })
      const historyEntry: MeetingHistoryItem = {
        action: 'Converted to follow-up task',
        details: `Created task "${taskForm.title.trim()}" (${taskForm.priority} priority)`,
        timestamp: nowIso,
      }
      const patch: Partial<MeetingRecord> = {
        history: [...(taskTarget.history || []), historyEntry],
      }
      saveLocalMeta(taskTarget.id, patch)
      setMeetings((prev) => prev.map((m) => (m.id === taskTarget.id ? { ...m, ...patch } : m)))
      if (selectedMeeting?.id === taskTarget.id) {
        setSelectedMeeting({ ...selectedMeeting, ...patch })
      }
      setTaskTarget(null)
      showToast('Follow-up task created from meeting outcome!')
    } catch (err: any) {
      console.error(err)
      showToast(err.response?.data?.message || 'Failed to create follow-up task', 'error')
    }
  }

  const handleQuickStatus = async (m: MeetingRecord, status: MeetingStatus) => {
    const nowIso = new Date().toISOString()
    try {
      const historyEntry: MeetingHistoryItem = {
        action: `Marked as ${status}`,
        details: `Status changed from ${m.status} to ${status}`,
        timestamp: nowIso,
      }
      const nextHistory = [...(m.history || []), historyEntry]
      await api.put(`/work/meetings/${m.id}`, { status, history: nextHistory })
      const patch: Partial<MeetingRecord> = { status, history: nextHistory }
      saveLocalMeta(m.id, patch)
      setMeetings((prev) => prev.map((item) => (item.id === m.id ? { ...item, ...patch } : item)))
      if (selectedMeeting?.id === m.id) setSelectedMeeting({ ...selectedMeeting, ...patch })
      showToast(`Meeting marked as ${status}`)
    } catch (err: any) {
      console.error(err)
      showToast(err.response?.data?.message || 'Failed to update status', 'error')
    }
  }

  // Calendar helpers
  const shiftCalendar = (dir: -1 | 1) => {
    const next = new Date(calendarCursor)
    if (calendarMode === 'day') next.setDate(next.getDate() + dir)
    else if (calendarMode === 'week') next.setDate(next.getDate() + dir * 7)
    else next.setMonth(next.getMonth() + dir)
    setCalendarCursor(next)
  }

  const monthDays = useMemo(() => {
    const year = calendarCursor.getFullYear()
    const month = calendarCursor.getMonth()
    const firstDay = new Date(year, month, 1)
    const startOffset = firstDay.getDay()
    const gridStart = new Date(year, month, 1 - startOffset)
    const cells: { iso: string; day: number; inMonth: boolean }[] = []
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart)
      d.setDate(gridStart.getDate() + i)
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      cells.push({ iso, day: d.getDate(), inMonth: d.getMonth() === month })
    }
    return cells
  }, [calendarCursor])

  const weekDays = useMemo(() => {
    const d = new Date(calendarCursor)
    const dayOfWeek = d.getDay()
    const start = new Date(d)
    start.setDate(d.getDate() - dayOfWeek)
    return Array.from({ length: 7 }, (_, i) => {
      const cur = new Date(start)
      cur.setDate(start.getDate() + i)
      const iso = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`
      return {
        iso,
        label: cur.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      }
    })
  }, [calendarCursor])

  const cursorISO = `${calendarCursor.getFullYear()}-${String(calendarCursor.getMonth() + 1).padStart(2, '0')}-${String(calendarCursor.getDate()).padStart(2, '0')}`

  const globalHistory = useMemo(() => {
    const items: (MeetingHistoryItem & { meetingId: string; meetingTitle: string })[] = []
    meetings.forEach((m) => {
      ;(m.history || []).forEach((h) => {
        items.push({ ...h, meetingId: m.id, meetingTitle: m.title })
      })
    })
    return items.sort((a, b) => b.timestamp.localeCompare(a.timestamp))
  }, [meetings])

  const topTabs: { id: FilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'All Meetings', count: counts.all },
    { id: 'upcoming', label: 'Upcoming Meetings', count: counts.upcoming },
    { id: 'today', label: "Today's Meetings", count: counts.today },
    { id: 'completed', label: 'Completed Meetings', count: counts.completed },
    { id: 'cancelled', label: 'Cancelled Meetings', count: counts.cancelled },
  ]

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 14px',
    borderRadius: 10,
    border: '1px solid var(--border-color)',
    background: 'var(--bg-main)',
    color: 'var(--text-primary)',
    fontSize: 13.5,
    outline: 'none',
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: 6,
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Toast notification */}
      {toast && (
        <div
          className="animate-slide-up"
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 200,
            padding: '12px 18px',
            borderRadius: 12,
            background: toast.type === 'error' ? '#7F1D1D' : toast.type === 'info' ? '#1E293B' : '#065F46',
            color: '#F8FAFC',
            border: `1px solid ${toast.type === 'error' ? '#EF4444' : toast.type === 'info' ? '#475569' : '#10B981'}`,
            boxShadow: '0 12px 30px rgba(0,0,0,0.45)',
            fontSize: 13.5,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Sparkles size={16} />
          {toast.msg}
        </div>
      )}

      {/* Pending Gmail Dispatch Banner (when SMTP credentials are not configured for background send) */}
      {pendingGmailDispatch && (
        <div
          className="animate-slide-up"
          style={{
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.14), var(--color-primary-soft))',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            borderRadius: 14,
            padding: '14px 18px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#6EE7B7', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Send size={15} />
              Meeting scheduled! Send complete meeting details via Gmail to {pendingGmailDispatch.recipients.join(', ')}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {pendingGmailDispatch.error
                ? `Auto-send error: ${pendingGmailDispatch.error}. Click "Open Gmail to Send" or check Settings → Integrations → SMTP / Gmail Email.`
                : 'Connect SMTP / Gmail Email in Settings → Integrations for automatic background emails, or open pre-filled Gmail now.'}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <a
              href={pendingGmailDispatch.gmailComposeUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => setPendingGmailDispatch(null)}
              style={{
                padding: '8px 14px',
                borderRadius: 9,
                background: '#10B981',
                color: '#fff',
                fontSize: 12.5,
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <ExternalLink size={13} /> Open Gmail to Send
            </a>
            {onNavigate && (
              <button
                type="button"
                onClick={() => {
                  setPendingGmailDispatch(null)
                  onNavigate('settings')
                }}
                style={{
                  padding: '8px 12px',
                  borderRadius: 9,
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Configure Gmail SMTP
              </button>
            )}
            <button
              type="button"
              onClick={() => setPendingGmailDispatch(null)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                padding: 4,
              }}
              aria-label="Dismiss"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Automatic Reminders Banner */}
      {activeReminders.length > 0 && (
        <div
          className="animate-slide-up"
          style={{
            background: 'linear-gradient(135deg, var(--color-primary-soft), rgba(6, 182, 212, 0.12))',
            border: '1px solid rgba(139, 92, 246, 0.35)',
            borderRadius: 14,
            padding: '14px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, color: 'var(--color-primary)' }}>
            <Bell size={16} />
            Automatic Meeting Reminder{activeReminders.length > 1 ? 's' : ''} ({activeReminders.length})
          </div>
          {activeReminders.map((m) => (
            <div
              key={m.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
                padding: '10px 14px',
                borderRadius: 10,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {m.title} <span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>· {formatTime12h(m.startTime)} ({m.reminder} reminder)</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {m.meetingMode === 'Online' ? (m.meetingLink || 'Online Meeting') : (m.location || 'In-person')} · Assigned to {m.assignedEmployee}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {m.meetingMode === 'Online' && m.meetingLink && (
                  <a
                    href={m.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: '6px 12px',
                      borderRadius: 8,
                      background: 'var(--color-primary)',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 600,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    Join <ExternalLink size={12} />
                  </a>
                )}
                <button
                  onClick={() => handleOpenDetail(m)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 8,
                    background: 'var(--hover-bg)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Open
                </button>
                <button
                  onClick={() => setDismissedReminders((prev) => [...prev, m.id])}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    background: 'transparent',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-secondary)',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Meetings
          </h1>
          <p style={{ margin: '4px 0 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Schedule, track outcomes, send invitations, and convert action items into follow-up tasks.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* View Mode Switcher */}
          <div style={{ display: 'flex', background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 10, padding: 3 }}>
            {[
              { id: 'list', label: 'List', icon: List },
              { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
              { id: 'history', label: 'History', icon: History },
            ].map((v) => {
              const Icon = v.icon
              const active = viewMode === v.id
              return (
                <button
                  key={v.id}
                  onClick={() => setViewMode(v.id as ViewMode)}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 8,
                    border: 'none',
                    background: active ? 'var(--color-primary)' : 'transparent',
                    color: active ? '#fff' : 'var(--text-secondary)',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    transition: 'all 0.15s',
                  }}
                >
                  <Icon size={14} />
                  {v.label}
                </button>
              )
            })}
          </div>

          <button
            onClick={() => openAddModal()}
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
              color: '#fff',
              fontSize: 13.5,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 4px 16px var(--color-primary)',
            }}
          >
            <Plus size={16} />
            Add Meeting
          </button>
        </div>
      </div>

      {/* Top 5 Meeting Category Tabs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12 }}>
        {topTabs.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id)
                if (viewMode === 'history') setViewMode('list')
              }}
              className="card-hover"
              style={{
                textAlign: 'left',
                padding: '14px 16px',
                borderRadius: 14,
                border: `1px solid ${isActive ? 'var(--color-primary)' : 'var(--border-color)'}`,
                background: isActive ? 'var(--color-primary-soft)' : 'var(--bg-card)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 600, color: isActive ? 'var(--color-primary)' : 'var(--text-secondary)' }}>
                {tab.label}
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'Manrope, sans-serif' }}>
                {tab.count}
              </div>
            </button>
          )
        })}
      </div>

      {/* Toolbar: Search + Type Filter + Refresh */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
          <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input
            type="text"
            placeholder="Search meetings by title, client, lead, employee, participant..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ ...inputStyle, paddingLeft: 40, height: 42, background: 'var(--bg-card)' }}
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          style={{ ...inputStyle, width: 190, height: 42, background: 'var(--bg-card)' }}
        >
          <option value="All">All Meeting Types</option>
          {MEETING_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <button
          onClick={fetchAllData}
          style={{
            height: 42,
            padding: '0 16px',
            borderRadius: 10,
            border: '1px solid var(--border-color)',
            background: 'var(--bg-card)',
            color: 'var(--text-secondary)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* CONTENT AREA */}
      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-card)', borderRadius: 16, border: '1px solid var(--border-color)' }}>
          Loading meetings...
        </div>
      ) : viewMode === 'list' ? (
        filteredMeetings.length === 0 ? (
          <div style={{ padding: 56, textAlign: 'center', background: 'var(--bg-card)', borderRadius: 16, border: '1px solid var(--border-color)' }}>
            <CalendarIcon size={36} style={{ color: 'var(--color-secondary)', margin: '0 auto 12px' }} />
            <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>No meetings found</div>
            <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 20 }}>
              Schedule a meeting with clients, leads, or internal team members.
            </div>
            <button
              onClick={() => openAddModal()}
              style={{ padding: '10px 18px', borderRadius: 10, border: 'none', background: 'var(--color-primary)', color: '#fff', fontSize: 13.5, fontWeight: 600, cursor: 'pointer' }}
            >
              + Add Meeting
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
            {filteredMeetings.map((m) => {
              const st = statusBadgeStyle[m.status] || statusBadgeStyle.Scheduled
              const typeColor = typeBadgeColors[m.meetingType] || 'var(--color-primary)'
              return (
                <div
                  key={m.id}
                  className="card-hover"
                  onClick={() => handleOpenDetail(m)}
                  style={{
                    background: 'var(--bg-card)',
                    borderRadius: 16,
                    border: '1px solid var(--border-color)',
                    padding: 20,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  {/* Top Badges */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: st.bg,
                        color: st.color,
                        border: `1px solid ${st.border}`,
                      }}
                    >
                      {m.status}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '4px 10px',
                        borderRadius: 8,
                        background: `${typeColor}18`,
                        color: typeColor,
                      }}
                    >
                      {m.meetingType}
                    </span>
                  </div>

                  {/* Title & Client/Lead */}
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                      {m.title}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      {m.relatedClient ? `Client: ${m.relatedClient}` : m.relatedLead ? `Lead: ${m.relatedLead}` : 'Internal / General'}
                    </div>
                  </div>

                  {/* Date, Time, Mode */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '10px 12px', borderRadius: 10, background: 'var(--bg-main)', border: '1px solid var(--border-color)', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CalendarIcon size={14} style={{ color: 'var(--color-secondary)', flexShrink: 0 }} />
                      <span>{formatDateReadable(m.meetingDate)}</span>
                      <span>·</span>
                      <Clock size={14} style={{ color: '#06B6D4', flexShrink: 0 }} />
                      <span>{formatTime12h(m.startTime)} – {formatTime12h(m.endTime)}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {m.meetingMode === 'Online' ? (
                        <Video size={14} style={{ color: '#4ADE80', flexShrink: 0 }} />
                      ) : (
                        <MapPin size={14} style={{ color: '#F59E0B', flexShrink: 0 }} />
                      )}
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {m.meetingMode === 'Online' ? (m.meetingLink || 'Online Meeting') : (m.location || 'Offline Location')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Users size={13} />
                        {m.assignedEmployee}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11.5, color: 'var(--text-tertiary)' }}>
                        <Bell size={12} /> {m.reminder}
                      </span>
                    </div>
                  </div>

                  {/* Participants & Invitation badge */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {m.participants.length > 0 ? `${m.participants.length} participant(s)` : 'No participants added'}
                    </div>
                    {m.invitationSent && (
                      <span style={{ fontSize: 11, color: '#4ADE80', fontWeight: 600 }}>✓ Invites sent</span>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{ display: 'flex', gap: 8, borderTop: '1px solid var(--border-color)', paddingTop: 12, flexWrap: 'wrap' }}
                  >
                    <button
                      onClick={() => {
                        setRescheduleTarget(m)
                        setRescheduleForm({ date: m.meetingDate, startTime: m.startTime, endTime: m.endTime, reason: '' })
                      }}
                      style={{ flex: 1, padding: '7px 10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Reschedule
                    </button>
                    <button
                      onClick={() => handleSendInvitations(m)}
                      style={{ flex: 1, padding: '7px 10px', borderRadius: 8, border: '1px solid rgba(99,102,241,0.35)', background: 'rgba(99,102,241,0.12)', color: 'var(--color-primary)', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                    >
                      <Send size={12} /> Invite
                    </button>
                    <button
                      onClick={() => openConvertToTaskModal(m)}
                      style={{ flex: 1, padding: '7px 10px', borderRadius: 8, border: '1px solid rgba(16,185,129,0.35)', background: 'rgba(16,185,129,0.12)', color: '#34D399', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                    >
                      + Task
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )
      ) : viewMode === 'calendar' ? (
        <div style={{ background: 'var(--bg-card)', borderRadius: 16, border: '1px solid var(--border-color)', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Calendar Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button onClick={() => shiftCalendar(-1)} style={{ padding: 8, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', cursor: 'pointer' }}>
                <ChevronLeft size={16} />
              </button>
              <button onClick={() => setCalendarCursor(new Date())} style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                Today
              </button>
              <button onClick={() => shiftCalendar(1)} style={{ padding: 8, borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', cursor: 'pointer' }}>
                <ChevronRight size={16} />
              </button>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginLeft: 8 }}>
                {calendarMode === 'day'
                  ? calendarCursor.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
                  : calendarCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </div>
            </div>

            <div style={{ display: 'flex', background: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: 10, padding: 3 }}>
              {(['day', 'week', 'month'] as CalendarMode[]).map((cm) => (
                <button
                  key={cm}
                  onClick={() => setCalendarMode(cm)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 7,
                    border: 'none',
                    background: calendarMode === cm ? 'var(--color-primary)' : 'transparent',
                    color: calendarMode === cm ? '#fff' : 'var(--text-secondary)',
                    fontSize: 12.5,
                    fontWeight: 600,
                    textTransform: 'capitalize',
                    cursor: 'pointer',
                  }}
                >
                  {cm}
                </button>
              ))}
            </div>
          </div>

          {calendarMode === 'month' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginBottom: 6 }}>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 700, color: 'var(--text-tertiary)', padding: '6px 0' }}>
                    {d}
                  </div>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
                {monthDays.map((cell) => {
                  const dayMeetings = filteredMeetings.filter((m) => m.meetingDate === cell.iso)
                  const isToday = cell.iso === todayStr
                  return (
                    <div
                      key={cell.iso}
                      onClick={() => openAddModal(cell.iso)}
                      style={{
                        minHeight: 96,
                        padding: 8,
                        borderRadius: 10,
                        background: isToday ? 'var(--color-primary-soft)' : 'var(--bg-main)',
                        border: `1px solid ${isToday ? 'var(--color-primary)' : 'var(--border-color)'}`,
                        opacity: cell.inMonth ? 1 : 0.45,
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 700, color: isToday ? 'var(--color-primary)' : 'var(--text-secondary)' }}>
                        {cell.day}
                      </div>
                      {dayMeetings.slice(0, 3).map((m) => (
                        <div
                          key={m.id}
                          onClick={(e) => {
                            e.stopPropagation()
                            handleOpenDetail(m)
                          }}
                          style={{
                            fontSize: 11,
                            padding: '3px 6px',
                            borderRadius: 5,
                            background: statusBadgeStyle[m.status].bg,
                            color: statusBadgeStyle[m.status].color,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            fontWeight: 600,
                          }}
                          title={`${formatTime12h(m.startTime)} ${m.title}`}
                        >
                          {m.startTime} {m.title}
                        </div>
                      ))}
                      {dayMeetings.length > 3 && (
                        <div style={{ fontSize: 10.5, color: 'var(--text-tertiary)' }}>+{dayMeetings.length - 3} more</div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {calendarMode === 'week' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(130px, 1fr))', gap: 10, overflowX: 'auto' }}>
              {weekDays.map((wd) => {
                const dayMeetings = filteredMeetings.filter((m) => m.meetingDate === wd.iso)
                const isToday = wd.iso === todayStr
                return (
                  <div
                    key={wd.iso}
                    style={{
                      minHeight: 260,
                      padding: 10,
                      borderRadius: 12,
                      background: 'var(--bg-main)',
                      border: `1px solid ${isToday ? 'var(--color-primary)' : 'var(--border-color)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: isToday ? 'var(--color-primary)' : 'var(--text-primary)' }}>{wd.label}</span>
                      <button
                        onClick={() => openAddModal(wd.iso)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 16 }}
                        title="Add meeting on this day"
                      >
                        +
                      </button>
                    </div>
                    {dayMeetings.length === 0 ? (
                      <div style={{ fontSize: 11.5, color: 'var(--text-tertiary)', textAlign: 'center', marginTop: 24 }}>No meetings</div>
                    ) : (
                      dayMeetings.map((m) => (
                        <div
                          key={m.id}
                          onClick={() => handleOpenDetail(m)}
                          style={{
                            padding: 8,
                            borderRadius: 8,
                            background: 'var(--bg-card)',
                            border: `1px solid ${statusBadgeStyle[m.status].border}`,
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ fontSize: 11, fontWeight: 700, color: statusBadgeStyle[m.status].color }}>
                            {formatTime12h(m.startTime)} – {formatTime12h(m.endTime)}
                          </div>
                          <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>{m.title}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{m.meetingType}</div>
                        </div>
                      ))
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {calendarMode === 'day' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filteredMeetings.filter((m) => m.meetingDate === cursorISO).length === 0 ? (
                <div style={{ padding: 36, textAlign: 'center', color: 'var(--text-secondary)', background: 'var(--bg-main)', borderRadius: 12 }}>
                  No meetings scheduled for {formatDateReadable(cursorISO)}.{' '}
                  <button onClick={() => openAddModal(cursorISO)} style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}>
                    Schedule one
                  </button>
                </div>
              ) : (
                filteredMeetings
                  .filter((m) => m.meetingDate === cursorISO)
                  .map((m) => (
                    <div
                      key={m.id}
                      onClick={() => handleOpenDetail(m)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 16,
                        padding: 14,
                        borderRadius: 12,
                        background: 'var(--bg-main)',
                        border: '1px solid var(--border-color)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                        <div style={{ minWidth: 130, fontSize: 13, fontWeight: 700, color: 'var(--color-primary)', fontFamily: 'Manrope, sans-serif' }}>
                          {formatTime12h(m.startTime)} – {formatTime12h(m.endTime)}
                        </div>
                        <div>
                          <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-primary)' }}>{m.title}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            {m.meetingType} · {m.meetingMode} · {m.assignedEmployee}
                          </div>
                        </div>
                      </div>
                      <span style={{ fontSize: 11.5, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: statusBadgeStyle[m.status].bg, color: statusBadgeStyle[m.status].color }}>
                        {m.status}
                      </span>
                    </div>
                  ))
              )}
            </div>
          )}
        </div>
      ) : (
        /* Global Meeting History View */
        <div style={{ background: 'var(--bg-card)', borderRadius: 16, border: '1px solid var(--border-color)', padding: 24 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <History size={18} style={{ color: 'var(--color-secondary)' }} />
            Meeting History & Audit Trail
          </div>
          {globalHistory.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
              No meeting activity recorded yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {globalHistory.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    const target = meetings.find((m) => m.id === item.meetingId)
                    if (target) handleOpenDetail(target)
                  }}
                  style={{
                    padding: '12px 16px',
                    borderRadius: 12,
                    background: 'var(--bg-main)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    cursor: 'pointer',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {item.action} — <span style={{ color: 'var(--color-primary)' }}>{item.meetingTitle}</span>
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>{item.details}</div>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                    {new Date(item.timestamp).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADD / EDIT MEETING MODAL */}
      {showFormModal && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setShowFormModal(false))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6">
            <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[var(--bg-card)]/95 backdrop-blur border-b border-[var(--border-color)]">
              <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">
                {editingId ? 'Edit Meeting' : 'Add Meetings'}
              </h2>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)] bg-transparent border-none cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMeeting} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Title & Type */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14 }}>
                <div>
                  <label style={labelStyle}>Meeting Title *</label>
                  <input
                    type="text"
                    placeholder="e.g. Product Discovery & Architecture Review"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    style={{ ...inputStyle, borderColor: formErrors.title ? '#EF4444' : 'var(--border-color)' }}
                  />
                  {formErrors.title && <div style={{ fontSize: 11, color: '#EF4444', marginTop: 4 }}>{formErrors.title}</div>}
                </div>
                <div>
                  <label style={labelStyle}>Meeting Type</label>
                  <select value={form.meetingType} onChange={(e) => setForm({ ...form, meetingType: e.target.value as MeetingType })} style={inputStyle}>
                    {MEETING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              {/* Related Client & Related Lead */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <label style={labelStyle}>Related Client</label>
                  <select value={form.relatedClient} onChange={(e) => setForm({ ...form, relatedClient: e.target.value })} style={inputStyle}>
                    <option value="">Select client...</option>
                    {clientsList.map((c) => <option key={c} value={c}>{c}</option>)}
                    <option value="TechCorp Inc.">TechCorp Inc.</option>
                    <option value="Acme Corp">Acme Corp</option>
                    <option value="Nexus Systems">Nexus Systems</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Related Lead</label>
                  <select
                    value={form.relatedLead}
                    onChange={(e) => {
                      const val = e.target.value
                      const matched = leadsList.find((l) => l.name === val)
                      setForm((prev) => {
                        const nextParticipants =
                          matched?.email && !prev.participants.includes(matched.email)
                            ? [...prev.participants, matched.email]
                            : prev.participants
                        return { ...prev, relatedLead: val, participants: nextParticipants }
                      })
                      if (matched?.email) {
                        setFormErrors((prev) => ({ ...prev, participants: '' }))
                      }
                    }}
                    style={inputStyle}
                  >
                    <option value="">Select lead...</option>
                    {leadsList.map((l) => (
                      <option key={l.id} value={l.name}>
                        {l.email ? `${l.name} (${l.email})` : l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date, Start Time, End Time */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
                <div>
                  <label style={labelStyle}>Meeting Date *</label>
                  <DatePickerField value={form.meetingDate} onChange={(val) => setForm({ ...form, meetingDate: val })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Start Time *</label>
                  <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>End Time *</label>
                  <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} style={inputStyle} />
                </div>
              </div>

              {/* Mode, Link */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.8fr', gap: 14 }}>
                <div>
                  <label style={labelStyle}>Meeting Mode</label>
                  <select value={form.meetingMode} onChange={(e) => setForm({ ...form, meetingMode: e.target.value as MeetingMode })} style={inputStyle}>
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Meeting Link (Google Meet / Zoom)</label>
                  <input
                    type="url"
                    placeholder="https://meet.google.com/..."
                    value={form.meetingLink}
                    onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
                    style={{ ...inputStyle, borderColor: formErrors.meetingLink ? '#EF4444' : 'var(--border-color)' }}
                  />
                  {formErrors.meetingLink && <div style={{ fontSize: 11, color: '#EF4444', marginTop: 4 }}>{formErrors.meetingLink}</div>}
                </div>
              </div>

              {/* Assigned Employee, Reminder, Status */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
                <div>
                  <label style={labelStyle}>Assigned Employee</label>
                  <select value={form.assignedEmployee} onChange={(e) => setForm({ ...form, assignedEmployee: e.target.value })} style={inputStyle}>
                    {availableEmployees.map((emp) => (
                      <option key={emp} value={emp}>{emp}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Reminder</label>
                  <select value={form.reminder} onChange={(e) => setForm({ ...form, reminder: e.target.value as ReminderOption })} style={inputStyle}>
                    {REMINDER_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as MeetingStatus })} style={inputStyle}>
                    {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              {/* Participants */}
              <div>
                <label style={labelStyle}>Participant Email IDs (Lead / Attendees) *</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    placeholder="Enter lead or participant email ID (e.g. client@gmail.com) and press Add"
                    value={participantInput}
                    onChange={(e) => {
                      setParticipantInput(e.target.value)
                      if (formErrors.participants) setFormErrors((prev) => ({ ...prev, participants: '' }))
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addParticipant()
                      }
                    }}
                    style={{ ...inputStyle, borderColor: formErrors.participants ? '#EF4444' : 'var(--border-color)' }}
                  />
                  <button
                    type="button"
                    onClick={addParticipant}
                    style={{ padding: '0 16px', borderRadius: 10, border: 'none', background: 'var(--color-primary)', color: '#fff', fontWeight: 600, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}
                  >
                    + Add
                  </button>
                </div>
                {formErrors.participants && (
                  <div style={{ fontSize: 11.5, color: '#EF4444', marginTop: 6 }}>{formErrors.participants}</div>
                )}
                {form.participants.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                    {form.participants.map((p) => (
                      <span
                        key={p}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '4px 10px',
                          borderRadius: 999,
                          background: 'var(--color-primary-soft)',
                          color: 'var(--color-primary)',
                          fontSize: 12,
                          fontWeight: 500,
                        }}
                      >
                        {p}
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, participants: form.participants.filter((x) => x !== p) })}
                          style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', padding: 0, display: 'flex' }}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Agenda */}
              <div>
                <label style={labelStyle}>Agenda (Meeting Description)</label>
                <textarea
                  rows={3}
                  placeholder="Outline the key discussion points and meeting goals..."
                  value={form.agenda}
                  onChange={(e) => setForm({ ...form, agenda: e.target.value })}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  style={{ padding: '10px 18px', borderRadius: 10, border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--text-secondary)', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: '10px 22px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                >
                  {saving ? 'Saving...' : editingId ? 'Update Meeting' : 'Save Meeting'}
                </button>
              </div>
            </form>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* MEETING DETAIL MODAL */}
      {selectedMeeting && (
        <div {...backdropCloseProps(() => setSelectedMeeting(null))} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)', zIndex: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="animate-slide-up" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 20, width: '100%', maxWidth: 880, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 24px 60px rgba(0,0,0,0.45)' }}>
            {/* Header */}
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, position: 'sticky', top: 0, background: 'var(--bg-card)', zIndex: 5 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, padding: '4px 10px', borderRadius: 999, background: statusBadgeStyle[selectedMeeting.status].bg, color: statusBadgeStyle[selectedMeeting.status].color }}>
                    {selectedMeeting.status}
                  </span>
                  <span style={{ fontSize: 11.5, fontWeight: 600, padding: '4px 10px', borderRadius: 8, background: 'var(--hover-bg)', color: 'var(--text-secondary)' }}>
                    {selectedMeeting.meetingType}
                  </span>
                  <span style={{ fontSize: 11.5, color: 'var(--text-tertiary)' }}>
                    Reminder: {selectedMeeting.reminder}
                  </span>
                </div>
                <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }}>{selectedMeeting.title}</h2>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => openEditModal(selectedMeeting)} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Edit3 size={13} /> Edit
                </button>
                <button onClick={() => handleDeleteMeeting(selectedMeeting.id)} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.1)', color: '#F87171', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Trash2 size={13} /> Delete
                </button>
                <button onClick={() => setSelectedMeeting(null)} style={{ padding: 8, borderRadius: 8, border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <X size={20} />
                </button>
              </div>
            </div>

            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
              {/* Info Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
                <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-main)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 4 }}>DATE & TIME</div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>{formatDateReadable(selectedMeeting.meetingDate)}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{formatTime12h(selectedMeeting.startTime)} – {formatTime12h(selectedMeeting.endTime)}</div>
                </div>
                <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-main)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 4 }}>MODE & ACCESS</div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>{selectedMeeting.meetingMode}</div>
                  {selectedMeeting.meetingMode === 'Online' && selectedMeeting.meetingLink ? (
                    <a href={selectedMeeting.meetingLink} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--color-primary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      Join Link <ExternalLink size={11} />
                    </a>
                  ) : (
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{selectedMeeting.meetingMode === 'Offline' ? 'In-person meeting' : 'Online meeting'}</div>
                  )}
                </div>
                <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-main)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 4 }}>CLIENT / LEAD</div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>{selectedMeeting.relatedClient || '-'}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{selectedMeeting.relatedLead ? `Lead: ${selectedMeeting.relatedLead}` : 'No linked lead'}</div>
                </div>
                <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg-main)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 4 }}>ASSIGNED EMPLOYEE</div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>{selectedMeeting.assignedEmployee}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{selectedMeeting.participants.length} participant(s)</div>
                </div>
              </div>

              {/* Action Bar */}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  onClick={() => handleSendInvitations(selectedMeeting)}
                  style={{ padding: '9px 14px', borderRadius: 10, border: '1px solid rgba(99,102,241,0.4)', background: 'rgba(99,102,241,0.14)', color: 'var(--color-primary)', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Send size={14} /> {selectedMeeting.invitationSent ? 'Resend Invitations' : 'Send Meeting Invitations'}
                </button>
                <button
                  onClick={() => {
                    setRescheduleTarget(selectedMeeting)
                    setRescheduleForm({ date: selectedMeeting.meetingDate, startTime: selectedMeeting.startTime, endTime: selectedMeeting.endTime, reason: '' })
                  }}
                  style={{ padding: '9px 14px', borderRadius: 10, border: '1px solid rgba(245,158,11,0.4)', background: 'rgba(245,158,11,0.12)', color: '#FCD34D', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <RefreshCw size={14} /> Reschedule Meeting
                </button>
                <button
                  onClick={() => openConvertToTaskModal(selectedMeeting)}
                  style={{ padding: '9px 14px', borderRadius: 10, border: '1px solid rgba(16,185,129,0.4)', background: 'rgba(16,185,129,0.12)', color: '#34D399', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <CheckSquare size={14} /> Convert Outcome to Follow-Up Task
                </button>
                {selectedMeeting.status !== 'Completed' && (
                  <button
                    onClick={() => handleQuickStatus(selectedMeeting, 'Completed')}
                    style={{ padding: '9px 14px', borderRadius: 10, border: '1px solid rgba(34,197,94,0.4)', background: 'rgba(34,197,94,0.12)', color: '#4ADE80', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <CheckCircle2 size={14} /> Mark Completed
                  </button>
                )}
                {selectedMeeting.status !== 'Cancelled' && (
                  <button
                    onClick={() => handleQuickStatus(selectedMeeting, 'Cancelled')}
                    style={{ padding: '9px 14px', borderRadius: 10, border: '1px solid rgba(239,68,68,0.35)', background: 'rgba(239,68,68,0.1)', color: '#F87171', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <XCircle size={14} /> Cancel Meeting
                  </button>
                )}
              </div>

              {/* Agenda & Participants */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 16 }}>
                <div style={{ padding: 16, borderRadius: 14, background: 'var(--bg-main)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>AGENDA</div>
                  <div style={{ fontSize: 13.5, color: 'var(--text-primary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                    {selectedMeeting.agenda || 'No agenda provided.'}
                  </div>
                </div>
                <div style={{ padding: 16, borderRadius: 14, background: 'var(--bg-main)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>PARTICIPANTS</div>
                  {selectedMeeting.participants.length === 0 ? (
                    <div style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>No participants listed.</div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {selectedMeeting.participants.map((p) => (
                        <span key={p} style={{ padding: '4px 10px', borderRadius: 999, background: 'var(--hover-bg)', border: '1px solid var(--border-color)', fontSize: 12, color: 'var(--text-primary)' }}>
                          {p}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Notes & Outcomes */}
              <div style={{ padding: 18, borderRadius: 14, background: 'var(--bg-main)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FileText size={15} style={{ color: 'var(--color-secondary)' }} /> Meeting Notes & Outcomes
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <div>
                    <label style={labelStyle}>Meeting Notes</label>
                    <textarea
                      rows={4}
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      placeholder="Capture discussion notes..."
                      style={{ ...inputStyle, background: 'var(--bg-card)', resize: 'vertical' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Meeting Outcomes & Decisions</label>
                    <textarea
                      rows={4}
                      value={outcomesDraft}
                      onChange={(e) => setOutcomesDraft(e.target.value)}
                      placeholder="Key decisions, client feedback, next steps..."
                      style={{ ...inputStyle, background: 'var(--bg-card)', resize: 'vertical' }}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    onClick={() => handleSaveNotesAndOutcomes(false)}
                    style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-card)', color: 'var(--text-primary)', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
                  >
                    Save Notes & Outcomes
                  </button>
                  <button
                    onClick={() => handleSaveNotesAndOutcomes(true)}
                    style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#10B981', color: '#fff', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
                  >
                    Save & Mark Completed
                  </button>
                </div>
              </div>

              {/* Meeting History */}
              <div style={{ padding: 18, borderRadius: 14, background: 'var(--bg-main)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <History size={15} style={{ color: '#06B6D4' }} /> Meeting History
                </div>
                {selectedMeeting.history.length === 0 ? (
                  <div style={{ fontSize: 12.5, color: 'var(--text-tertiary)' }}>No history events recorded yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {selectedMeeting.history.slice().reverse().map((h, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, paddingBottom: 8, borderBottom: i < selectedMeeting.history.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{h.action}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{h.details}</div>
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-tertiary)', whiteSpace: 'nowrap' }}>
                          {new Date(h.timestamp).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RESCHEDULE MODAL */}
      {rescheduleTarget && (
        <div {...backdropCloseProps(() => setRescheduleTarget(null))} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', zIndex: 130, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="animate-slide-up" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 16, width: '100%', maxWidth: 440, padding: 24 }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
              Reschedule: {rescheduleTarget.title}
            </h3>
            <form onSubmit={handleRescheduleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={labelStyle}>New Date</label>
                <DatePickerField required value={rescheduleForm.date} onChange={(val) => setRescheduleForm({ ...rescheduleForm, date: val })} style={inputStyle} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={labelStyle}>Start Time</label>
                  <input type="time" required value={rescheduleForm.startTime} onChange={(e) => setRescheduleForm({ ...rescheduleForm, startTime: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>End Time</label>
                  <input type="time" required value={rescheduleForm.endTime} onChange={(e) => setRescheduleForm({ ...rescheduleForm, endTime: e.target.value })} style={inputStyle} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Reason (Optional)</label>
                <input type="text" placeholder="e.g. Client requested afternoon slot" value={rescheduleForm.reason} onChange={(e) => setRescheduleForm({ ...rescheduleForm, reason: e.target.value })} style={inputStyle} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" onClick={() => setRescheduleTarget(null)} style={{ padding: '9px 16px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" style={{ padding: '9px 18px', borderRadius: 8, border: 'none', background: '#F59E0B', color: '#000', fontWeight: 700, cursor: 'pointer' }}>
                  Confirm Reschedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONVERT TO FOLLOW-UP TASK MODAL */}
      {taskTarget && (
        <div {...backdropCloseProps(() => setTaskTarget(null))} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', zIndex: 130, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="animate-slide-up" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 16, width: '100%', maxWidth: 460, padding: 24 }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
              Convert Outcome to Follow-Up Task
            </h3>
            <form onSubmit={handleConvertOutcomeToTask} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={labelStyle}>Task Title</label>
                <input type="text" required value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} style={inputStyle} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={labelStyle}>Priority</label>
                  <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })} style={inputStyle}>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Due Date</label>
                  <DatePickerField required value={taskForm.dueDate} onChange={(val) => setTaskForm({ ...taskForm, dueDate: val })} style={inputStyle} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Assigned To</label>
                <select value={taskForm.assignedTo} onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })} style={inputStyle}>
                  {availableEmployees.map((emp) => (
                    <option key={emp} value={emp}>{emp}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                {onNavigate ? (
                  <button type="button" onClick={() => { setTaskTarget(null); onNavigate('tasks') }} style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                    Go to Tasks →
                  </button>
                ) : <span />}
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" onClick={() => setTaskTarget(null)} style={{ padding: '9px 16px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    Cancel
                  </button>
                  <button type="submit" style={{ padding: '9px 18px', borderRadius: 8, border: 'none', background: '#10B981', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                    Create Task
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
