export interface DragItem {
  id: string;
  type: 'document' | 'folder';
  name: string;
}

export type ContextMenuAction = 'rename' | 'delete' | 'new-folder' | 'new-document';

export interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  documentId: string | null;
  parentId: string | null;
  spaceId: string;
}
