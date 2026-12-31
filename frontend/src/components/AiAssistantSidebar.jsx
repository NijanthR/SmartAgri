import { useEffect, useRef, useState } from 'react'
import assistantIcon from '../assets/nav-assistant-icon.png'
import { useLanguage } from '../config/useLanguage'
import CustomSelect from './CustomSelect'
import { BoltIcon } from './Icons'

const GOOGLE_CHAT_MODELS = ['gemini-live-1', 'gemini-3.5-flash', 'gemini-3.5-flash-lite']

const NEXUS_CHAT_MODELS = [
  'claude-haiku-5-5',
  'qwen3-32b-v1',
  'nova-lite',
  'nova-micro',
  'glm-4.7-flash',
  'gemma-4-e2b',
  'llama3-8b-instruct',
  'mistral-7b-instruct',
]

const MODEL_LABELS = {
  'gemini-live-1': 'Gemini Live 1 (Voice + Text)',
  'gemini-3.5-flash': 'Gemini 3.5 Flash (Text)',
  'gemini-3.5-flash-lite': 'Gemini 3.5 Flash Lite (Text)',
  'claude-haiku-5-5': 'Claude Haiku 5.5',
  'qwen3-32b-v1': 'Qwen3 32B v1',
  'nova-lite': 'Amazon Nova Lite',
  'nova-micro': 'Amazon Nova Micro',
  'glm-4.7-flash': 'GLM 4.7 Flash',
  'gemma-4-e2b': 'Gemma 4 E2B',
  'llama3-8b-instruct': 'Llama 3 8B Instruct',
  'mistral-7b-instruct': 'Mistral 7B Instruct',
}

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

function readImageAsResizedBase64(file, maxSide = 768) {
  return new Promise((resolve) => {
    const img = new Image()
    const tempUrl = URL.createObjectURL(file)
    img.onload = () => {
      try {
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(null)
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.86)
        resolve(dataUrl.split(',')[1] || null)
      } catch {
        resolve(null)
      } finally {
        URL.revokeObjectURL(tempUrl)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(tempUrl)
      resolve(null)
    }
    img.src = tempUrl
  })
}

async function streamGeminiLiveChat(
  { model, includeAudio, message, lang, district, history, attachments },
  onEvent,
) {
  const payload = {
    model,
    message,
    lang,
    district,
    history: history.map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      text: m.text || '',
    })),
    attachments: attachments.map((att) => ({
      name: att.name,
      mime_type: att.mimeType || 'application/octet-stream',
      data_base64: att.dataBase64 || null,
      text_content: att.textContent || null,
    })),
    include_audio: includeAudio,
  }

  const isLocalHost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  const endpoints = isLocalHost
    ? ['http://127.0.0.1:8000/api/chat-stream', '/api/chat-stream']
    : ['/api/chat-stream', 'http://127.0.0.1:8000/api/chat-stream']
  let lastError = null
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok || !res.body) {
        lastError = new Error(`Chat API responded with ${res.status}`)
        continue
      }
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let receivedContent = false
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''
        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed) continue
          const evt = JSON.parse(trimmed)
          if (evt.type === 'text' || evt.type === 'audio') {
            receivedContent = true
          }
          onEvent(evt)
        }
      }
      if (buffer.trim()) {
        const evt = JSON.parse(buffer.trim())
        if (evt.type === 'text' || evt.type === 'audio') {
          receivedContent = true
        }
        onEvent(evt)
      }
      if (!receivedContent) {
        lastError = new Error('Empty stream from Gemini Live 1')
        continue
      }
      return
    } catch (err) {
      lastError = err
    }
  }
  throw lastError || new Error('Unable to reach FastAPI Gemini Live backend')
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

function resampleAndEncodePcm16(float32Data, inputRate, targetRate = 16000) {
  let samples = float32Data
  if (inputRate !== targetRate && inputRate > 0) {
    const ratio = inputRate / targetRate
    const outLen = Math.max(1, Math.floor(float32Data.length / ratio))
    samples = new Float32Array(outLen)
    for (let i = 0; i < outLen; i += 1) {
      const pos = i * ratio
      const idx = Math.floor(pos)
      const frac = pos - idx
      const a = float32Data[idx] ?? 0
      const b = float32Data[Math.min(idx + 1, float32Data.length - 1)] ?? a
      samples[i] = a + (b - a) * frac
    }
  }
  const pcm16 = new Int16Array(samples.length)
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff
  }
  const bytes = new Uint8Array(pcm16.buffer)
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return window.btoa(binary)
}

