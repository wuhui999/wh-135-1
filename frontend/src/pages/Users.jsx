import React, { useState, useEffect } from 'react'
import { Table, Button, Space, Tag, Modal, Form, Input, Select, message, Tabs } from 'antd'
import { PlusOutlined, EditOutlined, KeyOutlined } from '@ant-design/icons'
import { usersApi } from '../api'
import dayjs from 'dayjs'
import { hasPermission, getUserRole } from '../utils/permissions.js'

function Users() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form] = Form.useForm()

  const role = getUserRole()
  const canCreate = hasPermission(role, 'users', 'create')
  const canUpdate = hasPermission(role, 'users', 'update')

  const roleMap = {
    admin: { text: '管理员', color: 'red' },
    instructor: { text: '教练', color: 'purple' },
    groom: { text: '马夫', color: 'cyan' },
    member: { text: '会员', color: 'blue' },
  }

  const expLevelOptions = [
    { value: 'beginner', label: '初级 (Beginner)' },
    { value: 'intermediate', label: '中级 (Intermediate)' },
    { value: 'advanced', label: '高级 (Advanced)' },
  ]

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await usersApi.list()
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
    form.setFieldsValue(record)
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      if (editingId) {
        const updateData = { ...values }
        if (!updateData.password_hash) delete updateData.password_hash
        await usersApi.update(editingId, updateData)
        message.success('更新成功')
      } else {
        if (!values.password_hash) {
          values.password_hash = '123456'
        }
        await usersApi.create(values)
        message.success('创建成功，默认密码: 123456')
      }
      setModalOpen(false)
      loadData()
    } catch (err) {
      if (err?.message) message.error(err.message)
    }
  }

  const buildColumns = (roleFilter = null) => {
    const filtered = roleFilter ? data.filter(u => u.role === roleFilter) : data
    return {
      columns: [
        { title: 'ID', dataIndex: 'id', width: 60 },
        {
          title: '角色', dataIndex: 'role', width: 100,
          render: (v) => {
            const r = roleMap[v] || { text: v, color: 'default' }
            return <Tag color={r.color}>{r.text}</Tag>
          },
        },
        { title: '姓名', dataIndex: 'name', width: 120 },
        { title: '用户名', dataIndex: 'username', width: 140 },
        { title: '电话', dataIndex: 'phone', width: 140 },
        {
          title: '经验等级', dataIndex: 'experience_level', width: 140,
          render: (v) => v ? (
            <Tag color={v === 'advanced' ? 'red' : v === 'intermediate' ? 'orange' : 'green'}>
              {expLevelOptions.find(o => o.value === v)?.label || v}
            </Tag>
          ) : '-',
        },
        {
          title: '注册时间', dataIndex: 'created_at', width: 160,
          render: (v) => dayjs(v).format('YYYY-MM-DD HH:mm'),
        },
        {
          title: '操作', key: 'actions', width: 120, fixed: 'right',
          render: (_, record) => (
            canUpdate ? (
              <Button size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
            ) : null
          ),
        },
      ],
      data: filtered,
    }
  }

  const roleStats = {
    all: data.length,
    admin: data.filter(u => u.role === 'admin').length,
    instructor: data.filter(u => u.role === 'instructor').length,
    groom: data.filter(u => u.role === 'groom').length,
    member: data.filter(u => u.role === 'member').length,
  }

  const renderTable = (role) => {
    const { columns, data: tableData } = buildColumns(role)
    return (
      <Table
        columns={columns}
        dataSource={tableData}
        loading={loading}
        rowKey="id"
        scroll={{ x: 900 }}
        pagination={{ pageSize: 10 }}
      />
    )
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title">用户管理</div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增用户
        </Button>
      </div>

      <div className="card-section">
        <Tabs
          items={[
            {
              key: 'all',
              label: `全部用户 (${roleStats.all})`,
              children: renderTable(null),
            },
            {
              key: 'admin',
              label: `管理员 (${roleStats.admin})`,
              children: renderTable('admin'),
            },
            {
              key: 'instructor',
              label: `教练 (${roleStats.instructor})`,
              children: renderTable('instructor'),
            },
            {
              key: 'groom',
              label: `马夫 (${roleStats.groom})`,
              children: renderTable('groom'),
            },
            {
              key: 'member',
              label: `会员 (${roleStats.member})`,
              children: renderTable('member'),
            },
          ]}
        />
      </div>

      <Modal
        title={editingId ? '编辑用户' : '新增用户'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        width={520}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label="角色"
            name="role"
            rules={[{ required: true, message: '请选择角色' }]}
          >
            <Select options={[
              { value: 'admin', label: '管理员' },
              { value: 'instructor', label: '教练' },
              { value: 'groom', label: '马夫' },
              { value: 'member', label: '会员' },
            ]} />
          </Form.Item>
          <Form.Item label="姓名" name="name" rules={[{ required: true, message: '请输入姓名' }]}>
            <Input placeholder="请输入真实姓名" />
          </Form.Item>
          <Form.Item label="用户名" name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input placeholder="登录用户名" />
          </Form.Item>
          <Form.Item
            label={editingId ? '新密码 (留空不修改)' : '密码'}
            name="password_hash"
            rules={editingId ? [] : [{ required: true, message: '请输入密码' }]}
          >
            <Input.Password placeholder={editingId ? '留空则保持原密码' : '请输入密码'} />
          </Form.Item>
          <Form.Item label="电话" name="phone">
            <Input placeholder="联系电话" />
          </Form.Item>
          <Form.Item
            label="经验等级"
            name="experience_level"
            tooltip="仅会员需要设置，用于马匹匹配"
          >
            <Select
              placeholder="选择经验等级"
              allowClear
              options={expLevelOptions}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default Users
