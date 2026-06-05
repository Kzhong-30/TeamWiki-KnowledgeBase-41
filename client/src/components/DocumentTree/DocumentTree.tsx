import React, { useState, useEffect, useCallback } from 'react';
import { observer } from 'mobx-react-lite';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { Button, Empty, Modal, Input, message } from 'antd';
import {
  FileAddOutlined,
  FolderAddOutlined,
  EditOutlined,
  DeleteOutlined,
  ScissorOutlined
} from '@ant-design/icons';
import type { DocumentNode } from '@/types';
import { documentStore } from '@/stores/documentStore';
import TreeItem from './TreeItem';
import { DragItem, ContextMenuState, ContextMenuAction } from './types';
import './DocumentTree.css';

interface DocumentTreeProps {
  spaceId: string;
  selectedDocId: string | null;
  onSelect: (docId: string) => void;
}

const DocumentTree: React.FC<DocumentTreeProps> = observer(({ spaceId, selectedDocId, onSelect }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    documentId: null,
    parentId: null,
    spaceId
  });

  useEffect(() => {
    if (spaceId) {
      documentStore.loadTree(spaceId);
    }
    return () => {
      documentStore.clear();
    };
  }, [spaceId]);

  const handleToggle = useCallback((id: string, expanded: boolean) => {
    documentStore.setExpanded(id, expanded);
  }, []);

  const handleContextMenu = useCallback(
    (e: React.MouseEvent, node: DocumentNode) => {
      e.preventDefault();
      setContextMenu({
        visible: true,
        x: e.clientX,
        y: e.clientY,
        documentId: node.id,
        parentId: node.type === 'folder' ? node.id : node.parentId,
        spaceId: node.spaceId
      });
    },
    []
  );

  const handleRootContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      setContextMenu({
        visible: true,
        x: e.clientX,
        y: e.clientY,
        documentId: null,
        parentId: null,
        spaceId
      });
    },
    [spaceId]
  );

  useEffect(() => {
    const handleClickOutside = () => {
      setContextMenu((prev) => ({ ...prev, visible: false }));
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleCreate = useCallback(
    async (type: 'folder' | 'document') => {
      try {
        const doc = await documentStore.createDocument(
          spaceId,
          contextMenu.parentId,
          type,
          type === 'folder' ? '新建文件夹' : '新建文档'
        );
        if (type === 'document') {
          onSelect(doc.id);
        }
        setEditingId(doc.id);
        setContextMenu((prev) => ({ ...prev, visible: false }));
      } catch (error) {
        message.error('创建失败');
      }
    },
    [spaceId, contextMenu.parentId, onSelect]
  );

  const handleRename = useCallback(
    async (id: string, name: string) => {
      try {
        await documentStore.updateDocument(id, { name, createVersion: false });
        message.success('重命名成功');
      } catch (error) {
        message.error('重命名失败');
      }
    },
    []
  );

  const handleDelete = useCallback(() => {
    if (!contextMenu.documentId) return;
    Modal.confirm({
      title: '确认删除',
      content: '删除后无法恢复，确定要删除吗？如果删除文件夹，其下所有子文档也将被删除。',
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await documentStore.deleteDocument(contextMenu.documentId!, spaceId);
          message.success('删除成功');
          if (selectedDocId === contextMenu.documentId) {
            onSelect('');
          }
        } catch (error) {
          message.error('删除失败');
        }
      }
    });
    setContextMenu((prev) => ({ ...prev, visible: false }));
  }, [contextMenu.documentId, spaceId, selectedDocId, onSelect]);

  const handleDrop = useCallback(
    async (item: DragItem, targetId: string, position: 'inside' | 'before' | 'after') => {
      try {
        const findNode = (nodes: DocumentNode[], id: string): DocumentNode | null => {
          for (const node of nodes) {
            if (node.id === id) return node;
            if (node.children.length > 0) {
              const found = findNode(node.children, id);
              if (found) return found;
            }
          }
          return null;
        };

        const findSiblings = (nodes: DocumentNode[], parentId: string | null): DocumentNode[] => {
          if (!parentId) return nodes;
          const parent = findNode(nodes, parentId);
          return parent?.children || [];
        };

        const targetNode = findNode(documentStore.tree, targetId);
        if (!targetNode) return;

        let targetParentId: string | null;
        let targetOrder: number;

        if (position === 'inside') {
          targetParentId = targetId;
          const siblings = findSiblings(documentStore.tree, targetParentId);
          targetOrder = siblings.length > 0 ? Math.max(...siblings.map((s) => s.order)) + 1 : 0;
        } else {
          targetParentId = targetNode.parentId;
          const siblings = findSiblings(documentStore.tree, targetParentId);
          const targetIndex = siblings.findIndex((s) => s.id === targetId);
          targetOrder = position === 'before' ? targetNode.order : targetNode.order + 1;
        }

        await documentStore.moveDocument(item.id, targetParentId, targetOrder);
        await documentStore.loadTree(spaceId);
        message.success('移动成功');
      } catch (error) {
        message.error('移动失败');
      }
    },
    [spaceId]
  );

  const handleMenuAction = (action: ContextMenuAction) => {
    switch (action) {
      case 'new-folder':
        handleCreate('folder');
        break;
      case 'new-document':
        handleCreate('document');
        break;
      case 'rename':
        if (contextMenu.documentId) {
          setEditingId(contextMenu.documentId);
        }
        break;
      case 'delete':
        handleDelete();
        break;
    }
    setContextMenu((prev) => ({ ...prev, visible: false }));
  };

  const renderTree = (nodes: DocumentNode[]) => {
    if (nodes.length === 0) {
      return (
        <div className="empty-tree">
          <Empty description="暂无文档" />
          <Button
            type="primary"
            size="small"
            icon={<FileAddOutlined />}
            onClick={() => handleCreate('document')}
            style={{ marginTop: 16 }}
          >
            新建文档
          </Button>
        </div>
      );
    }

    return nodes.map((node) => (
      <TreeItem
        key={node.id}
        node={node}
        level={0}
        isSelected={selectedDocId === node.id}
        isExpanded={documentStore.expandedKeys.has(node.id)}
        onSelect={onSelect}
        onToggle={handleToggle}
        onContextMenu={handleContextMenu}
        onDrop={handleDrop}
        onRename={handleRename}
        editingId={editingId}
        setEditingId={setEditingId}
      />
    ));
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div
        className="document-tree"
        onContextMenu={handleRootContextMenu}
      >
        {renderTree(documentStore.tree)}

        {contextMenu.visible && (
          <div
            className="tree-context-menu"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <div
              className="tree-context-menu-item"
              onClick={() => handleMenuAction('new-document')}
            >
              <FileAddOutlined />
              新建文档
            </div>
            <div
              className="tree-context-menu-item"
              onClick={() => handleMenuAction('new-folder')}
            >
              <FolderAddOutlined />
              新建文件夹
            </div>
            {contextMenu.documentId && (
              <>
                <div className="tree-context-menu-divider" />
                <div
                  className="tree-context-menu-item"
                  onClick={() => handleMenuAction('rename')}
                >
                  <EditOutlined />
                  重命名
                </div>
                <div
                  className="tree-context-menu-item danger"
                  onClick={() => handleMenuAction('delete')}
                >
                  <DeleteOutlined />
                  删除
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </DndProvider>
  );
});

export default DocumentTree;
