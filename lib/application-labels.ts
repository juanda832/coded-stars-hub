import { uiText } from './ui-language.ts'
import type { ApplicationStatus } from './types'
export const applicationLabels:Record<ApplicationStatus,string>={pending:uiText("En revisión"),confirmed:uiText("Confirmado"),not_selected:uiText("Otro Star fue seleccionado"),withdrawn:uiText("Solicitud retirada")}
