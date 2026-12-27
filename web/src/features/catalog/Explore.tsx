import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'

export function Explore() {
  return (
    <nav className="explore-links" aria-label="Khám phá cửa hàng" data-reveal>
      <Link to="/xe-dap">
        <img src="/images/trail.jpg" loading="lazy" alt="" />
        <span>Khám phá xe đạp</span>
        <ArrowUpRight />
      </Link>
      <Link to="/phu-kien">
        <img src="/images/race.jpg" loading="lazy" alt="" />
        <span>Phụ kiện đạp xe</span>
        <ArrowUpRight />
      </Link>
    </nav>
  )
}
