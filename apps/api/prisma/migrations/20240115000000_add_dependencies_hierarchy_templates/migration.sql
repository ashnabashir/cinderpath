-- Add parent_id for issue hierarchy
ALTER TABLE issues ADD COLUMN parent_id TEXT REFERENCES issues(id) ON DELETE SET NULL;
CREATE INDEX idx_issues_parent_id ON issues(parent_id);

-- Create issue_dependencies table
CREATE TABLE issue_dependencies (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  source_issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  target_issue_id TEXT NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('blocks', 'blocked_by', 'relates_to', 'duplicates', 'duplicated_by')),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  UNIQUE(source_issue_id, target_issue_id, type)
);

CREATE INDEX idx_dependencies_source ON issue_dependencies(source_issue_id);
CREATE INDEX idx_dependencies_target ON issue_dependencies(target_issue_id);

-- Create issue_templates table
CREATE TABLE issue_templates (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT,
  priority INTEGER NOT NULL DEFAULT 0 CHECK (priority >= 0 AND priority <= 4),
  estimate INTEGER CHECK (estimate >= 0),
  labels JSONB NOT NULL DEFAULT '[]',
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_templates_team ON issue_templates(team_id);
