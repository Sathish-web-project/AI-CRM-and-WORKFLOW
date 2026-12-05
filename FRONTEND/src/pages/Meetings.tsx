import React, { useState, useEffect, useMemo } from 'react';
import ModalPortal, { backdropCloseProps } from '../components/ModalPortal';
import DatePickerField from '../components/DatePickerField';
import api from '../utils/api';
import type { Page } from '../App';
import { useUser } from '../UserContext';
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
  CheckSquare,
  ExternalLink,
  Edit3,
  Trash2,
  X,
  List,
  LayoutGrid,
  SlidersHorizontal,
  MoreVertical,
  BarChart3,
  CalendarClock,
} from 'lucide-react';
import {
  CalendarMode,
  computeDurationLabel,
  FilterTab,
  formatDateReadable,
  formatTime12h,
  getInitials,
  getMeetingDateTime,
  MEETING_TYPES,
  MeetingHistoryItem,
  MeetingRecord,
  MeetingStatus,
  normalizeMeeting,
  reminderToMinutes,
  removeLocalMeta,
  saveLocalMeta,
  STATUS_OPTIONS,
  statusBadgeClass,
  todayISO,
  ViewTab,
} from '../components/meetings/meetingTypes';
import MeetingCalendarPanel from '../components/meetings/MeetingCalendarPanel';
import {
  ConvertToTaskModal,
  MeetingDetailsDrawer,
  MeetingFormModal,
  RescheduleMeetingModal,
} from '../components/meetings/MeetingModalsAndDrawer';
import {
  MeetingAnalyticsView,
  MeetingHistoryView,
  MeetingOverviewPanel,
} from '../components/meetings/MeetingOverviewAndAnalytics';

interface MeetingsProps {
  onNavigate?: (page: Page) => void;
}

