import { useEffect, useRef, useState } from 'react'
import TopHeader from '../components/TopHeader'
import { useLanguage } from '../config/useLanguage'
import {
  AlertOutlineIcon,
  BugIcon,
  CalendarOutlineIcon,
  CameraIcon,
  CheckCircleSolidIcon,
  CloudUploadIcon,
  ImageFrameIcon,
  InfoOutlineIcon,
  LayersIcon,
  LeafIcon,
  LeafRemoveIcon,
  PreventiveLeavesIcon,
  ShieldCheckIcon,
  SprayBottleIcon,
  SproutIcon,
  TargetIcon,
  TrapIcon,
  YieldBarsIcon,
} from '../components/Icons'
import pestHeaderIcon from '../assets/model-pest-icon.png'

const MAX_FILE_BYTES = 10 * 1024 * 1024

const EMPTY_PEST_STATE = {
  label: 'Upload a pest image',
  confidence: '—',
  type: '—',
  majorCrops: '—',
  lifecycle: '—',
  severity: '—',
  severityTone: null,
  details:
    'Upload or capture a pest photo on the left to classify across 132 agricultural pest species.',
  controls: {
    chemical: '—',
    monitoring: '—',
    cultural: '—',
    preventive: '—',
  },
  keyInfo: {
    symptoms: '—',
    yieldLoss: '—',
    peakPeriod: '—',
    ipm: '—',
  },
  ta: {
    label: 'பூச்சிப் படத்தைப் பதிவேற்றவும்',
    type: '—',
    majorCrops: '—',
    lifecycle: '—',
    severity: '—',
    details:
      '132 விவசாயப் பூச்சி வகைகளில் கண்டறிய இடதுபுறத்தில் பூச்சிப் படத்தைப் பதிவேற்றவும்.',
    controls: {
      chemical: '—',
      monitoring: '—',
      cultural: '—',
      preventive: '—',
    },
    keyInfo: {
      symptoms: '—',
      yieldLoss: '—',
      peakPeriod: '—',
      ipm: '—',
    },
  },
}

async function requestPestPrediction(file) {
  const formData = new FormData()
  formData.append('file', file)

  const endpoints = ['/api/predict-pest', 'http://127.0.0.1:8000/api/predict-pest']
  let lastError = null
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        body: formData,
      })
      const contentType = res.headers.get('content-type') || ''
      if (res.ok && contentType.includes('application/json')) {
        return await res.json()
      }
      lastError = new Error(`Pest API responded with ${res.status}`)
    } catch (err) {
      lastError = err
    }
  }
  throw lastError || new Error('Unable to reach FastAPI backend (port 8000)')
}

