export type UserRole = 'ADMIN' | 'GUEST';

export interface UserSession {
  username: string;
  role: UserRole;
  loggedInAt: string;
  mode: 'online' | 'offline';
}

export type DispatchOrigin = 'GQ' | 'TQ';

export interface DispatchLog {
  id: string;
  rowId?: string | number;
  rowIndex?: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm (24h) or normalized
  origin: DispatchOrigin;
  dispatcher: string;
  busNo: string;
  driver: string;
  conductor: string;
  route: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ArrivalLog {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  busNo: string;
  driver: string;
  conductor: string;
  createdAt?: string;
}

export type TroubleStatus = 'Trouble Reported' | 'Returned to Operation';

export interface TroubleLog {
  id: string;
  dateReported: string; // YYYY-MM-DD
  timeReported: string; // HH:mm
  busNo: string;
  troubleDetails: string;
  status: TroubleStatus;
  returnDate?: string;
  returnTime?: string;
  returnedBy?: string;
  createdAt?: string;
}

export interface AutocompleteLists {
  buses: string[];
  drivers: string[];
  conductors: string[];
  routes: string[];
  dispatchers: string[];
}

export interface TripSummaryItem {
  name: string;
  trips: number;
}

export interface SummaryData {
  byMonth?: TripSummaryItem[];
  byBus?: TripSummaryItem[];
  byDriver?: TripSummaryItem[];
  byConductor?: TripSummaryItem[];
}

export interface CachedDispatchData {
  logs: DispatchLog[];
  arrivalLogs: ArrivalLog[];
  troubleLogs: TroubleLog[];
  summary: SummaryData;
  lists: AutocompleteLists;
  lastSynced: string | null;
}

export type SyncActionType =
  | 'saveDispatch'
  | 'updateDispatch'
  | 'deleteDispatch'
  | 'saveArrivalUnit'
  | 'saveBusTrouble'
  | 'markBusReturned';

export interface SyncQueueItem {
  id: string;
  action: SyncActionType;
  payload: Record<string, unknown>;
  label: string;
  createdAt: string;
  retryCount: number;
  lastError?: string;
}

export type AppTab = 'dispatch' | 'arrival' | 'logs' | 'monitoring' | 'sync';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
}
