import React, { useEffect, useCallback, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Document from '@tiptap/extension-document';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import Heading from '@tiptap/extension-heading';
import Bold from '@tiptap/extension-bold';
import Italic from '@tiptap/extension-italic';
import Underline from '@tiptap/extension-underline';
import Strike from '@tiptap/extension-strike';
import Code from '@tiptap/extension-code';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Blockquote from '@tiptap/extension-blockquote';
import BulletList from '@tiptap/extension-bullet-list';
import OrderedList from '@tiptap/extension-ordered-list';
import ListItem from '@tiptap/extension-list-item';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import History from '@tiptap/extension-history';
import { common, createLowlight } from 'lowlight';
import {
  BoldOutlined,
  ItalicOutlined,
  UnderlineOutlined,
  StrikethroughOutlined,
  CodeOutlined,
  CodeSandboxOutlined,
  AlignLeftOutlined,
  OrderedListOutlined,
  UnorderedListOutlined,
  CheckSquareOutlined,
  TableOutlined,
  DoubleLeftOutlined,
  PictureOutlined,
  LinkOutlined,
  UndoOutlined,
  RedoOutlined,
  MinusOutlined
} from '@ant-design/icons';
import { Dropdown, MenuProps, Modal, Input } from 'antd';
import './RichTextEditor.css';

const lowlight = createLowlight(common);

interface RichTextEditorProps {
  content: string;
  onChange: (content: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  autoSave?: boolean;
  onAutoSave?: () => void;
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({
  content,
  onChange,
  readOnly = false,
  placeholder = '开始编写文档...',
  autoSave = false,
  onAutoSave
}) => {
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const contentRef = useRef(content);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  const editor = useEditor({
    extensions: [
      Document,
      Paragraph,
      Text,
      Heading.configure({
        levels: [1, 2, 3, 4]
      }),
      Bold,
      Italic,
      Underline,
      Strike,
      Code,
      CodeBlockLowlight.configure({
        lowlight
      }),
      Blockquote,
      BulletList,
      OrderedList,
      ListItem,
      TaskList,
      TaskItem.configure({
        nested: true
      }),
      Table.configure({
        resizable: true
      }),
      TableRow,
      TableHeader,
      TableCell,
      Image,
      Link.configure({
        openOnClick: false
      }),
      Placeholder.configure({
        placeholder
      }),
      History
    ],
    content: content || '',
    editable: !readOnly,
    onUpdate: ({ editor }) => {
      const newContent = editor.getHTML();
      onChange(newContent);
      setSaveStatus('unsaved');

      if (autoSave && autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }

      if (autoSave) {
        autoSaveTimerRef.current = setTimeout(() => {
          setSaveStatus('saving');
          onAutoSave?.();
          setTimeout(() => setSaveStatus('saved'), 500);
        }, 2000);
      }
    }
  });

  useEffect(() => {
    if (editor && contentRef.current !== editor.getHTML()) {
      editor.commands.setContent(content || '');
    }
  }, [content, editor]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(!readOnly);
    }
  }, [readOnly, editor]);

  const addImage = useCallback(() => {
    Modal.confirm({
      title: '插入图片',
      content: (
        <Input
          placeholder="请输入图片URL"
          onPressEnter={(e) => {
            const url = (e.target as HTMLInputElement).value;
            if (url) {
              editor?.chain().focus().setImage({ src: url }).run();
              Modal.destroyAll();
            }
          }}
        />
      ),
      okText: '插入',
      onOk: () => {
        const input = document.querySelector('.ant-modal-body input') as HTMLInputElement;
        const url = input?.value;
        if (url) {
          editor?.chain().focus().setImage({ src: url }).run();
        }
      }
    });
  }, [editor]);

  const addLink = useCallback(() => {
    const previousUrl = editor?.getAttributes('link').href;
    Modal.confirm({
      title: '插入链接',
      content: (
        <Input
          defaultValue={previousUrl}
          placeholder="请输入链接URL"
          onPressEnter={(e) => {
            const url = (e.target as HTMLInputElement).value;
            if (url) {
              editor?.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
              Modal.destroyAll();
            }
          }}
        />
      ),
      okText: '插入',
      onOk: () => {
        const input = document.querySelector('.ant-modal-body input') as HTMLInputElement;
        const url = input?.value;
        if (url) {
          editor?.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
        }
      }
    });
  }, [editor]);

  const addTable = useCallback(() => {
    editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  }, [editor]);

  const headingMenu: MenuProps = {
    items: [
      {
        key: '1',
        label: '标题 1',
        onClick: () => editor?.chain().focus().toggleHeading({ level: 1 }).run()
      },
      {
        key: '2',
        label: '标题 2',
        onClick: () => editor?.chain().focus().toggleHeading({ level: 2 }).run()
      },
      {
        key: '3',
        label: '标题 3',
        onClick: () => editor?.chain().focus().toggleHeading({ level: 3 }).run()
      },
      {
        key: '4',
        label: '标题 4',
        onClick: () => editor?.chain().focus().toggleHeading({ level: 4 }).run()
      },
      {
        key: 'text',
        label: '正文',
        onClick: () => editor?.chain().focus().setParagraph().run()
      }
    ]
  };

  if (!editor) {
    return null;
  }

  return (
    <div className="rich-text-editor">
      {!readOnly && (
        <div className="editor-toolbar">
          <div className="toolbar-group">
            <button
              className="toolbar-btn"
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
              title="撤销"
            >
              <UndoOutlined />
            </button>
            <button
              className="toolbar-btn"
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
              title="重做"
            >
              <RedoOutlined />
            </button>
          </div>

          <div className="toolbar-group">
            <Dropdown menu={headingMenu} trigger={['click']}>
              <button className="toolbar-btn" title="标题">
                <AlignLeftOutlined />
                <span style={{ fontSize: 12, marginLeft: 4 }}>H</span>
              </button>
            </Dropdown>
          </div>

          <div className="toolbar-group">
            <button
              className={`toolbar-btn ${editor.isActive('bold') ? 'active' : ''}`}
              onClick={() => editor.chain().focus().toggleBold().run()}
              title="加粗"
            >
              <BoldOutlined />
            </button>
            <button
              className={`toolbar-btn ${editor.isActive('italic') ? 'active' : ''}`}
              onClick={() => editor.chain().focus().toggleItalic().run()}
              title="斜体"
            >
              <ItalicOutlined />
            </button>
            <button
              className={`toolbar-btn ${editor.isActive('underline') ? 'active' : ''}`}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              title="下划线"
            >
              <UnderlineOutlined />
            </button>
            <button
              className={`toolbar-btn ${editor.isActive('strike') ? 'active' : ''}`}
              onClick={() => editor.chain().focus().toggleStrike().run()}
              title="删除线"
            >
              <StrikethroughOutlined />
            </button>
          </div>

          <div className="toolbar-group">
            <button
              className={`toolbar-btn ${editor.isActive('code') ? 'active' : ''}`}
              onClick={() => editor.chain().focus().toggleCode().run()}
              title="行内代码"
            >
              <CodeOutlined />
            </button>
            <button
              className={`toolbar-btn ${editor.isActive('codeBlock') ? 'active' : ''}`}
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              title="代码块"
            >
              <CodeSandboxOutlined />
            </button>
          </div>

          <div className="toolbar-group">
            <button
              className={`toolbar-btn ${editor.isActive('bulletList') ? 'active' : ''}`}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              title="无序列表"
            >
              <UnorderedListOutlined />
            </button>
            <button
              className={`toolbar-btn ${editor.isActive('orderedList') ? 'active' : ''}`}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              title="有序列表"
            >
              <OrderedListOutlined />
            </button>
            <button
              className={`toolbar-btn ${editor.isActive('taskList') ? 'active' : ''}`}
              onClick={() => editor.chain().focus().toggleTaskList().run()}
              title="待办事项"
            >
              <CheckSquareOutlined />
            </button>
          </div>

          <div className="toolbar-group">
            <button
              className={`toolbar-btn ${editor.isActive('blockquote') ? 'active' : ''}`}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              title="引用"
            >
              <DoubleLeftOutlined />
            </button>
            <button
              className={`toolbar-btn ${editor.isActive('table') ? 'active' : ''}`}
              onClick={addTable}
              title="表格"
            >
              <TableOutlined />
            </button>
          </div>

          <div className="toolbar-group">
            <button
              className="toolbar-btn"
              onClick={addImage}
              title="图片"
            >
              <PictureOutlined />
            </button>
            <button
              className={`toolbar-btn ${editor.isActive('link') ? 'active' : ''}`}
              onClick={addLink}
              title="链接"
            >
              <LinkOutlined />
            </button>
            {editor.isActive('link') && (
              <button
                className="toolbar-btn"
                onClick={() => editor.chain().focus().unsetLink().run()}
                title="移除链接"
              >
                <MinusOutlined />
              </button>
            )}
          </div>
        </div>
      )}

      <EditorContent editor={editor} className="editor-content" />

      {autoSave && !readOnly && (
        <div className="editor-status">
          {saveStatus === 'saved' && <span className="saved">✓ 已自动保存</span>}
          {saveStatus === 'saving' && <span className="saving">保存中...</span>}
          {saveStatus === 'unsaved' && <span>未保存</span>}
        </div>
      )}
    </div>
  );
};

export default RichTextEditor;
