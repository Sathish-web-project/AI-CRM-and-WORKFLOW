import { useState, useRef, useEffect } from 'react'

const suggested = [
  'Analyze my top 5 leads and suggest next actions',
  'Generate a sales proposal for TechCorp Inc.',
  'Summarize this week\'s meetings and create action items',
  'Which deals are at risk of going cold?',
  'Draft a follow-up email for Sarah Chen',
  'What\'s the revenue forecast for Q4 2026?',
]

type Message = {
  role: 'user' | 'assistant'
  content: string
  time: string
}

const initialMessages: Message[] = [
  {
    role: 'assistant',
    content: 'Hi John! 👋 I\'m your AI CRM assistant powered by GPT-4. I can help you analyze leads, generate proposals, summarize meetings, draft emails, and much more. What would you like to do today?',
    time: '10:00 AM',
  },
]

const aiResponses: Record<string, string> = {
  default: 'Great question! Based on your CRM data, I\'ve analyzed the relevant information. Here\'s what I found:\n\n**Key Insights:**\n• TechCorp Inc. (Sarah Chen) has a 92% lead score — highest this month\n• 3 deals in the Negotiation stage total ₹300,000 combined value\n• Your conversion rate improved 3.1% vs last month\n\n**Recommended Actions:**\n1. Follow up with Sarah Chen before 4 PM today (peak engagement window)\n2. Send the CloudWave proposal before the week ends\n3. Schedule a call with Nexus Systems — they\'ve been quiet for 5 days\n\nWould you like me to draft any emails or create calendar reminders?',
  proposal: '**Sales Proposal — TechCorp Inc.**\n\nDear Sarah,\n\nThank you for your interest in NexusCRM. Based on our conversations, I\'ve tailored this proposal to address TechCorp\'s specific needs for pipeline automation and AI-driven insights.\n\n**Recommended Plan: Enterprise (₹48,000/year)**\n• Unlimited users and contacts\n• AI-powered lead scoring\n• Workflow automation (unlimited)\n• Custom reporting & dashboards\n• Priority 24/7 support\n• Dedicated success manager\n\n**ROI Estimate:**\n• Expected 35% increase in sales productivity\n• 28% improvement in lead conversion\n• Estimated ₹180,000 additional revenue in Year 1\n\nI\'d love to schedule a 30-minute demo to walk through the platform. Would Thursday at 2 PM work for you?\n\nBest regards,\nJohn Davidson',
  email: '**Draft Email — Sarah Chen**\n\nSubject: Following up on our NexusCRM conversation\n\nHi Sarah,\n\nI wanted to follow up on our conversation from last week. I\'ve been thinking about the challenges you mentioned around lead tracking and pipeline visibility at TechCorp.\n\nI\'d love to show you how our AI-powered workflow automation can save your team 8+ hours per week and improve your close rate by an estimated 28%.\n\nAre you available for a quick 20-minute call this week? I have Thursday 2–4 PM or Friday morning available.\n\nLooking forward to hearing from you!\n\nBest,\nJohn',
  forecast: '**Q4 2026 Revenue Forecast**\n\nBased on your current pipeline and historical conversion rates:\n\n📊 **Pipeline Summary**\n• Total pipeline value: ₹1.33M\n• Weighted forecast (probability-adjusted): ₹847,000\n• Q4 target: ₹900,000\n\n📈 **Projections by Month**\n• October: ₹248,000 (87% confidence)\n• November: ₹312,000 (82% confidence)\n• December: ₹287,000 (76% confidence)\n\n⚠️ **Risk Factors**\n• CloudWave deal (₹63k) at risk — no response in 8 days\n• DataSync proposal hasn\'t been opened (resend recommended)\n\n✅ **Opportunities**\n• Nexus Systems deal likely to close this month (+₹124k)\n• 3 high-intent inbound leads this week\n\nShall I create a detailed PDF report?',
}

