import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight, Plus } from 'lucide-react'
import { Explore } from './Explore'
import alpine from '../../assets/alpine.webp'

const questions = [
  {
    title: 'Nên chọn dòng xe nào?',
    text: 'Chọn xe đường trường nếu bạn thích tốc độ trên đường nhựa, xe địa hình cho đường mòn nhiều đá hoặc Gravel nếu thường đi cả đường nhựa lẫn đường sỏi. Đi làm hằng ngày? Hãy thử xe đường phố.',
    image: '/images/urban.jpg',
    alt: 'Đạp xe qua một con phố trong nắng sớm',
    to: '/xe-dap',
    link: 'Xem các dòng xe',
  },
  {
    title: 'Cỡ khung nào vừa với tôi?',
    text: 'Đo chiều cao và chiều dài từ đũng quần đến sàn rồi đối chiếu với bảng cỡ của từng hãng. Nếu phân vân giữa hai cỡ khung, hãy cho trợ lý biết số đo và tư thế đạp bạn thích.',
    image: '/images/race.jpg',
    alt: 'Tư thế đạp xe đường trường',
    to: '/tu-van?phien=moi',
    link: 'Tư vấn cỡ khung',
  },
  {
    title: 'Có thể xem xe từ mọi góc không?',
    text: 'Trong phòng xe 3D, kéo để xoay và phóng to để xem dáng khung, bộ truyền động hay tay lái. Mô hình giúp bạn hình dung kiểu dáng. Hãy xem thông số ở trang sản phẩm để chọn kích thước.',
    image: alpine,
    alt: 'Xe đạp khung carbon bên sườn núi',
    to: '/xe-3d',
    link: 'Xem xe 3D',
  },
]

export function Guide() {
  const [active, select] = useState(0)
  const [photo, setPhoto] = useState(0)
  return (
    <section className="guide container" aria-label="Hướng dẫn chọn xe">
      <div className="guide-art" data-reveal>
        {questions.map(({ image, alt }, i) => (
          <img
            src={image}
            alt={alt}
            key={image}
            loading="lazy"
            className={photo === i ? 'is-current' : ''}
            aria-hidden={photo !== i}
          />
        ))}
      </div>
      <div className="guide-content" data-reveal>
        <h2>
          Chọn xe cùng
          <br />
          VELO7.
        </h2>
        <div className="guide-list">
          {questions.map(({ title, text, to, link }, i) => (
            <div className="guide-item" key={title}>
              <h3>
                <button
                  aria-controls={'guide-' + i}
                  aria-expanded={active === i}
                  onClick={() => {
                    select(active === i ? -1 : i)
                    setPhoto(i)
                  }}
                >
                  {title}
                  <Plus size={22} />
                </button>
              </h3>
              <div className="guide-answer" id={'guide-' + i} inert={active !== i}>
                <div>
                  <p>{text}</p>
                  <Link to={to} className="text-link">
                    {link}
                    <ArrowUpRight size={16} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Story({ full = false }: { full?: boolean }) {
  const Heading = full ? 'h1' : 'h2'
  return (
    <section className="story">
      <img
        src={full ? '/images/expedition.webp' : '/images/summit.webp'}
        alt={full ? 'Đạp xe trên đường sỏi lúc hoàng hôn' : 'Tay đua trên cung đường qua núi'}
        loading={full ? 'eager' : 'lazy'}
      />
      <div className="container">
        <div data-reveal>
          <p className="kicker">Về VELO7</p>
          <Heading>
            {full ? 'Từ phố nhỏ' : 'Mỗi người một'}
            <br />
            {full ? 'đến đèo cao.' : 'cung đường.'}
          </Heading>
          <p>
            {full
              ? 'Ở VELO7, bạn có thể chọn xe theo địa hình, xem từng góc khung xe trong phòng 3D và hỏi về cỡ xe trước khi quyết định.'
              : 'Từ chuyến đi làm mỗi sáng đến những con đèo cuối tuần, VELO7 giúp bạn tìm chiếc xe vừa với vóc dáng, ngân sách và cách bạn đạp.'}
          </p>
          <Link className="cta" to={full ? '/tu-van?phien=moi' : '/gioi-thieu'}>
            {full ? 'Tư vấn chọn xe' : 'Tìm hiểu VELO7'}
            <ArrowUpRight size={19} />
          </Link>
        </div>
      </div>
    </section>
  )
}
export function About() {
  return (
    <main className="about">
      <Story full />
      <Guide />
      <Explore />
    </main>
  )
}
