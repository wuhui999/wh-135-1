import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button, Descriptions, Tag, Card, Table, Modal, Form, Input, InputNumber, DatePicker, Space, message, Divider } from 'antd'
import { ArrowLeftOutlined, PlusOutlined, MedicineBoxOutlined } from '@ant-design/icons'
import { horsesApi, healthApi } from '../api'
import dayjs from 'dayjs'

function HorseDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [horse, setHorse] = useState(null)
  const [loading, setLoading] = useState(false)
  const [healthModalOpen, setHealthModalOpen] = useState(false)
  const [restModalOpen, setRestModalOpen] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [form] = Form.useForm()
  const [restForm] = Form.useForm()

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await horsesApi.get(id)
      setHorse(res)
    } catch (err) {
      message.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id])

  const handleAddHealth = () => {
    form.resetFields()
    setHealthModalOpen(true)
  }

  const handleSubmitHealth = async () => {
    try {
      const values = await form.validateFields()
      await healthApi.create({
        ...values,
        horse_id: parseInt(id),
        record_date: values.record_date?.toDate?.() || new Date(),
      })
      message.success('健康记录添加成功')
      setHealthModalOpen(false)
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
      message.success('休息期已设置')
      setRestModalOpen(false)
      loadData()
    } catch (err) {
      if (err?.message) message.error(err.message)
    }
  }

  const levelColor = { A: 'red', B: 'orange', C: 'green' }
  const statusColor = { available: 'green', resting: 'red' }
  const statusText = { available: '可使用', resting: '休息中' }

  const healthColumns = [
    { title: '记录日期', dataIndex: 'record_date', width: 120, render: (v) => dayjs(v).format('YYYY-MM-DD') },
    { title: '体况评分', dataIndex: 'body_condition_score', width: 100, render: (v) => v ? `${v}/9` : '-' },
    { title: '体重(kg)', dataIndex: 'weight', width: 100, render: (v) => v || '-' },
    { title: '体温(°C)', dataIndex: 'temperature', width: 100, render: (v) => v || '-' },
    { title: '心率', dataIndex: 'heart_rate', width: 90, render: (v) => v ? `${v} bpm` : '-' },
    { title: '用药', dataIndex: 'medication', width: 120 },
    { title: '兽医', dataIndex: 'vet_name', width: 100 },
    { title: '备注', dataIndex: 'notes', ellipsis: true },
    {
      title: '操作', key: 'action', width: 120,
      render: (_, record) => (
        <Button size="small" icon={<MedicineBoxOutlined />} onClick={() => handleSetRest(record)}>
          设置休息
        </Button>
      ),
    },
  ]

  if (!horse) return <div style={{ padding: 24 }}>加载中...</div>

  return (
    <div>
      <div className="page-header">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/horses')}>
            返回
          </Button>
          <div className="page-title">马匹详情 - {horse.name}</div>
        </Space>
      </div>

      <Card className="card-section">
        <Descriptions bordered column={3}>
          <Descriptions.Item label="ID">{horse.id}</Descriptions.Item>
          <Descriptions.Item label="名称">{horse.name}</Descriptions.Item>
          <Descriptions.Item label="等级">
            <Tag color={levelColor[horse.level]}>等级 {horse.level}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="品种">{horse.breed || '-'}</Descriptions.Item>
          <Descriptions.Item label="状态" span={2}>
            <Tag color={statusColor[horse.status]}>{statusText[horse.status] || horse.status}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="性格" span={3}>{horse.personality || '-'}</Descriptions.Item>
          <Descriptions.Item label="禁忌骑手类型" span={3}>
            {horse.forbidden_rider_types ? (
              <Space>
                {horse.forbidden_rider_types.split(',').filter(Boolean).map(t => {
                  const riderTypeMap = { beginner: '初级骑手', intermediate: '中级骑手', advanced: '高级骑手' }
                  return <Tag key={t} color="red">{riderTypeMap[t] || t}</Tag>
                })}
              </Space>
            ) : '无'}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {horse.rest_periods?.length > 0 && (
        <Card title="休息期记录" className="card-section">
          <Table
            dataSource={horse.rest_periods}
            rowKey="id"
            pagination={false}
            size="small"
            columns={[
              { title: '开始日期', dataIndex: 'start_date', render: (v) => dayjs(v).format('YYYY-MM-DD') },
              { title: '结束日期', dataIndex: 'end_date', render: (v) => dayjs(v).format('YYYY-MM-DD') },
              { title: '原因', dataIndex: 'reason' },
            ]}
          />
        </Card>
      )}

      <Card
        title="健康记录"
        className="card-section"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAddHealth}>
            添加健康记录
          </Button>
        }
      >
        <Table
          columns={healthColumns}
          dataSource={horse.health_records || []}
          rowKey="id"
          pagination={{ pageSize: 5 }}
          size="small"
        />
      </Card>

      <Card title="维护记录" className="card-section">
        <Table
          dataSource={horse.maintenance_records || []}
          rowKey="id"
          pagination={{ pageSize: 5 }}
          size="small"
          columns={[
            {
              title: '类型', dataIndex: 'type',
              render: (v) => ({ horseshoe: '蹄铁保养', deworming: '驱虫', vaccine: '疫苗接种' }[v] || v),
            },
            { title: '上次日期', dataIndex: 'last_date', render: (v) => v ? dayjs(v).format('YYYY-MM-DD') : '-' },
            { title: '下次到期', dataIndex: 'next_due_date', render: (v) => v ? dayjs(v).format('YYYY-MM-DD') : '-' },
            {
              title: '状态', dataIndex: 'status',
              render: (v) => {
                const colors = { pending: 'gold', overdue: 'red', completed: 'green' }
                const texts = { pending: '待处理', overdue: '已逾期', completed: '已完成' }
                return <Tag color={colors[v]}>{texts[v] || v}</Tag>
              },
            },
            { title: '备注', dataIndex: 'notes' },
          ]}
        />
      </Card>

      <Modal
        title="添加健康记录"
        open={healthModalOpen}
        onOk={handleSubmitHealth}
        onCancel={() => setHealthModalOpen(false)}
        width={560}
      >
        <Form form={form} layout="vertical">
          <Form.Item label="记录日期" name="record_date" initialValue={dayjs()} rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Space style={{ display: 'flex' }}>
            <Form.Item label="体况评分(1-9)" name="body_condition_score" style={{ flex: 1 }}>
              <InputNumber min={1} max={9} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="体重(kg)" name="weight" style={{ flex: 1 }}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Space style={{ display: 'flex' }}>
            <Form.Item label="体温(°C)" name="temperature" style={{ flex: 1 }}>
              <InputNumber step={0.1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="心率(bpm)" name="heart_rate" style={{ flex: 1 }}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Form.Item label="用药" name="medication">
            <Input />
          </Form.Item>
          <Form.Item label="兽医" name="vet_name">
            <Input />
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
            <Input.TextArea rows={2} placeholder="例如：感冒康复" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default HorseDetail
