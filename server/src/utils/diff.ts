import * as Diff from 'diff';

export interface DiffResult {
  type: 'added' | 'removed' | 'unchanged';
  value: string;
}

export const compareVersions = (oldContent: string, newContent: string): DiffResult[] => {
  const changes = Diff.diffLines(oldContent, newContent);
  return changes.map(change => ({
    type: change.added ? 'added' : change.removed ? 'removed' : 'unchanged',
    value: change.value
  }));
};
