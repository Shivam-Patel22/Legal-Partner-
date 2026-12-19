import { randomUUID } from 'node:crypto';
import type { Response } from 'express';

export interface RealtimeEventMessage {
  id: string;
  event: string;
  payload: Record<string, unknown>;
  timestamp: string;
}

const roomClients = new Map<string, Set<Response>>();

function addClientToRoom(room: string, res: Response) {
  let set = roomClients.get(room);
  if (!set) {
    set = new Set<Response>();
    roomClients.set(room, set);
  }
  set.add(res);
}

function removeClientFromRoom(room: string, res: Response) {
  const set = roomClients.get(room);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) {
    roomClients.delete(room);
  }
}

export function subscribeClient(rooms: string[], res: Response): () => void {
  const uniqueRooms = Array.from(new Set(rooms.filter(Boolean)));
  for (const room of uniqueRooms) {
    addClientToRoom(room, res);
  }
  return () => {
    for (const room of uniqueRooms) {
      removeClientFromRoom(room, res);
    }
  };
}

function writeSse(res: Response, message: RealtimeEventMessage) {
  if (res.writableEnded || res.destroyed) return;
  res.write(`id: ${message.id}\nevent: ${message.event}\ndata: ${JSON.stringify(message)}\n\n`);
}

export function emitRealtimeEvent(
  rooms: string[],
  event: string,
  payload: Record<string, unknown> = {}
) {
  if (rooms.length === 0) return;
  const message: RealtimeEventMessage = {
    id: randomUUID(),
    event,
    payload,
    timestamp: new Date().toISOString(),
  };

  const sent = new Set<Response>();
  for (const room of rooms) {
    const clients = roomClients.get(room);
    if (!clients) continue;
    for (const res of clients) {
      if (sent.has(res)) continue;
      sent.add(res);
      try {
        writeSse(res, message);
      } catch {
        removeClientFromRoom(room, res);
      }
    }
  }
}

export function emitToUsers(userIds: Array<string | undefined | null>, event: string, payload: Record<string, unknown> = {}) {
  const rooms = userIds.filter(Boolean).map((id) => `user:${id}`);
  emitRealtimeEvent(rooms, event, payload);
}

export function emitToCompany(companyId: string | undefined | null, event: string, payload: Record<string, unknown> = {}) {
  if (!companyId) return;
  emitRealtimeEvent([`company:${companyId}`], event, payload);
}

export function emitToAdmins(event: string, payload: Record<string, unknown> = {}) {
  emitRealtimeEvent(['admin'], event, payload);
}
