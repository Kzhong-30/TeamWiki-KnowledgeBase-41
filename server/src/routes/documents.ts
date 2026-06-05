import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Op } from 'sequelize';
import { Document, DocumentVersion, User } from '../models';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { checkSpacePermission } from '../utils/permissions';

const router = Router();

const buildTree = (docs: Document[], parentId: string | null = null): any[] => {
  return docs
    .filter(doc => doc.parentId === parentId)
    .sort((a, b) => a.order - b.order)
    .map(doc => ({
      id: doc.id,
      name: doc.name,
      type: doc.type,
      parentId: doc.parentId,
      spaceId: doc.spaceId,
      order: doc.order,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      children: buildTree(docs, doc.id)
    }));
};

router.get('/space/:spaceId/tree', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { spaceId } = req.params;
    const userId = req.user!.id;

    const hasPermission = await checkSpacePermission(userId, spaceId, 'viewer');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有访问该空间的权限' });
    }

    const documents = await Document.findAll({
      where: { spaceId },
      order: [['order', 'ASC']]
    });

    const tree = buildTree(documents);
    res.json(tree);
  } catch (error) {
    console.error('获取文档树错误:', error);
    res.status(500).json({ error: '获取文档树失败' });
  }
});

router.get('/:documentId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { documentId } = req.params;
    const userId = req.user!.id;

    const document = await Document.findByPk(documentId, {
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'username']
        },
        {
          model: User,
          as: 'updater',
          attributes: ['id', 'username']
        }
      ]
    });

    if (!document) {
      return res.status(404).json({ error: '文档不存在' });
    }

    const hasPermission = await checkSpacePermission(userId, document.spaceId, 'viewer');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有访问该文档的权限' });
    }

    res.json(document);
  } catch (error) {
    console.error('获取文档详情错误:', error);
    res.status(500).json({ error: '获取文档详情失败' });
  }
});

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { spaceId, parentId, name, type, content } = req.body;
    const userId = req.user!.id;

    const hasPermission = await checkSpacePermission(userId, spaceId, 'editor');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有创建文档的权限' });
    }

    const maxOrder = await Document.max('order', {
      where: { spaceId, parentId: parentId || null }
    }) as number;

    const document = await Document.create({
      id: uuidv4(),
      spaceId,
      parentId: parentId || null,
      name: name || (type === 'folder' ? '新建文件夹' : '新建文档'),
      type: type || 'document',
      content: content || '',
      order: (maxOrder || 0) + 1,
      createdBy: userId,
      updatedBy: userId
    });

    if (type === 'document') {
      await DocumentVersion.create({
        id: uuidv4(),
        documentId: document.id,
        version: 1,
        name: document.name,
        content: document.content,
        createdBy: userId
      });
    }

    res.status(201).json(document);
  } catch (error) {
    console.error('创建文档错误:', error);
    res.status(500).json({ error: '创建文档失败' });
  }
});

router.put('/:documentId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { documentId } = req.params;
    const { name, content, createVersion = true } = req.body;
    const userId = req.user!.id;

    const document = await Document.findByPk(documentId);
    if (!document) {
      return res.status(404).json({ error: '文档不存在' });
    }

    const hasPermission = await checkSpacePermission(userId, document.spaceId, 'editor');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有编辑文档的权限' });
    }

    const oldName = document.name;
    const oldContent = document.content;

    await document.update({
      name: name !== undefined ? name : document.name,
      content: content !== undefined ? content : document.content,
      updatedBy: userId
    });

    if (document.type === 'document' && createVersion && (name !== oldName || content !== oldContent)) {
      const maxVersion = await DocumentVersion.max('version', {
        where: { documentId }
      }) as number;

      await DocumentVersion.create({
        id: uuidv4(),
        documentId,
        version: (maxVersion || 0) + 1,
        name: document.name,
        content: document.content,
        createdBy: userId
      });
    }

    res.json(document);
  } catch (error) {
    console.error('更新文档错误:', error);
    res.status(500).json({ error: '更新文档失败' });
  }
});

router.delete('/:documentId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { documentId } = req.params;
    const userId = req.user!.id;

    const document = await Document.findByPk(documentId);
    if (!document) {
      return res.status(404).json({ error: '文档不存在' });
    }

    const hasPermission = await checkSpacePermission(userId, document.spaceId, 'editor');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有删除文档的权限' });
    }

    const deleteChildren = async (parentId: string) => {
      const children = await Document.findAll({ where: { parentId } });
      for (const child of children) {
        await deleteChildren(child.id);
        await DocumentVersion.destroy({ where: { documentId: child.id } });
        await child.destroy();
      }
    };

    await deleteChildren(documentId);
    await DocumentVersion.destroy({ where: { documentId } });
    await document.destroy();

    res.json({ message: '文档已删除' });
  } catch (error) {
    console.error('删除文档错误:', error);
    res.status(500).json({ error: '删除文档失败' });
  }
});

