import React, { useState } from 'react'
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom'
import { Layout, Menu, message } from 'antd'
import {
  DashboardOutlined,
  TeamOutlined,
  UserOutlined,
  FileTextOutlined,
  CalendarOutlined,
  ShoppingCartOutlined,
  ToolOutlined,
  LogoutOutlined,
  LoginOutlined,
} from '@ant-design/icons'
import Horses from './pages/Horses.jsx'
import HorseDetail from './pages/HorseDetail.jsx'
import Health from './pages/Health.jsx'
import Schedules from './pages/Schedules.jsx'
import Bookings from './pages/Bookings.jsx'
import Maintenance from './pages/Maintenance.jsx'
import Users from './pages/Users.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'

const { Header, Sider, Content } = Layout

const menuItems = [
  { key: '/dashboard', icon: <DashboardOutlined />, label: '系统概览' },
  { key: '/horses', icon: <UserOutlined />, label: '马匹档案' },
  { key: '/health', icon: <FileTextOutlined />, label: '健康记录' },
  { key: '/schedules', icon: <CalendarOutlined />, label: '课程排班' },
  { key: '/bookings', icon: <ShoppingCartOutlined />, label: '预约管理' },
  { key: '/maintenance', icon: <ToolOutlined />, label: '维护提醒' },
  { key: '/users', icon: <TeamOutlined />, label: '用户管理' },
]

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('currentUser')
    return saved ? JSON.parse(saved) : null
  })

  const handleLogin = (user) => {
    setCurrentUser(user)
    localStorage.setItem('currentUser', JSON.stringify(user))
    message.success(`欢迎回来，${user.name}`)
    navigate('/dashboard')
  }

  const handleLogout = () => {
    setCurrentUser(null)
    localStorage.removeItem('currentUser')
    message.success('已退出登录')
    navigate('/login')
  }

  if (!currentUser && location.pathname !== '/login') {
    return <Login onLogin={handleLogin} />
  }

  if (location.pathname === '/login') {
    return <Login onLogin={handleLogin} />
  }

  const roleMap = {
    admin: '管理员',
    instructor: '教练',
    groom: '马夫',
    member: '会员',
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider theme="dark" width={220}>
        <div style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: 18,
          fontWeight: 600,
          borderBottom: '1px solid #1f1f1f',
        }}>
          🐴 马术俱乐部
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems.map(item => ({
            ...item,
            label: <Link to={item.key}>{item.label}</Link>,
          }))}
          style={{ borderRight: 0, marginTop: 8 }}
        />
      </Sider>
      <Layout>
        <Header style={{
          background: '#fff',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 1px 4px rgba(0,21,41,.08)',
        }}>
          <div style={{ fontSize: 16, fontWeight: 500, color: '#1a202c' }}>
            马术俱乐部管理系统
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ color: '#4a5568' }}>
              {roleMap[currentUser.role] || currentUser.role}：{currentUser.name}
            </span>
            <button
              onClick={handleLogout}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: '4px 12px',
                border: '1px solid #e2e8f0',
                borderRadius: 4,
                background: 'transparent',
                cursor: 'pointer',
                color: '#4a5568',
              }}
            >
              <LogoutOutlined /> 退出
            </button>
          </div>
        </Header>
        <Content style={{ margin: 0, background: '#f0f2f5' }}>
          <div className="page-container">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/horses" element={<Horses />} />
              <Route path="/horses/:id" element={<HorseDetail />} />
              <Route path="/health" element={<Health />} />
              <Route path="/schedules" element={<Schedules />} />
              <Route path="/bookings" element={<Bookings />} />
              <Route path="/maintenance" element={<Maintenance />} />
              <Route path="/users" element={<Users />} />
              <Route path="/login" element={<Login onLogin={handleLogin} />} />
            </Routes>
          </div>
        </Content>
      </Layout>
    </Layout>
  )
}

export default App
