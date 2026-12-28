import { useEffect, useRef, useState } from 'react'
import assistantIcon from '../assets/nav-assistant-icon.png'

const INITIAL_MESSAGES = [
  {
    id: 'welcome',
    role: 'assistant',
    text: "Hello Nijanth! 👋 I'm your SmartAgri AI Farm Expert. Ask me about crop diseases, pest control, NPK schedules, yield optimization, or seasonal crops for Tamil Nadu.",
    time: 'Just now',
  },
]

const QUICK_PROMPTS = [
  'How to treat Rice Brown Spot?',
  'Control Fall Armyworm in maize',
  'Best NPK schedule for Paddy',
  'Top Rabi crops for Tamil Nadu',
]

function buildSmartAgriReply(query) {
  const q = query.toLowerCase()

  if (q.includes('brown spot') || q.includes('disease') || q.includes('fung')) {
    return 'For Rice Brown Spot (fungal): Spray Mancozeb (0.25%) or Carbendazim (0.1%) at early symptom stage. Maintain balanced potassium levels, avoid water stress, and use certified disease-free seeds (e.g., CO 39 or ADT 45).'
  }

  if (q.includes('armyworm') || q.includes('pest') || q.includes('caterpillar') || q.includes('aphid') || q.includes('whitefly')) {
    return 'For Fall Armyworm & leaf pests: Install pheromone traps (12/ha) for early monitoring, apply Neem formulation (Azadirachtin 1500 ppm) on early instars, or spray Emamectin benzoate (0.4 g/L) / Spinetoram directed into the leaf whorl.'
  }

  if (q.includes('npk') || q.includes('fertiliz') || q.includes('urea') || q.includes('nitrogen')) {
    return 'Recommended Paddy NPK schedule (120:60:60 kg/ha): Apply 100% P and 50% K + 25% N as basal dose, 50% N at active tillering (25–30 DAT), and remaining 25% N + 50% K at panicle initiation.'
  }

  if (q.includes('rabi') || q.includes('kharif') || q.includes('recommend') || q.includes('crop') || q.includes('tamil nadu')) {
    return 'For Loamy soils in Coimbatore / Erode (pH 6.5–7.2): Rice (94% suitability), Groundnut (89%), and Maize (86%) perform strongly. Ensure good drainage and 700–1,000 mm seasonal moisture.'
  }

  if (q.includes('yield') || q.includes('profit') || q.includes('harvest')) {
    return 'To boost grain yield above the 3,920 kg/ha district average: maintain optimal plant spacing (20×15 cm), split nitrogen into 3 stages, keep soil pH between 6.0 and 7.2, and scout weekly during humid spells.'
  }

  if (q.includes('weather') || q.includes('rain') || q.includes('irrigat')) {
    return 'Current Erode field conditions are 28°C (Partly Cloudy, 68% humidity) with low rainfall expected next week. Schedule light irrigation in the early morning and monitor rice plots for foliar spots.'
  }

  return "Based on your farm profile, I recommend checking leaf health early in the morning, maintaining soil pH between 6.0 and 7.3, and splitting fertilizer applications. You can also upload a leaf or pest photo in Disease Prediction or Pest Detection for an instant diagnosis!"
}

const FAB_POS_KEY = 'smartagri_ai_fab_pos_v1'

function loadFabPos() {
  try {
    const p = JSON.parse(window.localStorage.getItem(FAB_POS_KEY))
    if (p && typeof p.y === 'number') return { y: p.y }
  } catch {
    // ignore
  }
  return null
}

function formatCurrentTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function AiAssistantSidebar({ isOpen, onOpen, onClose }) {
  const [messages, setMessages] = useState(INITIAL_MESSAGES)
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const replyTimerRef = useRef(null)
  const fabRef = useRef(null)
  const dragRef = useRef(null)
  const movedRef = useRef(false)
  const posRef = useRef({ current: null, target: null, raf: 0 })
  const [isDragging, setIsDragging] = useState(false)

  const clampY = (y) => {
    const el = fabRef.current
    const h = el ? el.offsetHeight : 48
    return Math.min(Math.max(8, y), window.innerHeight - h - 8)
  }

  const applyY = (y) => {
    if (fabRef.current) {
      fabRef.current.style.top = `${y}px`
      fabRef.current.style.bottom = 'auto'
    }
  }

  const animate = () => {
    const s = posRef.current
    const diff = s.target - s.current
    if (Math.abs(diff) < 0.3) {
      s.current = s.target
      applyY(s.current)
      s.raf = 0
      return
    }
    s.current += diff * 0.22
    applyY(s.current)
    s.raf = window.requestAnimationFrame(animate)
  }

  const startAnimation = () => {
    if (!posRef.current.raf) {
      posRef.current.raf = window.requestAnimationFrame(animate)
    }
  }

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    const rect = fabRef.current.getBoundingClientRect()
    dragRef.current = {
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      startX: e.clientX,
      startY: e.clientY,
    }
    movedRef.current = false
    if (posRef.current.target === null) {
      posRef.current.current = rect.top
      posRef.current.target = rect.top
    }
    fabRef.current.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e) => {
    const d = dragRef.current
    if (!d) return
    if (
      !movedRef.current &&
      Math.abs(e.clientY - d.startY) < 5
    ) {
      return
    }
    if (!movedRef.current) {
      movedRef.current = true
      setIsDragging(true)
    }
    posRef.current.target = clampY(e.clientY - d.offsetY)
    startAnimation()
  }

  const handlePointerUp = (e) => {
    if (!dragRef.current) return
    dragRef.current = null
    fabRef.current?.releasePointerCapture?.(e.pointerId)
    setIsDragging(false)
    if (movedRef.current && posRef.current.target !== null) {
      try {
        window.localStorage.setItem(
          FAB_POS_KEY,
          JSON.stringify({ y: posRef.current.target }),
        )
      } catch {
        // ignore
      }
    }
  }

  const handleFabClick = () => {
    if (movedRef.current) {
      movedRef.current = false
      return
    }
    onOpen()
  }

  useEffect(() => {
    const s = posRef.current
    const saved = loadFabPos()
    if (saved) {
      s.current = clampY(saved.y)
      s.target = s.current
      applyY(s.current)
    }
    const onResize = () => {
      if (s.target === null) return
      s.target = clampY(s.target)
      s.current = s.target
      applyY(s.current)
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      if (s.raf) window.cancelAnimationFrame(s.raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus()
    }
  }, [isOpen])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) {
        window.clearTimeout(replyTimerRef.current)
      }
    }
  }, [])

  const sendQuestion = (rawText) => {
    const trimmed = rawText.trim()
    if (!trimmed || isTyping) return

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      time: formatCurrentTime(),
    }

    setMessages((prev) => [...prev, userMsg])
    setInputValue('')
    setIsTyping(true)

    replyTimerRef.current = window.setTimeout(() => {
      const botMsg = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        text: buildSmartAgriReply(trimmed),
        time: formatCurrentTime(),
      }
      setMessages((prev) => [...prev, botMsg])
      setIsTyping(false)
    }, 450)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendQuestion(inputValue)
  }

  const handleClearChat = () => {
    if (replyTimerRef.current) {
      window.clearTimeout(replyTimerRef.current)
    }
    setIsTyping(false)
    setMessages(INITIAL_MESSAGES)
  }

  return (
    <>
      {/* Floating bottom-right pop-up trigger button */}
      <button
        type="button"
        ref={fabRef}
        className={`ai-fab ${isOpen ? 'ai-fab--hidden' : ''} ${isDragging ? 'ai-fab--dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={handleFabClick}
        title="Click to chat • Drag up/down to move"
        aria-label="Open SmartAgri AI Assistant chat"
        aria-expanded={isOpen}
      >
        <span className="ai-fab__avatar">
          <img src={assistantIcon} alt="" aria-hidden="true" />
          <span className="ai-fab__online-dot" aria-hidden="true" />
        </span>
        <span className="ai-fab__label">AI Assistant</span>
      </button>

      {/* Subtle backdrop when right chat sidebar is open */}
      <div
        className={`ai-drawer-backdrop ${isOpen ? 'ai-drawer-backdrop--open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Right-side slide-in chat sidebar */}
      <aside
        className={`ai-chat-sidebar ${isOpen ? 'ai-chat-sidebar--open' : ''}`}
        aria-label="SmartAgri AI Assistant Chat"
        aria-hidden={!isOpen}
      >
        {/* Header */}
        <div className="ai-chat-sidebar__header">
          <div className="ai-chat-sidebar__brand">
            <div className="ai-chat-sidebar__avatar">
              <img src={assistantIcon} alt="" aria-hidden="true" />
            </div>
            <div>
              <h2 className="ai-chat-sidebar__title">SmartAgri AI</h2>
              <p className="ai-chat-sidebar__status">
                <span className="ai-chat-sidebar__status-dot" aria-hidden="true" />
                <span>Online • Farm Expert</span>
              </p>
            </div>
          </div>

          <div className="ai-chat-sidebar__actions">
            <button
              type="button"
              className="ai-chat-sidebar__icon-btn"
              onClick={handleClearChat}
              title="Reset conversation"
              aria-label="Reset conversation"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>

            <button
              type="button"
              className="ai-chat-sidebar__icon-btn"
              onClick={onClose}
              title="Close AI Assistant"
              aria-label="Close AI Assistant"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Quick suggested prompt chips */}
        <div className="ai-chat-prompts" aria-label="Suggested farming questions">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="ai-chat-prompt-chip"
              onClick={() => sendQuestion(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Messages stream */}
        <div className="ai-chat-messages" role="log" aria-live="polite">
          {messages.map((msg) => {
            const isUser = msg.role === 'user'
            return (
              <div
                key={msg.id}
                className={`ai-msg ${isUser ? 'ai-msg--user' : 'ai-msg--assistant'}`}
              >
                {!isUser && (
                  <span className="ai-msg__avatar" aria-hidden="true">
                    <img src={assistantIcon} alt="" />
                  </span>
                )}
                <div className="ai-msg__bubble-wrap">
                  <div className="ai-msg__bubble">{msg.text}</div>
                  <span className="ai-msg__time">{msg.time}</span>
                </div>
              </div>
            )
          })}

          {isTyping && (
            <div className="ai-msg ai-msg--assistant">
              <span className="ai-msg__avatar" aria-hidden="true">
                <img src={assistantIcon} alt="" />
              </span>
              <div className="ai-msg__bubble ai-msg__typing" aria-label="AI is typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Composer footer */}
        <form className="ai-chat-composer" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            className="ai-chat-composer__input"
            placeholder="Ask about crops, pests, diseases..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
          />
          <button
            type="submit"
            className="ai-chat-composer__send"
            disabled={!inputValue.trim() || isTyping}
            aria-label="Send message"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m22 2-7 20-4-9-9-4Z" />
              <path d="M22 2 11 13" />
            </svg>
          </button>
        </form>
      </aside>
    </>
  )
}
