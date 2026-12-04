// Configuração pública do projeto. Valores vazios são intencionais:
// nenhum telefone, CRM ou domínio de outro projeto SET77 é herdado.
export const SITE = {
  workingName: 'TERRENOS',
  studio: 'SET77 Labs',
  version: '0.2.0',
  dataMode: 'demo' as 'demo' | 'live',
  /** Número comercial no formato internacional (ex.: 5511999999999). Vazio = não configurado. */
  whatsappNumber: null as string | null,
  /** Agenda externa: só aparece se configurada e testada. */
  schedulingUrl: null as string | null,
  noticeVersion: 'aviso-demo-2026-12-03',
} as const;

export function contactConfigured(): boolean {
  return SITE.dataMode === 'live' && !!SITE.whatsappNumber;
}
