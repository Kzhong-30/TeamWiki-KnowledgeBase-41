import { SpaceMember } from '../models';
import type { MemberRole } from '../models/SpaceMember';

export const checkSpacePermission = async (
  userId: string,
  spaceId: string,
  requiredRole: MemberRole
): Promise<boolean> => {
  const member = await SpaceMember.findOne({
    where: { userId, spaceId }
  });

  if (!member) return false;

  const roleHierarchy: Record<MemberRole, number> = {
    viewer: 1,
    editor: 2,
    admin: 3
  };

  return roleHierarchy[member.role] >= roleHierarchy[requiredRole];
};

export const getUserRole = async (
  userId: string,
  spaceId: string
): Promise<MemberRole | null> => {
  const member = await SpaceMember.findOne({
    where: { userId, spaceId }
  });

  return member ? member.role : null;
};
