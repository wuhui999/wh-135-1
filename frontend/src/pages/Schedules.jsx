import React, { useState, useEffect } from 'react'
import { Table, Button, Space, Tag, Modal, Form, Select, DatePicker, TimePicker, message, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { schedulesApi, horsesApi, usersApi, coursesApi } from '../api'
import dayjs from 'dayjs'
import { hasPermission, getUserRole } from '../utils/permissions.js'

function Schedules() {
  const [data, setData] = useState([])
  const [horses, setHorses] = useState([])
  const [instructors, setInstructors] = useState([])
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form] = Form.useForm()

  const role = getUserRole()
  const canCreate = hasPermission(role, 'schedules', 'create')
  const canUpdate = hasPermission(role, 'schedules', 'update')
  const canDelete = hasPermission(role, 'schedules', 'delete')

  const loadData = async () => {
    setLoading(true)
    try {
      const [scheds, hrs, insts, crses] = await Promise.all([
        schedulesApi.list(),
        horsesApi.list(),
        usersApi.list('instructor'),
        coursesApi.list(),
      ])
      setData(scheds)
      setHorses(hrs)
      setInstructors(insts)
      setCourses(crses)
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
      course_id: record.course_id,
      instructor_id: record.instructor_id,
      horse_id: record.horse_id,
      date: dayjs(record.date),
      start_time: dayjs(record.start_time, 'HH:mm'),
      end_time: dayjs(record.end_time, 'HH:mm'),
      status: record.status,
    })
    setModalOpen(true)
  }

  const handleDelete = async (id) => {
    try {
      await schedulesApi.remove(id)
      message.success('删除成功')
      loadData()
    } catch (err) {
      message.error(err.message)
    }
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      const payload = {
        course_id: values.course_id,
        instructor_id: values.instructor_id,
        horse_id: values.horse_id,
        date: values.date.format('YYYY-MM-DD'),
        start_time: values.start_time.format('HH:mm'),
        end_time: values.end_time.format('HH:mm'),
      }
      if (editingId) {
        await schedulesApi.update(editingId, { ...payload, status: values.status })
        message.success('更新成功')
      } else {
        await schedulesApi.create(payload)
        message.success('创建成功')
      }
      setModalOpen(false)
      loadData()
    } catch (err) {
      if (err?.message) message.error(err.message)
    }
  }

  const levelColor = { A: 'red', B: 'orange', C: 'green' }
  const statusColor = { available: 'green', booked: 'blue', cancelled: 'default' }
  const statusText = { available: '可预订', booked: '已预订', cancelled: '已取消' }

  const courseMap = Object.fromEntries(courses.map(c => [c.id, c]))
  const instructorMap = Object.fromEntries(instructors.map(i => [i.id, i]))
  const horseMap = Object.fromEntries(horses.map(h => [h.id, h]))

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    {
      title: '课程', dataIndex: 'course_id', width: 140,
      render: (v) => courseMap[v]?.name || `#${v}`,
    },
    {
      title: '教练', dataIndex: 'instructor_id', width: 120,
      render: (v) => instructorMap[v]?.name || `#${v}`,
    },
    {
      title: '马匹', dataIndex: 'horse_id', width: 120,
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
    { title: '日期', dataIndex: 'date', width: 120, render: (v) => dayjs(v).format('YYYY-MM-DD') },
    { title: '时段', width: 140, render: (_, r) => `${r.start_time} - ${r.end_time}` },
    {
      title: '状态', dataIndex: 'status', width: 100,
      render: (v) => <Tag color={statusColor[v]}>{statusText[v] || v}</Tag>,
    },
    {
      title: '操作', key: 'actions', width: 160, fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
          <Popconfirm title="确定删除?" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header">
        <div className="page-title">课程排班管理</div>
        {canCreate && (
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增排课
          </Button>
        )}
      </div>

      <div className="card-section">
        <Table
          columns={columns}
          dataSource={data}
          loading={loading}
          rowKey="id"
          scroll={{ x: 900 }}
          pagination={{ pageSize: 10 }}
        />
      </div>

      <Modal
        title={editingId ? '编辑排课' : '新增排课'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        width={520}
      >
        <Form form={form} layout="vertical">
          <Form.Item label="课程" name="course_id" rules={[{ required: true, message: '请选择课程' }]}>
            <Select
              placeholder="选择课程"
              options={courses.map(c => ({
                value: c.id,
                label: `${c.name} (${c.level} - ${c.duration_minutes}分钟)`,
              }))}
            />
          </Form.Item>
          <Form.Item label="教练" name="instructor_id" rules={[{ required: true, message: '请选择教练' }]}>
            <Select
              placeholder="选择教练"
              options={instructors.map(i => ({ value: i.id, label: i.name }))}
            />
          </Form.Item>
          <Form.Item label="马匹" name="horse_id" rules={[{ required: true, message: '请选择马匹' }]}>
            <Select
              placeholder="选择马匹（注意：休息期马匹不可排课）"
              options={horses.map(h => ({
                value: h.id,
                label: `${h.name} (等级 ${h.level} - ${h.status === 'available' ? '可用' : '休息中'})`,
                disabled: h.status !== 'available',
              }))}
            />
          </Form.Item>
          <Form.Item label="日期" name="date" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Space style={{ display: 'flex' }}>
            <Form.Item label="开始时间" name="start_time" rules={[{ required: true }]} style={{ flex: 1 }}>
              <TimePicker style={{ width: '100%' }} format="HH:mm" />
            </Form.Item>
            <Form.Item label="结束时间" name="end_time" rules={[{ required: true }]} style={{ flex: 1 }}>
              <TimePicker style={{ width: '100%' }} format="HH:mm" />
            </Form.Item>
          </Space>
          {editingId && (
            <Form.Item label="状态" name="status" initialValue="available">
              <Select options={[
                { value: 'available', label: '可预订' },
                { value: 'booked', label: '已预订' },
                { value: 'cancelled', label: '已取消' },
              ]} />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  )
}

export default Schedules
