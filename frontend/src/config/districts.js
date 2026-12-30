import { trCrop, trDistrict, trWeatherCond } from './tamilData'

export const TAMIL_NADU_DISTRICTS = [
  'Ariyalur',
  'Chengalpattu',
  'Chennai',
  'Coimbatore',
  'Cuddalore',
  'Dharmapuri',
  'Dindigul',
  'Erode',
  'Kallakurichi',
  'Kancheepuram',
  'Kanniyakumari',
  'Karur',
  'Krishnagiri',
  'Madurai',
  'Mayiladuthurai',
  'Nagapattinam',
  'Namakkal',
  'Nilgiris',
  'Perambalur',
  'Pudukkottai',
  'Ramanathapuram',
  'Ranipet',
  'Salem',
  'Sivaganga',
  'Tenkasi',
  'Thanjavur',
  'Theni',
  'Thoothukudi',
  'Tiruchirappalli',
  'Tirunelveli',
  'Tirupathur',
  'Tiruppur',
  'Tiruvallur',
  'Tiruvannamalai',
  'Tiruvarur',
  'Vellore',
  'Viluppuram',
  'Virudhunagar',
]

export const DISTRICT_COORDS = {
  Ariyalur: [11.1401, 79.0786],
  Chengalpattu: [12.6819, 79.9888],
  Chennai: [13.0827, 80.2707],
  Coimbatore: [11.0168, 76.9558],
  Cuddalore: [11.748, 79.7714],
  Dharmapuri: [12.1211, 78.1582],
  Dindigul: [10.3624, 77.9695],
  Erode: [11.341, 77.7172],
  Kallakurichi: [11.7383, 78.9639],
  Kancheepuram: [12.8342, 79.7036],
  Kanniyakumari: [8.0883, 77.5385],
  Karur: [10.9601, 78.0766],
  Krishnagiri: [12.5186, 78.2137],
  Madurai: [9.9252, 78.1198],
  Mayiladuthurai: [11.1018, 79.6524],
  Nagapattinam: [10.7672, 79.8449],
  Namakkal: [11.2189, 78.1674],
  Nilgiris: [11.4102, 76.695],
  Perambalur: [11.2342, 78.8807],
  Pudukkottai: [10.3833, 78.8001],
  Ramanathapuram: [9.3639, 78.8395],
  Ranipet: [12.9224, 79.3335],
  Salem: [11.6643, 78.146],
  Sivaganga: [9.8433, 78.4809],
  Tenkasi: [8.959, 77.3152],
  Thanjavur: [10.787, 79.1378],
  Theni: [10.0104, 77.4768],
  Thoothukudi: [8.7642, 78.1348],
  Tiruchirappalli: [10.7905, 78.7047],
  Tirunelveli: [8.7139, 77.7567],
  Tirupathur: [12.495, 78.5678],
  Tiruppur: [11.1085, 77.3411],
  Tiruvallur: [13.1439, 79.9089],
  Tiruvannamalai: [12.2253, 79.0747],
  Tiruvarur: [10.7661, 79.6344],
  Vellore: [12.9165, 79.1325],
  Viluppuram: [11.9401, 79.4861],
  Virudhunagar: [9.5872, 77.9514],
}

// Bounding box of tamilnadu-map.png: lat 8.08..13.55°N, lon 76.23..80.35°E
export function getDistrictMapPosition(district) {
  const [lat, lon] = DISTRICT_COORDS[district] || DISTRICT_COORDS.Erode
  const leftPct = 2 + ((lon - 76.23) / (80.35 - 76.23)) * 96
  const topPct = 2 + ((13.55 - lat) / (13.55 - 8.08)) * 96
  return {
    left: `${Math.min(96, Math.max(4, leftPct)).toFixed(1)}%`,
    top: `${Math.min(96, Math.max(4, topPct)).toFixed(1)}%`,
  }
}

