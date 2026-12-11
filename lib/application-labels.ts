import { uiText } from './ui-language.ts'
import type { ApplicationStatus } from './types'
export const applicationLabels:Record<ApplicationStatus,string>={get pending() { return uiText("En revisión") },get confirmed() { return uiText("Confirmado") },get not_selected() { return uiText("Otro Star fue seleccionado") },get withdrawn() { return uiText("Solicitud retirada") }}
