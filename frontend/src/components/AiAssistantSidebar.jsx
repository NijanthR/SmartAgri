import { useEffect, useRef, useState } from 'react'
import assistantIcon from '../assets/nav-assistant-icon.png'
import { useLanguage } from '../config/useLanguage'

const INITIAL_MESSAGES_BY_LANG = {
  en: [
    {
      id: 'welcome',
      role: 'assistant',
      text: "Hello Nijanth! 👋 I'm your SmartAgri AI Farm Expert. Ask me about crop diseases, pest control, NPK schedules, or attach a field photo / use voice input.",
      time: 'Just now',
    },
  ],
  ta: [
    {
      id: 'welcome',
      role: 'assistant',
      text: 'வணக்கம் நிஜாந்த்! 👋 நான் உங்கள் SmartAgri AI வேளாண் நிபுணர். பயிர் நோய்கள், பூச்சி கட்டுப்பாடு, உர அட்டவணை பற்றி கேட்கவும் அல்லது படம் / குரல் மூலம் கேள்வி கேட்கவும்.',
      time: 'இப்போது',
    },
  ],
}

const QUICK_PROMPTS_BY_LANG = {
  en: [
    'How to treat Rice Brown Spot?',
    'Control Fall Armyworm in maize',
    'Best NPK schedule for Paddy',
    'Top Rabi crops for Tamil Nadu',
  ],
  ta: [
    'நெல் பழுப்பு புள்ளி நோய் சிகிச்சை?',
    'சோளப் படைப்புழு கட்டுப்பாடு',
    'நெல் பயிருக்கு சிறந்த NPK அளவு',
    'தமிழ்நாட்டிற்கு சிறந்த ரபி பயிர்கள்',
  ],
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function buildSmartAgriReply(query, attachments = [], lang = 'en') {
  const q = query.toLowerCase()
  const hasImages = attachments.some((f) => f.isImage)
  const fileNames = attachments.map((f) => f.name).join(', ')

  if (lang === 'ta') {
    if (attachments.length > 0 && !q) {
      if (hasImages) {
        return `உங்கள் படம் (${fileNames}) பெறப்பட்டது. இலைகளில் மஞ்சள் வளையத்துடன் பழுப்புப் புள்ளிகள் இருந்தால் மான்கோசெப் (0.25%) தெளிக்கவும். பயிர் பெயர் மற்றும் அறிகுறிகளைப் பகிர்ந்தால் துல்லியமான தீர்வு தருகிறேன்!`
      }
      return `உங்கள் கோப்பு (${fileNames}) பெறப்பட்டது. மண் pH, NPK உர அளவு அல்லது பருவப் பயிர் குறித்து எதைச் சரிபார்க்க வேண்டும் எனக் கூறவும்.`
    }

    const prefix =
      attachments.length > 0 ? `இணைக்கப்பட்ட கோப்பு (${fileNames}) பார்க்கப்பட்டது. ` : ''

    if (q.includes('brown spot') || q.includes('disease') || q.includes('பழுப்பு') || q.includes('நோய்')) {
      return `${prefix}நெல் பழுப்பு புள்ளி நோய்க்கு: மான்கோசெப் (0.25%) அல்லது கார்பென்டாசிம் (0.1%) தெளிக்கவும். சமச்சீர் பொட்டாஷ் உரமிட்டு நோயற்ற விதைகளை (CO 39, ADT 45) பயன்படுத்தவும்.`
    }

    if (q.includes('armyworm') || q.includes('pest') || q.includes('படைப்புழு') || q.includes('பூச்சி')) {
      return `${prefix}படைப்புழு மற்றும் இலைப் பூச்சிகளுக்கு: ஏக்கருக்கு 5 இனக்கவர்ச்சிப் பொறி வைக்கவும்; எமாமெக்டின் பென்சோயேட் (0.4 கி/லி) அல்லது வேப்பங்கரைசல் குருத்தில் தெளிக்கவும்.`
    }

    if (q.includes('npk') || q.includes('உரம்') || q.includes('அட்டவணை') || q.includes('தழைச்சத்து')) {
      return `${prefix}நெல் NPK பரிந்துரை (120:60:60 கிலோ/ஹெ): 100% மணிச்சத்து + 50% சாம்பல் + 25% தழைச்சத்தை அடியுரமாகவும், மீதி தழைச்சத்தை தூர்கட்டும் மற்றும் கதிர் உருவாகும் பருவத்திலும் பிரித்து இடவும்.`
    }

    if (q.includes('rabi') || q.includes('ரபி') || q.includes('பயிர்') || q.includes('தமிழ்நாடு')) {
      return `${prefix}ஈரோடு / கோவை வண்டல் கலந்த மண்ணிற்கு (pH 6.5–7.2): நெல் (94%), நிலக்கடலை (89%), மக்காச்சோளம் (86%) சிறந்த மகசூல் தரும்.`
    }

    return `${prefix}உங்கள் பண்ணை விவரங்களின்படி, காலையில் பயிர்களைக் கண்காணித்து மண் pH 6.0–7.3 அளவில் பேணவும். நோய் கணிப்பு அல்லது பூச்சி கண்டறிதல் பக்கத்தில் இலைப் படத்தைப் பதிவேற்றி உடனடி பரிசோதனையும் செய்யலாம்!`
  }

  if (attachments.length > 0 && !q) {
    if (hasImages) {
      return `I received your image (${fileNames}). Leaf color and surface texture look ready for inspection — check for brown lesions with yellow halos (apply Mancozeb 0.25% if fungal spots appear) or larval feeding holes. Tell me the crop name and symptoms for a targeted treatment plan!`
    }
    return `I received your file (${fileNames}). Share which parameter you'd like me to review — such as soil pH, NPK dosage, rainfall, or seasonal crop suitability — and I'll give tailored recommendations.`
  }

  const filePrefix =
    attachments.length > 0
      ? `Reviewed attached ${hasImages ? 'photo' : 'file'} (${fileNames}). `
      : ''

  if (q.includes('brown spot') || q.includes('disease') || q.includes('fung')) {
    return `${filePrefix}For Rice Brown Spot (fungal): Spray Mancozeb (0.25%) or Carbendazim (0.1%) at early symptom stage. Maintain balanced potassium levels, avoid water stress, and use certified disease-free seeds (e.g., CO 39 or ADT 45).`
  }

  if (q.includes('armyworm') || q.includes('pest') || q.includes('caterpillar') || q.includes('aphid') || q.includes('whitefly')) {
    return `${filePrefix}For Fall Armyworm & leaf pests: Install pheromone traps (12/ha) for early monitoring, apply Neem formulation (Azadirachtin 1500 ppm) on early instars, or spray Emamectin benzoate (0.4 g/L) / Spinetoram directed into the leaf whorl.`
  }

  if (q.includes('npk') || q.includes('fertiliz') || q.includes('urea') || q.includes('nitrogen')) {
    return `${filePrefix}Recommended Paddy NPK schedule (120:60:60 kg/ha): Apply 100% P and 50% K + 25% N as basal dose, 50% N at active tillering (25–30 DAT), and remaining 25% N + 50% K at panicle initiation.`
  }

  if (q.includes('rabi') || q.includes('kharif') || q.includes('recommend') || q.includes('crop') || q.includes('tamil nadu')) {
    return `${filePrefix}For Loamy soils in Coimbatore / Erode (pH 6.5–7.2): Rice (94% suitability), Groundnut (89%), and Maize (86%) perform strongly. Ensure good drainage and 700–1,000 mm seasonal moisture.`
  }

  if (q.includes('yield') || q.includes('profit') || q.includes('harvest')) {
    return `${filePrefix}To boost grain yield above the 3,920 kg/ha district average: maintain optimal plant spacing (20×15 cm), split nitrogen into 3 stages, keep soil pH between 6.0 and 7.2, and scout weekly during humid spells.`
  }

  if (q.includes('weather') || q.includes('rain') || q.includes('irrigat')) {
    return `${filePrefix}Current Erode field conditions are 28°C (Partly Cloudy, 68% humidity) with low rainfall expected next week. Schedule light irrigation in the early morning and monitor rice plots for foliar spots.`
  }

  return `${filePrefix}Based on your farm profile, I recommend checking leaf health early in the morning, maintaining soil pH between 6.0 and 7.3, and splitting fertilizer applications. You can also attach a leaf photo or use Disease Prediction and Pest Detection for an instant scan!`
}

const FAB_POS_KEY = 'smartagri_ai_fab_pos_v1'
const SETTINGS_STORAGE_KEY = 'smartagri_settings_v1'

function loadFabPos() {
  try {
    const p = JSON.parse(window.localStorage.getItem(FAB_POS_KEY))
    if (p && typeof p.y === 'number') return { y: p.y }
  } catch {
    // ignore
  }
  return null
}

function getSpeechLocale() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (String(parsed?.language || '').toLowerCase().includes('tamil')) {
        return 'ta-IN'
      }
    }
  } catch {
    // ignore
  }
  return 'en-IN'
}

function formatCurrentTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function AiAssistantSidebar({ isOpen, onOpen, onClose }) {
  const { lang, t } = useLanguage()
  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [selectedFiles, setSelectedFiles] = useState([])
  const [isListening, setIsListening] = useState(false)
  const [voiceNotice, setVoiceNotice] = useState('')
  const [isTyping, setIsTyping] = useState(false)

  const welcomeMessage =
    (INITIAL_MESSAGES_BY_LANG[lang] || INITIAL_MESSAGES_BY_LANG.en)[0]
  const displayMessages = [welcomeMessage, ...messages]
  const quickPrompts = QUICK_PROMPTS_BY_LANG[lang] || QUICK_PROMPTS_BY_LANG.en

  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const fileInputRef = useRef(null)
  const recognitionRef = useRef(null)
  const blobUrlsRef = useRef([])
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
    if (!movedRef.current && Math.abs(e.clientY - d.startY) < 5) {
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
    } else if (recognitionRef.current) {
      recognitionRef.current.abort()
      recognitionRef.current = null
      setIsListening(false)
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
    const urls = blobUrlsRef.current
    return () => {
      if (replyTimerRef.current) {
        window.clearTimeout(replyTimerRef.current)
      }
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  const handleOpenFilePicker = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    const mapped = files.map((file, idx) => {
      const isImage = file.type.startsWith('image/')
      const previewUrl = isImage ? URL.createObjectURL(file) : null
      if (previewUrl) {
        blobUrlsRef.current.push(previewUrl)
      }
      return {
        id: `${Date.now()}-${idx}-${file.name}`,
        name: file.name,
        sizeLabel: formatFileSize(file.size),
        isImage,
        previewUrl,
      }
    })

    setSelectedFiles((prev) => [...prev, ...mapped])
    e.target.value = ''
    inputRef.current?.focus()
  }

  const handleRemoveSelectedFile = (fileId) => {
    setSelectedFiles((prev) => prev.filter((item) => item.id !== fileId))
  }

  const handleToggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setVoiceNotice('Voice input is not supported in this browser. Try Chrome or Edge.')
      return
    }

    try {
      const recognition = new SpeechRecognition()
      recognition.lang = getSpeechLocale()
      recognition.interimResults = true
      recognition.continuous = false

      const prefix = inputValue.trim() ? `${inputValue.trim()} ` : ''

      recognition.onstart = () => {
        setVoiceNotice('')
        setIsListening(true)
      }

      recognition.onresult = (event) => {
        let transcript = ''
        for (let i = 0; i < event.results.length; i += 1) {
          transcript += event.results[i][0].transcript
        }
        setInputValue(`${prefix}${transcript}`.trimStart())
      }

      recognition.onerror = (event) => {
        setIsListening(false)
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceNotice('Microphone access blocked. Please allow mic permission.')
        } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
          setVoiceNotice('Could not capture voice. Please try again.')
        }
      }

      recognition.onend = () => {
        setIsListening(false)
        recognitionRef.current = null
        inputRef.current?.focus()
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch {
      setIsListening(false)
      setVoiceNotice('Unable to start microphone.')
    }
  }

  const sendQuestion = (rawText, attachmentsToSend = []) => {
    const trimmed = rawText.trim()
    if ((!trimmed && attachmentsToSend.length === 0) || isTyping) return

    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
    }

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      attachments: attachmentsToSend,
      time: formatCurrentTime(),
    }

    setMessages((prev) => [...prev, userMsg])
    setInputValue('')
    setSelectedFiles([])
    setVoiceNotice('')
    setIsTyping(true)

    replyTimerRef.current = window.setTimeout(() => {
      const botMsg = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        text: buildSmartAgriReply(trimmed, attachmentsToSend, lang),
        time: formatCurrentTime(),
      }
      setMessages((prev) => [...prev, botMsg])
      setIsTyping(false)
    }, 450)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendQuestion(inputValue, selectedFiles)
  }

  const handleClearChat = () => {
    if (replyTimerRef.current) {
      window.clearTimeout(replyTimerRef.current)
    }
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
    }
    setIsTyping(false)
    setSelectedFiles([])
    setVoiceNotice('')
    setMessages([])
  }

  const canSend = (Boolean(inputValue.trim()) || selectedFiles.length > 0) && !isTyping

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
        <span className="ai-fab__label">{t('aiAssistantLabel')}</span>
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
              <h2 className="ai-chat-sidebar__title">{t('brandName')}</h2>
              <p className="ai-chat-sidebar__status">
                <span className="ai-chat-sidebar__status-dot" aria-hidden="true" />
                <span>{t('aiOnlineStatus')}</span>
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
          {quickPrompts.map((prompt) => (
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
          {displayMessages.map((msg) => {
            const isUser = msg.role === 'user'
            const hasAttachments = Array.isArray(msg.attachments) && msg.attachments.length > 0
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
                  <div className="ai-msg__bubble">
                    {hasAttachments && (
                      <div className="ai-msg__attachments">
                        {msg.attachments.map((att) =>
                          att.isImage && att.previewUrl ? (
                            <div key={att.id} className="ai-msg__image-card">
                              <img
                                src={att.previewUrl}
                                alt={att.name}
                                className="ai-msg__image"
                              />
                              <span className="ai-msg__file-name">{att.name}</span>
                            </div>
                          ) : (
                            <div key={att.id} className="ai-msg__file-pill">
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                <polyline points="14 2 14 8 20 8" />
                              </svg>
                              <span className="ai-msg__file-name">{att.name}</span>
                              <span className="ai-msg__file-size">{att.sizeLabel}</span>
                            </div>
                          ),
                        )}
                      </div>
                    )}
                    {msg.text && <div>{msg.text}</div>}
                  </div>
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

        {/* Composer footer with file selection & voice input */}
        <div className="ai-chat-footer">
          {(isListening || voiceNotice) && (
            <div
              className={`ai-chat-voice-bar ${isListening ? 'ai-chat-voice-bar--active' : 'ai-chat-voice-bar--warn'}`}
              role="status"
            >
              <span className="ai-chat-voice-bar__dot" aria-hidden="true" />
              <span>
                {isListening ? t('aiListening') : voiceNotice}
              </span>
            </div>
          )}

          {selectedFiles.length > 0 && (
            <div className="ai-chat-attachments" aria-label="Selected attachments">
              {selectedFiles.map((file) => (
                <div key={file.id} className="ai-chat-attachment-chip">
                  {file.isImage && file.previewUrl ? (
                    <img
                      src={file.previewUrl}
                      alt=""
                      className="ai-chat-attachment-chip__thumb"
                    />
                  ) : (
                    <span className="ai-chat-attachment-chip__icon" aria-hidden="true">
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                      </svg>
                    </span>
                  )}
                  <div className="ai-chat-attachment-chip__meta">
                    <span className="ai-chat-attachment-chip__name">{file.name}</span>
                    <span className="ai-chat-attachment-chip__size">{file.sizeLabel}</span>
                  </div>
                  <button
                    type="button"
                    className="ai-chat-attachment-chip__remove"
                    onClick={() => handleRemoveSelectedFile(file.id)}
                    aria-label={`Remove ${file.name}`}
                    title="Remove file"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <form className="ai-chat-composer" onSubmit={handleSubmit}>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.pdf,.csv,.txt,.doc,.docx"
              className="ai-chat-file-input"
              onChange={handleFileChange}
            />

            <button
              type="button"
              className="ai-chat-composer__tool-btn"
              onClick={handleOpenFilePicker}
              title="Attach image or file"
              aria-label="Attach image or file"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
            </button>

            <input
              ref={inputRef}
              type="text"
              className="ai-chat-composer__input"
              placeholder={
                isListening
                  ? t('aiListening')
                  : t('aiInputPlaceholder')
              }
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />

            <button
              type="button"
              className={`ai-chat-composer__tool-btn ${isListening ? 'ai-chat-composer__tool-btn--listening' : ''}`}
              onClick={handleToggleVoice}
              title={isListening ? 'Stop voice input' : 'Speak your question'}
              aria-label={isListening ? 'Stop voice input' : 'Speak your question'}
              aria-pressed={isListening}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="22" />
              </svg>
            </button>

            <button
              type="submit"
              className="ai-chat-composer__send"
              disabled={!canSend}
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
        </div>
      </aside>
    </>
  )
}
