import React, { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import {
  Card,
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  message,
  Popconfirm,
  Tag,
  Avatar,
  Space as AntSpace
} from 'antd';
import {
  ArrowLeftOutlined,
  UserAddOutlined,
  DeleteOutlined
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import type { SpaceMember, MemberRole, SpaceType } from '@/types';
import { spaceApi } from '@/services/api';
import { authStore } from '@/stores/authStore';

const roleOptions: { label: string; value: MemberRole; color: string }[] = [
  { label: '管理员', value: 'admin', color: 'red' },
  { label: '编辑者', value: 'editor', color: 'orange' },
  { label: '只读', value: 'viewer', color: 'green' }
];

const Members: React.FC = observer(() => {
  const { spaceId } = useParams<{ spaceId: string }>();
  const [members, setMembers] = useState<SpaceMember[]>([]);
  const [space, setSpace] = useState<SpaceType | null>(null);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();
  const navigate = useNavigate();

  const loadData = async () => {
    if (!spaceId) return;
    setLoading(true);
    try {
      const [spaceData, membersData] = await Promise.all([
        spaceApi.getSpace(spaceId),
        spaceApi.getMembers(spaceId)
      ]);
      setSpace(spaceData);
      setMembers(membersData);
    } catch (error) {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [spaceId]);

  const handleAddMember = async (values: { email: string; role: MemberRole }) => {
    if (!spaceId) return;
    try {
      await spaceApi.addMember(spaceId, values);
      message.success('添加成功');
      setModalVisible(false);
      form.resetFields();
      loadData();
    } catch (error: any) {
      message.error(error.response?.data?.error || '添加失败');
    }
  };

  const handleUpdateRole = async (memberId: string, role: MemberRole) => {
    if (!spaceId) return;
    try {
      await spaceApi.updateMember(spaceId, memberId, role);
      message.success('角色更新成功');
      loadData();
    } catch (error: any) {
      message.error(error.response?.data?.error || '更新失败');
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!spaceId) return;
    try {
      await spaceApi.removeMember(spaceId, memberId);
      message.success('移除成功');
      loadData();
    } catch (error: any) {
      message.error(error.response?.data?.error || '移除失败');
    }
  };

  const isAdmin = space?.role === 'admin';

  const columns = [
    {
      title: '成员',
      dataIndex: 'user',
      key: 'user',
      render: (user: SpaceMember['user']) => (
        <AntSpace>
          <Avatar size="small" style={{ background: '#1890ff' }}>
            {user.username.charAt(0).toUpperCase()}
          </Avatar>
          <div>
            <div style={{ fontWeight: 500 }}>{user.username}</div>
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>{user.email}</div>
          </div>
        </AntSpace>
      )
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 150,
      render: (role: MemberRole, record: SpaceMember) => {
        const roleInfo = roleOptions.find((r) => r.value === role);
        return isAdmin && record.user.id !== authStore.user?.id ? (
          <Select
            value={role}
            size="small"
            style={{ width: 120 }}
            onChange={(newRole) => handleUpdateRole(record.id, newRole)}
          >
            {roleOptions.map((opt) => (
              <Select.Option key={opt.value} value={opt.value}>
                <Tag color={opt.color}>{opt.label}</Tag>
              </Select.Option>
            ))}
          </Select>
        ) : (
          <Tag color={roleInfo?.color}>{roleInfo?.label}</Tag>
        );
      }
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: any, record: SpaceMember) =>
        isAdmin && record.user.id !== authStore.user?.id ? (
          <Popconfirm
            title="确认移除该成员？"
            onConfirm={() => handleRemoveMember(record.id)}
            okText="移除"
            okType="danger"
            cancelText="取消"
          >
            <Button type="text" danger size="small" icon={<DeleteOutlined />}>
              移除
            </Button>
          </Popconfirm>
        ) : null
    }
  ];

  return (
    <div style={{ padding: 24, maxWidth: 1000, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 24 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate(`/spaces/${spaceId}`)}
          style={{ marginRight: 16 }}
        >
          返回
        </Button>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>
            {space?.icon} {space?.name} - 成员管理
          </h1>
          <p style={{ color: '#8c8c8c', margin: '4px 0 0' }}>
            管理空间成员及其权限
          </p>
        </div>
      </div>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <span style={{ color: '#8c8c8c' }}>
            共 {members.length} 位成员
          </span>
          {isAdmin && (
            <Button
              type="primary"
              icon={<UserAddOutlined />}
              onClick={() => setModalVisible(true)}
            >
              添加成员
            </Button>
          )}
        </div>

        <Table
          columns={columns}
          dataSource={members}
          rowKey="id"
          loading={loading}
          pagination={false}
        />
      </Card>

      <Modal
        title="添加成员"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleAddMember}>
          <Form.Item
            name="email"
            label="用户邮箱"
            rules={[{ required: true, message: '请输入用户邮箱' }, { type: 'email', message: '请输入有效的邮箱地址' }]}
          >
            <Input placeholder="输入要添加的用户邮箱" />
          </Form.Item>

          <Form.Item
            name="role"
            label="角色"
            initialValue="viewer"
            rules={[{ required: true, message: '请选择角色' }]}
          >
            <Select>
              {roleOptions.map((opt) => (
                <Select.Option key={opt.value} value={opt.value}>
                  <Tag color={opt.color}>{opt.label}</Tag>
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Button style={{ marginRight: 8 }} onClick={() => setModalVisible(false)}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              添加
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
});

export default Members;