export const DISTRICT_TOP_CROPS = {
  Ariyalur: [
    { rank: 1, name: 'Maize', score: '92%' },
    { rank: 2, name: 'Cotton', score: '88%' },
    { rank: 3, name: 'Groundnut', score: '85%' },
  ],
  Chengalpattu: [
    { rank: 1, name: 'Rice', score: '93%' },
    { rank: 2, name: 'Groundnut', score: '88%' },
    { rank: 3, name: 'Watermelon', score: '84%' },
  ],
  Chennai: [
    { rank: 1, name: 'Rice', score: '89%' },
    { rank: 2, name: 'Vegetables', score: '86%' },
    { rank: 3, name: 'Groundnut', score: '82%' },
  ],
  Coimbatore: [
    { rank: 1, name: 'Coconut', score: '95%' },
    { rank: 2, name: 'Maize', score: '90%' },
    { rank: 3, name: 'Cotton', score: '86%' },
  ],
  Cuddalore: [
    { rank: 1, name: 'Rice', score: '93%' },
    { rank: 2, name: 'Sugarcane', score: '90%' },
    { rank: 3, name: 'Groundnut', score: '86%' },
  ],
  Dharmapuri: [
    { rank: 1, name: 'Ragi', score: '93%' },
    { rank: 2, name: 'Groundnut', score: '89%' },
    { rank: 3, name: 'Mango', score: '86%' },
  ],
  Dindigul: [
    { rank: 1, name: 'Maize', score: '92%' },
    { rank: 2, name: 'Cotton', score: '88%' },
    { rank: 3, name: 'Onion', score: '85%' },
  ],
  Erode: [
    { rank: 1, name: 'Rice', score: '94%' },
    { rank: 2, name: 'Turmeric', score: '91%' },
    { rank: 3, name: 'Sugarcane', score: '88%' },
  ],
  Kallakurichi: [
    { rank: 1, name: 'Sugarcane', score: '93%' },
    { rank: 2, name: 'Maize', score: '89%' },
    { rank: 3, name: 'Rice', score: '86%' },
  ],
  Kancheepuram: [
    { rank: 1, name: 'Rice', score: '94%' },
    { rank: 2, name: 'Groundnut', score: '89%' },
    { rank: 3, name: 'Sugarcane', score: '84%' },
  ],
  Kanniyakumari: [
    { rank: 1, name: 'Coconut', score: '95%' },
    { rank: 2, name: 'Banana', score: '91%' },
    { rank: 3, name: 'Rubber', score: '88%' },
  ],
  Karur: [
    { rank: 1, name: 'Sugarcane', score: '92%' },
    { rank: 2, name: 'Banana', score: '89%' },
    { rank: 3, name: 'Rice', score: '85%' },
  ],
  Krishnagiri: [
    { rank: 1, name: 'Mango', score: '95%' },
    { rank: 2, name: 'Ragi', score: '90%' },
    { rank: 3, name: 'Tomato', score: '87%' },
  ],
  Madurai: [
    { rank: 1, name: 'Rice', score: '93%' },
    { rank: 2, name: 'Banana', score: '89%' },
    { rank: 3, name: 'Cotton', score: '85%' },
  ],
  Mayiladuthurai: [
    { rank: 1, name: 'Rice', score: '96%' },
    { rank: 2, name: 'Black Gram', score: '90%' },
    { rank: 3, name: 'Sugarcane', score: '85%' },
  ],
  Nagapattinam: [
    { rank: 1, name: 'Rice', score: '95%' },
    { rank: 2, name: 'Black Gram', score: '89%' },
    { rank: 3, name: 'Coconut', score: '84%' },
  ],
  Namakkal: [
    { rank: 1, name: 'Maize', score: '93%' },
    { rank: 2, name: 'Groundnut', score: '89%' },
    { rank: 3, name: 'Tapioca', score: '86%' },
  ],
  Nilgiris: [
    { rank: 1, name: 'Tea', score: '96%' },
    { rank: 2, name: 'Potato', score: '90%' },
    { rank: 3, name: 'Carrot', score: '87%' },
  ],
  Perambalur: [
    { rank: 1, name: 'Maize', score: '94%' },
    { rank: 2, name: 'Cotton', score: '90%' },
    { rank: 3, name: 'Onion', score: '86%' },
  ],
  Pudukkottai: [
    { rank: 1, name: 'Rice', score: '92%' },
    { rank: 2, name: 'Groundnut', score: '88%' },
    { rank: 3, name: 'Sugarcane', score: '84%' },
  ],
  Ramanathapuram: [
    { rank: 1, name: 'Chillies', score: '93%' },
    { rank: 2, name: 'Rice', score: '88%' },
    { rank: 3, name: 'Cotton', score: '85%' },
  ],
  Ranipet: [
    { rank: 1, name: 'Groundnut', score: '92%' },
    { rank: 2, name: 'Rice', score: '89%' },
    { rank: 3, name: 'Sugarcane', score: '85%' },
  ],
  Salem: [
    { rank: 1, name: 'Maize', score: '93%' },
    { rank: 2, name: 'Groundnut', score: '89%' },
    { rank: 3, name: 'Tapioca', score: '87%' },
  ],
  Sivaganga: [
    { rank: 1, name: 'Rice', score: '91%' },
    { rank: 2, name: 'Sugarcane', score: '88%' },
    { rank: 3, name: 'Groundnut', score: '84%' },
  ],
  Tenkasi: [
    { rank: 1, name: 'Rice', score: '93%' },
    { rank: 2, name: 'Banana', score: '90%' },
    { rank: 3, name: 'Coconut', score: '86%' },
  ],
  Thanjavur: [
    { rank: 1, name: 'Rice', score: '97%' },
    { rank: 2, name: 'Black Gram', score: '90%' },
    { rank: 3, name: 'Coconut', score: '86%' },
  ],
  Theni: [
    { rank: 1, name: 'Banana', score: '94%' },
    { rank: 2, name: 'Cotton', score: '89%' },
    { rank: 3, name: 'Grapes', score: '86%' },
  ],
  Thoothukudi: [
    { rank: 1, name: 'Cotton', score: '92%' },
    { rank: 2, name: 'Sorghum', score: '89%' },
    { rank: 3, name: 'Chillies', score: '86%' },
  ],
  Tiruchirappalli: [
    { rank: 1, name: 'Rice', score: '94%' },
    { rank: 2, name: 'Banana', score: '91%' },
    { rank: 3, name: 'Cotton', score: '85%' },
  ],
  Tirunelveli: [
    { rank: 1, name: 'Rice', score: '93%' },
    { rank: 2, name: 'Banana', score: '90%' },
    { rank: 3, name: 'Cotton', score: '85%' },
  ],
  Tirupathur: [
    { rank: 1, name: 'Coconut', score: '91%' },
    { rank: 2, name: 'Groundnut', score: '88%' },
    { rank: 3, name: 'Sugarcane', score: '85%' },
  ],
  Tiruppur: [
    { rank: 1, name: 'Cotton', score: '93%' },
    { rank: 2, name: 'Maize', score: '90%' },
    { rank: 3, name: 'Coconut', score: '87%' },
  ],
  Tiruvallur: [
    { rank: 1, name: 'Rice', score: '94%' },
    { rank: 2, name: 'Groundnut', score: '89%' },
    { rank: 3, name: 'Sugarcane', score: '85%' },
  ],
  Tiruvannamalai: [
    { rank: 1, name: 'Groundnut', score: '94%' },
    { rank: 2, name: 'Rice', score: '90%' },
    { rank: 3, name: 'Sugarcane', score: '87%' },
  ],
  Tiruvarur: [
    { rank: 1, name: 'Rice', score: '97%' },
    { rank: 2, name: 'Black Gram', score: '91%' },
    { rank: 3, name: 'Cotton', score: '84%' },
  ],
  Vellore: [
    { rank: 1, name: 'Groundnut', score: '92%' },
    { rank: 2, name: 'Coconut', score: '88%' },
    { rank: 3, name: 'Sugarcane', score: '85%' },
  ],
  Viluppuram: [
    { rank: 1, name: 'Sugarcane', score: '94%' },
    { rank: 2, name: 'Rice', score: '90%' },
    { rank: 3, name: 'Groundnut', score: '87%' },
  ],
  Virudhunagar: [
    { rank: 1, name: 'Cotton', score: '93%' },
    { rank: 2, name: 'Maize', score: '89%' },
    { rank: 3, name: 'Chillies', score: '86%' },
  ],
}