function decodePcm24kToFloat32(b64) {
  const binary = window.atob(b64)
  const len = binary.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  const pcm16 = new Int16Array(bytes.buffer)
  const float32 = new Float32Array(pcm16.length)
  for (let i = 0; i < pcm16.length; i += 1) {
    float32[i] = pcm16[i] / 32768.0
  }
  return float32
}

function parseSampleRateFromMime(mimeType = '') {
  const match = /rate=(\d+)/i.exec(mimeType)
  return match ? parseInt(match[1], 10) : 24000
}

export default function AiAssistantSidebar({ isOpen, onOpen, onClose, district = 'Erode' }) {
  const { lang, t } = useLanguage()
  const [provider, setProvider] = useState('google')
  const [selectedModel, setSelectedModel] = useState('gemini-live-1')
  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [selectedFiles, setSelectedFiles] = useState([])
  const [isListening, setIsListening] = useState(false)
  const [voiceConnecting, setVoiceConnecting] = useState(false)
  const [voicePhase, setVoicePhase] = useState('idle')
  const [voiceNotice, setVoiceNotice] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [playingAudioId, setPlayingAudioId] = useState(null)

  const welcomeMessage =
    (INITIAL_MESSAGES_BY_LANG[lang] || INITIAL_MESSAGES_BY_LANG.en)[0]
  const displayMessages = [welcomeMessage, ...messages]
  const quickPrompts = QUICK_PROMPTS_BY_LANG[lang] || QUICK_PROMPTS_BY_LANG.en

  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const fileInputRef = useRef(null)
  const audioRef = useRef(null)
  const autoAudioCtxRef = useRef(null)
  const autoSourcesRef = useRef(new Set())
  const autoNextTimeRef = useRef(0)
  const blobUrlsRef = useRef([])
  const liveWsRef = useRef(null)
  const liveReadyRef = useRef(false)
  const micStreamRef = useRef(null)
  const captureCtxRef = useRef(null)
  const sourceNodeRef = useRef(null)
  const silentGainRef = useRef(null)
  const processorRef = useRef(null)
  const playbackCtxRef = useRef(null)
  const nextPlayTimeRef = useRef(0)
  const activeSourcesRef = useRef(new Set())
  const liveUserMsgIdRef = useRef(null)
  const liveBotMsgIdRef = useRef(null)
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
    if (e.target.closest('.ai-fab-mic')) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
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
      try {
        fabRef.current?.setPointerCapture?.(e.pointerId)
      } catch {
        // ignore
      }
    }
    posRef.current.target = clampY(e.clientY - d.offsetY)
    startAnimation()
  }

  const handlePointerUp = (e) => {
    if (!dragRef.current) return
    dragRef.current = null
    if (fabRef.current?.hasPointerCapture?.(e.pointerId)) {
      fabRef.current.releasePointerCapture(e.pointerId)
    }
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
      window.setTimeout(() => {
        movedRef.current = false
      }, 0)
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

  const clearPlaybackQueue = () => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop()
      } catch {
        // ignore
      }
    })
    activeSourcesRef.current.clear()
    if (playbackCtxRef.current) {
      nextPlayTimeRef.current = playbackCtxRef.current.currentTime
    } else {
      nextPlayTimeRef.current = 0
    }
  }

  const cleanupVoiceResources = () => {
    liveReadyRef.current = false
    if (processorRef.current) {
      try {
        processorRef.current.disconnect()
      } catch {
        // ignore
      }
      processorRef.current.onaudioprocess = null
      processorRef.current = null
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect()
      } catch {
        // ignore
      }
      sourceNodeRef.current = null
    }
    if (silentGainRef.current) {
      try {
        silentGainRef.current.disconnect()
      } catch {
        // ignore
      }
      silentGainRef.current = null
    }
    if (captureCtxRef.current) {
      captureCtxRef.current.close().catch(() => { })
      captureCtxRef.current = null
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((tr) => tr.stop())
      micStreamRef.current = null
    }
    clearPlaybackQueue()
    if (playbackCtxRef.current) {
      playbackCtxRef.current.close().catch(() => { })
      playbackCtxRef.current = null
    }
    if (liveWsRef.current) {
      const ws = liveWsRef.current
      liveWsRef.current = null
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'stop' }))
        }
        ws.close()
      } catch {
        // ignore
      }
    }
    liveUserMsgIdRef.current = null
    liveBotMsgIdRef.current = null
  }

  const stopLiveVoiceSession = () => {
    cleanupVoiceResources()
    setVoiceConnecting(false)
    setIsListening(false)
    setVoicePhase('idle')
  }

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus()
    }
  }, [isOpen])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const stopAudioPlayback = () => {
    autoSourcesRef.current.forEach((src) => {
      try {
        src.stop()
      } catch {
        // ignore
      }
    })
    autoSourcesRef.current.clear()
    if (autoAudioCtxRef.current) {
      autoNextTimeRef.current = autoAudioCtxRef.current.currentTime
    } else {
      autoNextTimeRef.current = 0
    }
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    setPlayingAudioId(null)
  }

  const handleCloseDrawer = () => {
    onClose()
  }

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleCloseDrawer()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  useEffect(() => {
    const urls = blobUrlsRef.current
    const autoSources = autoSourcesRef.current
    return () => {
      cleanupVoiceResources()
      autoSources.forEach((src) => {
        try {
          src.stop()
        } catch {
          // ignore
        }
      })
      autoSources.clear()
      if (autoAudioCtxRef.current) {
        autoAudioCtxRef.current.close().catch(() => { })
        autoAudioCtxRef.current = null
      }
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const scheduleAutoPcmChunk = (msgId, b64Audio, mimeType) => {
    const ctx = autoAudioCtxRef.current
    if (!ctx || !b64Audio) return
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => { })
    }
    const sampleRate = parseSampleRateFromMime(mimeType)
    const samples = decodePcm24kToFloat32(b64Audio)
    if (samples.length === 0) return

    const buffer = ctx.createBuffer(1, samples.length, sampleRate)
    buffer.copyToChannel(samples, 0)
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.connect(ctx.destination)

    const now = ctx.currentTime
    const startAt = Math.max(now, autoNextTimeRef.current)
    src.start(startAt)
    autoNextTimeRef.current = startAt + buffer.duration
    autoSourcesRef.current.add(src)
    setPlayingAudioId(msgId)
    src.onended = () => {
      autoSourcesRef.current.delete(src)
      if (autoSourcesRef.current.size === 0) {
        setPlayingAudioId((prev) => (prev === msgId ? null : prev))
      }
    }
  }

  const handleToggleAudio = (msg) => {
    const chunks = msg.pcmChunks
    if (!Array.isArray(chunks) || chunks.length === 0) return
    if (playingAudioId === msg.id) {
      stopAudioPlayback()
      return
    }
    stopAudioPlayback()
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (AudioCtx && (!autoAudioCtxRef.current || autoAudioCtxRef.current.state === 'closed')) {
      autoAudioCtxRef.current = new AudioCtx()
    }
    const ctx = autoAudioCtxRef.current
    if (!ctx) return
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => { })
    }
    autoNextTimeRef.current = ctx.currentTime
    for (const ch of chunks) {
      scheduleAutoPcmChunk(msg.id, ch.data, ch.mimeType)
    }
  }

  const handleOpenFilePicker = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    const mapped = await Promise.all(
      files.map(async (file, idx) => {
        const isImage = file.type.startsWith('image/')
        const previewUrl = isImage ? URL.createObjectURL(file) : null
        if (previewUrl) {
          blobUrlsRef.current.push(previewUrl)
        }
        let dataBase64 = null
        let textContent = null
        if (isImage) {
          dataBase64 = await readImageAsResizedBase64(file)
        } else if (
          file.size <= 200 * 1024 &&
          (file.type.startsWith('text/') || /\.(csv|txt|json)$/i.test(file.name))
        ) {
          textContent = await file.text().catch(() => null)
        }
        return {
          id: `${Date.now()}-${idx}-${file.name}`,
          name: file.name,
          mimeType: isImage ? 'image/jpeg' : file.type || 'application/octet-stream',
          sizeLabel: formatFileSize(file.size),
          isImage,
          previewUrl,
          dataBase64,
          textContent,
        }
      }),
    )

    setSelectedFiles((prev) => [...prev, ...mapped])
    e.target.value = ''
    inputRef.current?.focus()
  }

  const handleRemoveSelectedFile = (fileId) => {
    setSelectedFiles((prev) => prev.filter((item) => item.id !== fileId))
  }

  const appendLiveTranscript = (speaker, deltaText) => {
    if (!deltaText) return
    if (speaker === 'user') {
      // Starting a new user speech turn seals any prior bot bubble
      liveBotMsgIdRef.current = null
      if (!liveUserMsgIdRef.current) {
        const nextId = `live-u-${Date.now()}`
        liveUserMsgIdRef.current = nextId
        setMessages((prev) => [
          ...prev,
          { id: nextId, role: 'user', text: deltaText, time: formatCurrentTime() },
        ])
      } else {
        const targetId = liveUserMsgIdRef.current
        setMessages((prev) =>
          prev.map((m) => (m.id === targetId ? { ...m, text: `${m.text}${deltaText}` } : m)),
        )
      }
      return
    }

    // AI began speaking back -> seal user bubble for this turn
    liveUserMsgIdRef.current = null
    if (!liveBotMsgIdRef.current) {
      const nextId = `live-a-${Date.now()}`
      liveBotMsgIdRef.current = nextId
      setMessages((prev) => [
        ...prev,
        { id: nextId, role: 'assistant', text: deltaText, time: formatCurrentTime() },
      ])
    } else {
      const targetId = liveBotMsgIdRef.current
      setMessages((prev) =>
        prev.map((m) => (m.id === targetId ? { ...m, text: `${m.text}${deltaText}` } : m)),
      )
    }
  }

  const enqueuePcmPlayback = (b64Audio, mimeType) => {
    const playCtx = playbackCtxRef.current
    if (!playCtx) return
    if (playCtx.state === 'suspended') {
      playCtx.resume().catch(() => { })
    }
    const sampleRate = parseSampleRateFromMime(mimeType)
    const samples = decodePcm24kToFloat32(b64Audio)
    if (samples.length === 0) return

    const buffer = playCtx.createBuffer(1, samples.length, sampleRate)
    buffer.copyToChannel(samples, 0)
    const src = playCtx.createBufferSource()
    src.buffer = buffer
    src.connect(playCtx.destination)

    const now = playCtx.currentTime
    const startAt = Math.max(now, nextPlayTimeRef.current)
    src.start(startAt)
    nextPlayTimeRef.current = startAt + buffer.duration
    activeSourcesRef.current.add(src)
    src.onended = () => {
      activeSourcesRef.current.delete(src)
    }
  }

  const handleToggleVoice = async () => {
    if (isListening || voiceConnecting) {
      stopLiveVoiceSession()
      setVoiceNotice('')
      return
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceNotice(
        lang === 'ta'
          ? 'இந்த உலாவியில் மைக்ரோஃபோன் ஆதரிக்கப்படவில்லை.'
          : 'Microphone access is not supported in this browser.',
      )
      return
    }

    setVoiceNotice('')
    setVoiceConnecting(true)
    stopAudioPlayback()

    const AudioCtx = window.AudioContext || window.webkitAudioContext
    // Create and resume both AudioContexts directly inside user click gesture
    const playCtx = new AudioCtx()
    const capCtx = new AudioCtx()
    playbackCtxRef.current = playCtx
    captureCtxRef.current = capCtx
    nextPlayTimeRef.current = playCtx.currentTime
    await playCtx.resume().catch(() => { })
    await capCtx.resume().catch(() => { })

    let stream = null
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      })
    } catch {
      stopLiveVoiceSession()
      setVoiceNotice(
        lang === 'ta'
          ? 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவியில் அனுமதிக்கவும்.'
          : 'Microphone access blocked. Please allow mic permission.',
      )
      return
    }

    micStreamRef.current = stream
    const sourceNode = capCtx.createMediaStreamSource(stream)
    const processor = capCtx.createScriptProcessor(4096, 1, 1)
    const silentGain = capCtx.createGain()
    silentGain.gain.value = 0

    sourceNodeRef.current = sourceNode
    processorRef.current = processor
    silentGainRef.current = silentGain

    processor.onaudioprocess = (audioEvent) => {
      if (!liveReadyRef.current || !liveWsRef.current || liveWsRef.current.readyState !== WebSocket.OPEN) {
        return
      }
      const inputFloat = audioEvent.inputBuffer.getChannelData(0)
      let peak = 0
      for (let i = 0; i < inputFloat.length; i += 8) {
        const abs = Math.abs(inputFloat[i])
        if (abs > peak) peak = abs
      }
      if (peak > 0.015) {
        setVoicePhase((prev) => (prev === 'speaking' ? prev : 'hearing'))
      }
      const b64 = resampleAndEncodePcm16(inputFloat, capCtx.sampleRate, 16000)
      liveWsRef.current.send(JSON.stringify({ type: 'audio', data: b64 }))
    }

    sourceNode.connect(processor)
    processor.connect(silentGain)
    silentGain.connect(capCtx.destination)

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const query = `lang=${encodeURIComponent(lang)}&district=${encodeURIComponent(district)}`
    const isLocalHost =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    const wsUrls = isLocalHost
      ? [
        `ws://127.0.0.1:8000/api/live-voice?${query}`,
        `${proto}//${window.location.host}/api/live-voice?${query}`,
      ]
      : [
        `${proto}//${window.location.host}/api/live-voice?${query}`,
        `ws://127.0.0.1:8000/api/live-voice?${query}`,
      ]

    const connectSocket = (idx) => {
      if (idx >= wsUrls.length) {
        stopLiveVoiceSession()
        setVoiceNotice(
          lang === 'ta'
            ? 'Gemini Live 1 குரல் சர்வரை (port 8000) இணைக்க முடியவில்லை.'
            : 'Unable to connect to Gemini Live 1 voice server (port 8000).',
        )
        return
      }

      const ws = new WebSocket(wsUrls[idx])
      let opened = false
      liveWsRef.current = ws

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === 'ready') {
            opened = true
            liveReadyRef.current = true
            capCtx.resume().catch(() => { })
            playCtx.resume().catch(() => { })
            setVoiceConnecting(false)
            setIsListening(true)
            setVoicePhase('listening')
            return
          }

          if (msg.type === 'input_transcript') {
            setVoicePhase('hearing')
            appendLiveTranscript('user', msg.text)
          } else if (msg.type === 'output_transcript') {
            setVoicePhase('speaking')
            appendLiveTranscript('assistant', msg.text)
          } else if (msg.type === 'audio' && msg.data) {
            setVoicePhase('speaking')
            enqueuePcmPlayback(msg.data, msg.mimeType)
          } else if (msg.type === 'interrupted') {
            clearPlaybackQueue()
            setVoicePhase('listening')
          } else if (msg.type === 'turn_complete') {
            liveUserMsgIdRef.current = null
            liveBotMsgIdRef.current = null
            setVoicePhase('listening')
          } else if (msg.type === 'error') {
            setVoiceNotice(msg.message || 'Voice session error.')
          }
        } catch {
          // ignore malformed frame
        }
      }

      ws.onerror = () => {
        if (!opened) {
          try {
            ws.close()
          } catch {
            // ignore
          }
          connectSocket(idx + 1)
        }
      }

      ws.onclose = () => {
        if (liveWsRef.current === ws) {
          if (!opened && idx + 1 < wsUrls.length) {
            connectSocket(idx + 1)
          } else {
            stopLiveVoiceSession()
          }
        }
      }
    }

    connectSocket(0)
  }

  const sendQuestion = async (rawText, attachmentsToSend = []) => {
    const trimmed = rawText.trim()
    if ((!trimmed && attachmentsToSend.length === 0) || isTyping) return

    if (isListening || voiceConnecting) {
      stopLiveVoiceSession()
    }
    stopAudioPlayback()

    // Unlock Web Audio inside the user's send/click gesture for simultaneous voice output
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (AudioCtx) {
      if (!autoAudioCtxRef.current || autoAudioCtxRef.current.state === 'closed') {
        autoAudioCtxRef.current = new AudioCtx()
      }
      if (autoAudioCtxRef.current.state === 'suspended') {
        autoAudioCtxRef.current.resume().catch(() => { })
      }
      autoNextTimeRef.current = autoAudioCtxRef.current.currentTime
    }

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      attachments: attachmentsToSend,
      time: formatCurrentTime(),
    }

    const priorHistory = messages
    const activeModelId = selectedModel
    const activeModelLabel = MODEL_LABELS[activeModelId] || activeModelId
    const voiceEnabledForTurn = activeModelId === 'gemini-live-1'
    const botMsgId = `bot-${Date.now()}`
    let botCreated = false
    const streamedChunks = []

    setMessages((prev) => [...prev, userMsg])
    setInputValue('')
    setSelectedFiles([])
    setVoiceNotice('')
    setIsTyping(true)

    try {
      await streamGeminiLiveChat(
        {
          model: activeModelId,
          includeAudio: voiceEnabledForTurn,
          message: trimmed,
          lang,
          district,
          history: priorHistory,
          attachments: attachmentsToSend,
        },
        (evt) => {
          if (evt.type === 'error') {
            throw new Error(evt.message || 'Model stream failed')
          }

          if (evt.type === 'text' && evt.delta) {
            if (!botCreated) {
              botCreated = true
              setIsTyping(false)
              setMessages((prev) => [
                ...prev,
                {
                  id: botMsgId,
                  role: 'assistant',
                  text: evt.delta,
                  modelLabel: activeModelId,
                  pcmChunks: [],
                  time: formatCurrentTime(),
                },
              ])
            } else {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === botMsgId ? { ...m, text: `${m.text}${evt.delta}` } : m,
                ),
              )
            }
          } else if (evt.type === 'audio' && evt.data && voiceEnabledForTurn) {
            streamedChunks.push({ data: evt.data, mimeType: evt.mimeType })
            scheduleAutoPcmChunk(botMsgId, evt.data, evt.mimeType)
            if (!botCreated) {
              botCreated = true
              setIsTyping(false)
              setMessages((prev) => [
                ...prev,
                {
                  id: botMsgId,
                  role: 'assistant',
                  text: '',
                  modelLabel: activeModelId,
                  pcmChunks: [],
                  time: formatCurrentTime(),
                },
              ])
            }
          } else if (evt.type === 'done' && botCreated) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botMsgId
                  ? {
                      ...m,
                      text:
                        m.text ||
                        (lang === 'ta'
                          ? 'குரல் பதில் தயாராக உள்ளது.'
                          : 'Voice response played.'),
                      pcmChunks: streamedChunks,
                    }
                  : m,
              ),
            )
          }
        },
      )
      if (!botCreated) {
        throw new Error(`No response returned by ${activeModelLabel}`)
      }
    } catch (err) {
      const errText =
        lang === 'ta'
          ? `${activeModelLabel} இணைக்க முடியவில்லை (${err?.message || 'port 8000'}). backend uvicorn இயக்கத்தில் உள்ளதா எனச் சரிபார்க்கவும்.`
          : `Unable to reach ${activeModelLabel} (${err?.message || 'port 8000'}). Make sure FastAPI uvicorn is running.`
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: errText,
          time: formatCurrentTime(),
        },
      ])
    } finally {
      setIsTyping(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendQuestion(inputValue, selectedFiles)
  }

  const handleClearChat = () => {
    stopAudioPlayback()
    stopLiveVoiceSession()
    setIsTyping(false)
    setSelectedFiles([])
    setVoiceNotice('')
    setMessages([])
  }

  const canSend = (Boolean(inputValue.trim()) || selectedFiles.length > 0) && !isTyping
  const isVoiceSupported = selectedModel === 'gemini-live-1'
  const isVoiceRunning = isListening || voiceConnecting
  const providerModels = provider === 'google' ? GOOGLE_CHAT_MODELS : NEXUS_CHAT_MODELS
  const activeHeaderTag = isVoiceSupported
    ? 'Gemini Live 1 • Voice & Text'
    : `${provider === 'google' ? 'Google' : 'Nexus'} • ${selectedModel}`

  const handleProviderChange = (nextProvider) => {
    setProvider(nextProvider)
    const nextModel = nextProvider === 'google' ? 'gemini-live-1' : 'claude-haiku-5-5'
    setSelectedModel(nextModel)
    if (nextModel !== 'gemini-live-1') {
      stopLiveVoiceSession()
      stopAudioPlayback()
      setVoiceNotice('')
    }
  }

  const handleModelChange = (nextModel) => {
    setSelectedModel(nextModel)
    if (nextModel !== 'gemini-live-1') {
      stopLiveVoiceSession()
      stopAudioPlayback()
      setVoiceNotice('')
    }
  }

  const floatingLabel = voiceConnecting
    ? lang === 'ta'
      ? 'இணைக்கிறது...'
      : 'Connecting...'
    : isListening
      ? voicePhase === 'speaking'
        ? lang === 'ta'
          ? 'Gemini பேசுகிறது...'
          : 'Gemini speaking...'
        : voicePhase === 'hearing'
          ? lang === 'ta'
            ? 'கேட்கிறது...'
            : 'Hearing you...'
          : lang === 'ta'
            ? 'நேரடி குரல்'
            : 'Voice Live'
      : t('aiAssistantLabel')

  return (
    <>
      {/* Floating bottom-right pop-up trigger + outside-chat Voice button (only for Gemini Live 1) */}
      <div
        ref={fabRef}
        className={`ai-fab-dock ${isOpen ? 'ai-fab-dock--hidden' : ''} ${isDragging ? 'ai-fab-dock--dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {(isVoiceSupported || isVoiceRunning) && (
          <button
            type="button"
            className={`ai-fab-mic ${isVoiceRunning ? 'ai-fab-mic--active' : ''}`}
            onClick={handleToggleVoice}
            title={
              isVoiceRunning
                ? lang === 'ta'
                  ? 'குரல் உரையாடலை நிறுத்து'
                  : 'Stop voice conversation'
                : lang === 'ta'
                  ? 'எங்கிருந்தும் குரல் மூலம் பேசு'
                  : 'Talk to Gemini Live 1 anywhere'
            }
            aria-label={isVoiceRunning ? 'Stop voice conversation' : 'Start voice conversation'}
            aria-pressed={isVoiceRunning}
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {isVoiceRunning ? (
                <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
              ) : (
                <>
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="22" />
                </>
              )}
            </svg>
          </button>
        )}

        <button
          type="button"
          className={`ai-fab ${isVoiceRunning ? 'ai-fab--live' : ''}`}
          onClick={handleFabClick}
          onDragStart={(e) => e.preventDefault()}
          title="Click to open chat • Drag up/down to move"
          aria-label="Open SmartAgri AI Assistant chat"
          aria-expanded={isOpen}
        >
          <span className="ai-fab__avatar">
            <img src={assistantIcon} alt="" aria-hidden="true" draggable={false} />
            <span className="ai-fab__online-dot" aria-hidden="true" />
          </span>
          <span className="ai-fab__label">{floatingLabel}</span>
        </button>
      </div>

      {/* Subtle backdrop when right chat sidebar is open */}
      <div
        className={`ai-drawer-backdrop ${isOpen ? 'ai-drawer-backdrop--open' : ''}`}
        onClick={handleCloseDrawer}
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
                <span>{activeHeaderTag}</span>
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
              onClick={handleCloseDrawer}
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

        {/* Provider & Model Picker (Google vs Nexus) */}
        <div className="ai-chat-model-bar">
          <div className="ai-provider-tabs" role="tablist" aria-label="AI Provider">
            <button
              type="button"
              role="tab"
              aria-selected={provider === 'google'}
              className={`ai-provider-tab ${provider === 'google' ? 'ai-provider-tab--active' : ''}`}
              onClick={() => handleProviderChange('google')}
            >
              Google
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={provider === 'nexus'}
              className={`ai-provider-tab ${provider === 'nexus' ? 'ai-provider-tab--active' : ''}`}
              onClick={() => handleProviderChange('nexus')}
            >
              Nexus
            </button>
          </div>

          <div className="ai-model-select-wrap">
            <CustomSelect
              value={selectedModel}
              onChange={handleModelChange}
              options={providerModels}
              getOptionLabel={(m) => MODEL_LABELS[m] || m}
              icon={<BoltIcon size={14} />}
              ariaLabel={lang === 'ta' ? 'AI மாதிரி' : 'AI Model'}
              searchable={false}
            />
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
                  <div className="ai-msg__meta-row">
                    <span className="ai-msg__time">{msg.time}</span>
                    {!isUser && msg.modelLabel && (
                      <span className="ai-msg__model-tag">{msg.modelLabel}</span>
                    )}
                    {!isUser && Array.isArray(msg.pcmChunks) && msg.pcmChunks.length > 0 && (
                      <button
                        type="button"
                        className={`ai-msg__audio-btn ${playingAudioId === msg.id ? 'ai-msg__audio-btn--playing' : ''}`}
                        onClick={() => handleToggleAudio(msg)}
                        title={lang === 'ta' ? 'குரலில் கேட்க' : 'Listen to reply'}
                      >
                        {playingAudioId === msg.id
                          ? lang === 'ta'
                            ? '■ நிறுத்து'
                            : '■ Stop'
                          : lang === 'ta'
                            ? '🔊 கேள்'
                            : '🔊 Listen'}
                      </button>
                    )}
                  </div>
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

        {/* Composer footer with file selection & voice-to-voice live chat */}
        <div className="ai-chat-footer">
          {(isListening || voiceConnecting || voiceNotice) && (
            <div
              className={`ai-chat-voice-bar ${isListening || voiceConnecting ? 'ai-chat-voice-bar--active' : 'ai-chat-voice-bar--warn'}`}
              role="status"
            >
              <span className="ai-chat-voice-bar__dot" aria-hidden="true" />
              <span>
                {voiceConnecting
                  ? lang === 'ta'
                    ? 'Gemini Live 1 குரல் இணைக்கப்படுகிறது...'
                    : 'Connecting to Gemini Live 1 voice...'
                  : isListening
                    ? voicePhase === 'speaking'
                      ? lang === 'ta'
                        ? 'Gemini Live 1 பேசுகிறது... நிறுத்த மைக்கை அழுத்தவும்'
                        : 'Gemini Live 1 speaking... Click mic to stop'
                      : voicePhase === 'hearing'
                        ? lang === 'ta'
                          ? 'உங்கள் குரல் கேட்கிறது... நிறுத்த மைக்கை அழுத்தவும்'
                          : 'Hearing your voice... Pause when done • Click mic to stop'
                        : lang === 'ta'
                          ? 'நேரடி குரல் இயக்கத்தில் • பேசுங்கள் (நிறுத்த மைக்கை அழுத்தவும்)'
                          : 'Voice active • Speak now (Click mic to stop)'
                    : voiceNotice}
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
              className={`ai-chat-composer__tool-btn ${isListening || voiceConnecting ? 'ai-chat-composer__tool-btn--listening' : ''}`}
              onClick={handleToggleVoice}
              disabled={!isVoiceSupported}
              title={
                !isVoiceSupported
                  ? lang === 'ta'
                    ? 'குரல் உரையாடல் Google Gemini Live 1-க்கு மட்டுமே'
                    : 'Voice chat is only supported on Google Gemini Live 1'
                  : isListening || voiceConnecting
                    ? lang === 'ta'
                      ? 'குரல் உரையாடலை நிறுத்து'
                      : 'Stop voice conversation'
                    : lang === 'ta'
                      ? 'நேரடி குரல் உரையாடலைத் தொடங்கு'
                      : 'Start live voice conversation'
              }
              aria-label={isListening ? 'Stop voice conversation' : 'Start live voice conversation'}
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
