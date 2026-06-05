import React from 'react';
import type { VersionDiff } from '@/types';
import './VersionDiffViewer.css';

interface VersionDiffViewerProps {
  diff: VersionDiff;
}

const VersionDiffViewer: React.FC<VersionDiffViewerProps> = ({ diff }) => {
  return (
    <div className="version-diff-container">
      <div className="version-info">
        <div className="version-item">
          <span className="version-label">旧版本:</span>
          {diff.oldVersion ? (
            <span className="version-value">
              v{diff.oldVersion.version} - {diff.oldVersion.name}
              <span className="version-date">
                ({new Date(diff.oldVersion.createdAt).toLocaleString()})
              </span>
            </span>
          ) : (
            <span className="version-value empty">初始版本</span>
          )}
        </div>
        <div className="version-item">
          <span className="version-label">新版本:</span>
          <span className="version-value">
            v{diff.newVersion.version} - {diff.newVersion.name}
            <span className="version-date">
              ({new Date(diff.newVersion.createdAt).toLocaleString()})
            </span>
          </span>
        </div>
      </div>

      <div className="diff-content">
        {diff.diff.map((part, index) => (
          <div
            key={index}
            className={`diff-line ${part.type}`}
          >
            <span className="diff-line-number">{index + 1}</span>
            <span className="diff-line-sign">
              {part.type === 'added' ? '+' : part.type === 'removed' ? '-' : ' '}
            </span>
            <pre className="diff-line-content">
              {part.value}
            </pre>
          </div>
        ))}
      </div>

      <div className="diff-legend">
        <div className="legend-item">
          <span className="legend-color added"></span>
          <span>新增内容</span>
        </div>
        <div className="legend-item">
          <span className="legend-color removed"></span>
          <span>删除内容</span>
        </div>
        <div className="legend-item">
          <span className="legend-color unchanged"></span>
          <span>未修改内容</span>
        </div>
      </div>
    </div>
  );
};

export default VersionDiffViewer;
