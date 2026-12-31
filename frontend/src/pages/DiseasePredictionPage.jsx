import { useEffect, useRef, useState } from 'react'
import TopHeader from '../components/TopHeader'
import { useLanguage } from '../config/useLanguage'
import {
  BarChartIcon,
  CameraIcon,
  CheckCircleSolidIcon,
  CheckIcon,
  CloudRainIcon,
  CloudUploadIcon,
  DropletIcon,
  HandSproutIcon,
  ImageFrameIcon,
  LeafIcon,
  MicrobeIcon,
  PreventiveLeavesIcon,
  SearchIcon,
  ShieldCheckIcon,
  SprayBottleIcon,
  ThermometerIcon,
  YieldBarsIcon,
} from '../components/Icons'
import diseaseHeaderIcon from '../assets/model-disease-icon.png'

const MAX_FILE_BYTES = 10 * 1024 * 1024

const EMPTY_STATE = {
  label: 'Upload a leaf image',
  confidence: '—',
  crop: '—',
  diseaseType: '—',
  severity: '—',
  severityTone: null,
  details:
    'Upload a leaf photo on the left to run both Crop Disease (45) and PlantVillage (38) models.',
  treatments: {
    chemical: '—',
    cultural: '—',
    preventive: '—',
  },
  symptoms: ['Upload a leaf image to view detected symptoms.'],
  conditions: {
    humidity: '—',
    temperature: '—',
    weather: '—',
  },
  impacts: ['—'],
  preventionTips: ['—'],
  ta: {
    label: 'இலைப் படத்தைப் பதிவேற்றவும்',
    crop: '—',
    diseaseType: '—',
    severity: '—',
    details:
      'பயிர் நோய் (45) மற்றும் PlantVillage (38) மாதிரிகளை இயக்க இடதுபுறத்தில் இலைப் படத்தைப் பதிவேற்றவும்.',
    treatments: {
      chemical: '—',
      cultural: '—',
      preventive: '—',
    },
    symptoms: ['அறிகுறிகளைக் காண இலைப் படத்தைப் பதிவேற்றவும்.'],
    conditions: {
      humidity: '—',
      temperature: '—',
      weather: '—',
    },
    impacts: ['—'],
    preventionTips: ['—'],
  },
}

async function requestDiseasePrediction(file, modelMode = 'auto') {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('model', modelMode)

  const endpoints = [
    '/api/predict-disease',
    'http://127.0.0.1:8000/api/predict-disease',
  ]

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
      lastError = new Error(`Disease API responded with ${res.status}`)
    } catch (err) {
      lastError = err
    }
  }
  throw lastError || new Error('Unable to reach FastAPI backend (port 8000)')
}

