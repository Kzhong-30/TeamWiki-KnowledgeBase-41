import { DataTypes, Model } from 'sequelize';
import sequelize from '../database';

export type DocumentType = 'folder' | 'document';

interface DocumentAttributes {
  id: string;
  spaceId: string;
  parentId: string | null;
  name: string;
  type: DocumentType;
  content: string;
  order: number;
  createdBy: string;
  updatedBy: string;
  createdAt?: Date;
  updatedAt?: Date;
}

class Document extends Model<DocumentAttributes> implements DocumentAttributes {
  public id!: string;
  public spaceId!: string;
  public parentId!: string | null;
  public name!: string;
  public type!: DocumentType;
  public content!: string;
  public order!: number;
  public createdBy!: string;
  public updatedBy!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Document.init(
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
    parentId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'documents',
        key: 'id'
      }
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    type: {
      type: DataTypes.ENUM('folder', 'document'),
      allowNull: false,
      defaultValue: 'document'
    },
    content: {
      type: DataTypes.TEXT,
      defaultValue: ''
    },
    order: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    updatedBy: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    }
  },
  {
    sequelize,
    modelName: 'Document',
    tableName: 'documents'
  }
);

export default Document;
