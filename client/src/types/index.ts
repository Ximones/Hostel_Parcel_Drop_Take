export interface Resident {
  id: string;
  full_name: string;
  room_number: string;
  phone_number: string;
  email: string;
  telegram_chat_id?: string | null;
  status: 'active' | 'inactive';
  created_at?: string;
  active_parcels_count?: number;
}

export interface ParcelSlot {
  id: string;
  slot_code: string;
  zone: string;
  location_type: string;
  is_occupied: number; // 0 or 1
  created_at?: string;
  parcel_id?: string;
  tracking_number?: string;
  courier_name?: string;
  resident_name?: string;
  room_number?: string;
  received_at?: string;
}

export interface Parcel {
  id: string;
  tracking_number: string;
  courier_name: string;
  resident_id: string;
  slot_id: string | null;
  pickup_pin: string;
  pickup_qr_token: string;
  status: 'pending_pickup' | 'collected' | 'overdue' | 'returned';
  received_at: string;
  collected_at?: string | null;
  collected_by_name?: string | null;
  staff_intake_user_id: string;
  staff_handover_user_id?: string | null;
  notes?: string | null;
  // Joined fields
  resident_name?: string;
  room_number?: string;
  resident_phone?: string;
  resident_email?: string;
  telegram_chat_id?: string | null;
  slot_code?: string;
  slot_zone?: string;
  slot_type?: string;
  // Calculated fields
  diffMins?: number;
  diffHours?: number;
  diffDays?: number;
  timeElapsedFormatted?: string;
  isOverdue?: boolean;
}

export interface NotificationLog {
  id: string;
  parcel_id: string;
  resident_id: string;
  channel: 'telegram' | 'email' | 'sms';
  recipient: string;
  title: string;
  message: string;
  status: 'queued' | 'sent' | 'failed' | 'delivered';
  created_at: string;
  full_name?: string;
  room_number?: string;
  tracking_number?: string;
  courier_name?: string;
  pickup_pin?: string;
}

export interface DashboardStats {
  pendingCount: number;
  overdueCount: number;
  collectedTodayCount: number;
  receivedTodayCount: number;
  totalResidents: number;
  slotStats: {
    total: number;
    occupied: number;
    available: number;
    occupancyRate: number;
  };
  courierBreakdown: Array<{ courier_name: string; count: number }>;
}
