import { DataTypes, Model } from 'sequelize';
import sequelize from '../database';

interface SpaceAttributes {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  createdBy: string;
  createdAt?: Date;
  updatedAt?: Date;
}

class Space extends Model<SpaceAttributes> implements SpaceAttributes {
  public id!: string;
  public name!: string;
  public description!: string;
  public icon!: string;
  public color!: string;
  public createdBy!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Space.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      defaultValue: ''
    },
    icon: {
      type: DataTypes.STRING,
      defaultValue: '📁'
    },
    color: {
      type: DataTypes.STRING,
      defaultValue: '#1890ff'
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false
    }
  },
  {
    sequelize,
    modelName: 'Space',
    tableName: 'spaces'
  }
);

export default Space;
