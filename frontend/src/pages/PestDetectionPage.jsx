import { useEffect, useRef, useState } from 'react'
import TopHeader from '../components/TopHeader'
import { useLanguage } from '../config/useLanguage'
import {
  AlertOutlineIcon,
  BugIcon,
  CalendarOutlineIcon,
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
import pestSample1 from '../assets/pest-sample-1.jpg'
import pestSample2 from '../assets/pest-sample-2.jpg'
import pestSample3 from '../assets/pest-sample-3.jpg'
import pestSample4 from '../assets/pest-sample-4.jpg'

const MAX_FILE_BYTES = 10 * 1024 * 1024

const PEST_EXAMPLES = [
  {
    id: 'armyworm',
    label: 'Fall Armyworm',
    image: pestSample1,
    confidence: '95.1%',
    type: 'Insect – Caterpillar',
    majorCrops: 'Maize, Rice, Sorghum',
    lifecycle: '~ 30 – 45 days',
    severity: 'High',
    severityTone: 'high',
    details:
      'A major pest that feeds on leaves, causes holes, leaf skeletonization, and can severely reduce crop yield.',
    controls: {
      chemical: 'Use Emamectin benzoate or Spinetoram.',
      monitoring: 'Use pheromone traps for early detection.',
      cultural: 'Remove and destroy heavily infested plants.',
      preventive: 'Maintain field sanitation and crop rotation.',
    },
    keyInfo: {
      symptoms: 'Leaf holes, windowing, and defoliation.',
      yieldLoss: 'Up to 20 – 60% (severe cases).',
      peakPeriod: 'Monsoon and post-monsoon season.',
      ipm: 'Combine cultural, biological and chemical methods.',
    },
    ta: {
      label: 'படைப்புழு',
      type: 'பூச்சி – கம்பளிப்புழு',
      majorCrops: 'மக்காச்சோளம், நெல், சோளம்',
      lifecycle: '~ 30 – 45 நாட்கள்',
      severity: 'அதிகம்',
      details:
        'இலைகளைத் தின்று துளைகளையும் சேதத்தையும் ஏற்படுத்தி பயிர் மகசூலைக் கடுமையாகக் குறைக்கும் முக்கிய பூச்சி.',
      controls: {
        chemical: 'எமாமெக்டின் பென்சோயேட் அல்லது ஸ்பைனெட்டோரம் தெளிக்கவும்.',
        monitoring: 'முன்கூட்டியே கண்டறிய இனக்கவர்ச்சிப் பொறி வைக்கவும்.',
        cultural: 'கடுமையாக பாதிக்கப்பட்ட செடிகளை அகற்றி அழிக்கவும்.',
        preventive: 'வயல் சுத்தம் மற்றும் பயிர் சுழற்சியைப் பின்பற்றவும்.',
      },
      keyInfo: {
        symptoms: 'இலை துளைகள், சல்லடைத் தழும்புகள், இலை உதிர்வு.',
        yieldLoss: '20 – 60% வரை மகசூல் இழப்பு.',
        peakPeriod: 'பருவமழை மற்றும் பின்மழைக் காலம்.',
        ipm: 'சாகுபடி, உயிரியல் மற்றும் ரசாயன முறைகளை இணைக்கவும்.',
      },
    },
  },
  {
    id: 'aphid',
    label: 'Brown Aphid',
    image: pestSample2,
    confidence: '93.8%',
    type: 'Insect – Sap Sucker',
    majorCrops: 'Groundnut, Cotton, Pulses',
    lifecycle: '~ 20 – 30 days',
    severity: 'Medium',
    severityTone: 'medium',
    details:
      'Clusters on tender shoots and leaf undersides, sucking plant sap and causing leaf curling, yellowing, and stunted growth.',
    controls: {
      chemical: 'Spray Neem oil (1500 ppm) or Imidacloprid.',
      monitoring: 'Inspect undersides of young leaves weekly.',
      cultural: 'Prune heavily colonized shoots and weeds.',
      preventive: 'Encourage ladybird beetles and avoid excess nitrogen.',
    },
    keyInfo: {
      symptoms: 'Leaf curling, honeydew, and yellowing shoots.',
      yieldLoss: 'Up to 15 – 35% if untreated.',
      peakPeriod: 'Cool dry winter and early spring.',
      ipm: 'Conserve natural predators and use botanical sprays.',
    },
    ta: {
      label: 'பழுப்பு அசுவினி',
      type: 'பூச்சி – சாறு உறிஞ்சி',
      majorCrops: 'நிலக்கடலை, பருத்தி, பயறுகள்',
      lifecycle: '~ 20 – 30 நாட்கள்',
      severity: 'மிதமானது',
      details:
        'இளம் தளிர்கள் மற்றும் இலை அடிப்பரப்பில் கூடி சாறு உறிஞ்சுவதால் இலை சுருண்டு மஞ்சளாகி வளர்ச்சி குன்றும்.',
      controls: {
        chemical: 'வேப்பெண்ணெய் (1500 ppm) அல்லது இமிடாக்ளோப்ரிட் தெளிக்கவும்.',
        monitoring: 'வாரந்தோறும் இளம் இலைகளின் அடிப்பரப்பைச் சோதிக்கவும்.',
        cultural: 'தாக்கப்பட்ட தளிர்கள் மற்றும் களைகளை அகற்றவும்.',
        preventive: 'நன்மை செய்யும் வண்டுகளைப் பாதுகாத்து அதிக தழைச்சத்தைத் தவிர்க்கவும்.',
      },
      keyInfo: {
        symptoms: 'இலை சுருளுதல், தேன்படலம் மற்றும் தளிர்கள் மஞ்சளாதல்.',
        yieldLoss: 'கட்டுப்படுத்தாவிட்டால் 15 – 35% இழப்பு.',
        peakPeriod: 'குளிர்ந்த வறண்ட குளிர்காலம்.',
        ipm: 'இயற்கை எதிரிகளைப் பாதுகாத்து தாவரக் கரைசல் தெளிக்கவும்.',
      },
    },
  },
  {
    id: 'whitefly',
    label: 'Silverleaf Whitefly',
    image: pestSample3,
    confidence: '94.4%',
    type: 'Insect – Hemiptera',
    majorCrops: 'Cotton, Tomato, Brinjal',
    lifecycle: '~ 18 – 28 days',
    severity: 'High',
    severityTone: 'high',
    details:
      'Tiny white-winged insects that weaken plants by sap feeding, excrete sticky honeydew, and transmit leaf-curl viruses.',
    controls: {
      chemical: 'Apply Spiromesifen or Pyriproxyfen spray.',
      monitoring: 'Install yellow sticky traps at canopy height.',
      cultural: 'Uproot virus-infected plants and host weeds.',
      preventive: 'Use reflective mulches and clean seedlings.',
    },
    keyInfo: {
      symptoms: 'Chlorotic spots, sooty mold, and leaf curl.',
      yieldLoss: 'Up to 25 – 50% (with viral transmission).',
      peakPeriod: 'Warm, dry weather conditions.',
      ipm: 'Pair sticky traps with selective nymph growth regulators.',
    },
    ta: {
      label: 'வெள்ளை ஈ',
      type: 'பூச்சி – ஹெமிப்டெரா',
      majorCrops: 'பருத்தி, தக்காளி, கத்திரி',
      lifecycle: '~ 18 – 28 நாட்கள்',
      severity: 'அதிகம்',
      details:
        'சாறு உறிஞ்சி செடியை பலவீனப்படுத்தும் சிறிய வெள்ளை இறக்கை பூச்சி; இலைச் சுருள் வைரஸையும் பரப்பும்.',
      controls: {
        chemical: 'ஸ்பைரோமெசிஃபென் அல்லது பைரிப்ராக்ஸிஃபென் தெளிக்கவும்.',
        monitoring: 'பயிர் உயரத்தில் மஞ்சள் ஒட்டும் பொறிகள் வைக்கவும்.',
        cultural: 'வைரஸ் தாக்கிய செடிகள் மற்றும் களைகளைப் பிடுங்கி அழிக்கவும்.',
        preventive: 'பிரதிபலிப்பு மல்ச் மற்றும் ஆரோக்கியமான நாற்றுகளைப் பயன்படுத்தவும்.',
      },
      keyInfo: {
        symptoms: 'வெளிறிய புள்ளிகள், கரும்பூஞ்சை மற்றும் இலைச் சுருள்.',
        yieldLoss: 'வைரஸ் பரவலுடன் 25 – 50% இழப்பு.',
        peakPeriod: 'வெப்பமான வறண்ட வானிலை.',
        ipm: 'ஒட்டும் பொறிகளுடன் பூச்சி வளர்ச்சித் தடுப்பான்களை இணைக்கவும்.',
      },
    },
  },
  {
    id: 'grasshopper',
    label: 'Rice Grasshopper',
    image: pestSample4,
    confidence: '91.6%',
    type: 'Insect – Orthoptera',
    majorCrops: 'Rice, Maize, Millets',
    lifecycle: '~ 45 – 60 days',
    severity: 'Medium',
    severityTone: 'medium',
    details:
      'Chewing foliage pest that cuts irregular notches along leaf margins and can defoliate young paddy fields during outbreaks.',
    controls: {
      chemical: 'Apply Chlorantraniliprole or Lambda-cyhalothrin.',
      monitoring: 'Sweep-net sampling along field bunds weekly.',
      cultural: 'Trim grassy bunds to expose egg pods.',
      preventive: 'Deep summer ploughing to destroy dormant eggs.',
    },
    keyInfo: {
      symptoms: 'Irregular chewed leaf margins and cut stems.',
      yieldLoss: 'Up to 10 – 30% during outbreaks.',
      peakPeriod: 'Kharif / early monsoon vegetative stage.',
      ipm: 'Combine bund sanitation, light traps, and targeted sprays.',
    },
    ta: {
      label: 'நெல் வெட்டுக்கிளி',
      type: 'பூச்சி – ஆர்த்தோப்டெரா',
      majorCrops: 'நெல், மக்காச்சோளம், சிறுதானியம்',
      lifecycle: '~ 45 – 60 நாட்கள்',
      severity: 'மிதமானது',
      details:
        'இலை ஓரங்களை ஒழுங்கற்ற முறையில் கடித்து தின்று இளம் நெல் பயிர்களைச் சேதப்படுத்தும் பூச்சி.',
      controls: {
        chemical: 'குளோரான்ட்ரானிலிப்ரோல் அல்லது லாம்டா-சைஹாலோத்ரின் தெளிக்கவும்.',
        monitoring: 'வாரந்தோறும் வரப்பு ஓரங்களில் வலை கொண்டு கண்காணிக்கவும்.',
        cultural: 'முட்டைகளை அழிக்க புல் வரப்புகளை வெட்டி சுத்தம் செய்யவும்.',
        preventive: 'கோடை ஆழ உழவு மூலம் முட்டைகளை அழிக்கவும்.',
      },
      keyInfo: {
        symptoms: 'கடிக்கப்பட்ட இலை ஓரங்கள் மற்றும் வெட்டுண்ட தண்டுகள்.',
        yieldLoss: 'தாக்குதல் காலத்தில் 10 – 30% இழப்பு.',
        peakPeriod: 'சம்பா / ஆரம்ப பருவமழை வளர்ச்சிப் பருவம்.',
        ipm: 'வரப்பு சுத்தம், விளக்குப் பொறி மற்றும் தெளிப்புகளை இணைக்கவும்.',
      },
    },
  },
]

export default function PestDetectionPage({ isSidebarOpen, onToggleSidebar, onBack }) {
  const { lang, t } = useLanguage()
  const fileInputRef = useRef(null)
  const [selectedExampleId, setSelectedExampleId] = useState('armyworm')
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState(null)
  const [uploadedFileName, setUploadedFileName] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [uploadError, setUploadError] = useState('')

  useEffect(() => {
    return () => {
      if (uploadedPreviewUrl) {
        URL.revokeObjectURL(uploadedPreviewUrl)
      }
    }
  }, [uploadedPreviewUrl])

  const activeBase =
    PEST_EXAMPLES.find((item) => item.id === selectedExampleId) || PEST_EXAMPLES[0]
  const activePrediction =
    lang === 'ta' && activeBase.ta ? { ...activeBase, ...activeBase.ta } : activeBase

  const previewSrc = uploadedPreviewUrl || activePrediction.image

  const processSelectedFile = (file) => {
    if (!file) return
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png']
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
  }

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0]
    processSelectedFile(file)
    e.target.value = ''
  }

  const handleSelectExample = (exampleId) => {
    setUploadError('')
    setUploadedFileName('')
    setUploadedPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return null
    })
    setSelectedExampleId(exampleId)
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
        {/* Left card: Upload & Example Images */}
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

            <button
              type="button"
              className="pest-choose-btn"
              onClick={(e) => {
                e.stopPropagation()
                fileInputRef.current?.click()
              }}
            >
              <ImageFrameIcon size={17} />
              <span>{t('chooseImage')}</span>
            </button>

            {uploadedFileName && (
              <p className="pest-dropzone__filename" title={uploadedFileName}>
                {lang === 'ta' ? `தேர்ந்தெடுத்தது: ${uploadedFileName}` : `Selected: ${uploadedFileName}`}
              </p>
            )}
          </div>

          {uploadError && (
            <p className="pest-upload-error" role="alert">
              {uploadError}
            </p>
          )}

          <div className="pest-examples">
            <div className="pest-examples__header">
              <span className="pest-examples__icon">
                <ImageFrameIcon size={18} />
              </span>
              <h3 className="pest-examples__title">{t('exampleImages')}</h3>
            </div>
            <div className="pest-examples__list">
              {PEST_EXAMPLES.map((item) => {
                const isActive = !uploadedPreviewUrl && selectedExampleId === item.id
                const itemLabel = lang === 'ta' && item.ta ? item.ta.label : item.label
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`pest-example-thumb ${isActive ? 'pest-example-thumb--active' : ''}`}
                    onClick={() => handleSelectExample(item.id)}
                    aria-label={itemLabel}
                    aria-pressed={isActive}
                    title={itemLabel}
                  >
                    <img src={item.image} alt={itemLabel} />
                  </button>
                )
              })}
            </div>
          </div>
        </article>

        {/* Right stack: Prediction Result card + Control Measures card */}
        <div className="pest-right-stack">
          {/* Card 1: Prediction Result & Metadata */}
          <article className="dash-card pest-prediction-card">
            <div className="pest-prediction__layout">
              <div className="pest-result__image-wrap">
                <img
                  src={previewSrc}
                  alt={uploadedFileName || activePrediction.label}
                  className="pest-result__image"
                />
              </div>

              <div className="pest-prediction__right">
                <div className="pest-prediction__summary-row">
                  <div className="pest-result__info">
                    <span className="pest-result__badge">
                      <CheckCircleSolidIcon size={15} />
                      <span>{t('predictionResult')}</span>
                    </span>

                    <h2 className="pest-result__name">{activePrediction.label}</h2>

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
                        <span
                          className={`severity-pill severity-pill--${activePrediction.severityTone}`}
                        >
                          {activePrediction.severity}
                        </span>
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
