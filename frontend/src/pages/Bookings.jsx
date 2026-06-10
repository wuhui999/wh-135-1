import React, { useState, useEffect } from 'react'
import { Table, Button, Space, Tag, Modal, Form, Select, Input, DatePicker, message, Popconfirm, Alert, Tooltip } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, SwapOutlined, WarningOutlined } from '@ant-design/icons'
import { bookingsApi, schedulesApi, usersApi } from '../api'
import dayjs from 'dayjs'
import { hasPermission, getUserRole, getCurrentUser } from '../utils/permissions.js'

function Bookings() {
  const [data, setData] = useState([])
  const [schedules, setSchedules] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [selectedSchedule, setSelectedSchedule] = useState(null)
  const [editingMemberId, setEditingMemberId] = useState(null)
  const [form] = Form.useForm()

  const role = getUserRole()
  const currentUser = getCurrentUser()
  const canCreate = hasPermission(role, 'bookings', 'create')
  const canUpdate = hasPermission(role, 'bookings', 'update')
  const canDelete = hasPermission(role, 'bookings', 'delete')
  const isMember = role === 'member'

  const loadData = async () => {
    setLoading(true)
    try {
      const [bks, schs, mems] = await Promise.all([
        bookingsApi.list(),
        schedulesApi.list(),
        usersApi.list('member'),
      ])
      setData(bks)
      setSchedules(schs)
      setMembers(mems)
    } catch (err) {
      message.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleAdd = () => {
    setEditingId(null)
    setSelectedSchedule(null)
    form.resetFields()
    if (isMember) {
      form.setFieldsValue({ member_id: currentUser.id })
    }
    setModalOpen(true)
  }

  const handleEdit = (record) => {
    setEditingId(record.id)
    setEditingMemberId(record.member_id)
    form.setFieldsValue({
      schedule_id: record.schedule_id,
      status: record.status,
      notes: record.notes,
    })
    setSelectedSchedule(schedules.find(s => s.id === record.schedule_id))
    setModalOpen(true)
  }

  const handleScheduleChange = (id) => {
    const s = schedules.find(sc => sc.id === id)
    setSelectedSchedule(s)
  }

  const handleDelete = async (id) => {
    try {
      await bookingsApi.remove(id)
      message.success('删除成功，排课已释放')
      loadData()
    } catch (err) {
      message.error(err.message)
    }
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      if (editingId) {
        await bookingsApi.update(editingId, values)
        message.success('更新成功')
      } else {
        await bookingsApi.create({
          schedule_id: values.schedule_id,
          member_id: isMember ? currentUser.id : values.member_id,
          notes: values.notes,
        })
        message.success('预约成功')
      }
      setModalOpen(false)
      loadData()
    } catch (err) {
      if (err?.message) {
        message.error(
          <div>
            <div><b>预约失败</b></div>
            <div>{err.message}</div>
          </div>
        )
      }
    }
  }

  const statusColor = { confirmed: 'blue', cancelled: 'default' }
  const statusText = { confirmed: '已确认', cancelled: '已取消' }
  const schedStatusColor = { available: 'green', booked: 'blue', cancelled: 'default' }
  const schedStatusText = { available: '可预订', booked: '已预订', cancelled: '已取消' }
  const levelColor = { A: 'red', B: 'orange', C: 'green' }

  const memberMap = Object.fromEntries(members.map(m => [m.id, m]))

  const checkMatch = (schedule, memberId) => {
    if (!schedule || !memberId) return null
    const member = memberMap[memberId]
    if (!member) return null
    const expMap = { beginner: 1, intermediate: 2, advanced: 3 }
    const lvlMap = { C: 1, B: 2, A: 3 }
    const riderLv = expMap[member.experience_level] || 0
    const horseLv = lvlMap[schedule.horse?.level] || 0
    const forbidden = schedule.horse?.forbidden_rider_types?.split(',').map(s => s.trim()) || []
    const issues = []
    if (riderLv < horseLv) issues.push(`骑手等级(${member.experience_level}) < 马匹等级要求(${schedule.horse?.level})`)
    if (forbidden.includes(member.experience_level)) issues.push(`该马匹禁止 ${member.experience_level} 骑手`)
    return issues
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    {
      title: '会员', dataIndex: 'member_id', width: 140,
      render: (v) => {
        const m = memberMap[v]
        if (!m) return `#${v}`
        return (
          <div>
            <div>{m.name}</div>
            <div style={{ fontSize: 12, color: '#718096' }}>{m.experience_level || '未设置等级'}</div>
          </div>
        )
      },
    },
    {
      title: '课程信息', width: 240,
      render: (_, r) => {
        const s = r.schedule
        if (!s) return '-'
        return (
          <div>
            <div style={{ fontWeight: 500 }}>{s.course?.name}</div>
            <div style={{ fontSize: 12, color: '#718096' }}>
              📅 {dayjs(s.date).format('MM-DD')} ⏰ {s.start_time}-{s.end_time}
            </div>
            <div style={{ fontSize: 12, color: '#718096' }}>
              🐎 {s.horse?.name} <Tag color={levelColor[s.horse?.level]}>{s.horse?.level}</Tag>
            </div>
          </div>
        )
      },
    },
    {
      title: '教练', width: 100,
      render: (_, r) => r.schedule?.instructor?.name || '-',
    },
    {
      title: '预约时间', dataIndex: 'booking_date', width: 140,
      render: (v) => dayjs(v).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '状态', dataIndex: 'status', width: 100,
      render: (v) => <Tag color={statusColor[v]}>{statusText[v] || v}</Tag>,
    },
    { title: '备注', dataIndex: 'notes', ellipsis: true },
    {
      title: '操作', key: 'actions', width: 180, fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          {canUpdate && (
            <Button size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>改期</Button>
          )}
          {canDelete && record.status !== 'cancelled' && (
            <Popconfirm
              title="确定取消此预约?"
              onConfirm={async () => {
                try {
                  await bookingsApi.update(record.id, { status: 'cancelled' })
                  message.success('预约已取消，排课已释放')
                  loadData()
                } catch (e) { message.error(e.message) }
              }}
            >
              <Button size="small" danger>取消</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ]

  const availableSchedules = schedules.filter(s => s.status === 'available')

  return (
    <div>
      <div className="page-header">
        <div className="page-title">预约管理</div>
        {canCreate && (
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增预约
          </Button>
        )}
      </div>

      <div className="card-section">
        <Table
          columns={columns}
          dataSource={data}
          loading={loading}
          rowKey="id"
          scroll={{ x: 1100 }}
          pagination={{ pageSize: 10 }}
        />
      </div>

      <Modal
        title={editingId ? '改期/修改预约' : '新增预约'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        width={560}
      >
        <Form form={form} layout="vertical">
          {!editingId && (
            <>
              {!isMember && (
                <Form.Item
                  label="会员"
                  name="member_id"
                  rules={[{ required: true, message: '请选择会员' }]}
                >
                  <Select
                    placeholder="选择会员"
                    options={members.map(m => ({
                      value: m.id,
                      label: `${m.name} - 经验等级: ${m.experience_level || '未设置'}`,
                    }))}
                  />
                </Form.Item>
              )}

              <Form.Item
                label="排课"
                name="schedule_id"
                rules={[{ required: true, message: '请选择排课' }]}
                tooltip="系统将自动验证骑手等级与马匹匹配"
              >
                <Select
                  placeholder="选择可预订的排课"
                  options={availableSchedules.map(s => ({
                    value: s.id,
                    label: `${s.course?.name || '#'+s.course_id} | ${dayjs(s.date).format('MM-DD')} ${s.start_time}-${s.end_time} | ${s.horse?.name}(${s.horse?.level}) | ${s.instructor?.name}`,
                  }))}
                  onChange={handleScheduleChange}
                />
              </Form.Item>

              {form.getFieldValue('schedule_id') && form.getFieldValue('member_id') && (() => {
                const issues = checkMatch(
                  schedules.find(s => s.id === form.getFieldValue('schedule_id')),
                  form.getFieldValue('member_id')
                )
                if (!issues || issues.length === 0) {
                  return (
                    <Alert
                      type="success"
                      showIcon
                      message="骑手与马匹等级匹配"
                      description="该会员的经验等级满足马匹要求，可以正常预约。"
                      style={{ marginBottom: 16 }}
                    />
                  )
                }
                return (
                  <Alert
                    type="error"
                    showIcon
                    icon={<WarningOutlined />}
                    message="骑手与马匹不匹配"
                    description={
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        {issues.map((iss, i) => <li key={i}>{iss}</li>)}
                      </ul>
                    }
                    style={{ marginBottom: 16 }}
                  />
                )
              })()}
            </>
          )}

          {editingId && (
            <>
              <Form.Item label="新排课" name="schedule_id" tooltip="选择新排课后将自动校验骑手与马匹匹配">
                <Select
                  placeholder="留空则不修改排课"
                  allowClear
                  options={availableSchedules.filter(s => s.id !== editingId).map(s => ({
                    value: s.id,
                    label: `${s.course?.name} | ${dayjs(s.date).format('MM-DD')} ${s.start_time}-${s.end_time} | ${s.horse?.name}(${s.horse?.level})`,
                  }))}
                  onChange={handleScheduleChange}
                />
              </Form.Item>

              {form.getFieldValue('schedule_id') && editingMemberId && form.getFieldValue('schedule_id') !== (data.find(b => b.id === editingId)?.schedule_id) && (() => {
                const issues = checkMatch(
                  schedules.find(s => s.id === form.getFieldValue('schedule_id')),
                  editingMemberId
                )
                const member = memberMap[editingMemberId]
                if (!issues || issues.length === 0) {
                  return (
                    <Alert
                      type="success"
                      showIcon
                      message={`骑手 ${member?.name} 与马匹等级匹配`}
                      description="该会员的经验等级满足新排课的马匹要求，可以正常改期。"
                      style={{ marginBottom: 16 }}
                    />
                  )
                }
                return (
                  <Alert
                    type="error"
                    showIcon
                    icon={<WarningOutlined />}
                    message="骑手与马匹不匹配，改期将被拒绝"
                    description={
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        {issues.map((iss, i) => <li key={i}>{iss}</li>)}
                      </ul>
                    }
                    style={{ marginBottom: 16 }}
                  />
                )
              })()}

              <Form.Item label="状态" name="status" initialValue="confirmed">
                <Select options={[
                  { value: 'confirmed', label: '已确认' },
                  { value: 'cancelled', label: '已取消' },
                ]} />
              </Form.Item>
            </>
          )}

          <Form.Item label="备注" name="notes">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default Bookings