export default function DiseasePredictionPage({ isSidebarOpen, onToggleSidebar, onBack }) {
  const { lang, t } = useLanguage()
  const fileInputRef = useRef(null)
  const cameraInputRef = useRef(null)
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState(null)
  const [uploadedFileName, setUploadedFileName] = useState('')
  const [uploadedCandidates, setUploadedCandidates] = useState([])
  const [activeModelKey, setActiveModelKey] = useState(null)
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

  const activeCandidate =
    uploadedCandidates.find((c) => c.model_key === activeModelKey) ||
    uploadedCandidates[0] ||
    null
  const activeBase =
    uploadedPreviewUrl && activeCandidate?.advice
      ? { ...activeCandidate.advice, confidence: activeCandidate.confidence }
      : EMPTY_STATE
  const activeDisease =
    lang === 'ta' && activeBase.ta
      ? { ...activeBase, ...activeBase.ta }
      : activeBase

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
      const data = await requestDiseasePrediction(file, 'auto')
      const cands = Array.isArray(data?.candidates) ? data.candidates : []
      if (cands.length > 0) {
        setUploadedCandidates(cands)
        setActiveModelKey(data?.selected?.model_key || cands[0].model_key)
      }
    } catch {
      setUploadError(
        lang === 'ta'
          ? 'FastAPI சர்வரை (port 8000) இணைக்க முடியவில்லை. நோய் கணிப்பு மாதிரிக்கு uvicorn இயக்கவும்.'
          : 'Unable to reach FastAPI backend (port 8000). Start uvicorn to run live disease predictions.',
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
        const captured = new File([blob], 'camera-leaf.jpg', { type: 'image/jpeg' })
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
    <main className="homepage disease-page" aria-label={t('diseasePageTitle')}>
      <TopHeader
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={onToggleSidebar}
        onBack={onBack}
        titleIconSrc={diseaseHeaderIcon}
        title={t('diseasePageTitle')}
        subtitle={t('diseasePageSub')}
        showSearch={false}
      />

      {/* Middle 2-column region: Upload card on left, Prediction + Treatment stacked on right */}
      <section className="pest-main-layout" aria-label={t('diseasePageTitle')}>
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
              aria-label={t('uploadLeafTitle')}
            >
              <span className="pest-dropzone__icon">
                <CloudUploadIcon size={52} />
              </span>
              <h2 className="pest-dropzone__title">{t('uploadLeafTitle')}</h2>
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

        {/* Right stack: Prediction Result card + Treatment / Control Measures card */}
        <div className="pest-right-stack">
          {/* Card 1: Prediction Result & Disease Metadata */}
          <article className="dash-card pest-prediction-card">
            <div className="pest-prediction__layout">
              <div className="pest-result__image-wrap">
                {uploadedPreviewUrl ? (
                  <img
                    src={uploadedPreviewUrl}
                    alt={uploadedFileName || activeDisease.label}
                    className="pest-result__image"
                  />
                ) : (
                  <div className="pest-result__placeholder">
                    <ImageFrameIcon size={34} />
                    <span>{lang === 'ta' ? 'படம் இல்லை' : 'No leaf image'}</span>
                  </div>
                )}
              </div>

              <div className="pest-prediction__right">
                <div className="pest-prediction__summary-row disease-summary-row">
                  <div className="pest-result__info">
                    <span className="pest-result__badge">
                      <CheckCircleSolidIcon size={15} />
                      <span>{t('predictionResult')}</span>
                    </span>

                    <h2 className="pest-result__name">
                      {isPredicting
                        ? lang === 'ta'
                          ? 'படம் பகுப்பாய்வு செய்யப்படுகிறது...'
                          : 'Analyzing leaf image...'
                        : activeDisease.label}
                    </h2>

                    <div className="pest-result__confidence">
                      <ShieldCheckIcon size={16} />
                      <span>
                        {t('confidenceLabel')} <strong>{activeDisease.confidence}</strong>
                      </span>
                    </div>
                  </div>

                  <dl className="pest-meta-table disease-meta-table">
                    <div className="pest-meta-row">
                      <dt>
                        <LeafIcon size={15} />
                        <span>{t('cropLabel')}</span>
                      </dt>
                      <dd>{activeDisease.crop}</dd>
                    </div>
                    <div className="pest-meta-row">
                      <dt>
                        <MicrobeIcon size={16} />
                        <span>{t('diseaseTypeLabel')}</span>
                      </dt>
                      <dd>{activeDisease.diseaseType}</dd>
                    </div>
                    <div className="pest-meta-row">
                      <dt>
                        <YieldBarsIcon size={15} />
                        <span>{t('severityLabel')}</span>
                      </dt>
                      <dd>
                        {activeDisease.severityTone ? (
                          <span
                            className={`severity-pill severity-pill--${activeDisease.severityTone}`}
                          >
                            {activeDisease.severity}
                          </span>
                        ) : (
                          <span>{activeDisease.severity}</span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="pest-details-box">
                  <div className="pest-details-box__header">
                    <span className="disease-details-box__icon">
                      <MicrobeIcon size={17} />
                    </span>
                    <h3 className="pest-details-box__title">{t('diseaseDetails')}</h3>
                  </div>
                  <p className="pest-details-box__desc">{activeDisease.details}</p>
                </div>

                {uploadedPreviewUrl && uploadedCandidates.length > 0 && (
                  <div
                    className="disease-models-grid"
                    role="group"
                    aria-label={lang === 'ta' ? 'இரு மாதிரிகளின் முடிவுகள்' : 'Both Model Predictions'}
                  >
                    {uploadedCandidates.map((cand) => {
                      const isActive = cand.model_key === (activeCandidate?.model_key || activeModelKey)
                      const shortName =
                        cand.model_key === 'plantvillage'
                          ? lang === 'ta'
                            ? 'PlantVillage (38)'
                            : 'PlantVillage (38)'
                          : lang === 'ta'
                            ? 'பயிர் நோய் (45)'
                            : 'Crop Disease (45)'
                      const predText =
                        lang === 'ta' && cand.advice?.ta?.label
                          ? cand.advice.ta.label
                          : cand.advice?.label || cand.top_prediction?.raw_label
                      return (
                        <button
                          key={cand.model_key}
                          type="button"
                          className={`disease-model-chip ${isActive ? 'disease-model-chip--active' : ''}`}
                          onClick={() => setActiveModelKey(cand.model_key)}
                          title={predText}
                        >
                          <div className="disease-model-chip__head">
                            <span className="disease-model-chip__name">{shortName}</span>
                            <span className="disease-model-chip__conf">{cand.confidence}</span>
                          </div>
                          <span className="disease-model-chip__pred">{predText}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </article>

          {/* Card 2: Treatment / Control Measures (3 category cards) */}
          <article className="dash-card pest-control-card">
            <div className="pest-control-card__header">
              <span className="pest-control-card__icon">
                <ShieldCheckIcon size={20} />
              </span>
              <h3 className="pest-control-card__title">{t('treatmentMeasures')}</h3>
            </div>

            <div className="disease-treatment-grid">
              <div className="control-method-card">
                <span className="control-method-card__icon">
                  <SprayBottleIcon size={26} />
                </span>
                <div className="control-method-card__body">
                  <h4>{t('chemicalControl')}</h4>
                  <p>{activeDisease.treatments.chemical}</p>
                </div>
              </div>

              <div className="control-method-card">
                <span className="control-method-card__icon">
                  <LeafIcon size={25} />
                </span>
                <div className="control-method-card__body">
                  <h4>{t('culturalControl')}</h4>
                  <p>{activeDisease.treatments.cultural}</p>
                </div>
              </div>

              <div className="control-method-card">
                <span className="control-method-card__icon">
                  <PreventiveLeavesIcon size={26} />
                </span>
                <div className="control-method-card__body">
                  <h4>{t('preventiveControl')}</h4>
                  <p>{activeDisease.treatments.preventive}</p>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* Bottom 4-card info grid: Key Symptoms, Favourable Conditions, Impact, Prevention Tips */}
      <section className="disease-bottom-grid" aria-label={t('keySymptoms')}>
        {/* 1. Key Symptoms */}
        <article className="dash-card disease-info-card">
          <div className="disease-info-card__banner">
            <span className="disease-info-card__icon">
              <SearchIcon size={17} />
            </span>
            <h3>{t('keySymptoms')}</h3>
          </div>

          <ul className="disease-bullet-list">
            {activeDisease.symptoms.map((symptom) => (
              <li key={symptom} className="disease-bullet-list__item">
                <span className="disease-bullet-dot" aria-hidden="true" />
                <span>{symptom}</span>
              </li>
            ))}
          </ul>
        </article>

        {/* 2. Favourable Conditions */}
        <article className="dash-card disease-info-card">
          <div className="disease-info-card__banner">
            <span className="disease-info-card__icon">
              <ThermometerIcon size={18} />
            </span>
            <h3>{t('favourableConditions')}</h3>
          </div>

          <ul className="disease-cond-list">
            <li className="disease-cond-list__item">
              <span className="disease-cond-list__icon">
                <DropletIcon size={16} />
              </span>
              <span>{activeDisease.conditions.humidity}</span>
            </li>
            <li className="disease-cond-list__item">
              <span className="disease-cond-list__icon">
                <ThermometerIcon size={16} />
              </span>
              <span>{activeDisease.conditions.temperature}</span>
            </li>
            <li className="disease-cond-list__item">
              <span className="disease-cond-list__icon">
                <CloudRainIcon size={16} />
              </span>
              <span>{activeDisease.conditions.weather}</span>
            </li>
          </ul>
        </article>

        {/* 3. Impact */}
        <article className="dash-card disease-info-card">
          <div className="disease-info-card__banner">
            <span className="disease-info-card__icon">
              <BarChartIcon size={18} />
            </span>
            <h3>{t('impactTitle')}</h3>
          </div>

          <ul className="disease-check-list">
            {activeDisease.impacts.map((impact) => (
              <li key={impact} className="disease-check-list__item">
                <span className="disease-check-list__icon">
                  <CheckIcon size={15} />
                </span>
                <span>{impact}</span>
              </li>
            ))}
          </ul>
        </article>

        {/* 4. Prevention Tips */}
        <article className="dash-card disease-info-card">
          <div className="disease-info-card__banner">
            <span className="disease-info-card__icon">
              <HandSproutIcon size={19} />
            </span>
            <h3>{t('preventionTips')}</h3>
          </div>

          <ul className="disease-check-list">
            {activeDisease.preventionTips.map((tip) => (
              <li key={tip} className="disease-check-list__item">
                <span className="disease-check-list__icon">
                  <CheckIcon size={15} />
                </span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </main>
  )
}
