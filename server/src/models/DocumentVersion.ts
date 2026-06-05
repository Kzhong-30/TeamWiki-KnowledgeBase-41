import { DataTypes, Model } from 'sequelize';
import sequelize from '../database';

interface DocumentVersionAttributes {
  id: string;
  documentId: string;
  version: number;
  name: string;
  content: string;
  createdBy: string;
  createdAt?: Date;
}

class DocumentVersion extends Model<DocumentVersionAttributes> implements DocumentVersionAttributes {
  public id!: string;
  public documentId!: string;
  public version!: number;
  public name!: string;
  public content!: string;
  public createdBy!: string;
  public readonly createdAt!: Date;
}

DocumentVersion.init(
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false
    },
    documentId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'documents',
        key: 'id'
      }
    },
    version: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    createdBy: {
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
    modelName: 'DocumentVersion',
    tableName: 'document_versions'
  }
);

export default DocumentVersion;
