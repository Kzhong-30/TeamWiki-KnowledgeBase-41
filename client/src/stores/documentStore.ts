import { makeAutoObservable } from 'mobx';
import type { DocumentNode, DocumentDetail } from '@/types';
import { documentApi } from '@/services/api';

class DocumentStore {
  tree: DocumentNode[] = [];
  currentDocument: DocumentDetail | null = null;
  loading = false;
  saving = false;
  expandedKeys: Set<string> = new Set();

  constructor() {
    makeAutoObservable(this);
  }

  async loadTree(spaceId: string) {
    this.loading = true;
    try {
      this.tree = await documentApi.getTree(spaceId);
      return this.tree;
    } finally {
      this.loading = false;
    }
  }

  async loadDocument(documentId: string) {
    this.loading = true;
    try {
      this.currentDocument = await documentApi.getDocument(documentId);
      return this.currentDocument;
    } finally {
      this.loading = false;
    }
  }

  async createDocument(spaceId: string, parentId: string | null, type: 'folder' | 'document', name?: string) {
    const doc = await documentApi.createDocument({
      spaceId,
      parentId,
      type,
      name
    });

    await this.loadTree(spaceId);
    return doc;
  }

  async updateDocument(id: string, data: Partial<DocumentDetail> & { createVersion?: boolean }) {
    this.saving = true;
    try {
      const doc = await documentApi.updateDocument(id, data);
      if (this.currentDocument?.id === id) {
        this.currentDocument = doc;
      }
      await this.loadTree(doc.spaceId);
      return doc;
    } finally {
      this.saving = false;
    }
  }

  async deleteDocument(id: string, spaceId: string) {
    await documentApi.deleteDocument(id);
    if (this.currentDocument?.id === id) {
      this.currentDocument = null;
    }
    await this.loadTree(spaceId);
  }

  async moveDocument(
    documentId: string,
    targetParentId: string | null,
    targetOrder: number,
    targetSpaceId?: string
  ) {
    await documentApi.moveDocument({
      documentId,
      targetParentId,
      targetOrder,
      targetSpaceId
    });
  }

  setExpanded(key: string, expanded: boolean) {
    if (expanded) {
      this.expandedKeys.add(key);
    } else {
      this.expandedKeys.delete(key);
    }
  }

  expandAll() {
    const collectIds = (nodes: DocumentNode[]): string[] => {
      return nodes.flatMap((n) => [n.id, ...collectIds(n.children)]);
    };
    this.expandedKeys = new Set(collectIds(this.tree));
  }

  collapseAll() {
    this.expandedKeys.clear();
  }

  clear() {
    this.tree = [];
    this.currentDocument = null;
    this.expandedKeys.clear();
  }
}

export const documentStore = new DocumentStore();