export default function Meetings({ onNavigate: _onNavigate }: MeetingsProps) {
  const { profile } = useUser();
  const currentUserName = `${profile.firstName} ${profile.lastName}`.trim() || 'Sathishkumar A';

  const [meetings, setMeetings] = useState<MeetingRecord[]>([]);
  const [clientsList, setClientsList] = useState<string[]>([]);
  const [leadsList, setLeadsList] = useState<{ id: string; name: string; email?: string }[]>([]);
  const [projectsList, setProjectsList] = useState<any[]>([]);
  const [employeesList, setEmployeesList] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [pendingGmailDispatch, setPendingGmailDispatch] = useState<{
    recipients: string[];
    gmailComposeUrl: string;
    reason?: string;
    error?: string;
  } | null>(null);

  const availableEmployees = useMemo(
    () => Array.from(new Set([currentUserName, ...employeesList].filter(Boolean))),
    [currentUserName, employeesList]
  );

  // Navigation & Filters
  const [viewTab, setViewTab] = useState<ViewTab>('list');
  const [calendarMode, setCalendarMode] = useState<CalendarMode>('month');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [employeeFilter, setEmployeeFilter] = useState<string>('All');
  const [modeFilter, setModeFilter] = useState<string>('All');
  const [monthFilter, setMonthFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<'upcoming' | 'recent' | 'date_desc'>('upcoming');

  // Toast, Reminders & Menus
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [dismissedReminders, setDismissedReminders] = useState<string[]>([]);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Modals & Drawers
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<MeetingRecord | null>(null);
  const [prefillDate, setPrefillDate] = useState<string | undefined>(undefined);
  const [prefillTime, setPrefillTime] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  const [selectedMeeting, setSelectedMeeting] = useState<MeetingRecord | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<MeetingRecord | null>(null);
  const [taskTarget, setTaskTarget] = useState<MeetingRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MeetingRecord | null>(null);

  const showToast = (msg: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    fetchAllData();
    if (sessionStorage.getItem('bms_quick_action') === 'meetings') {
      sessionStorage.removeItem('bms_quick_action');
      openAddModal();
    }
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    const closeMenu = () => setOpenMenuId(null);
    document.addEventListener('click', closeMenu);
    return () => {
      clearInterval(timer);
      document.removeEventListener('click', closeMenu);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [meetingsRes, leadsRes, contactsRes, companiesRes, employeesRes, projectsRes] = await Promise.allSettled([
        api.get('/work/meetings'),
        api.get('/crm/leads'),
        api.get('/crm/contacts'),
        api.get('/crm/companies'),
        api.get('/admin/employees'),
        api.get('/work/projects'),
      ]);

      if (employeesRes.status === 'fulfilled' && employeesRes.value.data?.data) {
        setEmployeesList(
          (employeesRes.value.data.data || [])
            .map((e: any) => String(e.fullName || e.name || '').trim())
            .filter(Boolean)
        );
      }

      if (meetingsRes.status === 'fulfilled' && meetingsRes.value.data?.data) {
        setMeetings(meetingsRes.value.data.data.map(normalizeMeeting));
      }

      if (leadsRes.status === 'fulfilled' && leadsRes.value.data?.data) {
        setLeadsList(
          leadsRes.value.data.data.map((l: any) => ({
            id: String(l.id),
            name: l.name || `${l.firstName || ''} ${l.lastName || ''}`.trim() || l.email || 'Unnamed Lead',
            email: l.email ? String(l.email).trim() : '',
          }))
        );
      }

      if (projectsRes.status === 'fulfilled' && projectsRes.value.data?.data) {
        setProjectsList(projectsRes.value.data.data || []);
      }

      const clientNames = new Set<string>();
      if (companiesRes.status === 'fulfilled' && companiesRes.value.data?.data) {
        companiesRes.value.data.data.forEach((c: any) => {
          if (c.name) clientNames.add(c.name);
        });
      }
      if (contactsRes.status === 'fulfilled' && contactsRes.value.data?.data) {
        contactsRes.value.data.data.forEach((c: any) => {
          const full = `${c.firstName || ''} ${c.lastName || ''}`.trim();
          if (full) clientNames.add(full);
        });
      }
      setClientsList(Array.from(clientNames));
    } catch (err) {
      console.error('Error loading meetings data', err);
    } finally {
      setLoading(false);
    }
  };

  // Automatic reminders computation
  const activeReminders = useMemo(() => {
    return meetings.filter((m) => {
      if (dismissedReminders.includes(m.id)) return false;
      if (m.status !== 'Scheduled' && m.status !== 'Rescheduled') return false;
      const dt = getMeetingDateTime(m);
      if (!dt) return false;
      const diffMins = (dt.getTime() - nowTick) / 60000;
      const windowMins = reminderToMinutes(m.reminder);
      return diffMins >= -15 && diffMins <= windowMins;
    });
  }, [meetings, nowTick, dismissedReminders]);

  const todayStr = todayISO();

  // 6 Real KPI Counts
  const counts = useMemo(() => {
    const todayDate = new Date(`${todayStr}T00:00:00`);
    return {
      all: meetings.length,
      upcoming: meetings.filter((m) => {
        if (m.status === 'Cancelled' || m.status === 'Completed') return false;
        return new Date(`${m.meetingDate}T00:00:00`) >= todayDate;
      }).length,
      today: meetings.filter((m) => m.meetingDate === todayStr).length,
      completed: meetings.filter((m) => m.status === 'Completed').length,
      cancelled: meetings.filter((m) => m.status === 'Cancelled').length,
      followups: meetings.filter((m) => m.status === 'Completed' && !m.outcomes?.trim()).length,
    };
  }, [meetings, todayStr]);

  const filteredMeetings = useMemo(() => {
    const todayDate = new Date(`${todayStr}T00:00:00`);
    const list = meetings
      .filter((m) => {
        if (filterTab === 'upcoming') {
          if (m.status === 'Cancelled' || m.status === 'Completed') return false;
          return new Date(`${m.meetingDate}T00:00:00`) >= todayDate;
        }
        if (filterTab === 'today') return m.meetingDate === todayStr;
        if (filterTab === 'completed') return m.status === 'Completed';
        if (filterTab === 'cancelled') return m.status === 'Cancelled';
        if (filterTab === 'followups') return m.status === 'Completed' && !m.outcomes?.trim();
        return true;
      })
      .filter((m) => (statusFilter === 'All' ? true : m.status === statusFilter))
      .filter((m) => (typeFilter === 'All' ? true : m.meetingType === typeFilter))
      .filter((m) => (employeeFilter === 'All' ? true : m.assignedEmployee === employeeFilter))
      .filter((m) => (modeFilter === 'All' ? true : m.meetingMode === modeFilter))
      .filter((m) => (monthFilter ? m.meetingDate.startsWith(monthFilter) : true))
      .filter((m) => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          m.title.toLowerCase().includes(q) ||
          m.relatedClient.toLowerCase().includes(q) ||
          m.relatedLead.toLowerCase().includes(q) ||
          m.assignedEmployee.toLowerCase().includes(q) ||
          m.agenda.toLowerCase().includes(q) ||
          m.participants.some((p) => p.toLowerCase().includes(q))
        );
      });

    list.sort((a, b) => {
      if (sortBy === 'recent') return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      if (sortBy === 'date_desc') return `${b.meetingDate}T${b.startTime}`.localeCompare(`${a.meetingDate}T${a.startTime}`);
      return `${a.meetingDate}T${a.startTime}`.localeCompare(`${b.meetingDate}T${b.startTime}`);
    });

    return list;
  }, [meetings, filterTab, statusFilter, typeFilter, employeeFilter, modeFilter, monthFilter, searchQuery, sortBy, todayStr]);

  const appliedChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (filterTab !== 'all') chips.push({ key: 'tab', label: `View: ${filterTab}`, clear: () => setFilterTab('all') });
    if (statusFilter !== 'All') chips.push({ key: 'status', label: `Status: ${statusFilter}`, clear: () => setStatusFilter('All') });
    if (typeFilter !== 'All') chips.push({ key: 'type', label: `Type: ${typeFilter}`, clear: () => setTypeFilter('All') });
    if (employeeFilter !== 'All') chips.push({ key: 'emp', label: `Host: ${employeeFilter}`, clear: () => setEmployeeFilter('All') });
    if (modeFilter !== 'All') chips.push({ key: 'mode', label: `Mode: ${modeFilter}`, clear: () => setModeFilter('All') });
    if (monthFilter) chips.push({ key: 'month', label: `Month: ${monthFilter}`, clear: () => setMonthFilter('') });
    return chips;
  }, [filterTab, statusFilter, typeFilter, employeeFilter, modeFilter, monthFilter]);

  const clearAllFilters = () => {
    setFilterTab('all');
    setSearchQuery('');
    setStatusFilter('All');
    setTypeFilter('All');
    setEmployeeFilter('All');
    setModeFilter('All');
    setMonthFilter('');
    setSortBy('upcoming');
  };

  const openAddModal = (date?: string, time?: string) => {
    setEditingMeeting(null);
    setPrefillDate(date);
    setPrefillTime(time);
    setShowFormModal(true);
  };

  const openEditModal = (m: MeetingRecord) => {
    setEditingMeeting(m);
    setPrefillDate(undefined);
    setPrefillTime(undefined);
    setShowFormModal(true);
  };

  // Preserved API Save Handler
  const handleSaveMeeting = async (formData: Partial<MeetingRecord>, editingId: string | null) => {
    setSaving(true);
    const nowIso = new Date().toISOString();
    const payload = {
      title: formData.title,
      description: formData.description || '',
      type: formData.meetingType,
      meetingType: formData.meetingType,
      priority: formData.priority || 'Medium',
      company: formData.relatedClient || formData.relatedLead || 'Internal',
      relatedClient: formData.relatedClient || '',
      relatedLead: formData.relatedLead || '',
      relatedProject: formData.relatedProject || '',
      contactPerson: formData.contactPerson || '',
      date: formData.meetingDate,
      meetingDate: formData.meetingDate,
      time: formData.startTime,
      startTime: formData.startTime,
      endTime: formData.endTime,
      duration: computeDurationLabel(formData.startTime || '10:00', formData.endTime || '10:30'),
      meetingMode: formData.meetingMode,
      platform: formData.platform,
      meetingLink: formData.meetingLink || '',
      location: formData.location || '',
      assignedEmployee: formData.assignedEmployee || currentUserName,
      participants: formData.participants || [],
      agenda: formData.agenda || '',
      prepNotes: formData.prepNotes || '',
      reminder: formData.reminder || '30 min',
      status: formData.status || 'Scheduled',
      outcomes: formData.outcomes || '',
    };

    try {
      if (editingId) {
        const existing = meetings.find((m) => m.id === editingId);
        const updatedHistory: MeetingHistoryItem[] = [
          ...(existing?.history || []),
          {
            action: 'Meeting updated',
            details: `Status: ${payload.status} • ${payload.meetingDate} ${formatTime12h(payload.startTime || '')}`,
            timestamp: nowIso,
          },
        ];
        const res = await api.put(`/work/meetings/${editingId}`, { ...payload, history: updatedHistory, sendEmail: true });
        const emailStatus = res.data?.emailStatus;
        const extendedPatch: Partial<MeetingRecord> = {
          ...payload,
          history: updatedHistory,
          invitationSent: Boolean(emailStatus?.sent || existing?.invitationSent),
        };
        saveLocalMeta(editingId, extendedPatch);
        const saved = normalizeMeeting({ ...res.data.data, ...extendedPatch, id: editingId });
        setMeetings((prev) => prev.map((m) => (m.id === editingId ? saved : m)));
        if (selectedMeeting?.id === editingId) setSelectedMeeting(saved);
        if (emailStatus?.sent) {
          setPendingGmailDispatch(null);
          showToast(`Meeting updated & emailed via Gmail to ${emailStatus.recipients.join(', ')}`);
        } else if (emailStatus?.gmailComposeUrl) {
          setPendingGmailDispatch({
            recipients: emailStatus.recipients || [],
            gmailComposeUrl: emailStatus.gmailComposeUrl,
            reason: emailStatus.reason,
            error: emailStatus.error,
          });
          showToast('Meeting updated! Click "Open Gmail to Send" above or configure Gmail SMTP in Settings.', 'info');
        } else {
          showToast('Meeting updated successfully');
        }
      } else {
        const initialHistory: MeetingHistoryItem[] = [
          {
            action: 'Meeting scheduled',
            details: `${payload.meetingType} on ${payload.meetingDate} at ${formatTime12h(payload.startTime || '')}`,
            timestamp: nowIso,
          },
        ];
        const res = await api.post('/work/meetings', { ...payload, history: initialHistory });
        const emailStatus = res.data?.emailStatus;
        const createdId = String(res.data.data?.id || Date.now());
        const extendedPatch: Partial<MeetingRecord> = {
          ...payload,
          history: res.data.data?.history || initialHistory,
          invitationSent: Boolean(emailStatus?.sent),
        };
        saveLocalMeta(createdId, extendedPatch);
        const created = normalizeMeeting({ ...res.data.data, ...extendedPatch, id: createdId });
        setMeetings((prev) => [created, ...prev]);
        if (emailStatus?.sent) {
          setPendingGmailDispatch(null);
          showToast(`Meeting scheduled & sent via Gmail to ${emailStatus.recipients.join(', ')}`);
        } else if (emailStatus?.gmailComposeUrl) {
          setPendingGmailDispatch({
            recipients: emailStatus.recipients || [],
            gmailComposeUrl: emailStatus.gmailComposeUrl,
            reason: emailStatus.reason,
            error: emailStatus.error,
          });
          showToast('Meeting saved & scheduled! Click "Open Gmail to Send" or connect Gmail in Settings.', 'info');
        } else {
          showToast('Meeting scheduled successfully');
        }
      }
      setShowFormModal(false);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to save meeting', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMeeting = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/work/meetings/${deleteTarget.id}`);
      removeLocalMeta(deleteTarget.id);
      setMeetings((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      if (selectedMeeting?.id === deleteTarget.id) setSelectedMeeting(null);
      setDeleteTarget(null);
      showToast('Meeting deleted', 'info');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to delete meeting', 'error');
    }
  };

  const handleRescheduleConfirm = async (
    target: MeetingRecord,
    date: string,
    startTime: string,
    endTime: string,
    reason: string
  ) => {
    const nowIso = new Date().toISOString();
    try {
      const historyEntry: MeetingHistoryItem = {
        action: 'Meeting rescheduled',
        details: `Moved to ${date} (${formatTime12h(startTime)} - ${formatTime12h(endTime)})${reason ? ` — ${reason}` : ''}`,
        timestamp: nowIso,
      };
      const nextHistory = [...(target.history || []), historyEntry];
      await api.post(`/work/meetings/${target.id}/reschedule`, {
        meetingDate: date,
        startTime,
        endTime,
        reason,
      });
      const patch: Partial<MeetingRecord> = {
        meetingDate: date,
        startTime,
        endTime,
        status: 'Rescheduled',
        history: nextHistory,
      };
      saveLocalMeta(target.id, patch);
      setMeetings((prev) => prev.map((m) => (m.id === target.id ? { ...m, ...patch } : m)));
      if (selectedMeeting?.id === target.id) setSelectedMeeting({ ...selectedMeeting, ...patch });
      setRescheduleTarget(null);
      showToast('Meeting rescheduled and logged in history');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to reschedule meeting', 'error');
    }
  };

  const handleSendInvitations = async (m: MeetingRecord) => {
    const nowIso = new Date().toISOString();
    try {
      const res = await api.post(`/work/meetings/${m.id}/invite`, {
        title: m.title,
        participants: m.participants,
        meeting: m,
      });
      const emailStatus = res.data?.emailStatus;
      const historyEntry: MeetingHistoryItem = {
        action: emailStatus?.sent ? 'Invitations emailed via Gmail' : 'Invitation prepared for Gmail',
        details: m.participants.length > 0 ? `Prepared for ${m.participants.join(', ')}` : 'Invitation summary generated',
        timestamp: nowIso,
      };
      const patch: Partial<MeetingRecord> = {
        invitationSent: Boolean(emailStatus?.sent || m.invitationSent),
        history: [...(m.history || []), historyEntry],
      };
      saveLocalMeta(m.id, patch);
      setMeetings((prev) => prev.map((item) => (item.id === m.id ? { ...item, ...patch } : item)));
      if (selectedMeeting?.id === m.id) setSelectedMeeting({ ...selectedMeeting, ...patch });
      if (emailStatus?.sent) {
        setPendingGmailDispatch(null);
        showToast(`Meeting details emailed via Gmail to ${emailStatus.recipients.join(', ')}`, 'success');
      } else if (emailStatus?.gmailComposeUrl) {
        setPendingGmailDispatch({
          recipients: emailStatus.recipients || [],
          gmailComposeUrl: emailStatus.gmailComposeUrl,
          reason: emailStatus.reason,
          error: emailStatus.error,
        });
        window.open(emailStatus.gmailComposeUrl, '_blank', 'noopener,noreferrer');
        showToast('Opened Gmail compose with complete meeting details', 'info');
      } else {
        showToast('Add a valid participant email ID to send meeting details via Gmail.', 'info');
      }
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to send invitations', 'error');
    }
  };

  const handleSaveNotesAndOutcomes = async (
    meetingNotes: string,
    outcomes: string,
    markCompleted: boolean,
    extra?: { keyDecisions?: string; challengesDiscussed?: string }
  ) => {
    if (!selectedMeeting) return;
    const nowIso = new Date().toISOString();
    const nextStatus: MeetingStatus = markCompleted ? 'Completed' : selectedMeeting.status;
    try {
      await api.post(`/work/meetings/${selectedMeeting.id}/notes`, {
        meetingNotes,
        outcomes,
        status: nextStatus,
      });
      const historyEntry: MeetingHistoryItem = {
        action: markCompleted ? 'Completed with outcomes' : 'Notes & outcomes updated',
        details: outcomes ? `Outcome: ${outcomes.slice(0, 80)}` : 'Meeting minutes saved',
        timestamp: nowIso,
      };
      const patch: Partial<MeetingRecord> = {
        meetingNotes,
        outcomes,
        keyDecisions: extra?.keyDecisions ?? selectedMeeting.keyDecisions,
        challengesDiscussed: extra?.challengesDiscussed ?? selectedMeeting.challengesDiscussed,
        status: nextStatus,
        history: [...(selectedMeeting.history || []), historyEntry],
      };
      saveLocalMeta(selectedMeeting.id, patch);
      const updated = { ...selectedMeeting, ...patch };
      setSelectedMeeting(updated);
      setMeetings((prev) => prev.map((m) => (m.id === selectedMeeting.id ? updated : m)));
      showToast(markCompleted ? 'Meeting marked Completed with outcomes' : 'Meeting minutes saved');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to save notes', 'error');
    }
  };

  const handleConvertOutcomeToTask = async (data: {
    title: string;
    priority: string;
    dueDate: string;
    assignedTo: string;
  }) => {
    if (!taskTarget || !data.title.trim()) return;
    const nowIso = new Date().toISOString();
    try {
      await api.post(`/work/meetings/${taskTarget.id}/convert-task`, {
        title: data.title.trim(),
        priority: data.priority,
        dueDate: new Date(`${data.dueDate}T09:00:00`).toISOString(),
        company: taskTarget.relatedClient || taskTarget.relatedLead || 'Client Follow-up',
        assignedTo: data.assignedTo,
      });
      const historyEntry: MeetingHistoryItem = {
        action: 'Converted to follow-up task',
        details: `Created task "${data.title.trim()}" (${data.priority} priority)`,
        timestamp: nowIso,
      };
      const patch: Partial<MeetingRecord> = {
        history: [...(taskTarget.history || []), historyEntry],
      };
      saveLocalMeta(taskTarget.id, patch);
      setMeetings((prev) => prev.map((m) => (m.id === taskTarget.id ? { ...m, ...patch } : m)));
      if (selectedMeeting?.id === taskTarget.id) setSelectedMeeting({ ...selectedMeeting, ...patch });
      setTaskTarget(null);
      showToast('Follow-up task created from meeting outcome!');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to create follow-up task', 'error');
    }
  };

  const handleQuickStatus = async (m: MeetingRecord, status: MeetingStatus) => {
    const nowIso = new Date().toISOString();
    try {
      const historyEntry: MeetingHistoryItem = {
        action: `Marked as ${status}`,
        details: `Status changed from ${m.status} to ${status}`,
        timestamp: nowIso,
      };
      const nextHistory = [...(m.history || []), historyEntry];
      await api.put(`/work/meetings/${m.id}`, { status, history: nextHistory });
      const patch: Partial<MeetingRecord> = { status, history: nextHistory };
      saveLocalMeta(m.id, patch);
      setMeetings((prev) => prev.map((item) => (item.id === m.id ? { ...item, ...patch } : item)));
      if (selectedMeeting?.id === m.id) setSelectedMeeting({ ...selectedMeeting, ...patch });
      showToast(`Meeting marked as ${status}`);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to update status', 'error');
    }
  };

  const kpiCards: Array<{ label: string; count: number; tab: FilterTab; tone: string; icon: any }> = [
    { label: 'Total Meetings', count: counts.all, tab: 'all', tone: 'text-[var(--color-primary)]', icon: CalendarIcon },
    { label: 'Upcoming Meetings', count: counts.upcoming, tab: 'upcoming', tone: 'text-[var(--color-secondary)]', icon: CalendarClock },
    { label: "Today's Meetings", count: counts.today, tab: 'today', tone: 'text-[var(--color-highlight)]', icon: Clock },
    { label: 'Completed', count: counts.completed, tab: 'completed', tone: 'text-[var(--color-success)]', icon: CheckCircle2 },
    { label: 'Cancelled', count: counts.cancelled, tab: 'cancelled', tone: 'text-[var(--color-danger)]', icon: XCircle },
    { label: 'Pending Follow-ups', count: counts.followups, tab: 'followups', tone: 'text-[var(--color-warning)]', icon: Bell },
  ];

  return (
    <div className="space-y-5 animate-slide-up pb-12">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-[var(--bg-card)] border text-xs font-semibold shadow-2xl ${
            toast.type === 'error'
              ? 'border-rose-500/40 text-[var(--color-danger)]'
              : 'border-[var(--color-primary)]/40 text-[var(--color-primary)]'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* 1. HEADER */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[var(--color-primary)] text-[var(--text-on-primary)] flex items-center justify-center shadow-lg shrink-0">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight m-0">
              Meetings &amp; Calendar
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] m-0">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} • Schedule client sessions, manage invitations &amp; track follow-ups
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={fetchAllData} className="crm-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button type="button" onClick={() => openAddModal()} className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Add Meeting
          </button>
        </div>
      </div>

      {/* Reminders Banner */}
      {activeReminders.length > 0 && (
        <div className="crm-card p-3.5 border-[var(--color-highlight)]/45 bg-[var(--color-highlight-soft)]/50 space-y-2">
          {activeReminders.map((rem) => (
            <div key={rem.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[var(--color-highlight)] shrink-0" />
                <span>
                  <strong>Reminder ({rem.reminder} before):</strong> {rem.title} — {formatDateReadable(rem.meetingDate)} at {formatTime12h(rem.startTime)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setSelectedMeeting(rem)} className="crm-btn-secondary px-2.5 py-1 text-[11px]">
                  Open Details
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedReminders((p) => [...p, rem.id])}
                  className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pending Gmail Compose Dispatch Banner */}
      {pendingGmailDispatch && (
        <div className="crm-card p-3.5 border-[var(--color-primary)]/40 bg-[var(--color-primary-soft)] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <strong>Gmail Invitation Ready:</strong> Recipients ({pendingGmailDispatch.recipients.join(', ')}). Click to launch Gmail Web Compose or configure Gmail SMTP in Settings.
          </div>
          <div className="flex items-center gap-2">
            <a
              href={pendingGmailDispatch.gmailComposeUrl}
              target="_blank"
              rel="noreferrer"
              className="crm-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 no-underline"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open Gmail to Send
            </a>
            <button type="button" onClick={() => setPendingGmailDispatch(null)} className="text-[var(--text-secondary)] bg-transparent border-none cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. 6 CLICKABLE KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {kpiCards.map((k) => {
          const Icon = k.icon;
          const active = viewTab === 'list' && filterTab === k.tab;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => {
                setFilterTab(k.tab);
                setViewTab('list');
              }}
              className={`crm-card p-4 text-left transition-all cursor-pointer ${
                active ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]/30 bg-[var(--color-primary-soft)]/30' : 'hover:border-[var(--color-primary)]/45'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">{k.label}</span>
                <Icon className={`w-4 h-4 ${k.tone}`} />
              </div>
              <div className="text-2xl font-extrabold text-[var(--text-primary)]">{k.count}</div>
            </button>
          );
        })}
      </div>

      {/* 3. SEGMENTED NAVIGATION BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3">
        <div className="flex flex-wrap gap-1.5">
          {([
            ['overview', 'Overview', LayoutGrid],
            ['list', 'List View', List],
            ['calendar', 'Calendar View', CalendarIcon],
            ['agenda', 'Agenda View', Clock],
            ['history', 'Meeting History', History],
            ['analytics', 'Analytics', BarChart3],
          ] as const).map(([id, label, Icon]) => {
            const active = viewTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setViewTab(id);
                  if (id === 'agenda') setCalendarMode('agenda');
                  if (id === 'calendar' && calendarMode === 'agenda') setCalendarMode('month');
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-all inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent shadow-sm'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-color)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. SEARCH & ADVANCED FILTER TOOLBAR (FOR LIST / CALENDAR / AGENDA) */}
      {(viewTab === 'list' || viewTab === 'calendar' || viewTab === 'agenda') && (
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-lg">
              <Search className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, client, lead, host, or participant email..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs text-[var(--text-primary)]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                className={`crm-btn-secondary px-3 py-2 inline-flex items-center gap-1.5 ${
                  appliedChips.length > 0 ? 'border-[var(--color-primary)] text-[var(--color-primary)]' : ''
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters {appliedChips.length > 0 ? `(${appliedChips.length})` : ''}
              </button>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]"
              >
                <option value="upcoming">Sort: Upcoming Time</option>
                <option value="date_desc">Sort: Latest Date</option>
                <option value="recent">Sort: Recently Created</option>
              </select>
              {(appliedChips.length > 0 || searchQuery) && (
                <button type="button" onClick={clearAllFilters} className="crm-btn-secondary px-3 py-2 text-[var(--color-danger)]">
                  Clear All
                </button>
              )}
            </div>
          </div>

          {filtersOpen && (
            <div className="crm-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <option value="All">Status: All</option>
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <option value="All">All Meeting Types</option>
                {MEETING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={employeeFilter} onChange={(e) => setEmployeeFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <option value="All">Host: All Employees</option>
                {availableEmployees.map((emp) => <option key={emp} value={emp}>{emp}</option>)}
              </select>
              <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)]">
                <option value="All">Platform: All</option>
                <option value="Online">Online (Meet/Zoom/Teams)</option>
                <option value="Offline">Physical Location</option>
              </select>
              <DatePickerField
                mode="month"
                value={monthFilter}
                onChange={setMonthFilter}
                placeholder="Enter month"
                className="w-full px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] text-xs"
              />
            </div>
          )}

          {appliedChips.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {appliedChips.map((ch) => (
                <button
                  key={ch.key}
                  type="button"
                  onClick={ch.clear}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]/30 inline-flex items-center gap-1 cursor-pointer"
                >
                  {ch.label} <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. MAIN TAB CONTENT */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="crm-card p-5 h-52 animate-pulse bg-[var(--bg-elevated)]/60" />
          ))}
        </div>
      ) : viewTab === 'overview' ? (
        <MeetingOverviewPanel
          meetings={meetings}
          onSelectMeeting={setSelectedMeeting}
          onAddMeeting={() => openAddModal()}
        />
      ) : viewTab === 'calendar' || viewTab === 'agenda' ? (
        <MeetingCalendarPanel
          meetings={filteredMeetings}
          calendarMode={viewTab === 'agenda' ? 'agenda' : calendarMode}
          onChangeMode={(mode) => {
            setCalendarMode(mode);
            if (mode === 'agenda') setViewTab('agenda');
            else if (viewTab === 'agenda') setViewTab('calendar');
          }}
          onSelectMeeting={setSelectedMeeting}
          onAddOnDate={(dateIso, timeStr) => openAddModal(dateIso, timeStr)}
          onDropReschedule={async (m, newDate, newStart) => {
            await handleRescheduleConfirm(
              m,
              newDate,
              newStart || m.startTime,
              m.endTime,
              'Rescheduled via Calendar drag-and-drop'
            );
          }}
        />
      ) : viewTab === 'history' ? (
        <MeetingHistoryView meetings={meetings} onSelectMeeting={setSelectedMeeting} />
      ) : viewTab === 'analytics' ? (
        <MeetingAnalyticsView meetings={meetings} />
      ) : (
        /* LIST VIEW WITH REDESIGNED MEETING CARDS */
        filteredMeetings.length === 0 ? (
          <div className="crm-card p-12 text-center space-y-3">
            <CalendarIcon className="w-8 h-8 mx-auto text-[var(--text-tertiary)] opacity-60" />
            <div className="text-sm font-bold text-[var(--text-primary)]">
              You&apos;re all caught up. Schedule your next meeting to get started.
            </div>
            <button type="button" onClick={() => openAddModal()} className="crm-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Add Meeting
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredMeetings.map((m) => (
              <div
                key={m.id}
                onClick={() => setSelectedMeeting(m)}
                className="crm-card p-5 flex flex-col justify-between gap-4 hover:border-[var(--color-primary)]/45 hover:shadow-md transition-all cursor-pointer"
              >
                <div className="space-y-3">
                  {/* Top Row: Status + Type + Three-Dot Menu */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass(m.status)}`}>
                        {m.status}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--text-tertiary)]">{m.meetingCode}</span>
                    </div>

                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <span className="text-[11px] font-semibold text-[var(--color-primary)]">{m.meetingType}</span>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setOpenMenuId(openMenuId === m.id ? null : m.id)}
                          className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-none cursor-pointer"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                        {openMenuId === m.id && (
                          <div className="absolute right-0 top-7 z-30 w-44 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xl p-1 text-xs space-y-0.5">
                            <button type="button" onClick={() => { setSelectedMeeting(m); setOpenMenuId(null); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-elevated)]">View Details</button>
                            <button type="button" onClick={() => { openEditModal(m); setOpenMenuId(null); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-elevated)]">Edit Meeting</button>
                            {m.status !== 'Completed' && (
                              <button type="button" onClick={() => { handleQuickStatus(m, 'Completed'); setOpenMenuId(null); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--color-success)]">Mark Completed</button>
                            )}
                            {m.status !== 'Cancelled' && (
                              <button type="button" onClick={() => { handleQuickStatus(m, 'Cancelled'); setOpenMenuId(null); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--color-danger)]">Cancel Meeting</button>
                            )}
                            <button type="button" onClick={() => { setDeleteTarget(m); setOpenMenuId(null); }} className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-rose-500/10 text-[var(--color-danger)]">Delete Meeting</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Title & Client */}
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-primary)] m-0">{m.title}</h3>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {m.relatedClient ? `Client: ${m.relatedClient}` : 'Internal Session'}
                      {m.relatedLead ? ` • Lead: ${m.relatedLead}` : ''}
                    </div>
                  </div>

                  {/* Structured Info Box */}
                  <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-color)] space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--text-primary)]">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <CalendarIcon className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                        {formatDateReadable(m.meetingDate)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[var(--color-primary)] font-semibold">
                        <Clock className="w-3.5 h-3.5" />
                        {formatTime12h(m.startTime)} – {formatTime12h(m.endTime)} ({computeDurationLabel(m.startTime, m.endTime)})
                      </span>
                    </div>

                    {m.meetingLink ? (
                      <a
                        href={m.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[11px] text-[var(--color-secondary)] inline-flex items-center gap-1.5 truncate max-w-full hover:underline"
                      >
                        <Video className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{m.meetingLink}</span>
                      </a>
                    ) : (
                      <div className="text-[11px] text-[var(--text-secondary)] inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[var(--color-highlight)]" />
                        {m.location || m.platform || m.meetingMode}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1 text-[11px] text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-[var(--color-primary)] text-[var(--text-on-primary)] text-[9px] font-bold flex items-center justify-center">
                          {getInitials(m.assignedEmployee)}
                        </span>
                        {m.assignedEmployee}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Bell className="w-3 h-3" /> {m.reminder}
                      </span>
                    </div>
                  </div>

                  {/* Participants Preview */}
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[var(--text-tertiary)]" />
                      {m.participants.length} participant(s)
                    </span>
                    {m.invitationSent && (
                      <span className="text-[10px] font-semibold text-[var(--color-success)]">Invite Sent</span>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-color)]" onClick={(e) => e.stopPropagation()}>
                  <button type="button" onClick={() => setRescheduleTarget(m)} className="crm-btn-secondary py-2 text-xs inline-flex items-center justify-center gap-1">
                    <RefreshCw className="w-3 h-3" /> Reschedule
                  </button>
                  <button type="button" onClick={() => handleSendInvitations(m)} className="crm-btn-secondary py-2 text-xs inline-flex items-center justify-center gap-1 text-[var(--color-primary)]">
                    <Send className="w-3 h-3" /> Invite
                  </button>
                  <button type="button" onClick={() => setTaskTarget(m)} className="crm-btn-primary py-2 text-xs inline-flex items-center justify-center gap-1">
                    <CheckSquare className="w-3 h-3" /> + Task
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* MODALS & DRAWERS */}
      <MeetingFormModal
        open={showFormModal}
        editing={editingMeeting}
        prefillDate={prefillDate}
        prefillTime={prefillTime}
        currentUserName={currentUserName}
        clientsList={clientsList}
        leadsList={leadsList}
        projectsList={projectsList}
        employeesList={availableEmployees}
        saving={saving}
        onClose={() => setShowFormModal(false)}
        onSubmit={handleSaveMeeting}
      />

      <MeetingDetailsDrawer
        meeting={selectedMeeting}
        onClose={() => setSelectedMeeting(null)}
        onEdit={openEditModal}
        onReschedule={(m) => setRescheduleTarget(m)}
        onSendInvite={handleSendInvitations}
        onConvertToTask={(m) => setTaskTarget(m)}
        onQuickStatus={handleQuickStatus}
        onSaveNotes={handleSaveNotesAndOutcomes}
        onDelete={(m) => setDeleteTarget(m)}
      />

      <RescheduleMeetingModal
        target={rescheduleTarget}
        onClose={() => setRescheduleTarget(null)}
        onConfirm={async (date, start, end, reason) => {
          if (rescheduleTarget) await handleRescheduleConfirm(rescheduleTarget, date, start, end, reason);
        }}
      />

      <ConvertToTaskModal
        target={taskTarget}
        employeesList={availableEmployees}
        currentUserName={currentUserName}
        onClose={() => setTaskTarget(null)}
        onConfirm={handleConvertOutcomeToTask}
      />

      {deleteTarget && (
        <ModalPortal>
          <div {...backdropCloseProps(() => setDeleteTarget(null))} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-color)] p-6 space-y-4 text-xs">
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Confirm Meeting Deletion</h3>
              <p className="text-[var(--text-secondary)] m-0">
                Permanently remove <strong>{deleteTarget.title}</strong> ({formatDateReadable(deleteTarget.meetingDate)})? Linked follow-up tasks and client records remain untouched.
              </p>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setDeleteTarget(null)} className="crm-btn-secondary px-4 py-2">Cancel</button>
                <button type="button" onClick={handleDeleteMeeting} className="crm-btn-danger px-4 py-2 inline-flex items-center gap-1">
                  <Trash2 className="w-3.5 h-3.5" /> Delete Meeting
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