export function getTopCropsForDistrict(district) {
  return DISTRICT_TOP_CROPS[district] || DISTRICT_TOP_CROPS.Erode
}

const CROP_RISK_ADVISORY = {
  Rice: {
    en: {
      title: 'Disease Risk Alert',
      detail: 'Higher chance of Brown Spot in rice',
    },
    ta: {
      title: 'நோய் அபாய எச்சரிக்கை',
      detail: 'நெல் பயிரில் பழுப்பு புள்ளி நோய் வாய்ப்பு அதிகம்',
    },
    navTarget: 'disease',
  },
  Turmeric: {
    en: {
      title: 'Disease Risk Alert',
      detail: 'Watch for Leaf Blotch in turmeric',
    },
    ta: {
      title: 'நோய் அபாய எச்சரிக்கை',
      detail: 'மஞ்சளில் இலைப்புள்ளி நோய் அறிகுறியை கவனிக்கவும்',
    },
    navTarget: 'disease',
  },
  Coconut: {
    en: {
      title: 'Pest Risk Alert',
      detail: 'Monitor coconut palms for Rugose Whitefly',
    },
    ta: {
      title: 'பூச்சி அபாய எச்சரிக்கை',
      detail: 'தென்னையில் சுருள் வெள்ளை ஈ தாக்குதலைக் கவனிக்கவும்',
    },
    navTarget: 'pest',
  },
  Maize: {
    en: {
      title: 'Pest Risk Alert',
      detail: 'Check maize whorls for Fall Armyworm',
    },
    ta: {
      title: 'பூச்சி அபாய எச்சரிக்கை',
      detail: 'மக்காச்சோளத்தில் படைப்புழு தாக்குதலைக் கவனிக்கவும்',
    },
    navTarget: 'pest',
  },
  Cotton: {
    en: {
      title: 'Pest Risk Alert',
      detail: 'Scout cotton leaves for Silverleaf Whitefly',
    },
    ta: {
      title: 'பூச்சி அபாய எச்சரிக்கை',
      detail: 'பருத்தி இலைகளில் வெள்ளை ஈ தாக்குதலைச் சோதிக்கவும்',
    },
    navTarget: 'pest',
  },
  Sugarcane: {
    en: {
      title: 'Disease Risk Alert',
      detail: 'Inspect sugarcane for Red Rot symptoms',
    },
    ta: {
      title: 'நோய் அபாய எச்சரிக்கை',
      detail: 'கரும்பில் செவ்வழுகல் நோய் அறிகுறியைச் சோதிக்கவும்',
    },
    navTarget: 'disease',
  },
  Groundnut: {
    en: {
      title: 'Disease Risk Alert',
      detail: 'Higher risk of Tikka Leaf Spot in groundnut',
    },
    ta: {
      title: 'நோய் அபாய எச்சரிக்கை',
      detail: 'நிலக்கடலையில் டிக்கா இலைப்புள்ளி நோய் வாய்ப்பு அதிகம்',
    },
    navTarget: 'disease',
  },
  Mango: {
    en: {
      title: 'Pest Risk Alert',
      detail: 'Monitor mango panicles for Hopper activity',
    },
    ta: {
      title: 'பூச்சி அபாய எச்சரிக்கை',
      detail: 'மாம்பூக்களில் தத்துப்பூச்சி தாக்குதலைக் கண்காணிக்கவும்',
    },
    navTarget: 'pest',
  },
  Banana: {
    en: {
      title: 'Disease Risk Alert',
      detail: 'Watch banana leaves for Sigatoka Leaf Spot',
    },
    ta: {
      title: 'நோய் அபாய எச்சரிக்கை',
      detail: 'வாழை இலைகளில் சிகடோகா இலைப்புள்ளி நோயைக் கவனிக்கவும்',
    },
    navTarget: 'disease',
  },
  Chillies: {
    en: {
      title: 'Pest Risk Alert',
      detail: 'Check chilli shoots for Thrips and Mites',
    },
    ta: {
      title: 'பூச்சி அபாய எச்சரிக்கை',
      detail: 'மிளகாய் துளிர்களில் இலைப்பேன் & சிலந்தியைக் கவனிக்கவும்',
    },
    navTarget: 'pest',
  },
  Tea: {
    en: {
      title: 'Disease Risk Alert',
      detail: 'Monitor tea bushes for Blister Blight',
    },
    ta: {
      title: 'நோய் அபாய எச்சரிக்கை',
      detail: 'தேயிலையில் கொப்புள நோய் அறிகுறியைக் கவனிக்கவும்',
    },
    navTarget: 'disease',
  },
  Ragi: {
    en: {
      title: 'Disease Risk Alert',
      detail: 'Watch ragi plots for Neck Blast',
    },
    ta: {
      title: 'நோய் அபாய எச்சரிக்கை',
      detail: 'கேழ்வரகில் கழுத்து குலைநோய் தாக்குதலைக் கவனிக்கவும்',
    },
    navTarget: 'disease',
  },
}

