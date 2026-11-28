export type TrackerState =
  | 'IDLE'
  | 'SCANNING'
  | 'SIGNAL_DETECTED'
  | 'TARGET_LOCKED'
  | 'ERROR';

export interface EventLogItem {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'warn' | 'success' | 'alert' | 'system';
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    requestId: string;
  };
}
