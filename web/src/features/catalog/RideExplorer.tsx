import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Arrows, twoDigits, useSlideSwipe } from './HomeCover'
import './ride-explorer.css'

type Collection = {
  slug: string
  name: string
  cover: string
  bike: string
  label: string
  caption: string
}

export const collectionDetails: Record<string, Omit<Collection, 'slug' | 'name'>> = {
  'duong-truong': {
    cover: 'race.jpg', bike: 'xe0.jpg', label: 'Road',
    caption: 'Lướt nhanh trên đường nhựa, từ những buổi tập sáng sớm đến chuyến đạp dài cùng bạn bè.',
  },
  'dia-hinh': {
    cover: 'trail.jpg', bike: 'xe1.jpg', label: 'MTB',
    caption: 'Băng qua đường đất, vượt rễ cây và làm chủ những khúc cua gồ ghề trên lối mòn.',
  },
  'do-thi': {
    cover: 'urban.jpg', bike: 'xe2.jpg', label: 'City',
    caption: 'Ngồi thẳng lưng, thong thả qua từng con phố trên đường đi học, đi làm hay ghé quán quen.',
  },
  gravel: {
    cover: 'expedition.webp', bike: 'terra.jpg', label: 'Gravel',
    caption: 'Rẽ khỏi đường nhựa, theo lối sỏi ven sông và khám phá những cung đường mới cuối tuần.',
  },
}

const shortcuts = [
  {
    label: 'Khám phá xe', compact: 'Xe đạp', url: '/xe-dap',
    icon: <>
      <g className="shortcut-detail">
        <circle cx="20" cy="42" r="14" />
        <circle cx="64" cy="42" r="14" />
        <path d="M7 22h11M14 15h9" />
      </g>
      <path d="M20 42 35 21l21-2-14 23H20Zm22 0L32 13m-6 0h14m24 29L54 11h9a5 5 0 1 1 0 10h-1" />
      <circle cx="42" cy="42" r="3" />
    </>,
  },
  {
    label: 'Phụ kiện', url: '/phu-kien',
    icon: <>
      <path className="shortcut-detail" d="m27 39 10 14h6l11-18M40 53v5M8 23h8M4 30h7" />
      <path d="M15 34C16 18 29 8 46 8c15 0 24 10 26 24l-20 3c-7 1-11 5-15 9l-17-5-5-5ZM23 28l12-2c7-1 10-5 13-10M47 27l17-3" />
    </>,
  },
  {
    label: 'Trải nghiệm 3D', compact: 'Xem 3D', url: '/xe-3d',
    icon: <>
      <path d="M42 5 60 15v21L42 46 24 36V15L42 5Zm0 41V25l18-10M42 25 24 15" />
      <path className="shortcut-detail" d="M16 30C-8 47 35 57 62 46c13-5 15-12 5-16M25 44l7 7-9 6" />
    </>,
  },
  {
    label: 'Tư vấn AI', url: '/tu-van',
    icon: <>
      <path d="M49 10H31a18 18 0 0 0-13 31v14l14-9h11a18 18 0 0 0 18-15M26 25h13m-13 8h8" />
      <path className="shortcut-detail" d="M62 4c2 10 4 12 14 14-10 2-12 4-14 14-2-10-4-12-14-14C58 16 60 14 62 4ZM67 42v12m-6-6h12" />
    </>,
  },
]

function RideShortcuts() {
  return (
    <nav className="ride-shortcuts" aria-label="Khám phá VELO7">
      {shortcuts.map(({ icon, label, compact, url }) => (
        <Link to={url} key={url}>
          <svg className="shortcut-illustration" viewBox="0 0 84 64" fill="none" stroke="currentColor"
            strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {icon}
          </svg>
          {compact ? <><span className="wide-label">{label}</span><span className="compact-label">{compact}</span></> : label}
          <ArrowUpRight aria-hidden="true" size={16} />
        </Link>
      ))}
    </nav>
  )
}

function RideExplorer({ collections }: { collections: Collection[] }) {
  const [choice, setChoice] = useState('')
  const index = Math.max(0, collections.findIndex(item => item.slug === choice))
  const selected = collections[index]
  const many = collections.length > 1
  const move = (step: number) => setChoice(collections[(index + step + collections.length) % collections.length].slug)
  const swipe = useSlideSwipe(move)

  return (
    <div id="dong-xe" className="ride-collections" data-ride={selected.slug}>
      <div className="container">
        <RideShortcuts />
        <div className="section-top" data-reveal>
          <h2>Khám phá dòng xe</h2>
          <Link className="text-link" to="/xe-dap">Tất cả xe <ArrowUpRight size={18} /></Link>
        </div>
        <div className="ride-explorer" data-reveal>
          <div className="ride-scene" {...(many && swipe)}>
            <div className="ride-art" aria-hidden="true">
              <span key={selected.slug}>{selected.label}</span>
              {collections.map(({ slug, bike }) => (
                <img key={slug} data-bike={slug} className={slug === selected.slug ? 'is-current' : undefined}
                  src={'/images/' + bike} alt="" loading="lazy" draggable={false} />
              ))}
            </div>
            <div className="ride-info">
              {many && <div className="ride-navigation">
                <Arrows label="Dòng xe" move={move} />
                <span aria-hidden="true">{twoDigits(index + 1)} <i /> {twoDigits(collections.length)}</span>
              </div>}
              <div className="ride-caption" aria-live="polite" aria-atomic="true">
                <div className="ride-copy">
                  {collections.map(({ slug, name, caption }) => (
                    <div key={slug} aria-hidden={selected.slug !== slug}>
                      <h3>{name}</h3>
                      <p>{caption}</p>
                    </div>
                  ))}
                </div>
                <Link className="ride-link" to={'/xe-dap?danh_muc=' + selected.slug}>
                  Xem xe {selected.name.toLocaleLowerCase('vi')} <ArrowUpRight size={18} />
                </Link>
              </div>
            </div>
          </div>
          {many && <div className="ride-picker" role="group" aria-label="Chọn dòng xe">
            {collections.map(({ slug, name, cover }) => (
              <button key={slug} aria-pressed={slug === selected.slug} onClick={() => setChoice(slug)}>
                <img src={'/images/' + cover} alt="" loading="lazy" />
                {name}
              </button>
            ))}
          </div>}
        </div>
      </div>
    </div>
  )
}

export function Collections({ collections }: { collections: Collection[] }) {
  return (
    <section className="disciplines" aria-label="Dòng xe">
      {collections.length > 0 ? <RideExplorer collections={collections} /> : (
        <div className="ride-collections" id="dong-xe">
          <div className="container"><RideShortcuts /></div>
        </div>
      )}
    </section>
  )
}
