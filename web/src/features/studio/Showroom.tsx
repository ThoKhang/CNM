import { useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { ArrowUpRight, Orbit } from 'lucide-react'
import { featuredBikes as models, previewBike, type Bike } from '../catalog/sample'
import { Viewer } from './Viewer'
import './studio.css'

export function Showroom() {
  const { slug } = useParams()
  const selected = slug ? previewBike(slug) : models[0]
  if (!selected?.wheel) return <Navigate replace to="/xe-3d" />
  return (
    <main className="showroom">
      <Studio selected={selected} />
    </main>
  )
}

export function Studio({ selected, children }: { selected?: Bike; children?: ReactNode }) {
  const [local, choose] = useState(models[0])
  const current = selected || local
  const navigate = useNavigate()
  const Heading = selected ? 'h1' : 'h2'
  return (
    <section className="studio">
      <div className="container">
        <div className="studio-caption" data-reveal>
          <div className="kicker">
            Trải nghiệm 3D <span>/</span> {current.category.name}
          </div>
          <Heading key={current.id} aria-live="polite">
            {current.name}
          </Heading>
          <p className="studio-description">{current.description}</p>
          <dl>
            <div>
              <dt>Khung</dt>
              <dd>{current.material}</dd>
            </div>
            <div>
              <dt>Bánh xe</dt>
              <dd>{current.wheel}</dd>
            </div>
            <div>
              <dt>Màu sắc</dt>
              <dd>
                <i className="color-dot" style={{ background: current.swatch }} />
                {current.color}
              </dd>
            </div>
          </dl>
          <Link className="primary" to={'/san-pham/' + current.id}>
            Chi tiết xe <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="studio-model" data-reveal={selected ? true : undefined}>
          <Viewer bike={current} presets scrollMotion={!selected} />
          <p>
            <Orbit size={17} /> Kéo để xoay 360°
            <span className="mouse-guide">
              · {selected ? 'Lăn chuột' : 'Nhấn + / −'} để thu phóng · Kéo chuột phải để di chuyển
            </span>
            <span className="touch-guide">· Chụm hai ngón để thu phóng</span>
          </p>
        </div>
        <div className="model-switcher" data-reveal aria-label="Chọn mẫu xe">
          {models.map((bike) => (
            <button
              key={bike.id}
              aria-pressed={current === bike}
              onClick={() => (selected ? navigate('/xe-3d/' + bike.id, { replace: true }) : choose(bike))}
            >
              <img src={'/images/' + bike.image + '.jpg'} alt="" />
              {bike.name}
            </button>
          ))}
        </div>
        <small className="model-note">
          Mô hình minh họa theo ảnh sản phẩm. Xem kích thước và cấu hình tại trang chi tiết xe.
        </small>
        {children}
      </div>
    </section>
  )
}