function getAIResponse(input: string): string {
  const lower = input.toLowerCase()
  if (lower.includes('proposal') || lower.includes('techcorp')) return aiResponses.proposal
  if (lower.includes('email') || lower.includes('follow')) return aiResponses.email
  if (lower.includes('forecast') || lower.includes('revenue') || lower.includes('q4')) return aiResponses.forecast
  return aiResponses.default
}

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user'
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: isUser ? 'flex-end' : 'flex-start',
        marginBottom: 16,
      }}
    >
      {!isUser && (
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #4F46E5, #7C3AED, #06B6D4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            marginRight: 10,
            marginTop: 4,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2">
            <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
        </div>
      )}
      <div
        style={{
          maxWidth: '72%',
          padding: '12px 16px',
          borderRadius: isUser ? '14px 14px 4px 14px' : '4px 14px 14px 14px',
          background: isUser
            ? 'linear-gradient(135deg, #4F46E5, #7C3AED)'
            : 'var(--bg-card)',
          border: isUser ? 'none' : '1px solid var(--border-color)',
          color: isUser ? '#FFFFFF' : 'var(--text-primary)',
          boxShadow: isUser
            ? '0 4px 12px rgba(79,70,229,0.3)'
            : '0 1px 4px rgba(0,0,0,0.04)',
        }}
      >
        <div
          style={{
            fontSize: 13,
            lineHeight: 1.6,
            whiteSpace: 'pre-wrap',
          }}
          dangerouslySetInnerHTML={{
            __html: msg.content
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
              .replace(/\n/g, '<br/>'),
          }}
        />
        <div
          style={{
            fontSize: 10,
            marginTop: 6,
            color: isUser ? 'rgba(255,255,255,0.6)' : 'var(--text-tertiary)',
            textAlign: 'right',
          }}
        >
          {msg.time}
        </div>
      </div>
      {isUser && (
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
            color: '#FFFFFF',
            fontSize: 11,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            marginLeft: 10,
            marginTop: 4,
          }}
        >
          JD
        </div>
      )}
    </div>
  )
}

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          background: 'linear-gradient(135deg, #4F46E5, #7C3AED, #06B6D4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--bg-card)" strokeWidth="2">
          <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
      </div>
      <div
        style={{
          padding: '12px 16px',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: '4px 14px 14px 14px',
          display: 'flex',
          gap: 5,
          alignItems: 'center',
        }}
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="typing-dot"
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: 'var(--text-secondary)',
              animationDelay: `${i * 0.2}s`,
            }}
          />
        ))}
      </div>
    </div>
  )
}

import api from '../utils/api'

