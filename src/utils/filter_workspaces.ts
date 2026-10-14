import type Workspace from '../types/workspace'
import matchesPattern from './matches_pattern'

const filterWorkspaces = (
  workspaces: Workspace[],
  filter: string[] = [],
): Workspace[] => {
  if (!filter.length) return workspaces

  return workspaces.filter((workspace) =>
    filter.some((pattern) => matchesPattern(pattern, workspace.name)),
  )
}

export default filterWorkspaces
