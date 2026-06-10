import React, { useState, useEffect } from 'react'
import { Table, Button, Space, Tag, Modal, Form, Select, DatePicker, Input, message, Tabs, Badge } from 'antd'
import { PlusOutlined, EditOutlined, CheckCircleOutlined, ToolOutlined, ClockCircleOutlined, WarningOutlined } from '@ant-design/icons'
import { maintenanceApi, horsesApi } from '../api'
import dayjs from 'dayjs'
import { hasPermission, getUserRole } from '../utils/permissions.js'

function Maintenance() {
  const [allRecords, setAllRecords] = useState([])
  const [dueRecords, setDueRecords] = useState([])
  const [horses, setHorses] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form] = Form.useForm()

  const role = getUserRole()
  const canCreate = hasPermission(role, 'maintenance', 'create')
  const canUpdate = hasPermission(role, 'maintenance', 'update')
  const canDue = hasPermission(role, 'maintenance', 'due')

  const loadData = async () => {
    setLoading(true)
    try {
      const [all, due, hrs] = await Promise.all([
        maintenanceApi.list(),
        maintenanceApi.getDue(),
        horsesApi.list(),
      ])
      setAllRecords(all)
      setDueRecords(due)
      setHorses(hrs)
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
    form.resetFields()
    setModalOpen(true)
  }

  const handleEdit = (record) => {
    setEditingId(record.id)
    form.setFieldsValue({
      horse_id: record.horse_id,
      type: record.type,
      last_date: record.last_date ? dayjs(record.last_date) : null,
      next_due_date: record.next_due_date ? dayjs(record.next_due_date) : null,
      status: record.status,
      notes: record.notes,
    })
    setModalOpen(true)
  }

  const handleComplete = async (record) => {
    try {
      await maintenanceApi.update(record.id, {
        status: 'completed',
        last_date: new Date(),
      })
      message.success('维护任务已完成')
      loadData()
    } catch (err) {
      message.error(err.message)
    }
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      const payload = {
        ...values,
        last_date: values.last_date?.toDate?.(),
        next_due_date: values.next_due_date?.toDate?.(),
      }
      if (editingId) {
        await maintenanceApi.update(editingId, payload)
        message.success('更新成功')
      } else {
        await maintenanceApi.create(payload)
        message.success('创建成功')
      }
      setModalOpen(false)
      loadData()
    } catch (err) {
      if (err?.message) message.error(err.message)
    }
  }

  const typeMap = {
    horseshoe: { text: '蹄铁保养', color: 'purple' },
    deworming: { text: '驱虫', color: 'green' },
    vaccine: { text: '疫苗接种', color: 'blue' },
  }

  const statusMap = {
    pending: { text: '待处理', color: 'gold', icon: <ClockCircleOutlined /> },
    overdue: { text: '已逾期', color: 'red', icon: <WarningOutlined /> },
    completed: { text: '已完成', color: 'green', icon: <CheckCircleOutlined /> },
  }

  const horseMap = Object.fromEntries(horses.map(h => [h.id, h]))
  const levelColor = { A: 'red', B: 'orange', C: 'green' }

  const buildColumns = (showComplete = true) => {
    const cols = [
      { title: 'ID', dataIndex: 'id', width: 60 },
      {
        title: '马匹', dataIndex: 'horse_id', width: 140,
        render: (v) => {
          const h = horseMap[v]
          if (!h) return `#${v}`
          return (
            <Space>
              {h.name}
              <Tag color={levelColor[h.level]}>{h.level}</Tag>
            </Space>
          )
        },
      },
      {
        title: '维护类型', dataIndex: 'type', width: 120,
        render: (v) => {
          const t = typeMap[v] || { text: v, color: 'default' }
          return <Tag color={t.color} icon={<ToolOutlined />}>{t.text}</Tag>
        },
      },
      { title: '上次日期', dataIndex: 'last_date', width: 120, render: (v) => v ? dayjs(v).format('YYYY-MM-DD') : '-' },
      {
        title: '下次到期', dataIndex: 'next_due_date', width: 140,
        render: (v) => {
          if (!v) return '-'
          const date = dayjs(v)
          const overdue = date.isBefore(dayjs())
          const soon = date.diff(dayjs(), 'day') <= 7 && !overdue
          return (
            <Space>
              {overdue ? (
                <Badge status="error" />
              ) : soon ? (
                <Badge status="warning" />
              ) : (
                <Badge status="success" />
              )}
              <span style={{ color: overdue ? '#e53e3e' : soon ? '#d69e2e' : '#2d3748' }}>
                {date.format('YYYY-MM-DD')}
              </span>
              {overdue && <Tag color="red">逾期{date.diff(dayjs(), 'day') * -1}天</Tag>}
              {!overdue && soon && <Tag color="orange">{date.diff(dayjs(), 'day')}天后</Tag>}
            </Space>
          )
        },
      },
      {
        title: '状态', dataIndex: 'status', width: 120,
        render: (v) => {
          const s = statusMap[v] || { text: v, color: 'default', icon: null }
          return <Tag color={s.color} icon={s.icon}>{s.text}</Tag>
        },
      },
      { title: '备注', dataIndex: 'notes', ellipsis: true },
    ]
    if (showComplete) {
      cols.push({
        title: '操作', key: 'actions', width: 180, fixed: 'right',
        render: (_, record) => (
          <Space size="small">
            {record.status !== 'completed' && canUpdate && (
              <Button
                size="small"
                type="primary"
                icon={<CheckCircleOutlined />}
                onClick={() => handleComplete(record)}
              >
                完成
              </Button>
            )}
            {canUpdate && (
              <Button size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
            )}
          </Space>
        ),
      })
    }
    return cols
  }

  const dueStats = {
    overdue: dueRecords.filter(r => r.status === 'overdue').length,
    pending: dueRecords.filter(r => r.status === 'pending').length,
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title">维护提醒管理</div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增维护记录
        </Button>
      </div>

      {(dueStats.overdue > 0 || dueStats.pending > 0) && (
        <div style={{ marginBottom: 24 }}>
          <Space size={16}>
            <div style={{
              padding: '12px 24px',
              background: dueStats.overdue > 0 ? '#fff5f5' : '#f7fafc',
              border: `1px solid ${dueStats.overdue > 0 ? '#fed7d7' : '#e2e8f0'}`,
              borderRadius: 8,
            }}>
              <WarningOutlined style={{ color: '#e53e3e', marginRight: 8 }} />
              <span style={{ color: '#742a2a', fontWeight: 500 }}>
                已逾期维护：{dueStats.overdue} 项
              </span>
            </div>
            <div style={{
              padding: '12px 24px',
              background: '#fffff0',
              border: '1px solid #fefcbf',
              borderRadius: 8,
            }}>
              <ClockCircleOutlined style={{ color: '#d69e2e', marginRight: 8 }} />
              <span style={{ color: '#744210', fontWeight: 500 }}>
                7天内到期：{dueStats.pending} 项
              </span>
            </div>
          </Space>
        </div>
      )}

      <div className="card-section">
        <Tabs
          items={[
            {
              key: 'due',
              label: (
                <span>
                  到期提醒
                  {dueRecords.length > 0 && (
                    <Badge count={dueRecords.length} style={{ marginLeft: 8 }} />
                  )}
                </span>
              ),
              children: (
                <Table
                  columns={buildColumns()}
                  dataSource={dueRecords}
                  rowKey="id"
                  pagination={{ pageSize: 10 }}
                  scroll={{ x: 900 }}
                  locale={{ emptyText: '暂无到期维护任务 🎉' }}
                />
              ),
            },
            {
              key: 'all',
              label: '全部维护记录',
              children: (
                <Table
                  columns={buildColumns()}
                  dataSource={allRecords}
                  loading={loading}
                  rowKey="id"
                  pagination={{ pageSize: 10 }}
                  scroll={{ x: 900 }}
                />
              ),
            },
          ]}
        />
      </div>

      <Modal
        title={editingId ? '编辑维护记录' : '新增维护记录'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        width={520}
      >
        <Form form={form} layout="vertical">
          <Form.Item label="马匹" name="horse_id" rules={[{ required: true, message: '请选择马匹' }]}>
            <Select
              placeholder="选择马匹"
              options={horses.map(h => ({ value: h.id, label: `${h.name} (等级 ${h.level})` }))}
            />
          </Form.Item>
          <Form.Item label="维护类型" name="type" rules={[{ required: true, message: '请选择类型' }]}>
            <Select options={[
              { value: 'horseshoe', label: '蹄铁保养' },
              { value: 'deworming', label: '驱虫' },
              { value: 'vaccine', label: '疫苗接种' },
            ]} />
          </Form.Item>
          <Space style={{ display: 'flex' }}>
            <Form.Item label="上次日期" name="last_date" style={{ flex: 1 }}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="下次到期" name="next_due_date" style={{ flex: 1 }}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          {editingId && (
            <Form.Item label="状态" name="status" initialValue="pending">
              <Select options={[
                { value: 'pending', label: '待处理' },
                { value: 'overdue', label: '已逾期' },
                { value: 'completed', label: '已完成' },
              ]} />
            </Form.Item>
          )}
          <Form.Item label="备注" name="notes">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default Maintenance
