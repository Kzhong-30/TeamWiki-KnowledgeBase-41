import { DataTypes, Model } from 'sequelize';
import sequelize from '../database';

export type MemberRole = 'admin' | 'editor' | 'viewer';

interface SpaceMemberAttributes {
  id: string;
  spaceId: string;
  userId: string;
  role: MemberRole;
  createdAt?: Date;
  updatedAt?: Date;
}

class SpaceMember extends Model<SpaceMemberAttributes> implements SpaceMemberAttributes {
  public id!: string;
  public spaceId!: string;
  public userId!: string;
  public role!: MemberRole;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

SpaceMember.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false
    },
    spaceId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'spaces',
        key: 'id'
      }
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    role: {
      type: DataTypes.ENUM('admin', 'editor', 'viewer'),
      allowNull: false,
      defaultValue: 'viewer'
    }
  },
  {
    sequelize,
    modelName: 'SpaceMember',
    tableName: 'space_members'
  }
);

export default SpaceMember;
