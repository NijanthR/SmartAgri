import { ExternalLinkIcon, LayersIcon } from '../Icons'
import diseaseIcon from '../../assets/model-disease-icon.png'
import pestIcon from '../../assets/model-pest-icon.png'
import yieldIcon from '../../assets/model-yield-icon.png'
import cropIcon from '../../assets/model-crop-icon.png'
import { useLanguage } from '../../config/useLanguage'

const MODELS = [
  { id: 'disease', nameKey: 'modelDisease', iconSrc: diseaseIcon },
  { id: 'pest', nameKey: 'modelPest', iconSrc: pestIcon },
  { id: 'yield', nameKey: 'modelYield', iconSrc: yieldIcon },
  { id: 'crop', nameKey: 'modelCrop', iconSrc: cropIcon },
]

export default function ModelStatusCard({ onOpenModel }) {
  const { t } = useLanguage()

  return (
    <article className="dash-card">
      <div className="dash-card__header">
        <span className="dash-card__header-icon dash-card__header-icon--green">
          <LayersIcon size={20} />
        </span>
        <div>
          <h3 className="dash-card__title">{t('modelStatusTitle')}</h3>
          <p className="dash-card__subtitle">{t('modelStatusSub')}</p>
        </div>
      </div>

      <ul className="model-list">
        {MODELS.map((model) => (
          <li key={model.id} className="model-list__item">
            <div className="model-list__left">
              <span className="model-list__icon">
                <img
                  src={model.iconSrc}
                  alt=""
                  className="model-list__icon-img"
                />
              </span>
              <span className="model-list__name">{t(model.nameKey)}</span>
            </div>

            <div className="model-list__right">
              <span className="status-pill status-pill--online">{t('online')}</span>
              <button
                type="button"
                className="row-action-btn"
                aria-label={`Open ${t(model.nameKey)}`}
                onClick={() => onOpenModel?.(model.id)}
              >
                <ExternalLinkIcon size={14} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </article>
  )
}