export default function PestDetectionPage({ isSidebarOpen, onToggleSidebar, onBack }) {
  const { lang, t } = useLanguage()
  const fileInputRef = useRef(null)
  const cameraInputRef = useRef(null)
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState(null)
  const [uploadedFileName, setUploadedFileName] = useState('')
  const [topCandidates, setTopCandidates] = useState([])
  const [activeIndex, setActiveIndex] = useState(null)
  const [isPredicting, setIsPredicting] = useState(false)
  const [isCameraOpen, setIsCameraOpen] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [uploadError, setUploadError] = useState('')

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }

  useEffect(() => {
    return () => {
      stopCameraStream()
      if (uploadedPreviewUrl) {
        URL.revokeObjectURL(uploadedPreviewUrl)
      }
    }
  }, [uploadedPreviewUrl])

  useEffect(() => {
    if (isCameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
  }, [isCameraOpen])

  const selectedCandidate =
    topCandidates.find((c) => c.index === activeIndex) || topCandidates[0] || null
  const activeBase =
    uploadedPreviewUrl && selectedCandidate?.prediction
      ? selectedCandidate.prediction
      : EMPTY_PEST_STATE
  const activePrediction =
    lang === 'ta' && activeBase.ta ? { ...activeBase, ...activeBase.ta } : activeBase

  const processSelectedFile = async (file) => {
    if (!file) return
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      setUploadError(
        lang === 'ta'
          ? 'JPG, JPEG அல்லது PNG படத்தைத் தேர்ந்தெடுக்கவும்.'
          : 'Please select a JPG, JPEG, or PNG image.',
      )
      return
    }
    if (file.size > MAX_FILE_BYTES) {
      setUploadError(
        lang === 'ta'
          ? 'கோப்பு 10 MB அளவை விட பெரியதாக உள்ளது.'
          : 'File exceeds the 10 MB limit. Please choose a smaller image.',
      )
      return
    }
    setUploadError('')
    const nextUrl = URL.createObjectURL(file)
    setUploadedPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return nextUrl
    })
    setUploadedFileName(file.name)
    setIsPredicting(true)

    try {
      const data = await requestPestPrediction(file)
      const list = Array.isArray(data?.top3) ? data.top3 : []
      if (list.length > 0) {
        setTopCandidates(list)
        setActiveIndex(data?.selected?.index ?? list[0].index)
      }
    } catch {
      setUploadError(
        lang === 'ta'
          ? 'FastAPI சர்வரை (port 8000) இணைக்க முடியவில்லை. பூச்சி கணிப்பு மாதிரிக்கு uvicorn இயக்கவும்.'
          : 'Unable to reach FastAPI backend (port 8000). Start uvicorn to run live pest predictions.',
      )
    } finally {
      setIsPredicting(false)
    }
  }

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0]
    processSelectedFile(file)
    e.target.value = ''
  }

  const handleOpenCamera = async (e) => {
    e.stopPropagation()
    setUploadError('')
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        })
        streamRef.current = stream
        setIsCameraOpen(true)
        return
      } catch (err) {
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          setUploadError(
            lang === 'ta'
              ? 'கேமரா அனுமதி மறுக்கப்பட்டது. உலாவியில் கேமராவை அனுமதிக்கவும்.'
              : 'Camera permission was denied. Please allow camera access in your browser.',
          )
          return
        }
      }
    }
    cameraInputRef.current?.click()
  }

  const handleCancelCamera = (e) => {
    e.stopPropagation()
    stopCameraStream()
    setIsCameraOpen(false)
  }

  const handleCapturePhoto = (e) => {
    e.stopPropagation()
    const video = videoRef.current
    if (!video || video.readyState < 2) return
    const width = video.videoWidth || 640
    const height = video.videoHeight || 480
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, width, height)
    stopCameraStream()
    setIsCameraOpen(false)
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const captured = new File([blob], 'camera-pest.jpg', { type: 'image/jpeg' })
        processSelectedFile(captured)
      },
      'image/jpeg',
      0.92,
    )
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    processSelectedFile(file)
  }

  return (
    <main className="homepage pest-page" aria-label={t('pestPageTitle')}>
      <TopHeader
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={onToggleSidebar}
        onBack={onBack}
        titleIconSrc={pestHeaderIcon}
        title={t('pestPageTitle')}
        subtitle={t('pestPageSub')}
        showSearch={false}
      />

      {/* Middle 2-column region: Upload card on left, Prediction + Control Measures stacked on right */}
      <section className="pest-main-layout" aria-label={t('pestPageTitle')}>
        {/* Left card: Upload from Gallery or Capture with Camera */}
        <article className="dash-card pest-upload-card">
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            className="pest-file-input"
            onChange={handleFileInputChange}
            tabIndex={-1}
            aria-hidden="true"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="pest-file-input"
            onChange={handleFileInputChange}
            tabIndex={-1}
            aria-hidden="true"
          />

          {isCameraOpen ? (
            <div className="pest-camera-box">
              <video
                ref={videoRef}
                className="pest-camera-video"
                autoPlay
                playsInline
                muted
              />
              <div className="pest-camera-actions">
                <button
                  type="button"
                  className="pest-choose-btn"
                  onClick={handleCapturePhoto}
                >
                  <CameraIcon size={17} />
                  <span>{lang === 'ta' ? 'படம் பிடி' : 'Capture Photo'}</span>
                </button>
                <button
                  type="button"
                  className="pest-camera-cancel-btn"
                  onClick={handleCancelCamera}
                >
                  {lang === 'ta' ? 'ரத்து' : 'Cancel'}
                </button>
              </div>
            </div>
          ) : (
            <div
              role="button"
              tabIndex={0}
              className={`pest-dropzone ${isDragging ? 'pest-dropzone--dragging' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  fileInputRef.current?.click()
                }
              }}
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              aria-label={t('uploadPestTitle')}
            >
              <span className="pest-dropzone__icon">
                <CloudUploadIcon size={52} />
              </span>
              <h2 className="pest-dropzone__title">{t('uploadPestTitle')}</h2>
              <p className="pest-dropzone__hint">{t('uploadDropHint')}</p>
              <p className="pest-dropzone__subhint">{t('uploadFormatHint')}</p>

              <div className="pest-upload-actions">
                <button
                  type="button"
                  className="pest-choose-btn"
                  onClick={(e) => {
                    e.stopPropagation()
                    fileInputRef.current?.click()
                  }}
                >
                  <ImageFrameIcon size={17} />
                  <span>
                    {lang === 'ta' ? 'கேலரியில் இருந்து தேர்வு' : 'Upload from Gallery'}
                  </span>
                </button>

                <button
                  type="button"
                  className="pest-choose-btn pest-choose-btn--secondary"
                  onClick={handleOpenCamera}
                >
                  <CameraIcon size={17} />
                  <span>
                    {lang === 'ta' ? 'கேமராவில் எடு' : 'Capture with Camera'}
                  </span>
                </button>
              </div>

              {uploadedFileName && (
                <p className="pest-dropzone__filename" title={uploadedFileName}>
                  {lang === 'ta' ? `தேர்ந்தெடுத்தது: ${uploadedFileName}` : `Selected: ${uploadedFileName}`}
                </p>
              )}
            </div>
          )}

          {uploadError && (
            <p className="pest-upload-error" role="alert">
              {uploadError}
            </p>
          )}
        </article>

        {/* Right stack: Prediction Result card + Control Measures card */}
        <div className="pest-right-stack">
          {/* Card 1: Prediction Result & Metadata */}
          <article className="dash-card pest-prediction-card">
            <div className="pest-prediction__layout">
              <div className="pest-result__image-wrap">
                {uploadedPreviewUrl ? (
                  <img
                    src={uploadedPreviewUrl}
                    alt={uploadedFileName || activePrediction.label}
                    className="pest-result__image"
                  />
                ) : (
                  <div className="pest-result__placeholder">
                    <ImageFrameIcon size={34} />
                    <span>{lang === 'ta' ? 'படம் இல்லை' : 'No pest image'}</span>
                  </div>
                )}
              </div>

              <div className="pest-prediction__right">
                <div className="pest-prediction__summary-row">
                  <div className="pest-result__info">
                    <span className="pest-result__badge">
                      <CheckCircleSolidIcon size={15} />
                      <span>{t('predictionResult')}</span>
                    </span>

                    <h2 className="pest-result__name">
                      {isPredicting
                        ? lang === 'ta'
                          ? 'படம் பகுப்பாய்வு செய்யப்படுகிறது...'
                          : 'Analyzing pest image...'
                        : activePrediction.label}
                    </h2>

                    <div className="pest-result__confidence">
                      <ShieldCheckIcon size={16} />
                      <span>
                        {t('confidenceLabel')} <strong>{activePrediction.confidence}</strong>
                      </span>
                    </div>
                  </div>

                  <dl className="pest-meta-table">
                    <div className="pest-meta-row">
                      <dt>
                        <LeafIcon size={15} />
                        <span>{t('pestTypeLabel')}</span>
                      </dt>
                      <dd>{activePrediction.type}</dd>
                    </div>
                    <div className="pest-meta-row">
                      <dt>
                        <SproutIcon size={15} />
                        <span>{t('majorCropsLabel')}</span>
                      </dt>
                      <dd>{activePrediction.majorCrops}</dd>
                    </div>
                    <div className="pest-meta-row">
                      <dt>
                        <CalendarOutlineIcon size={15} />
                        <span>{t('lifecycleLabel')}</span>
                      </dt>
                      <dd>{activePrediction.lifecycle}</dd>
                    </div>
                    <div className="pest-meta-row">
                      <dt>
                        <AlertOutlineIcon size={15} />
                        <span>{t('severityLabel')}</span>
                      </dt>
                      <dd>
                        {activePrediction.severityTone ? (
                          <span
                            className={`severity-pill severity-pill--${activePrediction.severityTone}`}
                          >
                            {activePrediction.severity}
                          </span>
                        ) : (
                          <span>{activePrediction.severity}</span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="pest-details-box">
                  <div className="pest-details-box__header">
                    <span className="pest-details-box__icon">
                      <BugIcon size={17} />
                    </span>
                    <h3 className="pest-details-box__title">{t('pestDetails')}</h3>
                  </div>
                  <p className="pest-details-box__desc">{activePrediction.details}</p>
                </div>

                {uploadedPreviewUrl && topCandidates.length > 0 && (
                  <div
                    className="disease-models-grid disease-models-grid--3col"
                    role="group"
                    aria-label={lang === 'ta' ? 'முதல் 3 கணிப்புகள்' : 'Top 3 Pest Predictions'}
                  >
                    {topCandidates.map((cand, idx) => {
                      const isActive = cand.index === (selectedCandidate?.index ?? activeIndex)
                      return (
                        <button
                          key={cand.index}
                          type="button"
                          className={`disease-model-chip ${isActive ? 'disease-model-chip--active' : ''}`}
                          onClick={() => setActiveIndex(cand.index)}
                          title={cand.name}
                        >
                          <div className="disease-model-chip__head">
                            <span className="disease-model-chip__name">#{idx + 1}</span>
                            <span className="disease-model-chip__conf">{cand.confidence}</span>
                          </div>
                          <span className="disease-model-chip__pred">{cand.name}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </article>

          {/* Card 2: Control Measures (4 category cards) */}
          <article className="dash-card pest-control-card">
            <div className="pest-control-card__header">
              <span className="pest-control-card__icon">
                <ShieldCheckIcon size={20} />
              </span>
              <h3 className="pest-control-card__title">{t('controlMeasures')}</h3>
            </div>

            <div className="pest-control-grid">
              <div className="control-method-card">
                <span className="control-method-card__icon">
                  <SprayBottleIcon size={26} />
                </span>
                <div className="control-method-card__body">
                  <h4>{t('chemicalLabel')}</h4>
                  <p>{activePrediction.controls.chemical}</p>
                </div>
              </div>

              <div className="control-method-card">
                <span className="control-method-card__icon">
                  <TrapIcon size={26} />
                </span>
                <div className="control-method-card__body">
                  <h4>{t('monitoringLabel')}</h4>
                  <p>{activePrediction.controls.monitoring}</p>
                </div>
              </div>

              <div className="control-method-card">
                <span className="control-method-card__icon">
                  <LeafRemoveIcon size={26} />
                </span>
                <div className="control-method-card__body">
                  <h4>{t('culturalLabel')}</h4>
                  <p>{activePrediction.controls.cultural}</p>
                </div>
              </div>

              <div className="control-method-card">
                <span className="control-method-card__icon">
                  <PreventiveLeavesIcon size={26} />
                </span>
                <div className="control-method-card__body">
                  <h4>{t('preventiveLabel')}</h4>
                  <p>{activePrediction.controls.preventive}</p>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* Bottom full-width strip: Key Information */}
      <section className="dash-card pest-key-info-card" aria-label={t('keyInformation')}>
        <div className="pest-key-info__brand">
          <span className="pest-key-info__brand-icon">
            <InfoOutlineIcon size={22} />
          </span>
          <h3>{t('keyInformation')}</h3>
        </div>

        <div className="pest-key-info__items">
          <div className="pest-key-info__item">
            <span className="pest-key-info__icon">
              <TargetIcon size={22} />
            </span>
            <div>
              <h4>{t('symptomsLabel')}</h4>
              <p>{activePrediction.keyInfo.symptoms}</p>
            </div>
          </div>

          <div className="pest-key-info__item">
            <span className="pest-key-info__icon">
              <YieldBarsIcon size={22} />
            </span>
            <div>
              <h4>{t('yieldLossLabel')}</h4>
              <p>{activePrediction.keyInfo.yieldLoss}</p>
            </div>
          </div>

          <div className="pest-key-info__item">
            <span className="pest-key-info__icon">
              <CalendarOutlineIcon size={21} />
            </span>
            <div>
              <h4>{t('peakPeriodLabel')}</h4>
              <p>{activePrediction.keyInfo.peakPeriod}</p>
            </div>
          </div>

          <div className="pest-key-info__item">
            <span className="pest-key-info__icon">
              <LayersIcon size={21} />
            </span>
            <div>
              <h4>{t('managementIpmLabel')}</h4>
              <p>{activePrediction.keyInfo.ipm}</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
