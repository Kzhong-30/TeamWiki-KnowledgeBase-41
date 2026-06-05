export interface User {
  id: string;
  username: string;
  email: string;
}

export interface Space {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  createdBy: string;
  role: MemberRole;
  createdAt: string;
  updatedAt: string;
}

export type SpaceType = Space;

export type MemberRole = 'admin' | 'editor' | 'viewer';

export interface SpaceMember {
  id: string;
  role: MemberRole;
  user: User;
}

export type DocumentType = 'folder' | 'document';

export interface DocumentNode {
  id: string;
  name: string;
  type: DocumentType;
  parentId: string | null;
  spaceId: string;
  order: number;
  createdAt: string;
  updatedAt: string;
  children: DocumentNode[];
}

export interface DocumentDetail extends DocumentNode {
  content: string;
  createdBy: string;
  updatedBy: string;
  creator?: User;
  updater?: User;
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  version: number;
  name: string;
  content: string;
  createdBy: string;
  createdAt: string;
  creator?: User;
}

export interface DiffResult {
  type: 'added' | 'removed' | 'unchanged';
  value: string;
}

export interface VersionDiff {
  oldVersion: {
    id: string;
    version: number;
    name: string;
    createdAt: string;
  } | null;
  newVersion: {
    id: string;
    version: number;
    name: string;
    createdAt: string;
  };
  diff: DiffResult[];
}

export interface SearchResult {
  id: string;
  name: string;
  highlightedName: string;
  contentPreview: string;
  highlightedContent: string;
  spaceId: string;
  space: {
    id: string;
    name: string;
    icon: string;
    color: string;
  };
  updatedAt: string;
}
