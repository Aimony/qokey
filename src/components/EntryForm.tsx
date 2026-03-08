import { useState } from 'react'
import {
  Form,
  Input,
  Button,
  Space,
  Modal,
  Select,
  Grid,
  DatePicker,
  Row,
  Col,
  Divider
} from 'antd'
import { EyeOutlined, EyeInvisibleOutlined, BlockOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { PasswordGenerator } from './PasswordGenerator'
import dayjs, { Dayjs } from 'dayjs'

const { TextArea } = Input

interface EntryFormProps {
  onSubmit: (data: {
    title: string
    username: string
    email: string
    password: string
    url?: string
    notes?: string
    folder_id?: string
    created_at?: number
  }) => Promise<void> | void
  onCancel: () => void
  initial?: {
    title?: string
    username?: string
    email?: string
    password?: string
    url?: string
    notes?: string
    folder_id?: string
    created_at?: number
  }
  folders?: { label: string; value: string }[]
  mode: 'add' | 'edit'
}

export function EntryForm({ onSubmit, onCancel, initial, folders, mode }: EntryFormProps) {
  const [form] = Form.useForm()
  const { t } = useTranslation()
  const [showGenerator, setShowGenerator] = useState(false)
  const { useBreakpoint } = Grid
  const screens = useBreakpoint()
  const isMobile = !screens.md

  const [open, setOpen] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const handleCancel = () => {
    setOpen(false)
  }

  const handleAfterClose = () => {
    onCancel()
  }

  const handleSubmit = async (values: any) => {
    setSubmitting(true)
    try {
      // Process created_at: convert Dayjs to Unix timestamp (seconds)
      let createdAt: number | undefined
      if (values.created_at) {
        createdAt = (values.created_at as Dayjs).unix()
      }

      await onSubmit({
        title: values.title.trim(),
        username: (values.username || '').trim(),
        email: (values.email || '').trim(),
        password: values.password,
        url: (values.url || '').trim() || undefined,
        notes: (values.notes || '').trim() || undefined,
        folder_id: values.folder_id || undefined,
        created_at: createdAt
      })
      setOpen(false)
    } catch (e) {
      // the parent should handle errors/toasts
      setSubmitting(false)
    }
  }

  return (
    <Modal
      title={
        <span style={{ color: 'var(--text-primary)', fontSize: isMobile ? '1.1rem' : '1.25rem' }}>
          {mode === 'add' ? t('form.title_add') : t('form.title_edit')}
        </span>
      }
      open={open}
      onCancel={handleCancel}
      afterClose={handleAfterClose}
      footer={null}
      width={isMobile ? '92%' : 580}
      centered
      destroyOnClose
      styles={{
        mask: { backdropFilter: 'blur(4px)' },
        body: { padding: isMobile ? '12px 16px' : '16px 24px' },
        header: { borderBottom: 'none', padding: isMobile ? '16px 16px 0' : '24px 24px 0' }
      }}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          title: initial?.title || '',
          username: initial?.username || '',
          email: initial?.email || '',
          password: initial?.password || '',
          url: initial?.url || '',
          notes: initial?.notes || '',
          folder_id: initial?.folder_id,
          created_at: initial?.created_at ? dayjs.unix(initial.created_at) : undefined
        }}
        onFinish={handleSubmit}
        className="ef-form-antd"
      >
        {/* 隐藏的输入框，防止浏览器自动填充 */}
        <div style={{ display: 'none' }}>
          <input type="text" name="dummy_username" />
          <input type="password" name="dummy_password" />
        </div>

        <Form.Item
          label={t('form.item_title')}
          name="title"
          rules={[{ required: true, message: t('form.item_title_req') }]}
        >
          <Input
            placeholder={t('form.item_title_ph')}
            size="large"
            autoComplete="new-password"
            spellCheck={false}
            autoFocus
          />
        </Form.Item>

        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item label={t('form.item_user')} name="username">
              <Input
                placeholder={t('form.item_user_ph')}
                size="large"
                autoComplete="new-password"
                spellCheck={false}
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item label={t('form.item_email', 'Email')} name="email">
              <Input
                placeholder={t('form.item_email_ph', 'mail@example.com')}
                size="large"
                autoComplete="new-password"
                spellCheck={false}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item label={t('form.item_pwd')} required>
          <Space.Compact style={{ width: '100%' }}>
            <Form.Item
              name="password"
              noStyle
              rules={[{ required: true, message: t('form.item_pwd_req') }]}
            >
              <Input.Password
                placeholder={t('form.item_pwd_ph')}
                size="large"
                autoComplete="new-password"
                spellCheck={false}
                iconRender={(visible) => (visible ? <EyeOutlined /> : <EyeInvisibleOutlined />)}
              />
            </Form.Item>
            <Button
              size="large"
              type="primary"
              icon={<BlockOutlined />}
              onClick={() => setShowGenerator(true)}
              title={t('form.item_pwd_btn')}
            />
          </Space.Compact>
        </Form.Item>

        <Form.Item label={t('form.item_url')} name="url">
          <Input
            placeholder={t('form.item_url_ph')}
            size="large"
            autoComplete="new-password"
            spellCheck={false}
          />
        </Form.Item>

        <Divider
          plain
          style={{ margin: '16px 0', borderColor: 'var(--border-color)', opacity: 0.6 }}
        >
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {t('form.section_secondary', '附加信息')}
          </span>
        </Divider>

        <Row gutter={16}>
          <Col xs={24} sm={folders && folders.length > 0 ? 12 : 24}>
            <Form.Item label={t('form.item_created_at')} name="created_at">
              <DatePicker
                showTime
                placeholder={t('form.item_created_at_ph')}
                size="large"
                style={{ width: '100%' }}
                format="YYYY-MM-DD HH:mm:ss"
              />
            </Form.Item>
          </Col>
          {folders && folders.length > 0 && (
            <Col xs={24} sm={12}>
              <Form.Item label={t('form.item_folder')} name="folder_id">
                <Select
                  allowClear
                  placeholder={t('form.item_folder_ph')}
                  options={folders}
                  size="large"
                />
              </Form.Item>
            </Col>
          )}
        </Row>

        <Form.Item label={t('form.item_notes')} name="notes">
          <TextArea
            placeholder={t('form.item_notes_ph')}
            rows={3}
            autoComplete="new-password"
            spellCheck={false}
          />
        </Form.Item>

        <Form.Item style={{ marginBottom: 0, marginTop: 24, textAlign: 'right' }}>
          <Space>
            <Button size="large" onClick={handleCancel}>
              {t('form.btn_cancel')}
            </Button>
            <Button size="large" type="primary" htmlType="submit" loading={submitting}>
              {mode === 'add' ? t('form.btn_save') : t('form.btn_update')}
            </Button>
          </Space>
        </Form.Item>
      </Form>

      {showGenerator && (
        <PasswordGenerator
          onUse={(pw) => {
            form.setFieldsValue({ password: pw })
            setShowGenerator(false)
          }}
          onClose={() => setShowGenerator(false)}
        />
      )}
    </Modal>
  )
}
