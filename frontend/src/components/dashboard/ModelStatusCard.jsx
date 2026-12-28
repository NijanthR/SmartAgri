import { ExternalLinkIcon, LayersIcon } from '../Icons'
import diseaseIcon from '../../assets/model-disease-icon.png'
import pestIcon from '../../assets/model-pest-icon.png'
import yieldIcon from '../../assets/model-yield-icon.png'
import cropIcon from '../../assets/model-crop-icon.png'

const MODELS = [
  { id: 'disease', name: 'Disease Detection Model', status: 'Online', iconSrc: diseaseIcon },
  { id: 'pest', name: 'Pest Detection Model', status: 'Online', iconSrc: pestIcon },
  { id: 'yield', name: 'Yield Prediction Model', status: 'Online', iconSrc: yieldIcon },
  { id: 'crop', name: 'Crop Recommendation Model', status: 'Online', iconSrc: cropIcon },
]

export default function ModelStatusCard({ onOpenModel }) {
  return (
    <article className="dash-card">
      <div className="dash-card__header">
        <span className="dash-card__header-icon dash-card__header-icon--green">
          <LayersIcon size={20} />
        </span>
        <div>
          <h3 className="dash-card__title">AI Model Status</h3>
          <p className="dash-card__subtitle">Your trained models and agents</p>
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
              <span className="model-list__name">{model.name}</span>
            </div>

            <div className="model-list__right">
              <span className="status-pill status-pill--online">{model.status}</span>
              <button
                type="button"
                className="row-action-btn"
                aria-label={`Open ${model.name}`}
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
