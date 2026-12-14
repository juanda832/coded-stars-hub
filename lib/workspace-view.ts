import type {User} from './types.ts'
import {WorkflowError} from './workflow-error.ts'

export const viewHeader = 'x-coded-view'
export const changedView = 'Cambió la cuenta o el recorrido. Vuelve a abrir el Hub antes de guardar.'

// An expected view is a consistency check only. The server derives the user,
// permissions and storage namespace exclusively from its authenticated session.
export function viewKey(user: Pick<User,'id'|'role'|'reviewer'>) {
  return JSON.stringify([user.id, user.role, user.reviewer?.id ?? null])
}
export function assertExpectedView(expected:string|null, actual:User, required:boolean) {
  if ((expected === null && required) || (expected !== null && expected !== viewKey(actual)))
    throw new WorkflowError(changedView,409)
}
