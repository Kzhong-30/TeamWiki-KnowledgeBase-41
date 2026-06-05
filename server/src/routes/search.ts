import { Router } from 'express';
import { Op } from 'sequelize';
import { Document, Space, SpaceMember } from '../models';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { q, spaceId } = req.query;
    const userId = req.user!.id;

    if (!q || typeof q !== 'string' || q.trim() === '') {
      return res.json([]);
    }

    const searchQuery = `%${q.trim()}%`;

    const spaceMembers = await SpaceMember.findAll({
      where: { userId },
      attributes: ['spaceId']
    });

    const accessibleSpaceIds = spaceMembers.map(sm => sm.spaceId);

    const whereClause: any = {
      spaceId: { [Op.in]: accessibleSpaceIds },
      type: 'document',
      [Op.or]: [
        { name: { [Op.like]: searchQuery } },
        { content: { [Op.like]: searchQuery } }
      ]
    };

    if (spaceId && typeof spaceId === 'string') {
      if (!accessibleSpaceIds.includes(spaceId)) {
        return res.status(403).json({ error: '没有访问该空间的权限' });
      }
      whereClause.spaceId = spaceId;
    }

    const documents = await Document.findAll({
      where: whereClause,
      include: [
        {
          model: Space,
          as: 'space',
          attributes: ['id', 'name', 'icon', 'color']
        }
      ],
      order: [['updatedAt', 'DESC']],
      limit: 50
    });

    const highlightText = (text: string, query: string): string => {
      if (!text) return '';
      const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      return text.replace(regex, '<mark>$1</mark>');
    };

    const getPreview = (content: string, query: string): string => {
      if (!content) return '';
      const plainText = content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      const index = plainText.toLowerCase().indexOf(query.toLowerCase());
      
      if (index === -1) {
        return plainText.slice(0, 200) + (plainText.length > 200 ? '...' : '');
      }

      const start = Math.max(0, index - 50);
      const end = Math.min(plainText.length, index + query.length + 150);
      const preview = plainText.slice(start, end);
      
      return (start > 0 ? '...' : '') + preview + (end < plainText.length ? '...' : '');
    };

    const results = documents.map(doc => ({
      id: doc.id,
      name: doc.name,
      highlightedName: highlightText(doc.name, q.trim()),
      contentPreview: getPreview(doc.content, q.trim()),
      highlightedContent: highlightText(getPreview(doc.content, q.trim()), q.trim()),
      spaceId: doc.spaceId,
      space: (doc as any).space,
      updatedAt: doc.updatedAt
    }));

    res.json(results);
  } catch (error) {
    console.error('搜索错误:', error);
    res.status(500).json({ error: '搜索失败' });
  }
});

export default router;
