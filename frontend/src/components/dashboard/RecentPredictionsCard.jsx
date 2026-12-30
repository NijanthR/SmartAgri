import { ArrowRightIcon, ClockIcon } from '../Icons'
import { backgroundImages } from '../../config/backgrounds'
import diseaseIcon from '../../assets/model-disease-icon.png'
import pestIcon from '../../assets/model-pest-icon.png'
import yieldIcon from '../../assets/model-yield-icon.png'
import cropIcon from '../../assets/model-crop-icon.png'
import { trCrop, trDateText, trResultText } from '../../config/tamilData'
import { useLanguage } from '../../config/useLanguage'

const TASK_KEYS = {
  Disease: 'filterDisease',
  Pest: 'filterPest',
  Yield: 'filterYield',
  Recommend: 'filterRecommend',
}

const PREDICTIONS = [
  {
    id: 1,
    crop: 'Rice',
    cropKey: 'rice',
    fallbackColor: '#7cb342',
    task: 'Disease',
    taskTone: 'green',
    taskIconSrc: diseaseIcon,
    result: 'Brown Spot',
    confidence: '93.7%',
    date: 'Dec 26, 2026',
  },
  {
    id: 2,
    crop: 'Groundnut',
    cropKey: 'groundnut',
    fallbackColor: '#c68b59',
    task: 'Pest',
    taskTone: 'red',
    taskIconSrc: pestIcon,
    result: 'Leaf Miner',
    confidence: '95.1%',
    date: 'Dec 25, 2026',
  },
  {
    id: 3,
    crop: 'Maize',
    cropKey: 'maize',
    fallbackColor: '#e0a82e',
    task: 'Yield',
    taskTone: 'green',
    taskIconSrc: yieldIcon,
    result: '4,280 kg/ha',
    boldResult: true,
    confidence: '92.8%',
    date: 'Dec 24, 2026',
  },
  {
    id: 4,
    crop: 'Cotton',
    cropKey: 'cotton',
    fallbackColor: '#94a3b8',
    task: 'Recommend',
    taskTone: 'green',
    taskIconSrc: cropIcon,
    result: 'Suitable',
    confidence: '89.4%',
    date: 'Dec 23, 2026',
  },
]

export default function RecentPredictionsCard({ onViewAll }) {
  const { lang, t } = useLanguage()

  return (
    <article className="dash-card">
      <div className="dash-card__header dash-card__header--between">
        <div className="dash-card__header-group">
          <span className="dash-card__header-icon dash-card__header-icon--green">
            <ClockIcon size={20} />
          </span>
          <h3 className="dash-card__title">{t('recentPredTitle')}</h3>
        </div>
        <button type="button" className="text-link-btn" onClick={onViewAll}>
          <span>{t('viewAll')}</span>
          <ArrowRightIcon size={14} />
        </button>
      </div>

      <div className="table-wrap">
        <table className="predictions-table">
          <thead>
            <tr>
              <th>{t('colCrop')}</th>
              <th>{t('colTask')}</th>
              <th>{t('colResult')}</th>
              <th>{t('colConfidence')}</th>
              <th>{t('colDate')}</th>
            </tr>
          </thead>
          <tbody>
            {PREDICTIONS.map((row) => {
              const cropImg = backgroundImages.crops[row.cropKey]
              return (
                <tr key={row.id}>
                  <td>
                    <div className="crop-cell">
                      <span
                        className="crop-thumb"
                        style={
                          cropImg
                            ? { backgroundImage: `url(${cropImg})` }
                            : { backgroundColor: row.fallbackColor }
                        }
                        aria-hidden="true"
                      />
                      <span>{trCrop(row.crop, lang)}</span>
                    </div>
                  </td>
                  <td>
                    <span className={`task-pill task-pill--${row.taskTone}`}>
                      <img
                        src={row.taskIconSrc}
                        alt=""
                        className="task-pill__icon-img"
                      />
                      <span>{t(TASK_KEYS[row.task] || row.task)}</span>
                    </span>
                  </td>
                  <td className={row.boldResult ? 'cell-bold' : undefined}>
                    {trResultText(row.result, lang)}
                  </td>
                  <td>
                    <span className="confidence-pill">{row.confidence}</span>
                  </td>
                  <td className="cell-muted">{trDateText(row.date, lang)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </article>
  )
}
