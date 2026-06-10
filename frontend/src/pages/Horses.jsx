import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Table, Button, Space, Tag, Modal, Form, Input, Select, message, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons'
import { horsesApi } from '../api'
import { hasPermission, getUserRole } from '../utils/permissions.js'

function Horses() {
  const navigate = useNavigate()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form] = Form.useForm()

  const role = getUserRole()
  const canCreate = hasPermission(role, 'horses', 'create')
  const canUpdate = hasPermission(role, 'horses', 'update')
  const canDelete = hasPermission(role, 'horses', 'delete')

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await horsesApi.list()
      setData(res)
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
      ...record,
      forbidden_rider_types: record.forbidden_rider_types
        ? record.forbidden_rider_types.split(',').filter(Boolean)
        : [],
    })
    setModalOpen(true)
  }

  const handleDelete = async (id) => {
    try {
      await horsesApi.remove(id)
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
        ...values,
        forbidden_rider_types: Array.isArray(values.forbidden_rider_types)
          ? values.forbidden_rider_types.join(',')
          : values.forbidden_rider_types,
      }
      if (editingId) {
        await horsesApi.update(editingId, payload)
        message.success('更新成功')
      } else {
        await horsesApi.create(payload)
        message.success('创建成功')
      }
      setModalOpen(false)
      loadData()
    } catch (err) {
      if (err?.message) message.error(err.message)
    }
  }

  const levelColor = { A: 'red', B: 'orange', C: 'green' }
  const statusColor = {
    available: 'green',
    resting: 'red',
  }
  const statusText = {
    available: '可使用',
    resting: '休息中',
  }

  const riderTypeMap = {
    beginner: '初级骑手',
    intermediate: '中级骑手',
    advanced: '高级骑手',
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    { title: '马匹名称', dataIndex: 'name', width: 120 },
    { title: '品种', dataIndex: 'breed', width: 140 },
    {
      title: '等级',
      dataIndex: 'level',
      width: 80,
      render: (v) => <Tag color={levelColor[v]}>等级 {v}</Tag>,
    },
    { title: '性格', dataIndex: 'personality', ellipsis: true },
    {
      title: '禁忌骑手类型',
      dataIndex: 'forbidden_rider_types',
      width: 160,
      render: (v) => v ? (
        <Space>
          {v.split(',').filter(Boolean).map(t => (
            <Tag key={t} color="red">{riderTypeMap[t] || t}</Tag>
          ))}
        </Space>
      ) : '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (v) => <Tag color={statusColor[v]}>{statusText[v] || v}</Tag>,
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button size="small" icon={<EyeOutlined />} onClick={() => navigate(`/horses/${record.id}`)}>
            详情
          </Button>
          {canUpdate && (
            <Button size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
              编辑
            </Button>
          )}
          {canDelete && (
            <Popconfirm title="确定删除?" onConfirm={() => handleDelete(record.id)}>
              <Button size="small" danger icon={<DeleteOutlined />}>删除</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header">
        <div className="page-title">马匹档案管理</div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增马匹
        </Button>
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
        title={editingId ? '编辑马匹' : '新增马匹'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        width={520}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 8 }}>
          <Form.Item label="马匹名称" name="name" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="例如：烈焰" />
          </Form.Item>
          <Form.Item label="品种" name="breed">
            <Input placeholder="例如：纯血马" />
          </Form.Item>
          <Form.Item label="性格" name="personality">
            <Input.TextArea rows={2} placeholder="描述性格特点" />
          </Form.Item>
          <Form.Item label="等级" name="level" rules={[{ required: true, message: '请选择等级' }]}>
            <Select options={[
              { value: 'A', label: 'A级 - 高级' },
              { value: 'B', label: 'B级 - 中级' },
              { value: 'C', label: 'C级 - 初级' },
            ]} />
          </Form.Item>
          <Form.Item label="禁忌骑手类型" name="forbidden_rider_types" tooltip="多个用逗号分隔">
            <Select
              mode="tags"
              placeholder="例如：beginner, intermediate"
              options={[
                { value: 'beginner', label: '初级骑手' },
                { value: 'intermediate', label: '中级骑手' },
                { value: 'advanced', label: '高级骑手' },
              ]}
              onChange={(val) => form.setFieldValue('forbidden_rider_types', val.join(','))}
            />
          </Form.Item>
          <Form.Item label="状态" name="status" initialValue="available">
            <Select options={[
              { value: 'available', label: '可使用' },
              { value: 'resting', label: '休息中' },
            ]} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default Horses