export function getDistrictAlerts(district = 'Erode', weather = null, lang = 'en') {
  const topCrops = getTopCropsForDistrict(district)
  const primaryCrop = topCrops[0]?.name || 'Rice'
  const advisory = CROP_RISK_ADVISORY[primaryCrop] || CROP_RISK_ADVISORY.Rice
  const localizedAdvisory = advisory[lang] || advisory.en
  const districtName = trDistrict(district, lang)
  const cropName = trCrop(primaryCrop, lang)

  let weatherTitle =
    lang === 'ta' ? 'மழை & வானிலை தகவல்' : 'Rainfall & Weather Update'
  let weatherMessage =
    lang === 'ta'
      ? `${districtName} பகுதியில் வறண்ட வானிலை எதிர்பார்ப்பு. காலை நீர்ப்பாசனம் திட்டமிடுங்கள்.`
      : `Dry spell expected in ${districtName}. Plan light morning irrigation.`

  if (weather) {
    const rain = Number(weather.rainfall_mm || 0)
    const humidity = Number(weather.humidity_pct || 0)
    const temp = Number(weather.temp_c || 0)
    const cond = trWeatherCond(weather.condition, lang)

    if (rain > 0) {
      weatherTitle = lang === 'ta' ? 'மழை எச்சரிக்கை' : 'Rainfall Alert'
      weatherMessage =
        lang === 'ta'
          ? `${districtName} பகுதியில் மழை (${weather.rainfall_display}). மருந்து தெளிப்பை ஒத்திவைக்கவும்.`
          : `Rain (${weather.rainfall_display}) in ${districtName}. Hold spraying and check drainage.`
    } else if (humidity >= 78) {
      weatherTitle = lang === 'ta' ? 'ஈரப்பத எச்சரிக்கை' : 'Humidity Advisory'
      weatherMessage =
        lang === 'ta'
          ? `${districtName} பகுதியில் அதிக ஈரப்பதம் (${weather.humidity_display}). பூஞ்சை நோய்களைக் கவனிக்கவும்.`
          : `High humidity (${weather.humidity_display}) in ${districtName}. Watch for fungal spots.`
    } else if (temp >= 33) {
      weatherTitle =
        lang === 'ta' ? 'வெப்பம் & பாசன தகவல்' : 'Heat & Irrigation Update'
      weatherMessage =
        lang === 'ta'
          ? `${districtName} பகுதியில் ${weather.temp_display} வெப்பம். அதிகாலையில் நீர் பாய்ச்சவும்.`
          : `Warm ${weather.temp_display} in ${districtName}. Irrigate early morning to reduce stress.`
    } else {
      weatherTitle = lang === 'ta' ? 'வானிலை தகவல்' : 'Weather Update'
      weatherMessage =
        lang === 'ta'
          ? `${districtName}: ${cond} (${weather.temp_display}, ஈரப்பதம் ${weather.humidity_display}).`
          : `${cond} (${weather.temp_display}, ${weather.humidity_display} RH) in ${districtName}.`
    }
  }

  return [
    {
      id: 'district-risk',
      title: localizedAdvisory.title,
      message:
        lang === 'ta'
          ? `${districtName} வயல்களில் ${localizedAdvisory.detail}.`
          : `${localizedAdvisory.detail} across ${districtName} fields.`,
      tone: 'red',
      kind: 'warning',
      navTarget: advisory.navTarget,
    },
    {
      id: 'district-weather',
      title: weatherTitle,
      message: weatherMessage,
      tone: 'amber',
      kind: 'warning',
      navTarget: 'crop',
    },
    {
      id: 'district-fertilizer',
      title: lang === 'ta' ? 'உர நினைவூட்டல்' : 'Fertilizer Reminder',
      message:
        lang === 'ta'
          ? `${districtName} பகுதியில் ${cropName} பயிருக்கு சமச்சீர் NPK உரம் இடவும்.`
          : `Schedule balanced NPK for ${cropName.toLowerCase()} in ${districtName}.`,
      tone: 'green',
      kind: 'info',
      navTarget: 'yield',
    },
  ]
}
