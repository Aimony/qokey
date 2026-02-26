import { useState } from 'react'
import { Form, Input, Button, Space, Typography, Select } from 'antd'
import { EyeOutlined, EyeInvisibleOutlined, BlockOutlined } from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { PasswordGenerator } from './PasswordGenerator'
import './EntryForm.css'

const { Title } = Typography
const { TextArea } = Input

interface EntryFormProps {
  onSubmit: (data: {
    title: string
    username: string
    password: string
    url?: string
    notes?: string
    folder_id?: string
  }) => void
  onCancel: () => void
  initial?: {
    title?: string
    username?: string
    password?: string
    url?: string
    notes?: string
    folder_id?: string
  }
  folders?: { label: string; value: string }[]
  mode: 'add' | 'edit'
}

export function EntryForm({ onSubmit, onCancel, initial, folders, mode }: EntryFormProps) {
  const [form] = Form.useForm()
  const { t } = useTranslation()
  const [showGenerator, setShowGenerator] = useState(false)

  const handleSubmit = (values: any) => {
    onSubmit({
      title: values.title.trim(),
      username: (values.username || '').trim(),
      password: values.password,
      url: (values.url || '').trim() || undefined,
      notes: (values.notes || '').trim() || undefined,
      folder_id: values.folder_id || undefined
    })
  }

  return (
    <div className="ef-container animate-fade-in">
      <Title level={3} className="ef-title">
        {mode === 'add' ? t('form.title_add') : t('form.title_edit')}
      </Title>

      <Form
        form={form}
        layout="vertical"
        initialValues={initial || { title: '', username: '', password: '', url: '', notes: '' }}
        onFinish={handleSubmit}
        className="ef-form-antd"
      >
        <Form.Item
          label={t('form.item_title')}
          name="title"
          rules={[{ required: true, message: t('form.item_title_req') }]}
        >
          <Input placeholder={t('form.item_title_ph')} size="large" autoComplete="off" spellCheck={false} />
        </Form.Item>

        <Form.Item label={t('form.item_user')} name="username">
          <Input
            placeholder={t('form.item_user_ph')}
            size="large"
            autoComplete="off"
            spellCheck={false}
          />
        </Form.Item>

        <Form.Item
          label={t('form.item_pwd')}
          name="password"
          rules={[{ required: true, message: t('form.item_pwd_req') }]}
        >
          <Space.Compact style={{ width: '100%' }}>
            <Input.Password
              placeholder={t('form.item_pwd_ph')}
              size="large"
              autoComplete="new-password"
              spellCheck={false}
              iconRender={(visible) => (visible ? <EyeOutlined /> : <EyeInvisibleOutlined />)}
            />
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
            autoComplete="off"
            spellCheck={false}
          />
        </Form.Item>

        <Form.Item label={t('form.item_notes')} name="notes">
          <TextArea
            placeholder={t('form.item_notes_ph')}
            rows={4}
            autoComplete="off"
            spellCheck={false}
          />
        </Form.Item>

        {folders && folders.length > 0 && (
          <Form.Item label={t('form.item_folder')} name="folder_id">
            <Select
              allowClear
              placeholder={t('form.item_folder_ph')}
              options={folders}
              size="large"
            />
          </Form.Item>
        )}

        <Form.Item style={{ marginBottom: 0, marginTop: 24, textAlign: 'right' }}>
          <Space>
            <Button size="large" onClick={onCancel}>
              {t('form.btn_cancel')}
            </Button>
            <Button size="large" type="primary" htmlType="submit">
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
    </div>
  )
}
