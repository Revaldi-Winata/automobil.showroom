export type WebChatRoomStatus = 'OPEN' | 'ACTIVE' | 'CONVERTED_LEAD' | 'CLOSED';
export type WebChatSenderType = 'GUEST' | 'ADMIN' | 'SYSTEM';

export interface WebChatVehicleSummary {
  id: number;
  title: string;
  price: number;
  thumbnailUrl?: string | null;
  status?: string;
}

export interface WebChatMessageItem {
  id: number;
  roomId?: number;
  senderType: WebChatSenderType;
  senderName?: string;
  message: string;
  isRead?: boolean;
  createdAt: string;
}

export interface WebChatRoomListItem {
  id: number;
  sessionToken: string;
  guestName: string;
  guestPhone: string;
  status: WebChatRoomStatus;
  unreadCount: number;
  assignedAdmin?: {
    id: number;
    name: string;
  } | null;
  vehicle?: WebChatVehicleSummary | null;
  lastMessage?: {
    text: string;
    createdAt: string;
  } | null;
  createdAt: string;
  lastMessageAt?: string | null;
}

export interface WebChatRoomDetail {
  room: {
    id: number;
    sessionToken: string;
    guestName: string;
    guestPhone: string;
    status: WebChatRoomStatus;
    assignedAdmin?: {
      id: number;
      name: string;
    } | null;
    salesOrderId?: number | null;
    vehicle?: WebChatVehicleSummary | null;
  };
  messages: WebChatMessageItem[];
}

export interface WebChatGuestInitPayload {
  sessionToken?: string | null;
  name: string;
  phone: string;
  vehicleId?: number | null;
  initialMessage: string;
  _hp_verification?: string;
}

export interface WebChatGuestMessagePayload {
  sessionToken: string;
  roomId: number;
  message: string;
}

export interface WebChatConvertLeadPayload {
  priorityScore?: number;
  budgetRange?: number;
  notes?: string;
}
