import { useEffect, useRef, useState } from 'react'
import TopHeader from '../components/TopHeader'
import { useLanguage } from '../config/useLanguage'
import {
  BarChartIcon,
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
import diseaseSample1 from '../assets/disease-sample-1.jpg'
import diseaseSample2 from '../assets/disease-sample-2.jpg'
import diseaseSample3 from '../assets/disease-sample-3.jpg'
import diseaseSample4 from '../assets/disease-sample-4.jpg'

const MAX_FILE_BYTES = 10 * 1024 * 1024

const DISEASE_EXAMPLES = [
  {
    id: 'brown-spot',
    label: 'Rice – Brown Spot',
    image: diseaseSample1,
    confidence: '92.4%',
    crop: 'Rice',
    diseaseType: 'Fungal',
    severity: 'Moderate',
    severityTone: 'moderate',
    details:
      'A common fungal disease in rice that produces brown, oval or circular spots on leaves, reduces photosynthesis and can lower grain yield.',
    treatments: {
      chemical: 'Spray Mancozeb (0.25%) or Carbendazim (0.1%).',
      cultural:
        'Use disease-free seeds, maintain proper plant spacing, and remove infected leaves.',
      preventive:
        'Follow crop rotation and use resistant/tolerant varieties (e.g., CO 39, ADT 45).',
    },
    symptoms: [
      'Brown, oval or circular spots on leaves with yellow halo.',
      'Spots may enlarge and coalesce.',
      'Early drying and reduced leaf area.',
    ],
    conditions: {
      humidity: 'High humidity ( > 80%).',
      temperature: 'Temperature: 25 – 30 °C.',
      weather: 'Frequent rainfall and dense crop canopy.',
    },
    impacts: [
      'Reduces photosynthesis.',
      'Can cause 10 – 40% yield loss (depending on severity).',
      'Affects grain quality.',
    ],
    preventionTips: [
      'Use certified, disease-free seeds.',
      'Maintain proper field drainage.',
      'Avoid excessive nitrogen fertilization.',
      'Monitor regularly, especially during humid, rainy periods.',
    ],
    ta: {
      label: 'நெல் – பழுப்பு புள்ளி நோய்',
      crop: 'நெல்',
      diseaseType: 'பூஞ்சை',
      severity: 'மிதமானது',
      details:
        'நெல் இலைகளில் பழுப்பு நிற நீள்வட்ட அல்லது வட்டப் புள்ளிகளை உருவாக்கும் பொதுவான பூஞ்சை நோய்; ஒளிச்சேர்க்கையைக் குறைத்து மகசூலைக் குறைக்கும்.',
      treatments: {
        chemical: 'மான்கோசெப் (0.25%) அல்லது கார்பென்டாசிம் (0.1%) தெளிக்கவும்.',
        cultural:
          'நோயற்ற விதைகளைப் பயன்படுத்தவும்; சரியான பயிர் இடைவெளியைப் பேணி பாதிக்கப்பட்ட இலைகளை அகற்றவும்.',
        preventive:
          'பயிர் சுழற்சியைப் பின்பற்றி நோய் எதிர்ப்பு இரகங்களை (CO 39, ADT 45) நடவும்.',
      },
      symptoms: [
        'மஞ்சள் வளையத்துடன் இலைகளில் பழுப்பு வட்டப் புள்ளிகள்.',
        'புள்ளிகள் பெரிதாகி ஒன்றிணையும்.',
        'இலைகள் விரைவில் காய்ந்து பரப்பு குறையும்.',
      ],
      conditions: {
        humidity: 'அதிக ஈரப்பதம் ( > 80%).',
        temperature: 'வெப்பநிலை: 25 – 30 °C.',
        weather: 'அடிக்கடி மழை மற்றும் அடர்ந்த பயிர் வளர்ச்சி.',
      },
      impacts: [
        'ஒளிச்சேர்க்கையைக் குறைக்கிறது.',
        'தீவிரத்தைப் பொறுத்து 10 – 40% மகசூல் இழப்பு.',
        'தானியத் தரத்தைப் பாதிக்கிறது.',
      ],
      preventionTips: [
        'சான்றளிக்கப்பட்ட நோயற்ற விதைகளைப் பயன்படுத்தவும்.',
        'வயலில் சரியான வடிகால் வசதி அமைக்கவும்.',
        'அதிகப்படியான தழைச்சத்து உரத்தைத் தவிர்க்கவும்.',
        'மழை, ஈரப்பதக் காலங்களில் தொடர்ந்து கண்காணிக்கவும்.',
      ],
    },
  },
  {
    id: 'mosaic-virus',
    label: 'Groundnut – Yellow Mosaic',
    image: diseaseSample2,
    confidence: '94.1%',
    crop: 'Groundnut',
    diseaseType: 'Viral',
    severity: 'High',
    severityTone: 'high',
    details:
      'A vector-borne viral infection causing mottled yellow-green chlorotic patches across leaflets, stunting plant vigor and pod formation.',
    treatments: {
      chemical: 'Control whitefly/aphid vectors with Imidacloprid (0.03%) or Neem oil.',
      cultural: 'Rogue out and destroy infected plants early to stop field spread.',
      preventive: 'Sow virus-tolerant cultivars and plant barrier trap crops like maize.',
    },
    symptoms: [
      'Irregular bright yellow and light-green mosaic mottling.',
      'Crinkling, distortion, and reduced leaflet size.',
      'Stunted internodes and fewer pods.',
    ],
    conditions: {
      humidity: 'Moderate humidity (60 – 75%).',
      temperature: 'Temperature: 28 – 34 °C.',
      weather: 'Warm dry spells favoring sap-sucking insect vectors.',
    },
    impacts: [
      'Disrupts chlorophyll synthesis.',
      'Can cause 25 – 60% pod yield reduction on early infection.',
      'Produces smaller, shriveled kernels.',
    ],
    preventionTips: [
      'Use virus-free certified seed stock.',
      'Install yellow sticky traps to monitor vector arrival.',
      'Eliminate alternate weed hosts along bunds.',
      'Maintain recommended sowing window.',
    ],
    ta: {
      label: 'நிலக்கடலை – மஞ்சள் தேமல்',
      crop: 'நிலக்கடலை',
      diseaseType: 'வைரஸ்',
      severity: 'அதிகம்',
      details:
        'பூச்சிகள் மூலம் பரவும் வைரஸ் தொற்று; இலைகளில் மஞ்சள்-பச்சை தேமல் திட்டுகளை உருவாக்கி செடி வளர்ச்சியையும் காய் பிடிப்பையும் பாதிக்கும்.',
      treatments: {
        chemical: 'வெள்ளை ஈ/அசுவினியைக் கட்டுப்படுத்த இமிடாக்ளோப்ரிட் (0.03%) அல்லது வேப்பெண்ணெய் தெளிக்கவும்.',
        cultural: 'நோய் பரவலைத் தடுக்க பாதிக்கப்பட்ட செடிகளை ஆரம்பத்திலேயே அகற்றவும்.',
        preventive: 'வைரஸ் எதிர்ப்பு இரகங்களையும் வரப்புப் பயிராக மக்காச்சோளத்தையும் பயிரிடவும்.',
      },
      symptoms: [
        'இலைகளில் ஒழுங்கற்ற மஞ்சள்-பச்சை தேமல் திட்டுகள்.',
        'இலை சுருங்கி சிறியதாக மாறும்.',
        'செடி குட்டையாகி காய்கள் குறையும்.',
      ],
      conditions: {
        humidity: 'மிதமான ஈரப்பதம் (60 – 75%).',
        temperature: 'வெப்பநிலை: 28 – 34 °C.',
        weather: 'சாறு உறிஞ்சும் பூச்சிகளுக்கு சாதகமான வெப்ப வானிலை.',
      },
      impacts: [
        'பச்சைய உற்பத்தியைப் பாதிக்கிறது.',
        'ஆரம்பத் தொற்றால் 25 – 60% மகசூல் இழப்பு.',
        'சிறிய, சுருங்கிய விதைகள் உருவாகும்.',
      ],
      preventionTips: [
        'வைரஸ் இல்லாத சான்றளிக்கப்பட்ட விதைகளைப் பயன்படுத்தவும்.',
        'பூச்சிகளைக் கண்காணிக்க மஞ்சள் ஒட்டும் பொறிகள் வைக்கவும்.',
        'வரப்புகளில் உள்ள களைகளை அகற்றவும்.',
        'சரியான பருவத்தில் விதைக்கவும்.',
      ],
    },
  },
  {
    id: 'powdery-mildew',
    label: 'Cotton – Powdery Mildew',
    image: diseaseSample3,
    confidence: '93.6%',
    crop: 'Cotton',
    diseaseType: 'Fungal',
    severity: 'Moderate',
    severityTone: 'moderate',
    details:
      'Superficial white powdery fungal growth covering upper and lower leaf surfaces, leading to premature yellowing and defoliation.',
    treatments: {
      chemical: 'Apply Wettable Sulphur (0.25%) or Hexaconazole (0.1%).',
      cultural: 'Prune dense lower foliage to improve sunlight and airflow.',
      preventive: 'Avoid late-season crowding and dispose of post-harvest crop residue.',
    },
    symptoms: [
      'White, talcum-like powdery patches on leaf surfaces.',
      'Gradual curling and chlorosis beneath fungal colonies.',
      'Premature leaf drop in advanced stages.',
    ],
    conditions: {
      humidity: 'High morning humidity (70 – 85%).',
      temperature: 'Temperature: 20 – 27 °C.',
      weather: 'Dry, cloudy days with cool, dewy nights.',
    },
    impacts: [
      'Blocks light absorption on upper leaf lamina.',
      'Can cause 15 – 30% boll weight loss.',
      'Weakens late-season crop maturity.',
    ],
    preventionTips: [
      'Ensure wider row spacing for canopy ventilation.',
      'Avoid overhead irrigation late in the evening.',
      'Balance potassium and nitrogen nutrition.',
      'Scout lower leaves during cool, humid weeks.',
    ],
    ta: {
      label: 'பருத்தி – சாம்பல் நோய்',
      crop: 'பருத்தி',
      diseaseType: 'பூஞ்சை',
      severity: 'மிதமானது',
      details:
        'இலைகளின் மேல் மற்றும் கீழ் பரப்பில் வெள்ளை மாவு போன்ற பூஞ்சை வளர்ந்து இலைகள் மஞ்சளாகி உதிரக் காரணமாகும்.',
      treatments: {
        chemical: 'நனையும் கந்தகம் (0.25%) அல்லது ஹெக்சகோனசோல் (0.1%) தெளிக்கவும்.',
        cultural: 'காற்றோட்டம் மற்றும் சூரிய ஒளி கிடைக்க அடர்ந்த கீழ் இலைகளைக் கவாத்து செய்யவும்.',
        preventive: 'அதிக நெருக்கத்தைத் தவிர்த்து அறுவடைக்குப் பின் பயிர்க்கழிவுகளை அழிக்கவும்.',
      },
      symptoms: [
        'இலைப் பரப்பில் வெள்ளை மாவு போன்ற திட்டுகள்.',
        'பூஞ்சையின் கீழ் இலை சுருண்டு மஞ்சளாகும்.',
        'தீவிர நிலையில் முன்கூட்டியே இலை உதிரும்.',
      ],
      conditions: {
        humidity: 'அதிக காலை ஈரப்பதம் (70 – 85%).',
        temperature: 'வெப்பநிலை: 20 – 27 °C.',
        weather: 'மேகமூட்டமான பகலும் குளிர் பனி இரவுகளும்.',
      },
      impacts: [
        'சூரிய ஒளி ஈர்ப்பைத் தடுக்கிறது.',
        '15 – 30% காய் எடை இழப்பை ஏற்படுத்தும்.',
        'பயிர் முதிர்ச்சியைப் பலவீனப்படுத்தும்.',
      ],
      preventionTips: [
        'காற்றோட்டத்திற்கு வரிசை இடைவெளியை அதிகரிக்கவும்.',
        'மாலையில் தெளிப்பு நீர் பாய்ச்சுவதைத் தவிர்க்கவும்.',
        'பொட்டாஷ் மற்றும் தழைச்சத்தைச் சமநிலையில் இடவும்.',
        'குளிர்ந்த ஈர வாரங்களில் கீழ் இலைகளைச் சோதிக்கவும்.',
      ],
    },
  },
  {
    id: 'leaf-rust',
    label: 'Maize – Common Leaf Rust',
    image: diseaseSample4,
    confidence: '95.3%',
    crop: 'Maize',
    diseaseType: 'Fungal',
    severity: 'High',
    severityTone: 'high',
    details:
      'Fungal rust disease forming golden-orange to cinnamon-brown pustules on both leaf surfaces that rupture and release windborne spores.',
    treatments: {
      chemical: 'Spray Propiconazole (0.1%) or Azoxystrobin + Tebuconazole.',
      cultural: 'Destroy volunteer maize plants and rotate with non-cereal legumes.',
      preventive: 'Plant rust-resistant hybrids suited for your agro-climatic zone.',
    },
    symptoms: [
      'Circular to elongated golden-brown powdery pustules.',
      'Yellow chlorotic halos surrounding pustule clusters.',
      'Leaf blighting and premature senescence.',
    ],
    conditions: {
      humidity: 'High humidity / leaf wetness ( > 85%).',
      temperature: 'Temperature: 18 – 25 °C.',
      weather: 'Cool, breezy conditions with frequent morning dew.',
    },
    impacts: [
      'Accelerates moisture loss through ruptured epidermis.',
      'Can cause 20 – 45% grain yield loss in susceptible hybrids.',
      'Increases stalk lodging risk.',
    ],
    preventionTips: [
      'Select certified rust-resistant maize hybrids.',
      'Sow early to escape peak spore dispersal.',
      'Incorporate crop stubble after harvest.',
      'Apply foliar fungicide at first pustule appearance.',
    ],
    ta: {
      label: 'மக்காச்சோளம் – இலை துரு நோய்',
      crop: 'மக்காச்சோளம்',
      diseaseType: 'பூஞ்சை',
      severity: 'அதிகம்',
      details:
        'இலைகளின் இருபுறமும் பொன்-பழுப்பு நிற துரு கொப்புளங்களை உருவாக்கி காற்று மூலம் வேகமாகப் பரவும் பூஞ்சை நோய்.',
      treatments: {
        chemical: 'புரோபிகோனசோல் (0.1%) அல்லது அசோக்ஸிஸ்ட்ரோபின் தெளிக்கவும்.',
        cultural: 'தானாக முளைத்த சோளச் செடிகளை அகற்றி பயறு வகைகளுடன் பயிர் சுழற்சி செய்யவும்.',
        preventive: 'பகுதிக்கு ஏற்ற துரு நோய் எதிர்ப்பு வீரிய ஒட்டு இரகங்களை நடவும்.',
      },
      symptoms: [
        'வட்ட அல்லது நீண்ட பொன்-பழுப்பு துரு கொப்புளங்கள்.',
        'கொப்புளங்களைச் சுற்றி மஞ்சள் வளையங்கள்.',
        'இலைகள் கருகி விரைவில் காய்தல்.',
      ],
      conditions: {
        humidity: 'அதிக ஈரப்பதம் / இலை நனைவு ( > 85%).',
        temperature: 'வெப்பநிலை: 18 – 25 °C.',
        weather: 'காலைப் பனியுடன் கூடிய குளிர்ந்த காற்று.',
      },
      impacts: [
        'இலை ஈரப்பத இழப்பை அதிகரிக்கிறது.',
        '20 – 45% தானிய மகசூல் இழப்பு ஏற்படலாம்.',
        'தண்டு சாயும் அபாயத்தை அதிகரிக்கும்.',
      ],
      preventionTips: [
        'சான்றளிக்கப்பட்ட துரு எதிர்ப்பு இரகங்களைத் தேர்ந்தெடுக்கவும்.',
        'நோய் தாக்கத்திற்கு முன் முன்கூட்டியே விதைக்கவும்.',
        'அறுவடைக்குப் பின் தட்டைகளை மண்ணில் உழவும்.',
        'முதல் அறிகுறி தெரிந்தவுடன் பூஞ்சாணக் கொல்லி தெளிக்கவும்.',
      ],
    },
  },
]

export default function DiseasePredictionPage({ isSidebarOpen, onToggleSidebar, onBack }) {
  const { lang, t } = useLanguage()
  const fileInputRef = useRef(null)
  const [selectedExampleId, setSelectedExampleId] = useState('brown-spot')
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
    DISEASE_EXAMPLES.find((item) => item.id === selectedExampleId) || DISEASE_EXAMPLES[0]
  const activeDisease =
    lang === 'ta' && activeBase.ta
      ? { ...activeBase, ...activeBase.ta }
      : activeBase

  const previewSrc = uploadedPreviewUrl || activeDisease.image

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
        {/* Left card: Upload Leaf Image & Example Images */}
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
            aria-label={t('uploadLeafTitle')}
          >
            <span className="pest-dropzone__icon">
              <CloudUploadIcon size={52} />
            </span>
            <h2 className="pest-dropzone__title">{t('uploadLeafTitle')}</h2>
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
              {DISEASE_EXAMPLES.map((item) => {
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

        {/* Right stack: Prediction Result card + Treatment / Control Measures card */}
        <div className="pest-right-stack">
          {/* Card 1: Prediction Result & Disease Metadata */}
          <article className="dash-card pest-prediction-card">
            <div className="pest-prediction__layout">
              <div className="pest-result__image-wrap">
                <img
                  src={previewSrc}
                  alt={uploadedFileName || activeDisease.label}
                  className="pest-result__image"
                />
              </div>

              <div className="pest-prediction__right">
                <div className="pest-prediction__summary-row disease-summary-row">
                  <div className="pest-result__info">
                    <span className="pest-result__badge">
                      <CheckCircleSolidIcon size={15} />
                      <span>{t('predictionResult')}</span>
                    </span>

                    <h2 className="pest-result__name">{activeDisease.label}</h2>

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
                        <span
                          className={`severity-pill severity-pill--${activeDisease.severityTone}`}
                        >
                          {activeDisease.severity}
                        </span>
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