router.post('/move', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { documentId, targetParentId, targetOrder, targetSpaceId } = req.body;
    const userId = req.user!.id;

    const document = await Document.findByPk(documentId);
    if (!document) {
      return res.status(404).json({ error: '文档不存在' });
    }

    const hasPermission = await checkSpacePermission(userId, document.spaceId, 'editor');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有移动文档的权限' });
    }

    if (targetSpaceId && targetSpaceId !== document.spaceId) {
      const targetPermission = await checkSpacePermission(userId, targetSpaceId, 'editor');
      if (!targetPermission) {
        return res.status(403).json({ error: '没有目标空间的编辑权限' });
      }
    }

    const newParentId = targetParentId !== undefined ? targetParentId : document.parentId;
    const newSpaceId = targetSpaceId || document.spaceId;

    const updateChildrenSpace = async (parentId: string, spaceId: string) => {
      const children = await Document.findAll({ where: { parentId } });
      for (const child of children) {
        await child.update({ spaceId });
        await updateChildrenSpace(child.id, spaceId);
      }
    };

    if (newSpaceId !== document.spaceId) {
      await updateChildrenSpace(documentId, newSpaceId);
    }

    const oldParentId = document.parentId;
    if (oldParentId !== newParentId) {
      await Document.decrement('order', {
        where: {
          spaceId: document.spaceId,
          parentId: oldParentId,
          order: { [Op.gt]: document.order }
        }
      });
    }

    await Document.increment('order', {
      where: {
        spaceId: newSpaceId,
        parentId: newParentId,
        order: { [Op.gte]: targetOrder }
      }
    });

    await document.update({
      parentId: newParentId,
      spaceId: newSpaceId,
      order: targetOrder,
      updatedBy: userId
    });

    res.json({ message: '文档已移动' });
  } catch (error) {
    console.error('移动文档错误:', error);
    res.status(500).json({ error: '移动文档失败' });
  }
});

router.get('/:documentId/versions', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { documentId } = req.params;
    const userId = req.user!.id;

    const document = await Document.findByPk(documentId);
    if (!document) {
      return res.status(404).json({ error: '文档不存在' });
    }

    const hasPermission = await checkSpacePermission(userId, document.spaceId, 'viewer');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有访问该文档的权限' });
    }

    const versions = await DocumentVersion.findAll({
      where: { documentId },
      order: [['version', 'DESC']],
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'username']
        }
      ]
    });

    res.json(versions);
  } catch (error) {
    console.error('获取版本列表错误:', error);
    res.status(500).json({ error: '获取版本列表失败' });
  }
});

router.get('/:documentId/versions/:versionId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { documentId, versionId } = req.params;
    const userId = req.user!.id;

    const document = await Document.findByPk(documentId);
    if (!document) {
      return res.status(404).json({ error: '文档不存在' });
    }

    const hasPermission = await checkSpacePermission(userId, document.spaceId, 'viewer');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有访问该文档的权限' });
    }

    const version = await DocumentVersion.findByPk(versionId, {
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'username']
        }
      ]
    });

    if (!version) {
      return res.status(404).json({ error: '版本不存在' });
    }

    res.json(version);
  } catch (error) {
    console.error('获取版本详情错误:', error);
    res.status(500).json({ error: '获取版本详情失败' });
  }
});

router.post('/:documentId/versions/:versionId/rollback', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { documentId, versionId } = req.params;
    const userId = req.user!.id;

    const document = await Document.findByPk(documentId);
    if (!document) {
      return res.status(404).json({ error: '文档不存在' });
    }

    const hasPermission = await checkSpacePermission(userId, document.spaceId, 'editor');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有回滚文档的权限' });
    }

    const version = await DocumentVersion.findByPk(versionId);
    if (!version) {
      return res.status(404).json({ error: '版本不存在' });
    }

    await document.update({
      name: version.name,
      content: version.content,
      updatedBy: userId
    });

    const maxVersion = await DocumentVersion.max('version', {
      where: { documentId }
    }) as number;

    await DocumentVersion.create({
      id: uuidv4(),
      documentId,
      version: maxVersion + 1,
      name: `回滚到 v${version.version} - ${version.name}`,
      content: version.content,
      createdBy: userId
    });

    res.json({ message: '文档已回滚', document });
  } catch (error) {
    console.error('回滚版本错误:', error);
    res.status(500).json({ error: '回滚版本失败' });
  }
});

export default router;
