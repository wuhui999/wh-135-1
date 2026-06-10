import React, { useState } from 'react'
import { Form, Input, Select, Button, Card, message } from 'antd'
import { usersApi, setAuthToken } from '../api'

function Login({ onLogin }) {
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (values) => {
    setLoading(true)
    try {
      const user = await usersApi.login(values)
      if (user.token) {
        setAuthToken(user.token)
        localStorage.setItem('currentUser', JSON.stringify(user))
      }
      onLogin(user)
    } catch (err) {
      message.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    }}>
      <Card style={{ width: 400, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>🐴</div>
          <h1 style={{ fontSize: 24, fontWeight: 600, color: '#1a202c', margin: 0 }}>
            马术俱乐部管理系统
          </h1>
          <p style={{ color: '#718096', marginTop: 8 }}>请登录以继续</p>
        </div>

        <Form layout="vertical" onFinish={handleSubmit} size="large">
          <Form.Item
            label="用户名"
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input placeholder="admin / instructor_zhang / member_wang" />
          </Form.Item>

          <Form.Item
            label="密码"
            name="password_hash"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password placeholder="admin123 / inst123 / mem123" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              登录
            </Button>
          </Form.Item>
        </Form>

        <div style={{
          marginTop: 16,
          padding: 12,
          background: '#f7fafc',
          borderRadius: 6,
          fontSize: 12,
          color: '#718096',
        }}>
          <div style={{ fontWeight: 500, marginBottom: 8, color: '#4a5568' }}>测试账号：</div>
          <div>管理员：admin / admin123</div>
          <div>教练：instructor_zhang / inst123</div>
          <div>马夫：groom_li / groom123</div>
          <div>初级会员：member_wang / mem123</div>
          <div>高级会员：member_zhao / mem456</div>
        </div>
      </Card>
    </div>
  )
}

export default Login
