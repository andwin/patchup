import type Workspace from '../types/workspace'
import { matchesAnyPattern } from './matches_pattern'

const filterWorkspaces = (
  workspaces: Workspace[],
  filter: string[] = [],
): Workspace[] => {
  if (!filter.length) return workspaces

  return workspaces.filter((workspace) =>
    matchesAnyPattern(filter, workspace.name),
  )
}

export default filterWorkspaces
