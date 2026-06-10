import React, { useState, useEffect } from 'react'
import { Card, Row, Col, Statistic, message, Tag, List } from 'antd'
import {
  TeamOutlined,
  UserOutlined,
  CalendarOutlined,
  ShoppingCartOutlined,
  ToolOutlined,
} from '@ant-design/icons'
import { horsesApi, usersApi, schedulesApi, bookingsApi, maintenanceApi } from '../api'
import dayjs from 'dayjs'

function Dashboard() {
  const [stats, setStats] = useState({
    horses: 0, availableHorses: 0,
    users: 0, members: 0,
    schedules: 0, bookings: 0,
    dueMaintenance: [],
    upcomingSchedules: [],
  })

  const loadData = async () => {
    try {
      const [horses, users, schedules, bookings, dueMaint] = await Promise.all([
        horsesApi.list(),
        usersApi.list(),
        schedulesApi.list(),
        bookingsApi.list(),
        maintenanceApi.getDue(),
      ])

      const upcoming = schedules
        .filter(s => dayjs(s.date).isAfter(dayjs().subtract(1, 'day')))
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 5)

      setStats({
        horses: horses.length,
        availableHorses: horses.filter(h => h.status === 'available').length,
        users: users.length,
        members: users.filter(u => u.role === 'member').length,
        schedules: schedules.length,
        bookings: bookings.length,
        dueMaintenance: dueMaint,
        upcomingSchedules: upcoming,
      })
    } catch (err) {
      message.error(err.message)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const levelColor = { A: 'red', B: 'orange', C: 'green' }
  const statusColor = {
    available: 'green', resting: 'red',
    booked: 'blue', pending: 'gold',
    overdue: 'red', completed: 'green',
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title">系统概览</div>
      </div>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="马匹总数"
              value={stats.horses}
              prefix={<UserOutlined style={{ color: '#2b6cb0' }} />}
              suffix={`/ 可用 ${stats.availableHorses}`}
              valueStyle={{ color: '#2b6cb0' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="用户总数"
              value={stats.users}
              prefix={<TeamOutlined style={{ color: '#38a169' }} />}
              suffix={`/ 会员 ${stats.members}`}
              valueStyle={{ color: '#38a169' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="排课数量"
              value={stats.schedules}
              prefix={<CalendarOutlined style={{ color: '#d69e2e' }} />}
              valueStyle={{ color: '#d69e2e' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="预约数量"
              value={stats.bookings}
              prefix={<ShoppingCartOutlined style={{ color: '#9f7aea' }} />}
              valueStyle={{ color: '#9f7aea' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={14}>
          <Card title="即将开始的课程" className="card-section">
            <List
              dataSource={stats.upcomingSchedules}
              locale={{ emptyText: '暂无即将开始的课程' }}
              renderItem={(s) => (
                <List.Item key={s.id}>
                  <List.Item.Meta
                    title={
                      <span>
                        {s.course?.name}
                        <Tag color={levelColor[s.horse?.level]} style={{ marginLeft: 8 }}>
                          马等级 {s.horse?.level}
                        </Tag>
                        <Tag color={statusColor[s.status]} style={{ marginLeft: 4 }}>
                          {s.status === 'available' ? '可预订' : s.status === 'booked' ? '已预订' : s.status}
                        </Tag>
                      </span>
                    }
                    description={
                      <div style={{ color: '#718096' }}>
                        📅 {dayjs(s.date).format('YYYY-MM-DD')}
                        　⏰ {s.start_time} - {s.end_time}
                        　🐎 {s.horse?.name}
                        　👨‍🏫 {s.instructor?.name}
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col span={10}>
          <Card
            title={
              <span>
                <ToolOutlined style={{ color: '#e53e3e', marginRight: 8 }} />
                到期维护提醒
              </span>
            }
            className="card-section"
          >
            <List
              dataSource={stats.dueMaintenance}
              locale={{ emptyText: '暂无到期维护任务' }}
              renderItem={(m) => {
                const typeMap = { horseshoe: '蹄铁保养', deworming: '驱虫', vaccine: '疫苗接种' }
                const overdue = dayjs(m.next_due_date).isBefore(dayjs())
                return (
                  <List.Item key={m.id}>
                    <List.Item.Meta
                      title={
                        <span>
                          {typeMap[m.type] || m.type}
                          {overdue && (
                            <Tag color="red" style={{ marginLeft: 8 }}>已逾期</Tag>
                          )}
                        </span>
                      }
                      description={
                        <div style={{ color: '#718096' }}>
                          🐎 马匹ID: {m.horse_id}　
                          📅 到期日: {dayjs(m.next_due_date).format('YYYY-MM-DD')}
                        </div>
                      }
                    />
                  </List.Item>
                )
              }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default Dashboard
