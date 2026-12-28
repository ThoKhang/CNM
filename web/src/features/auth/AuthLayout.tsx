import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Logo } from '../../components/UI'
import { ThemeToggle } from '../../components/Theme'
import '../account/account.css'

export function AuthLayout({ children, admin = false, signup = false }: {
  children: ReactNode
  admin?: boolean
  signup?: boolean
}) {
  return (
    <main className={'auth' + (!admin && !signup ? ' auth-road' : '')}>
      <section
        style={{
          backgroundImage:
            'linear-gradient(180deg,#03102077,transparent 40%,#031020d9),url(/images/' +
            (admin ? 'race.jpg' : signup ? 'urban.jpg' : 'summit.webp') + ')',
        }}
      >
        <Logo />
        <div>
          <h4>VELO7　/　{admin ? 'Quản trị' : 'Thành viên'}</h4>
          <h2 className="display">
            {admin ? 'Vận hành' : 'Chinh phục'}
            <br />
            <em>{admin ? 'cửa hàng' : 'cung đường'}</em>
          </h2>
        </div>
      </section>
      <div>
        <div className="auth-nav">
          <Link className="muted" to="/">
            <ArrowLeft size={17} /> Về cửa hàng
          </Link>
          {!admin && <ThemeToggle />}
        </div>
        {children}
      </div>
    </main>
  )
}
