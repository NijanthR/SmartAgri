import {
  ArrowRightIcon,
  BarChartIcon,
  BoltIcon,
  BugIcon,
  LeafIcon,
  SproutIcon,
} from '../Icons'
import { backgroundImages } from '../../config/backgrounds'

const TOOLS = [
  {
    id: 'disease',
    title: 'Disease\nPrediction',
    icon: LeafIcon,
    tone: 'green',
  },
  {
    id: 'pest',
    title: 'Pest\nDetection',
    icon: BugIcon,
    tone: 'red',
  },
  {
    id: 'yield',
    title: 'Yield\nPrediction',
    icon: BarChartIcon,
    tone: 'blue',
  },
  {
    id: 'crop',
    title: 'Crop\nRecommendation',
    icon: SproutIcon,
    tone: 'amber',
  },
]

export default function QuickAiTools({ onSelectTool }) {
  // Ignore the click that ends a text selection so users can select card text.
  const handleActivate = (toolId) => {
    const selection = window.getSelection?.()
    if (selection && selection.toString().length > 0) return
    onSelectTool?.(toolId)
  }

  return (
    <section className="quick-tools" aria-label="Quick AI Tools">
      <div className="section-heading">
        <span className="section-heading__icon">
          <BoltIcon size={24} />
        </span>
        <h3>Quick AI Tools</h3>
        <span className="section-heading__divider" aria-hidden="true" />
        <p className="section-heading__sub">
          Access key AI features for crop health, pest control, yield estimation, and
          crop planning.
        </p>
      </div>

      <div className="quick-tools__grid">
        {TOOLS.map((tool) => {
          const Icon = tool.icon
          const fullBg = backgroundImages.quickToolsFullBg?.[tool.id]
          const rightImg = backgroundImages.quickTools?.[tool.id]
          const cardStyle = fullBg
            ? { backgroundImage: `url(${fullBg})` }
            : rightImg
              ? { '--tool-img': `url(${rightImg})` }
              : undefined

          return (
            <div
              key={tool.id}
              role="button"
              tabIndex={0}
              className={`tool-card tool-card--${tool.tone} ${fullBg ? 'tool-card--full-bg' : ''}`}
              style={cardStyle}
              onClick={() => handleActivate(tool.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelectTool?.(tool.id)
                }
              }}
            >
              {!fullBg && (
                <>
                  <span className="tool-card__icon" aria-hidden="true">
                    <Icon size={26} />
                  </span>
                  <span className="tool-card__divider" aria-hidden="true" />
                </>
              )}
              <span className="tool-card__title">{tool.title}</span>
              <span className="tool-card__arrow" aria-hidden="true">
                <ArrowRightIcon size={15} />
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
