import User from './User';
import Space from './Space';
import SpaceMember from './SpaceMember';
import Document from './Document';
import DocumentVersion from './DocumentVersion';

User.hasMany(Space, { foreignKey: 'createdBy', as: 'createdSpaces' });
Space.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

Space.belongsToMany(User, { through: SpaceMember, foreignKey: 'spaceId', as: 'members' });
User.belongsToMany(Space, { through: SpaceMember, foreignKey: 'userId', as: 'spaces' });

SpaceMember.belongsTo(User, { foreignKey: 'userId', as: 'user' });
SpaceMember.belongsTo(Space, { foreignKey: 'spaceId', as: 'space' });

Space.hasMany(Document, { foreignKey: 'spaceId', as: 'documents' });
Document.belongsTo(Space, { foreignKey: 'spaceId', as: 'space' });

Document.hasMany(Document, { foreignKey: 'parentId', as: 'children' });
Document.belongsTo(Document, { foreignKey: 'parentId', as: 'parent' });

Document.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
Document.belongsTo(User, { foreignKey: 'updatedBy', as: 'updater' });

Document.hasMany(DocumentVersion, { foreignKey: 'documentId', as: 'versions', onDelete: 'CASCADE' });
DocumentVersion.belongsTo(Document, { foreignKey: 'documentId', as: 'document' });

DocumentVersion.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

export { User, Space, SpaceMember, Document, DocumentVersion };
