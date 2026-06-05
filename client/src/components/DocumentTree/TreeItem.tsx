import React, { useState, useRef, useCallback } from 'react';
import { useDrag, useDrop } from 'react-dnd';
import {
  FileOutlined,
  FolderOutlined,
  FolderOpenOutlined,
  CaretRightOutlined,
  CaretDownOutlined
} from '@ant-design/icons';
import type { DocumentNode } from '@/types';
import { DragItem } from './types';
import './DocumentTree.css';

interface TreeItemProps {
  node: DocumentNode;
  level: number;
  isSelected: boolean;
  isExpanded: boolean;
  onSelect: (id: string) => void;
  onToggle: (id: string, expanded: boolean) => void;
  onContextMenu: (e: React.MouseEvent, node: DocumentNode) => void;
  onDrop: (item: DragItem, targetId: string, position: 'inside' | 'before' | 'after') => void;
  onRename: (id: string, name: string) => void;
  editingId: string | null;
  setEditingId: (id: string | null) => void;
}

const TreeItem: React.FC<TreeItemProps> = ({
  node,
  level,
  isSelected,
  isExpanded,
  onSelect,
  onToggle,
  onContextMenu,
  onDrop,
  onRename,
  editingId,
  setEditingId
}) => {
  const [dropPosition, setDropPosition] = useState<'inside' | 'before' | 'after' | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [editName, setEditName] = useState(node.name);

  const [{ isDragging }, drag] = useDrag<DragItem, unknown, { isDragging: boolean }>({
    type: node.type === 'folder' ? 'folder' : 'document',
    item: { id: node.id, type: node.type, name: node.name },
    collect: (monitor) => ({
      isDragging: monitor.isDragging()
    })
  });

  const [{ isOver }, drop] = useDrop<DragItem, unknown, { isOver: boolean }>({
    accept: ['document', 'folder'],
    hover: (item, monitor) => {
      const offset = monitor.getClientOffset();
      const target = monitor.getClientOffset();
      if (!offset) return;

      const rect = document.getElementById(`tree-item-${node.id}`)?.getBoundingClientRect();
      if (!rect) return;

      const y = offset.y - rect.top;
      const height = rect.height;

      if (y < height * 0.25) {
        setDropPosition('before');
      } else if (y > height * 0.75) {
        setDropPosition('after');
      } else {
        setDropPosition('inside');
      }
    },
    drop: (item) => {
      if (dropPosition && item.id !== node.id) {
        onDrop(item, node.id, dropPosition);
      }
      setDropPosition(null);
    },
    collect: (monitor) => ({
      isOver: monitor.isOver()
    })
  });

  const handleClick = () => {
    if (editingId === node.id) return;
    if (node.type === 'folder') {
      onToggle(node.id, !isExpanded);
    }
    onSelect(node.id);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onContextMenu(e, node);
  };

  const handleDoubleClick = () => {
    if (node.type === 'document') {
      setEditingId(node.id);
      setEditName(node.name);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  };

  const handleBlur = () => {
    if (editName.trim() && editName !== node.name) {
      onRename(node.id, editName.trim());
    }
    setEditingId(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleBlur();
    } else if (e.key === 'Escape') {
      setEditingId(null);
    }
  };

  const dragDropRef = useCallback(
    (el: HTMLDivElement | null) => {
      drag(el);
      drop(el);
    },
    [drag, drop]
  );

  const hasChildren = node.children && node.children.length > 0;

  return (
    <div>
      <div
        id={`tree-item-${node.id}`}
        ref={dragDropRef}
        className={`tree-item ${isSelected ? 'selected' : ''} ${isDragging ? 'dragging' : ''} ${
          isOver && dropPosition === 'inside' ? 'drop-inside' : ''
        } ${isOver && dropPosition === 'before' ? 'drop-before' : ''} ${
          isOver && dropPosition === 'after' ? 'drop-after' : ''
        }`}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        onDoubleClick={handleDoubleClick}
      >
        <span className="expand-icon">
          {node.type === 'folder' && hasChildren && (
            <span onClick={(e) => { e.stopPropagation(); onToggle(node.id, !isExpanded); }}>
              {isExpanded ? <CaretDownOutlined /> : <CaretRightOutlined />}
            </span>
          )}
          {node.type === 'folder' && !hasChildren && <span style={{ width: 12, display: 'inline-block' }} />}
          {node.type === 'document' && <span style={{ width: 12, display: 'inline-block' }} />}
        </span>

        <span className="type-icon">
          {node.type === 'folder' ? (
            isExpanded ? (
              <FolderOpenOutlined style={{ color: '#faad14' }} />
            ) : (
              <FolderOutlined style={{ color: '#faad14' }} />
            )
          ) : (
            <FileOutlined style={{ color: '#1890ff' }} />
          )}
        </span>

        {editingId === node.id ? (
          <input
            ref={inputRef}
            className="rename-input"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="item-name">{node.name}</span>
        )}
      </div>

      {node.type === 'folder' && isExpanded && hasChildren && (
        <div className="children">
          {node.children.map((child) => (
            <TreeItem
              key={child.id}
              node={child}
              level={level + 1}
              isSelected={isSelected}
              isExpanded={isExpanded}
              onSelect={onSelect}
              onToggle={onToggle}
              onContextMenu={onContextMenu}
              onDrop={onDrop}
              onRename={onRename}
              editingId={editingId}
              setEditingId={setEditingId}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default TreeItem;
