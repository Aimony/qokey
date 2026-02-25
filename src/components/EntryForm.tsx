import { useState } from 'react';
import { Form, Input, Button, Space, Typography } from 'antd';
import { EyeOutlined, EyeInvisibleOutlined, BlockOutlined } from '@ant-design/icons';
import { PasswordGenerator } from './PasswordGenerator';
import './EntryForm.css';

const { Title } = Typography;
const { TextArea } = Input;

interface EntryFormProps {
    onSubmit: (data: {
        title: string;
        username: string;
        password: string;
        url?: string;
        notes?: string;
    }) => void;
    onCancel: () => void;
    initial?: {
        title: string;
        username: string;
        password: string;
        url?: string;
        notes?: string;
    };
    mode: 'add' | 'edit';
}

export function EntryForm({ onSubmit, onCancel, initial, mode }: EntryFormProps) {
    const [form] = Form.useForm();
    const [showGenerator, setShowGenerator] = useState(false);

    const handleSubmit = (values: any) => {
        onSubmit({
            title: values.title.trim(),
            username: (values.username || '').trim(),
            password: values.password,
            url: (values.url || '').trim() || undefined,
            notes: (values.notes || '').trim() || undefined,
        });
    };

    return (
        <div className="ef-container animate-fade-in">
            <Title level={3} className="ef-title">
                {mode === 'add' ? 'Add New Entry' : 'Edit Entry'}
            </Title>

            <Form
                form={form}
                layout="vertical"
                initialValues={initial || { title: '', username: '', password: '', url: '', notes: '' }}
                onFinish={handleSubmit}
                className="ef-form-antd"
            >
                <Form.Item
                    label="Title"
                    name="title"
                    rules={[{ required: true, message: 'Title is required' }]}
                >
                    <Input placeholder="e.g. GitHub" size="large" autoComplete="off" spellCheck={false} />
                </Form.Item>

                <Form.Item
                    label="Username / Email"
                    name="username"
                >
                    <Input placeholder="user@example.com" size="large" autoComplete="off" spellCheck={false} />
                </Form.Item>

                <Form.Item
                    label="Password"
                    name="password"
                    rules={[{ required: true, message: 'Password is required' }]}
                >
                    <Space.Compact style={{ width: '100%' }}>
                        <Input.Password
                            placeholder="Enter password"
                            size="large"
                            autoComplete="new-password"
                            spellCheck={false}
                            iconRender={visible => (visible ? <EyeOutlined /> : <EyeInvisibleOutlined />)}
                        />
                        <Button
                            size="large"
                            type="primary"
                            icon={<BlockOutlined />}
                            onClick={() => setShowGenerator(true)}
                            title="Generate password"
                        />
                    </Space.Compact>
                </Form.Item>

                <Form.Item
                    label="URL"
                    name="url"
                >
                    <Input placeholder="https://example.com" size="large" autoComplete="off" spellCheck={false} />
                </Form.Item>

                <Form.Item
                    label="Notes"
                    name="notes"
                >
                    <TextArea placeholder="Optional notes..." rows={4} autoComplete="off" spellCheck={false} />
                </Form.Item>

                <Form.Item style={{ marginBottom: 0, marginTop: 24, textAlign: 'right' }}>
                    <Space>
                        <Button size="large" onClick={onCancel}>Cancel</Button>
                        <Button size="large" type="primary" htmlType="submit">
                            {mode === 'add' ? 'Save Entry' : 'Update'}
                        </Button>
                    </Space>
                </Form.Item>
            </Form>

            {showGenerator && (
                <PasswordGenerator
                    onUse={(pw) => {
                        form.setFieldsValue({ password: pw });
                        setShowGenerator(false);
                    }}
                    onClose={() => setShowGenerator(false)}
                />
            )}
        </div>
    );
}
