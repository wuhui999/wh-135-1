import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Table, Button, Space, Tag, Modal, Form, Input, InputNumber, DatePicker, Select, message } from 'antd'
import { PlusOutlined, EyeOutlined } from '@ant-design/icons'
import { healthApi, horsesApi } from '../api'
import dayjs from 'dayjs'
import { hasPermission, getUserRole } from '../utils/permissions.js'

function Health() {
  const navigate = useNavigate()
  const [records, setRecords] = useState([])
  const [horses, setHorses] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [restModalOpen, setRestModalOpen] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [form] = Form.useForm()
  const [restForm] = Form.useForm()

  const role = getUserRole()
  const canCreate = hasPermission(role, 'health', 'create')
  const canRest = hasPermission(role, 'health', 'rest')

  const loadData = async () => {
    setLoading(true)
    try {
      const [recs, hrs] = await Promise.all([
        healthApi.list(),
        horsesApi.list(),
      ])
      setRecords(recs)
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
    form.resetFields()
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      await healthApi.create({
        ...values,
        record_date: values.record_date.toDate(),
      })
      message.success('健康记录添加成功')
      setModalOpen(false)
      loadData()
    } catch (err) {
      if (err?.message) message.error(err.message)
    }
  }

  const handleSetRest = (record) => {
    setSelectedRecord(record)
    restForm.resetFields()
    setRestModalOpen(true)
  }

  const handleSubmitRest = async () => {
    try {
      const values = await restForm.validateFields()
      await healthApi.setRest(selectedRecord.id, {
        start_date: values.start_date.toDate(),
        end_date: values.end_date.toDate(),
        reason: values.reason,
      })
      message.success('休息期设置成功，马匹已进入休息状态')
      setRestModalOpen(false)
      loadData()
    } catch (err) {
      if (err?.message) message.error(err.message)
    }
  }

  const horseMap = Object.fromEntries(horses.map(h => [h.id, h]))

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    {
      title: '马匹',
      dataIndex: 'horse_id',
      width: 120,
      render: (v) => horseMap[v]?.name || `马 #${v}`,
    },
    { title: '记录日期', dataIndex: 'record_date', width: 120, render: (v) => dayjs(v).format('YYYY-MM-DD') },
    { title: '体况评分', dataIndex: 'body_condition_score', width: 100, render: (v) => v ? `${v}/9` : '-' },
    { title: '体重(kg)', dataIndex: 'weight', width: 100, render: (v) => v || '-' },
    { title: '体温(°C)', dataIndex: 'temperature', width: 100, render: (v) => v || '-' },
    { title: '心率(bpm)', dataIndex: 'heart_rate', width: 100, render: (v) => v || '-' },
    { title: '用药', dataIndex: 'medication', width: 120 },
    { title: '兽医', dataIndex: 'vet_name', width: 100 },
    { title: '备注', dataIndex: 'notes', ellipsis: true },
    {
      title: '操作',
      key: 'actions',
      width: 180,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/horses/${record.horse_id}`)}
          >
            马匹详情
          </Button>
          {canRest && (
            <Button size="small" type="primary" onClick={() => handleSetRest(record)}>
              设置休息
            </Button>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header">
        <div className="page-title">健康记录管理</div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          添加健康记录
        </Button>
      </div>

      <div className="card-section">
        <Table
          columns={columns}
          dataSource={records}
          loading={loading}
          rowKey="id"
          scroll={{ x: 1200 }}
          pagination={{ pageSize: 10 }}
        />
      </div>

      <Modal
        title="添加健康记录"
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        width={560}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label="马匹"
            name="horse_id"
            rules={[{ required: true, message: '请选择马匹' }]}
          >
            <Select
              placeholder="选择马匹"
              options={horses.map(h => ({ value: h.id, label: `${h.name} (等级 ${h.level})` }))}
            />
          </Form.Item>
          <Form.Item label="记录日期" name="record_date" initialValue={dayjs()} rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Space style={{ display: 'flex', flexWrap: 'wrap' }}>
            <Form.Item label="体况评分(1-9)" name="body_condition_score" style={{ flex: 1, minWidth: 160 }}>
              <InputNumber min={1} max={9} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="体重(kg)" name="weight" style={{ flex: 1, minWidth: 160 }}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="体温(°C)" name="temperature" style={{ flex: 1, minWidth: 160 }}>
              <InputNumber step={0.1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="心率(bpm)" name="heart_rate" style={{ flex: 1, minWidth: 160 }}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Form.Item label="用药" name="medication">
            <Input placeholder="例如：关节保健品" />
          </Form.Item>
          <Form.Item label="兽医" name="vet_name">
            <Input placeholder="兽医姓名" />
          </Form.Item>
          <Form.Item label="备注" name="notes">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="设置休息期"
        open={restModalOpen}
        onOk={handleSubmitRest}
        onCancel={() => setRestModalOpen(false)}
      >
        <Form form={restForm} layout="vertical">
          <Form.Item label="开始日期" name="start_date" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="结束日期" name="end_date" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="休息原因" name="reason">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default Health
