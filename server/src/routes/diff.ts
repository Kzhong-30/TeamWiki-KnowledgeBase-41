import { Router } from 'express';
import { DocumentVersion, Document } from '../models';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { checkSpacePermission } from '../utils/permissions';
import { compareVersions } from '../utils/diff';

const router = Router();

router.get('/:documentId/compare', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { documentId } = req.params;
    const { oldVersionId, newVersionId } = req.query;
    const userId = req.user!.id;

    const document = await Document.findByPk(documentId);
    if (!document) {
      return res.status(404).json({ error: '文档不存在' });
    }

    const hasPermission = await checkSpacePermission(userId, document.spaceId, 'viewer');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有访问该文档的权限' });
    }

    let oldVersion: DocumentVersion | null = null;
    let newVersion: DocumentVersion | null = null;

    if (newVersionId && typeof newVersionId === 'string') {
      newVersion = await DocumentVersion.findByPk(newVersionId);
      if (!newVersion || newVersion.documentId !== documentId) {
        return res.status(404).json({ error: '新版本不存在' });
      }
    } else {
      const maxVersion = await DocumentVersion.max('version', { where: { documentId } }) as number;
      newVersion = await DocumentVersion.findOne({
        where: { documentId, version: maxVersion }
      });
    }

    if (!newVersion) {
      return res.status(404).json({ error: '没有找到新版本' });
    }

    if (oldVersionId && typeof oldVersionId === 'string') {
      oldVersion = await DocumentVersion.findByPk(oldVersionId);
      if (!oldVersion || oldVersion.documentId !== documentId) {
        return res.status(404).json({ error: '旧版本不存在' });
      }
    } else {
      const previousVersion = (newVersion.version || 1) - 1;
      if (previousVersion >= 1) {
        oldVersion = await DocumentVersion.findOne({
          where: { documentId, version: previousVersion }
        });
      }
    }

    if (!oldVersion) {
      return res.json({
        oldVersion: null,
        newVersion: {
          id: newVersion.id,
          version: newVersion.version,
          name: newVersion.name,
          createdAt: newVersion.createdAt
        },
        diff: compareVersions('', newVersion.content)
      });
    }

    res.json({
      oldVersion: {
        id: oldVersion.id,
        version: oldVersion.version,
        name: oldVersion.name,
        createdAt: oldVersion.createdAt
      },
      newVersion: {
        id: newVersion.id,
        version: newVersion.version,
        name: newVersion.name,
        createdAt: newVersion.createdAt
      },
      diff: compareVersions(oldVersion.content, newVersion.content)
    });
  } catch (error) {
    console.error('版本对比错误:', error);
    res.status(500).json({ error: '版本对比失败' });
  }
});

export default router;
