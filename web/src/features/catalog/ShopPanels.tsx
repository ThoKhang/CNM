          ) : (
            <Link {...shopLoginLink(location)}>Đăng nhập</Link>
          )}
          <Link to="/don-hang">Đơn hàng</Link>
          <Link to="/tai-khoan/yeu-thich">Xe yêu thích</Link>
        </div>
        <div>
          <h4>Hỗ trợ</h4>
          <Link to="/tu-van">Hỏi trợ lý VELO7</Link>
          <Link to="/tai-khoan/tu-van">Lịch sử tư vấn</Link>
        </div>
      </div>
      <div className="container footer-last row">
        <small>© 2026 VELO7</small>
        <button
          className="back-top"
          onClick={() => window.scrollTo({ top: 0, behavior: scrollBehavior() })}
        >
          Lên đầu trang <ArrowUp size={17} />
        </button>
        <Link to="/gioi-thieu">
          Về VELO7 <ArrowUpRight size={17} />
        </Link>
      </div>
    </footer>
  )
}
export function ShopLayout() {
  const { pathname } = useLocation()
  return (
    <>
      <Header key={pathname} />
      <Outlet />
      {['/', '/xe-dap', '/phu-kien', '/gioi-thieu', '/xe-3d'].includes(pathname) ||
      pathname.startsWith('/san-pham/') ||
      pathname.startsWith('/xe-3d/') ? (
        <Footer />
      ) : null}
    </>
  )
}