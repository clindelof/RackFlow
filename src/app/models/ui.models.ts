export type ToastKind = 'info' | 'success' | 'warning' | 'error';

export interface ToastMessage {
  id: number;
  text: string;
  kind: ToastKind;
}
