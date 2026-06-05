import express from 'express';
import cors from 'cors';
import sequelize from './database';
import { User, Space, SpaceMember, Document, DocumentVersion } from './models';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

import authRoutes from './routes/auth';
import spaceRoutes from './routes/spaces';
import documentRoutes from './routes/documents';
import searchRoutes from './routes/search';
import diffRoutes from './routes/diff';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/spaces', spaceRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/diff', diffRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Documentation API is running' });
});

const initializeDatabase = async () => {
  try {
    await sequelize.sync({ force: false });
    console.log('Database synchronized');

    const existingUsers = await User.count();
    if (existingUsers === 0) {
      console.log('Creating demo user...');
      
      const hashedPassword = await bcrypt.hash('123456', 10);
      const demoUser = await User.create({
        id: uuidv4(),
        username: 'demo',
        email: 'demo@example.com',
        password: hashedPassword
      });

      const techSpaceId = uuidv4();
      const productSpaceId = uuidv4();
      const operationSpaceId = uuidv4();

      await Space.bulkCreate([
        {
          id: techSpaceId,
          name: '技术文档',
          description: '团队技术文档、架构设计、API文档等',
          icon: '💻',
          color: '#1890ff',
          createdBy: demoUser.id
        },
        {
          id: productSpaceId,
          name: '产品文档',
          description: '产品需求、PRD、原型说明等',
          icon: '📋',
          color: '#52c41a',
          createdBy: demoUser.id
        },
        {
          id: operationSpaceId,
          name: '运营手册',
          description: '运营流程、活动方案、数据报告等',
          icon: '📊',
          color: '#fa8c16',
          createdBy: demoUser.id
        }
      ]);

      await SpaceMember.bulkCreate([
        { id: uuidv4(), spaceId: techSpaceId, userId: demoUser.id, role: 'admin' },
        { id: uuidv4(), spaceId: productSpaceId, userId: demoUser.id, role: 'admin' },
        { id: uuidv4(), spaceId: operationSpaceId, userId: demoUser.id, role: 'admin' }
      ]);

      const techDocId = uuidv4();
      const apiDocId = uuidv4();
      const architectureDocId = uuidv4();
      const frontendFolderId = uuidv4();
      const backendFolderId = uuidv4();

      await Document.bulkCreate([
        {
          id: techDocId,
          spaceId: techSpaceId,
          parentId: null,
          name: '欢迎使用文档系统',
          type: 'document',
          content: JSON.stringify({
            type: 'doc',
            content: [
              {
                type: 'heading',
                attrs: { level: 1 },
                content: [{ type: 'text', text: '欢迎使用技术文档管理系统' }]
              },
              {
                type: 'paragraph',
                content: [{ type: 'text', text: '这是一个功能强大的文档管理平台，支持：' }]
              },
              {
                type: 'bulletList',
                content: [
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '无限层级的文档树结构' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '拖拽排序和移动文档' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '富文本编辑，支持多种格式' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '版本历史和差异对比' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '细粒度的权限管理' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '全文搜索功能' }] }] }
                ]
              }
            ]
          }),
          order: 0,
          createdBy: demoUser.id,
          updatedBy: demoUser.id
        },
        {
          id: frontendFolderId,
          spaceId: techSpaceId,
          parentId: null,
          name: '前端开发',
          type: 'folder',
          content: '',
          order: 1,
          createdBy: demoUser.id,
          updatedBy: demoUser.id
        },
        {
          id: backendFolderId,
          spaceId: techSpaceId,
          parentId: null,
          name: '后端开发',
          type: 'folder',
          content: '',
          order: 2,
          createdBy: demoUser.id,
          updatedBy: demoUser.id
        },
        {
          id: apiDocId,
          spaceId: techSpaceId,
          parentId: backendFolderId,
          name: 'API 接口文档',
          type: 'document',
          content: JSON.stringify({
            type: 'doc',
            content: [
              {
                type: 'heading',
                attrs: { level: 1 },
                content: [{ type: 'text', text: 'API 接口文档' }]
              },
              {
                type: 'heading',
                attrs: { level: 2 },
                content: [{ type: 'text', text: '认证接口' }]
              },
              {
                type: 'codeBlock',
                attrs: { language: 'javascript' },
                content: [{ type: 'text', text: '// POST /api/auth/login\n{\n  email: "demo@example.com",\n  password: "123456"\n}' }]
              },
              {
                type: 'table',
                content: [
                  {
                    type: 'tableRow',
                    content: [
                      { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '方法' }] }] },
                      { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '路径' }] }] },
                      { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '说明' }] }] }
                    ]
                  },
                  {
                    type: 'tableRow',
                    content: [
                      { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'POST' }] }] },
                      { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '/api/auth/login' }] }] },
                      { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '用户登录' }] }] }
                    ]
                  },
                  {
                    type: 'tableRow',
                    content: [
                      { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'POST' }] }] },
                      { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '/api/auth/register' }] }] },
                      { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '用户注册' }] }] }
                    ]
                  }
                ]
              }
            ]
          }),
          order: 0,
          createdBy: demoUser.id,
          updatedBy: demoUser.id
        },
        {
          id: architectureDocId,
          spaceId: techSpaceId,
          parentId: backendFolderId,
          name: '系统架构设计',
          type: 'document',
          content: JSON.stringify({
            type: 'doc',
            content: [
              {
                type: 'heading',
                attrs: { level: 1 },
                content: [{ type: 'text', text: '系统架构设计' }]
              },
              {
                type: 'heading',
                attrs: { level: 2 },
                content: [{ type: 'text', text: '技术栈' }]
              },
              {
                type: 'blockquote',
                content: [{ type: 'paragraph', content: [{ type: 'text', text: '采用前后端分离架构，确保系统的可扩展性和可维护性。' }] }]
              },
              {
                type: 'heading',
                attrs: { level: 3 },
                content: [{ type: 'text', text: '前端' }]
              },
              {
                type: 'bulletList',
                content: [
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'React 18 + TypeScript' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ant Design UI 组件库' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'TipTap 富文本编辑器' }] }] }
                ]
              },
              {
                type: 'heading',
                attrs: { level: 3 },
                content: [{ type: 'text', text: '后端' }]
              },
              {
                type: 'orderedList',
                content: [
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Express 4 + TypeScript' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Sequelize ORM' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'SQLite 数据库' }] }] }
                ]
              },
              {
                type: 'heading',
                attrs: { level: 2 },
                content: [{ type: 'text', text: '待办事项' }]
              },
              {
                type: 'taskList',
                content: [
                  { type: 'taskItem', attrs: { checked: true }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '完成用户认证模块' }] }] },
                  { type: 'taskItem', attrs: { checked: true }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '实现文档树功能' }] }] },
                  { type: 'taskItem', attrs: { checked: true }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '集成富文本编辑器' }] }] },
                  { type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '优化搜索性能' }] }] },
                  { type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '添加实时协作功能' }] }] }
                ]
              }
            ]
          }),
          order: 1,
          createdBy: demoUser.id,
          updatedBy: demoUser.id
        }
      ]);

      await DocumentVersion.bulkCreate([
        {
          id: uuidv4(),
          documentId: techDocId,
          version: 1,
          name: '欢迎使用文档系统',
          content: JSON.stringify({
            type: 'doc',
            content: [
              {
                type: 'heading',
                attrs: { level: 1 },
                content: [{ type: 'text', text: '欢迎使用技术文档管理系统' }]
              },
              {
                type: 'paragraph',
                content: [{ type: 'text', text: '这是一个功能强大的文档管理平台。' }]
              }
            ]
          }),
          createdBy: demoUser.id
        },
        {
          id: uuidv4(),
          documentId: techDocId,
          version: 2,
          name: '欢迎使用文档系统',
          content: JSON.stringify({
            type: 'doc',
            content: [
              {
                type: 'heading',
                attrs: { level: 1 },
                content: [{ type: 'text', text: '欢迎使用技术文档管理系统' }]
              },
              {
                type: 'paragraph',
                content: [{ type: 'text', text: '这是一个功能强大的文档管理平台，支持：' }]
              },
              {
                type: 'bulletList',
                content: [
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '无限层级的文档树结构' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '拖拽排序和移动文档' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '富文本编辑，支持多种格式' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '版本历史和差异对比' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '细粒度的权限管理' }] }] },
                  { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '全文搜索功能' }] }] }
                ]
              }
            ]
          }),
          createdBy: demoUser.id
        },
        {
          id: uuidv4(),
          documentId: apiDocId,
          version: 1,
          name: 'API 接口文档',
          content: JSON.stringify({
            type: 'doc',
            content: [
              {
                type: 'heading',
                attrs: { level: 1 },
                content: [{ type: 'text', text: 'API 接口文档' }]
              },
              {
                type: 'paragraph',
                content: [{ type: 'text', text: '本文档描述了系统的 API 接口。' }]
              }
            ]
          }),
          createdBy: demoUser.id
        },
        {
          id: uuidv4(),
          documentId: architectureDocId,
          version: 1,
          name: '系统架构设计',
          content: JSON.stringify({
            type: 'doc',
            content: [
              {
                type: 'heading',
                attrs: { level: 1 },
                content: [{ type: 'text', text: '系统架构设计' }]
              },
              {
                type: 'paragraph',
                content: [{ type: 'text', text: '本文档描述了系统的整体架构设计。' }]
              }
            ]
          }),
          createdBy: demoUser.id
        }
      ]);

      console.log('Demo data created successfully');
      console.log('Demo user: demo@example.com / 123456');
    }
  } catch (error) {
    console.error('Database initialization error:', error);
  }
};

app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  await initializeDatabase();
});