export default function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchMessages();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing])

  const fetchMessages = async () => {
    try {
      const res = await api.get('/ai/chats');
      if (res.data.data && res.data.data.length > 0) {
        setMessages(res.data.data);
      } else {
        setMessages(initialMessages);
      }
    } catch (err) {
      console.error('Failed to fetch messages', err);
      setMessages(initialMessages);
    }
  };

  const saveToBackend = async (msg: Message) => {
    try {
      await api.post('/ai/chats', msg);
    } catch (err) {
      console.error('Failed to save message', err);
    }
  };

  const send = async (text: string) => {
    if (!text.trim()) return
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const userMsg: Message = { role: 'user', content: text, time: now };
    
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setTyping(true)
    
    await saveToBackend(userMsg);

    setTimeout(async () => {
      setTyping(false)
      const aiResponseText = getAIResponse(text);
      const aiMsg: Message = {
        role: 'assistant',
        content: aiResponseText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiMsg])
      await saveToBackend(aiMsg);
    }, 1800)
  }

  return (
    <div style={{ display: 'flex', gap: 20, height: 'calc(100vh - 120px)', minHeight: 600 }}>
      {/* Sidebar */}
      <div
        style={{
          width: 240,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          flexShrink: 0,
        }}
      >
        {/* New chat */}
        <button
          onClick={() => setMessages(initialMessages)}
          style={{
            padding: '10px 16px',
            borderRadius: 10,
            border: '1px solid #4F46E5',
            background: 'var(--hover-bg)',
            color: '#4F46E5',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontFamily: 'Inter, sans-serif',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Conversation
        </button>

        {/* AI Capabilities */}
        <div
          style={{
            background: 'var(--bg-card)',
            borderRadius: 12,
            border: '1px solid var(--border-color)',
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border-color)', fontSize: 11, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            AI Capabilities
          </div>
          {[
            { icon: '🎯', label: 'Lead Scoring' },
            { icon: '📝', label: 'Proposal Generator' },
            { icon: '📧', label: 'Email Drafting' },
            { icon: '📊', label: 'Sales Forecasting' },
            { icon: '🤝', label: 'Meeting Summary' },
            { icon: '💡', label: 'Next Best Action' },
            { icon: '😊', label: 'Sentiment Analysis' },
          ].map((cap) => (
            <div
              key={cap.label}
              onClick={() => send(`Help me with ${cap.label.toLowerCase()}`)}
              style={{
                padding: '9px 14px',
                fontSize: 12,
                color: 'var(--text-primary)',
                borderBottom: '1px solid var(--border-color)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                transition: 'background 0.1s',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-main)' }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
            >
              <span>{cap.icon}</span>
              {cap.label}
            </div>
          ))}
        </div>

        {/* Conversation history */}
        <div
          style={{
            background: 'var(--bg-card)',
            borderRadius: 12,
            border: '1px solid var(--border-color)',
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border-color)', fontSize: 11, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Recent
          </div>
          {[
            'TechCorp proposal review',
            'Q3 pipeline analysis',
            'Email templates batch',
            'Forecast for Aug',
          ].map((item, i) => (
            <div
              key={i}
              style={{
                padding: '9px 14px',
                fontSize: 12,
                color: 'var(--text-secondary)',
                borderBottom: '1px solid var(--border-color)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                transition: 'background 0.1s',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-main)' }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2">
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
              </svg>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Main chat */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--bg-card)',
          borderRadius: 16,
          border: '1px solid var(--border-color)',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            background: 'var(--bg-main)',
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #4F46E5, #7C3AED, #06B6D4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(79,70,229,0.3)',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2">
              <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>NexusAI Assistant</div>
            <div style={{ fontSize: 12, color: '#22C55E', display: 'flex', alignItems: 'center', gap: 5 }}>
              <div
                className="pulse-glow"
                style={{ width: 7, height: 7, borderRadius: '50%', background: '#22C55E' }}
              />
              Online · GPT-4 Powered
            </div>
          </div>
          <div
            style={{
              marginLeft: 'auto',
              background: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
              color: '#FFFFFF',
              fontSize: 11,
              fontWeight: 700,
              padding: '3px 10px',
              borderRadius: 6,
              letterSpacing: '0.3px',
            }}
          >
            AI
          </div>
        </div>

        {/* Messages */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px',
            background: 'var(--bg-main)',
          }}
        >
          {messages.map((msg, i) => (
            <MessageBubble key={i} msg={msg} />
          ))}
          {typing && <TypingIndicator />}
          <div ref={endRef} />
        </div>

        {/* Suggested prompts */}
        {messages.length <= 2 && (
          <div
            style={{
              padding: '12px 20px',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
              background: 'var(--bg-card)',
            }}
          >
            {suggested.slice(0, 3).map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-main)',
                  color: 'var(--text-secondary)',
                  fontSize: 12,
                  cursor: 'pointer',
                  fontFamily: 'Inter, sans-serif',
                  transition: 'all 0.15s',
                  textAlign: 'left',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = '#4F46E5'; (e.currentTarget as HTMLElement).style.color = '#4F46E5' }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)' }}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div
          style={{
            padding: '14px 16px',
            borderTop: '1px solid var(--border-color)',
            background: 'var(--bg-card)',
            display: 'flex',
            gap: 10,
            alignItems: 'flex-end',
          }}
        >
          <textarea
            placeholder="Ask anything about your CRM data, generate proposals, draft emails..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send(input)
              }
            }}
            rows={1}
            style={{
              flex: 1,
              padding: '10px 14px',
              borderRadius: 12,
              border: '1px solid var(--border-color)',
              fontSize: 13,
              color: 'var(--text-primary)',
              outline: 'none',
              fontFamily: 'Inter, sans-serif',
              resize: 'none',
              background: 'var(--bg-main)',
              lineHeight: 1.5,
            }}
          />
          <button
            onClick={() => send(input)}
            disabled={!input.trim() || typing}
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              border: 'none',
              background:
                input.trim() && !typing
                  ? 'linear-gradient(135deg, #4F46E5, #7C3AED)'
                  : 'var(--border-color)',
              color: input.trim() && !typing ? 'var(--bg-card)' : 'var(--text-tertiary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: input.trim() && !typing ? 'pointer' : 'not-allowed',
              flexShrink: 0,
              transition: 'all 0.15s',
              boxShadow: input.trim() && !typing ? '0 2px 8px rgba(79,70,229,0.3)' : 'none',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
