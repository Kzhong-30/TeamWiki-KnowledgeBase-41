import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Op } from 'sequelize';
import { Space, SpaceMember, User, Document } from '../models';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { checkSpacePermission, getUserRole } from '../utils/permissions';
import { MemberRole } from '../models/SpaceMember';

const router = Router();

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;

    const spaceMembers = await SpaceMember.findAll({
      where: { userId },
      include: [
        {
          model: Space,
          as: 'space',
          include: [
            {
              model: User,
              as: 'creator',
              attributes: ['id', 'username']
            }
          ]
        }
      ]
    });

    const spaces = spaceMembers.map(sm => ({
      ...(sm.space as Space).toJSON(),
      role: sm.role
    }));

    res.json(spaces);
  } catch (error) {
    console.error('获取空间列表错误:', error);
    res.status(500).json({ error: '获取空间列表失败' });
  }
});

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { name, description, icon, color } = req.body;
    const userId = req.user!.id;

    if (!name) {
      return res.status(400).json({ error: '空间名称不能为空' });
    }

    const spaceId = uuidv4();

    const space = await Space.create({
      id: spaceId,
      name,
      description: description || '',
      icon: icon || '📁',
      color: color || '#1890ff',
      createdBy: userId
    });

    await SpaceMember.create({
      id: uuidv4(),
      spaceId,
      userId,
      role: 'admin'
    });

    await Document.create({
      id: uuidv4(),
      spaceId,
      parentId: null,
      name: '欢迎文档',
      type: 'document',
      content: '',
      order: 0,
      createdBy: userId,
      updatedBy: userId
    });

    res.status(201).json({
      ...space.toJSON(),
      role: 'admin'
    });
  } catch (error) {
    console.error('创建空间错误:', error);
    res.status(500).json({ error: '创建空间失败' });
  }
});

router.get('/:spaceId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { spaceId } = req.params;
    const userId = req.user!.id;

    const hasPermission = await checkSpacePermission(userId, spaceId, 'viewer');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有访问该空间的权限' });
    }

    const space = await Space.findByPk(spaceId, {
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'username']
        }
      ]
    });

    if (!space) {
      return res.status(404).json({ error: '空间不存在' });
    }

    const role = await getUserRole(userId, spaceId);

    res.json({
      ...space.toJSON(),
      role
    });
  } catch (error) {
    console.error('获取空间详情错误:', error);
    res.status(500).json({ error: '获取空间详情失败' });
  }
});

router.put('/:spaceId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { spaceId } = req.params;
    const { name, description, icon, color } = req.body;
    const userId = req.user!.id;

    const hasPermission = await checkSpacePermission(userId, spaceId, 'admin');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有编辑该空间的权限' });
    }

    const space = await Space.findByPk(spaceId);
    if (!space) {
      return res.status(404).json({ error: '空间不存在' });
    }

    await space.update({
      name: name || space.name,
      description: description !== undefined ? description : space.description,
      icon: icon || space.icon,
      color: color || space.color
    });

    res.json(space);
  } catch (error) {
    console.error('更新空间错误:', error);
    res.status(500).json({ error: '更新空间失败' });
  }
});

router.delete('/:spaceId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { spaceId } = req.params;
    const userId = req.user!.id;

    const hasPermission = await checkSpacePermission(userId, spaceId, 'admin');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有删除该空间的权限' });
    }

    const space = await Space.findByPk(spaceId);
    if (!space) {
      return res.status(404).json({ error: '空间不存在' });
    }

    await space.destroy();
    res.json({ message: '空间已删除' });
  } catch (error) {
    console.error('删除空间错误:', error);
    res.status(500).json({ error: '删除空间失败' });
  }
});

router.get('/:spaceId/members', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { spaceId } = req.params;
    const userId = req.user!.id;

    const hasPermission = await checkSpacePermission(userId, spaceId, 'viewer');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有访问该空间的权限' });
    }

    const members = await SpaceMember.findAll({
      where: { spaceId },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'email']
        }
      ]
    });

    res.json(members.map(m => ({
      id: m.id,
      role: m.role,
      user: (m as any).user
    })));
  } catch (error) {
    console.error('获取成员列表错误:', error);
    res.status(500).json({ error: '获取成员列表失败' });
  }
});

router.post('/:spaceId/members', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { spaceId } = req.params;
    const { email, role } = req.body;
    const userId = req.user!.id;

    const hasPermission = await checkSpacePermission(userId, spaceId, 'admin');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有添加成员的权限' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    const existingMember = await SpaceMember.findOne({
      where: { spaceId, userId: user.id }
    });

    if (existingMember) {
      return res.status(400).json({ error: '该用户已是空间成员' });
    }

    const member = await SpaceMember.create({
      id: uuidv4(),
      spaceId,
      userId: user.id,
      role: role || 'viewer'
    });

    res.status(201).json({
      id: member.id,
      role: member.role,
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    console.error('添加成员错误:', error);
    res.status(500).json({ error: '添加成员失败' });
  }
});

router.put('/:spaceId/members/:memberId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { spaceId, memberId } = req.params;
    const { role } = req.body;
    const userId = req.user!.id;

    const hasPermission = await checkSpacePermission(userId, spaceId, 'admin');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有修改成员权限的权限' });
    }

    const member = await SpaceMember.findByPk(memberId);
    if (!member) {
      return res.status(404).json({ error: '成员不存在' });
    }

    if (member.role === 'admin') {
      const adminCount = await SpaceMember.count({
        where: { spaceId, role: 'admin' }
      });
      if (adminCount <= 1 && role !== 'admin') {
        return res.status(400).json({ error: '至少需要保留一名管理员' });
      }
    }

    await member.update({ role: role as MemberRole });

    res.json(member);
  } catch (error) {
    console.error('修改成员角色错误:', error);
    res.status(500).json({ error: '修改成员角色失败' });
  }
});

router.delete('/:spaceId/members/:memberId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { spaceId, memberId } = req.params;
    const userId = req.user!.id;

    const hasPermission = await checkSpacePermission(userId, spaceId, 'admin');
    if (!hasPermission) {
      return res.status(403).json({ error: '没有移除成员的权限' });
    }

    const member = await SpaceMember.findByPk(memberId);
    if (!member) {
      return res.status(404).json({ error: '成员不存在' });
    }

    if (member.role === 'admin') {
      const adminCount = await SpaceMember.count({
        where: { spaceId, role: 'admin' }
      });
      if (adminCount <= 1) {
        return res.status(400).json({ error: '至少需要保留一名管理员' });
      }
    }

    if (member.userId === userId) {
      return res.status(400).json({ error: '不能移除自己' });
    }

    await member.destroy();
    res.json({ message: '成员已移除' });
  } catch (error) {
    console.error('移除成员错误:', error);
    res.status(500).json({ error: '移除成员失败' });
  }
});

export default router;
