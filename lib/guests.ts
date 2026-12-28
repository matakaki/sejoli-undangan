import type { Attendance } from "@/lib/invitations";

export type GuestRow = {
  id: string; name: string; phone_number: string | null; wa_sent_status: boolean;
};
export type RsvpRow = {
  id: string; guest_name: string; attendance: Attendance; guest_count: number; message: string; created_at: string;
};

export const defaultWhatsappTemplate = "Yth. {nama},\n\nDengan bahagia kami mengundang Anda ke pernikahan kami. Silakan buka undangan dan konfirmasi kehadiran melalui tautan berikut:\n{link}\n\nTerima kasih.";

