import React, { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import {
  Card,
  Button,
  Modal,
  Form,
  Input,
  ColorPicker,
  message,
  Empty,
  Popconfirm,
  Dropdown,
  MenuProps
} from 'antd';
import {
  PlusOutlined,
  SettingOutlined,
  DeleteOutlined,
  UserOutlined,
  TeamOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import type { Space } from '@/types';
import { spaceApi } from '@/services/api';
import { authStore } from '@/stores/authStore';

const iconOptions = ['📁', '💻', '📋', '📊', '📖', '🎨', '🚀', '⚙️', '📱', '🔧', '📝', '🎯'];

const Spaces: React.FC = observer(() => {
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingSpace, setEditingSpace] = useState<Space | null>(null);
  const [form] = Form.useForm();
  const navigate = useNavigate();

  const loadSpaces = async () => {
    setLoading(true);
    try {
      const data = await spaceApi.getSpaces();
      setSpaces(data);
    } catch (error) {
      message.error('获取空间列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSpaces();
  }, []);

  const handleCreate = async (values: any) => {
    try {
      const color = values.color?.toHexString() || '#1890ff';
      if (editingSpace) {
        await spaceApi.updateSpace(editingSpace.id, {
          name: values.name,
          description: values.description,
          icon: values.icon,
          color
        });
        message.success('更新成功');
      } else {
        await spaceApi.createSpace({
          name: values.name,
          description: values.description,
          icon: values.icon,
          color
        });
        message.success('创建成功');
      }
      setModalVisible(false);
      form.resetFields();
      setEditingSpace(null);
      loadSpaces();
    } catch (error: any) {
      message.error(error.response?.data?.error || '操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await spaceApi.deleteSpace(id);
      message.success('删除成功');
      loadSpaces();
    } catch (error: any) {
      message.error(error.response?.data?.error || '删除失败');
    }
  };

  const openEditModal = (space: Space) => {
    setEditingSpace(space);
    form.setFieldsValue({
      name: space.name,
      description: space.description,
      icon: space.icon,
      color: space.color
    });
    setModalVisible(true);
  };

  const getRoleBadge = (role: string) => {
    const colors: Record<string, string> = {
      admin: 'red',
      editor: 'orange',
      viewer: 'green'
    };
    const labels: Record<string, string> = {
      admin: '管理员',
      editor: '编辑者',
      viewer: '只读'
    };
    return (
      <span
        style={{
          display: 'inline-block',
          padding: '2px 8px',
          borderRadius: 10,
          fontSize: 12,
          background: role === 'admin' ? '#fff1f0' : role === 'editor' ? '#fff7e6' : '#f6ffed',
          color: role === 'admin' ? '#ff4d4f' : role === 'editor' ? '#fa8c16' : '#52c41a'
        }}
      >
        {labels[role]}
      </span>
    );
  };

  return (
    <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0 }}>我的空间</h1>
          <p style={{ color: '#8c8c8c', margin: '8px 0 0' }}>
            欢迎回来，{authStore.user?.username}！选择一个空间开始工作
          </p>
        </div>
        <Button
          type="primary"
          size="large"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditingSpace(null);
            form.resetFields();
            form.setFieldsValue({ icon: '📁', color: '#1890ff' });
            setModalVisible(true);
          }}
        >
          新建空间
        </Button>
      </div>

      {spaces.length === 0 ? (
        <Empty
          description="暂无空间"
          style={{ padding: '100px 0' }}
        >
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingSpace(null);
              form.resetFields();
              form.setFieldsValue({ icon: '📁', color: '#1890ff' });
              setModalVisible(true);
            }}
          >
            创建第一个空间
          </Button>
        </Empty>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 16
          }}
        >
          {spaces.map((space) => {
            const menuItems: MenuProps['items'] = [
              {
                key: 'edit',
                label: '编辑空间',
                icon: <SettingOutlined />,
                disabled: space.role !== 'admin',
                onClick: () => openEditModal(space)
              },
              {
                key: 'members',
                label: '成员管理',
                icon: <TeamOutlined />,
                onClick: () => navigate(`/spaces/${space.id}/members`)
              },
              { type: 'divider' },
              {
                key: 'delete',
                label: '删除空间',
                icon: <DeleteOutlined />,
                disabled: space.role !== 'admin',
                danger: true,
                onClick: () => handleDelete(space.id)
              }
            ];

            return (
              <Dropdown
                key={space.id}
                menu={{ items: menuItems }}
                trigger={['contextMenu']}
              >
                <Card
                  hoverable
                  style={{
                    borderRadius: 12,
                    border: 'none',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
                    cursor: 'pointer'
                  }}
                  bodyStyle={{ padding: 20 }}
                  onClick={() => navigate(`/spaces/${space.id}`)}
                  cover={
                    <div
                      style={{
                        height: 80,
                        background: `linear-gradient(135deg, ${space.color} 0%, ${space.color}cc 100%)`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 40
                      }}
                    >
                      {space.icon}
                    </div>
                  }
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h3
                        style={{
                          fontSize: 18,
                          fontWeight: 600,
                          margin: '0 0 8px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {space.name}
                      </h3>
                      <p
                        style={{
                          color: '#8c8c8c',
                          fontSize: 13,
                          margin: 0,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          minHeight: 36
                        }}
                      >
                        {space.description || '暂无描述'}
                      </p>
                    </div>
                  </div>
                  <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {getRoleBadge(space.role)}
                    <span style={{ fontSize: 12, color: '#bfbfbf' }}>
                      {new Date(space.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </Card>
              </Dropdown>
            );
          })}
        </div>
      )}

      <Modal
        title={editingSpace ? '编辑空间' : '新建空间'}
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          setEditingSpace(null);
          form.resetFields();
        }}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item
            name="name"
            label="空间名称"
            rules={[{ required: true, message: '请输入空间名称' }]}
          >
            <Input placeholder="输入空间名称" />
          </Form.Item>

          <Form.Item
            name="description"
            label="空间描述"
          >
            <Input.TextArea rows={3} placeholder="输入空间描述（可选）" />
          </Form.Item>

          <Form.Item name="icon" label="选择图标">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8,
                padding: 8,
                border: '1px solid #d9d9d9',
                borderRadius: 6
              }}
            >
              {iconOptions.map((icon) => (
                <div
                  key={icon}
                  onClick={() => form.setFieldValue('icon', icon)}
                  style={{
                    width: 36,
                    height: 36,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                    borderRadius: 6,
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    background: form.getFieldValue('icon') === icon ? '#e6f7ff' : 'transparent',
                    border: form.getFieldValue('icon') === icon ? '1px solid #1890ff' : '1px solid transparent'
                  }}
                >
                  {icon}
                </div>
              ))}
            </div>
          </Form.Item>

          <Form.Item name="color" label="主题颜色">
            <ColorPicker showText />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Button
              style={{ marginRight: 8 }}
              onClick={() => {
                setModalVisible(false);
                setEditingSpace(null);
                form.resetFields();
              }}
            >
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              {editingSpace ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
});

export default Spaces;
