import type { Parcel, Resident, ParcelSlot, NotificationLog, DashboardStats } from '../types';

const API_BASE = '/api';

export const api = {
  // Parcels API
  async getActiveParcels(params?: { courier?: string; room?: string; search?: string }): Promise<Parcel[]> {
    const query = new URLSearchParams();
    if (params?.courier) query.set('courier', params.courier);
    if (params?.room) query.set('room', params.room);
    if (params?.search) query.set('search', params.search);
    const res = await fetch(`${API_BASE}/parcels/active?${query.toString()}`);
    const data = await res.json();
    return data.parcels || [];
  },

  async getAllParcels(params?: { status?: string; courier?: string; search?: string; limit?: number }): Promise<Parcel[]> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.courier) query.set('courier', params.courier);
    if (params?.search) query.set('search', params.search);
    if (params?.limit) query.set('limit', params.limit.toString());
    const res = await fetch(`${API_BASE}/parcels?${query.toString()}`);
    const data = await res.json();
    return data.parcels || [];
  },

  async intakeParcel(payload: {
    tracking_number: string;
    courier_name: string;
    resident_id: string;
    slot_id?: string;
    notes?: string;
    staff_intake_user_id?: string;
  }): Promise<{ success: boolean; parcel: Parcel; notifications: any[]; message: string }> {
    const res = await fetch(`${API_BASE}/parcels/intake`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Intake failed');
    return data;
  },

  async verifyParcel(credentials: { pin?: string; qr_token?: string; tracking_number?: string }): Promise<{ success: boolean; parcel: Parcel }> {
    const res = await fetch(`${API_BASE}/parcels/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Verification failed');
    return data;
  },

  async handoverParcel(payload: {
    parcel_id: string;
    collected_by_name?: string;
    staff_handover_user_id?: string;
  }): Promise<{ success: boolean; parcel: Parcel; message: string }> {
    const res = await fetch(`${API_BASE}/parcels/handover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Handover failed');
    return data;
  },

  async getPickupPass(token: string): Promise<Parcel> {
    const res = await fetch(`${API_BASE}/parcels/${token}/pass`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Pass not found');
    return data.pass;
  },

  async sendReminder(parcelId: string): Promise<any> {
    const res = await fetch(`${API_BASE}/parcels/${parcelId}/remind`, {
      method: 'POST'
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to send reminder');
    return data;
  },

  async bulkRemindOverdue(): Promise<{ success: boolean; message: string; dispatchedCount: number }> {
    const res = await fetch(`${API_BASE}/parcels/bulk-remind`, {
      method: 'POST'
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to trigger bulk reminders');
    return data;
  },

  // Residents API
  async getResidents(params?: { search?: string; status?: string }): Promise<Resident[]> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status) query.set('status', params.status);
    const res = await fetch(`${API_BASE}/residents?${query.toString()}`);
    const data = await res.json();
    return data.residents || [];
  },

  async createResident(resident: Partial<Resident>): Promise<Resident> {
    const res = await fetch(`${API_BASE}/residents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(resident)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create resident');
    return data.resident;
  },

  async updateResident(id: string, updates: Partial<Resident>): Promise<Resident> {
    const res = await fetch(`${API_BASE}/residents/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update resident');
    return data.resident;
  },

  async bulkImportResidents(csvData: string): Promise<{ success: boolean; message: string; inserted: number; updated: number; errorCount: number; errors: string[] }> {
    const res = await fetch(`${API_BASE}/residents/bulk-import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csvData })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Bulk import failed');
    return data;
  },

  // Slots API
  async getSlots(params?: { zone?: string; occupied?: string }): Promise<{ slots: ParcelSlot[]; stats: any }> {
    const query = new URLSearchParams();
    if (params?.zone) query.set('zone', params.zone);
    if (params?.occupied) query.set('occupied', params.occupied);
    const res = await fetch(`${API_BASE}/slots?${query.toString()}`);
    const data = await res.json();
    return data;
  },

  async getNextAvailableSlot(): Promise<ParcelSlot | null> {
    const res = await fetch(`${API_BASE}/slots/next-available`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.slot || null;
  },

  async createSlot(payload: { slot_code: string; zone?: string; location_type?: string }): Promise<ParcelSlot> {
    const res = await fetch(`${API_BASE}/slots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create slot');
    return data.slot;
  },

  // Notifications & Stats
  async getNotifications(limit = 50): Promise<NotificationLog[]> {
    const res = await fetch(`${API_BASE}/notifications?limit=${limit}`);
    const data = await res.json();
    return data.logs || [];
  },

  async getStats(): Promise<DashboardStats> {
    const res = await fetch(`${API_BASE}/stats`);
    const data = await res.json();
    return data.stats;
  }
};
