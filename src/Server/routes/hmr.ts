import type { ServerWebSocket } from 'bun';

export interface HMRMessage {
  type: 'reload' | 'update';
  appId: string;
  timestamp: number;
}

interface HMRClient {
  id: string;
}

const clients = new Set<ServerWebSocket<HMRClient>>();

export function handleHMROpen(ws: ServerWebSocket<HMRClient>): void {
  clients.add(ws);
  console.log(`[HMR] Client connected, total: ${clients.size}`);
}

export function handleHMRClose(ws: ServerWebSocket<HMRClient>): void {
  clients.delete(ws);
  console.log(`[HMR] Client disconnected, total: ${clients.size}`);
}

export function handleHMRMessage(ws: ServerWebSocket<HMRClient>, message: string | Buffer): void {
  try {
    const data = JSON.parse(message.toString());
    console.log(`[HMR] Received message:`, data);
  } catch (err) {
    console.error(`[HMR] Failed to parse message:`, err);
  }
}

export function broadcastHMREvent(message: HMRMessage): void {
  const data = JSON.stringify(message);
  let sent = 0;
  clients.forEach(client => {
    try {
      client.send(data);
      sent++;
    } catch (err) {
      console.error(`[HMR] Failed to send to client:`, err);
    }
  });
  console.log(`[HMR] Broadcast ${message.type}:${message.appId} to ${sent} clients`);
}

export function getHMRClientCount(): number {
  return clients.size;
}
