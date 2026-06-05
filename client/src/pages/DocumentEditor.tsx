import React, { useEffect, useState, useCallback } from 'react';
import { observer } from 'mobx-react-lite';
import {
  Layout,
  Button,
  Modal,
  List,
  Avatar,
  Tag,
  Empty,
  Spin,
  Space as AntSpace,
  Tooltip,
  message,
  Popconfirm,
  Select
} from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  HistoryOutlined,
  SaveOutlined,
  ArrowLeftOutlined,
  RollbackOutlined,
  DiffOutlined,
  UserOutlined,
  FileTextOutlined,
  SearchOutlined,
  TeamOutlined,
  LogoutOutlined
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import type { DocumentDetail, DocumentVersion, VersionDiff, SpaceType } from '@/types';
import { spaceApi, documentApi, diffApi, searchApi } from '@/services/api';
import { authStore } from '@/stores/authStore';
import { documentStore } from '@/stores/documentStore';
import DocumentTree from '@/components/DocumentTree/DocumentTree';
import RichTextEditor from '@/components/RichTextEditor/RichTextEditor';
import VersionDiffViewer from '@/components/VersionDiffViewer';

const { Header, Sider, Content } = Layout;

const DocumentEditor: React.FC = observer(() => {
  const { spaceId, docId } = useParams<{ spaceId: string; docId: string }>();
  const [space, setSpace] = useState<SpaceType | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(docId || null);
  const [document, setDocument] = useState<DocumentDetail | null>(null);
  const [versions, setVersions] = useState<DocumentVersion[]>([]);
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const [diffModalVisible, setDiffModalVisible] = useState(false);
  const [versionDiff, setVersionDiff] = useState<VersionDiff | null>(null);
  const [compareOldVersion, setCompareOldVersion] = useState<string | undefined>();
  const [compareNewVersion, setCompareNewVersion] = useState<string | undefined>();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchDropdownVisible, setSearchDropdownVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [manualSaveLoading, setManualSaveLoading] = useState(false);
  const navigate = useNavigate();

  const canEdit = space?.role === 'admin' || space?.role === 'editor';

  useEffect(() => {
    const loadSpace = async () => {
      if (!spaceId) return;
      try {
        const data = await spaceApi.getSpace(spaceId);
        setSpace(data);
      } catch (error) {
        message.error('加载空间信息失败');
      }
    };
    loadSpace();
  }, [spaceId]);

  useEffect(() => {
    if (docId) {
      setSelectedDocId(docId);
    }
  }, [docId]);

  useEffect(() => {
    const loadDocument = async () => {
      if (!selectedDocId) {
        setDocument(null);
        return;
      }
      setLoading(true);
      try {
        const data = await documentApi.getDocument(selectedDocId);
        setDocument(data);
        if (data.type === 'document') {
          const versionsData = await documentApi.getVersions(selectedDocId);
          setVersions(versionsData);
        }
      } catch (error) {
        message.error('加载文档失败');
      } finally {
        setLoading(false);
      }
    };
    loadDocument();
  }, [selectedDocId]);

  const handleSelectDoc = (id: string) => {
    setSelectedDocId(id);
    if (spaceId) {
      navigate(`/spaces/${spaceId}/${id}`);
    }
  };

  const handleContentChange = useCallback(
    (content: string) => {
      if (document) {
        setDocument({ ...document, content });
      }
    },
    [document]
  );

  const handleAutoSave = useCallback(async () => {
    if (!document || !canEdit) return;
    try {
      await documentApi.updateDocument(document.id, {
        content: document.content,
        name: document.name,
        createVersion: false
      });
    } catch (error) {
      console.error('Auto save failed:', error);
    }
  }, [document, canEdit]);

  const handleManualSave = async () => {
    if (!document || !canEdit) return;
    setManualSaveLoading(true);
    try {
      await documentStore.updateDocument(document.id, {
        content: document.content,
        name: document.name,
        createVersion: true
      });
      const versionsData = await documentApi.getVersions(document.id);
      setVersions(versionsData);
      message.success('保存成功，已创建新版本');
    } catch (error) {
      message.error('保存失败');
    } finally {
      setManualSaveLoading(false);
    }
  };

  const handleShowHistory = () => {
    setHistoryModalVisible(true);
  };

  const handleShowDiff = async (oldVersionId?: string, newVersionId?: string) => {
    if (!document) return;
    setLoading(true);
    try {
      const diff = await diffApi.compare(document.id, oldVersionId, newVersionId);
      setVersionDiff(diff);
      setDiffModalVisible(true);
    } catch (error) {
      message.error('对比失败');
    } finally {
      setLoading(false);
    }
  };

  const handleRollback = async (versionId: string) => {
    if (!document) return;
    Modal.confirm({
      title: '确认回滚',
      content: '回滚将创建一个新版本，内容恢复为选中版本的内容。是否继续？',
      okText: '确认回滚',
      cancelText: '取消',
      onOk: async () => {
        try {
          await documentApi.rollbackVersion(document.id, versionId);
          const [docData, versionsData] = await Promise.all([
            documentApi.getDocument(document.id),
            documentApi.getVersions(document.id)
          ]);
          setDocument(docData);
          setVersions(versionsData);
          message.success('回滚成功');
          setHistoryModalVisible(false);
        } catch (error) {
          message.error('回滚失败');
        }
      }
    });
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      setSearchDropdownVisible(false);
      return;
    }
    try {
      const results = await searchApi.search(query, spaceId);
      setSearchResults(results);
      setSearchDropdownVisible(true);
    } catch (error) {
      console.error('Search failed:', error);
    }
  };

  const handleSearchSelect = (result: any) => {
    setSearchDropdownVisible(false);
    setSearchQuery('');
    navigate(`/spaces/${result.spaceId}/${result.id}`);
  };

  const handleLogout = () => {
    authStore.logout();
    navigate('/login');
  };

  return (
    <Layout style={{ height: '100vh' }}>
      <Header
        style={{
          background: '#fff',
          padding: '0 16px',
          borderBottom: '1px solid #f0f0f0',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          height: 56
        }}
      >
        <Button
          type="text"
          icon={sidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            cursor: 'pointer'
          }}
          onClick={() => navigate('/')}
        >
          <span style={{ fontSize: 24 }}>{space?.icon || '📚'}</span>
          <span style={{ fontSize: 16, fontWeight: 600, color: space?.color || '#1890ff' }}>
            {space?.name || '文档系统'}
          </span>
        </div>

        <div style={{ flex: 1, maxWidth: 400, position: 'relative' }}>
          <div style={{ position: 'relative' }}>
            <SearchOutlined
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#bfbfbf'
              }}
            />
            <input
              type="text"
              placeholder="搜索文档..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              onFocus={() => searchQuery && setSearchDropdownVisible(true)}
              style={{
                width: '100%',
                height: 36,
                padding: '0 12px 0 36px',
                border: '1px solid #d9d9d9',
                borderRadius: 18,
                outline: 'none',
                fontSize: 14
              }}
            />
          </div>

          {searchDropdownVisible && searchResults.length > 0 && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                background: '#fff',
                borderRadius: 8,
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.12)',
                zIndex: 1000,
                maxHeight: 400,
                overflowY: 'auto',
                marginTop: 4
              }}
            >
              {searchResults.map((result) => (
                <div
                  key={result.id}
                  onClick={() => handleSearchSelect(result)}
                  style={{
                    padding: 12,
                    cursor: 'pointer',
                    borderBottom: '1px solid #f0f0f0',
                    transition: 'background 0.15s'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#fafafa')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 4
                    }}
                  >
                    <span style={{ fontSize: 16 }}>{result.space.icon}</span>
                    <span
                      dangerouslySetInnerHTML={{ __html: result.highlightedName }}
                      style={{ fontWeight: 500 }}
                    />
                    <Tag
                      style={{
                        marginLeft: 'auto',
                        background: `${result.space.color}15`,
                        color: result.space.color,
                        border: 'none'
                      }}
                    >
                      {result.space.name}
                    </Tag>
                  </div>
                  <div
                    dangerouslySetInnerHTML={{ __html: result.highlightedContent }}
                    style={{
                      fontSize: 12,
                      color: '#8c8c8c',
                      lineHeight: 1.6,
                      paddingLeft: 28
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <AntSpace>
          {spaceId && (
            <Tooltip title="成员管理">
              <Button
                type="text"
                icon={<TeamOutlined />}
                onClick={() => navigate(`/spaces/${spaceId}/members`)}
              />
            </Tooltip>
          )}

          <Tooltip title="退出登录">
            <Button type="text" icon={<LogoutOutlined />} onClick={handleLogout} />
          </Tooltip>

          <Avatar
            style={{ background: '#1890ff', cursor: 'pointer' }}
            icon={<UserOutlined />}
            onClick={() => {}}
          >
            {authStore.user?.username.charAt(0).toUpperCase()}
          </Avatar>
        </AntSpace>
      </Header>

      <Layout>
        <Sider
          width={280}
          collapsible
          collapsed={sidebarCollapsed}
          collapsedWidth={0}
          trigger={null}
          style={{
            background: '#fff',
            borderRight: '1px solid #f0f0f0',
            overflow: 'hidden'
          }}
        >
          <div
            style={{
              padding: '12px 16px',
              borderBottom: '1px solid #f0f0f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <span style={{ fontWeight: 500 }}>文档树</span>
            <AntSpace size="small">
              <Tooltip title="返回空间列表">
                <Button
                  type="text"
                  size="small"
                  icon={<ArrowLeftOutlined />}
                  onClick={() => navigate('/')}
                />
              </Tooltip>
            </AntSpace>
          </div>

          {spaceId && (
            <DocumentTree
              spaceId={spaceId}
              selectedDocId={selectedDocId}
              onSelect={handleSelectDoc}
            />
          )}
        </Sider>

        <Content
          style={{
            background: '#f5f5f5',
            padding: 24,
            overflowY: 'auto'
          }}
        >
          {loading && !document ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 100 }}>
              <Spin size="large" />
            </div>
          ) : !document ? (
            <div
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#8c8c8c'
              }}
            >
              <FileTextOutlined style={{ fontSize: 64, marginBottom: 16, opacity: 0.3 }} />
              <p style={{ fontSize: 16 }}>请选择或创建一个文档</p>
              <p style={{ fontSize: 13 }}>在左侧文档树中右键可新建文档或文件夹</p>
            </div>
          ) : document.type === 'folder' ? (
            <div
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#8c8c8c'
              }}
            >
              <div style={{ fontSize: 64, marginBottom: 16, opacity: 0.5 }}>📁</div>
              <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>{document.name}</h2>
              <p style={{ fontSize: 14 }}>这是一个文件夹，在左侧树中点击展开查看子文档</p>
            </div>
          ) : (
            <div style={{ maxWidth: 1000, margin: '0 auto' }}>
              <div
                style={{
                  background: '#fff',
                  borderRadius: 12,
                  padding: 20,
                  marginBottom: 16,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <h1
                    style={{
                      fontSize: 24,
                      fontWeight: 600,
                      margin: 0,
                      marginBottom: 4
                    }}
                  >
                    {document.name}
                  </h1>
                  <div style={{ color: '#8c8c8c', fontSize: 13 }}>
                    创建者: {document.creator?.username || '未知'}
                    {' · '}
                    更新时间: {dayjs(document.updatedAt).format('YYYY-MM-DD HH:mm')}
                    {' · '}
                    版本: v{versions.length > 0 ? versions[0].version : 1}
                  </div>
                </div>

                <AntSpace>
                  <Button
                    icon={<HistoryOutlined />}
                    onClick={handleShowHistory}
                    disabled={versions.length === 0}
                  >
                    版本历史 ({versions.length})
                  </Button>

                  {canEdit && (
                    <Button
                      type="primary"
                      icon={<SaveOutlined />}
                      onClick={handleManualSave}
                      loading={manualSaveLoading}
                    >
                      保存版本
                    </Button>
                  )}
                </AntSpace>
              </div>

              {canEdit ? (
                <RichTextEditor
                  content={document.content}
                  onChange={handleContentChange}
                  autoSave
                  onAutoSave={handleAutoSave}
                  placeholder="开始编写文档内容..."
                />
              ) : (
                <div style={{ background: '#fff', borderRadius: 12, overflow: 'hidden' }}>
                  <div
                    style={{
                      padding: '8px 16px',
                      background: '#fafafa',
                      borderBottom: '1px solid #f0f0f0',
                      color: '#8c8c8c',
                      fontSize: 13
                    }}
                  >
                    只读模式 - 您没有编辑权限
                  </div>
                  <RichTextEditor
                    content={document.content}
                    onChange={() => {}}
                    readOnly
                  />
                </div>
              )}
            </div>
          )}
        </Content>
      </Layout>

      <Modal
        title="版本历史"
        open={historyModalVisible}
        onCancel={() => setHistoryModalVisible(false)}
        width={700}
        footer={null}
        destroyOnClose
      >
        {versions.length === 0 ? (
          <Empty description="暂无版本记录" />
        ) : (
          <List
            dataSource={versions}
            renderItem={(version, index) => (
              <List.Item
                actions={[
                  <Button
                    key="diff"
                    type="text"
                    size="small"
                    icon={<DiffOutlined />}
                    onClick={() => handleShowDiff(
                      versions[index + 1]?.id,
                      version.id
                    )}
                  >
                    对比
                  </Button>,
                  <Popconfirm
                    key="rollback"
                    title="确认回滚到此版本？"
                    onConfirm={() => handleRollback(version.id)}
                    okText="确认回滚"
                    cancelText="取消"
                    disabled={!canEdit || index === 0}
                  >
                    <Button
                      type="text"
                      size="small"
                      danger
                      icon={<RollbackOutlined />}
                      disabled={!canEdit || index === 0}
                    >
                      回滚
                    </Button>
                  </Popconfirm>
                ]}
              >
                <List.Item.Meta
                  avatar={
                    <Avatar style={{ background: '#1890ff' }}>
                      {version.creator?.username?.charAt(0).toUpperCase() || 'U'}
                    </Avatar>
                  }
                  title={
                    <AntSpace>
                      <strong>v{version.version}</strong>
                      <span style={{ color: 'rgba(0, 0, 0, 0.65)' }}>{version.name}</span>
                      {index === 0 && <Tag color="green">当前</Tag>}
                    </AntSpace>
                  }
                  description={
                    <span style={{ color: '#8c8c8c', fontSize: 12 }}>
                      {version.creator?.username || '未知'}
                      {' · '}
                      {dayjs(version.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                    </span>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Modal>

      <Modal
        title="版本对比"
        open={diffModalVisible}
        onCancel={() => setDiffModalVisible(false)}
        width={900}
        footer={[
          <div key="selectors" style={{ flex: 1, textAlign: 'left' }}>
            <Select
              placeholder="选择旧版本"
              style={{ width: 200, marginRight: 8 }}
              value={compareOldVersion}
              onChange={setCompareOldVersion}
              allowClear
            >
              {versions.map((v) => (
                <Select.Option key={v.id} value={v.id}>
                  v{v.version} - {v.name}
                </Select.Option>
              ))}
            </Select>
            <span style={{ margin: '0 8px', color: '#8c8c8c' }}>与</span>
            <Select
              placeholder="选择新版本"
              style={{ width: 200, marginRight: 8 }}
              value={compareNewVersion}
              onChange={setCompareNewVersion}
            >
              {versions.map((v) => (
                <Select.Option key={v.id} value={v.id}>
                  v{v.version} - {v.name}
                </Select.Option>
              ))}
            </Select>
            <Button
              type="primary"
              size="small"
              onClick={() => handleShowDiff(compareOldVersion, compareNewVersion)}
            >
              对比
            </Button>
          </div>,
          <Button key="close" onClick={() => setDiffModalVisible(false)}>
            关闭
          </Button>
        ]}
        destroyOnClose
      >
        {versionDiff && <VersionDiffViewer diff={versionDiff} />}
      </Modal>
    </Layout>
  );
});

export default DocumentEditor;
