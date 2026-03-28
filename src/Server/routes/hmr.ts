import type { ServerWebSocket } from 'bun';
import type { DynamicAppManifest } from '../../Shared/Constants/dynamicApps';

export interface HMRMessage {
  type:
    | 'reload'
    | 'app-registered'
    | 'app-unregistered'
    | 'app-error'
    | 'ready'
    | 'fs:add'
    | 'fs:change'
    | 'fs:unlink'
    | 'fs:addDir'
    | 'fs:unlinkDir';
  appId: string;
  timestamp: number;
  path?: string;
  manifest?: DynamicAppManifest;
  error?: string;
}

interface HMRClient {
  id: string;
}

const clients = new Set<ServerWebSocket<HMRClient>>();

export function handleHMROpen(ws: ServerWebSocket<HMRClient>): void {
  const clientId = ws.data?.id || 'unknown';
  clients.add(ws);
  console.log(`[HMR] Client connected: ${clientId}, total clients: ${clients.size}`);
  ws.send(JSON.stringify({ type: 'ready', appId: 'system', timestamp: Date.now() }));
}

export function handleHMRClose(ws: ServerWebSocket<HMRClient>): void {
  const clientId = ws.data?.id || 'unknown';
  clients.delete(ws);
  console.log(`[HMR] Client disconnected: ${clientId}, total clients: ${clients.size}`);
}

export function handleHMRMessage(ws: ServerWebSocket<HMRClient>, message: string | Buffer): void {
  const clientId = ws.data?.id || 'unknown';
  try {
    const data = JSON.parse(message.toString());
    console.log(`[HMR] Message from client ${clientId}:`, JSON.stringify(data));
  } catch (err) {
    console.error(`[HMR] Failed to parse message from client ${clientId}:`, err);
  }
}

export function broadcastHMREvent(message: HMRMessage): void {
  const data = JSON.stringify(message);
  console.log(`[HMR] Broadcasting ${message.type}:${message.appId} to ${clients.size} clients`);

  let sent = 0;
  clients.forEach(client => {
    try {
      client.send(data);
      sent++;
    } catch (err) {
      console.error(`[HMR] Failed to send to client:`, err);
    }
  });

  console.log(`[HMR] Successfully sent to ${sent}/${clients.size} clients`);
}

export function broadcastAppRegistered(appId: string, manifest: DynamicAppManifest): void {
  console.log(`[HMR] Broadcasting app-registered: ${appId} (${manifest.name})`);
  broadcastHMREvent({
    type: 'app-registered',
    appId,
    timestamp: Date.now(),
    manifest,
  });
}

export function broadcastAppUnregistered(appId: string): void {
  console.log(`[HMR] Broadcasting app-unregistered: ${appId}`);
  broadcastHMREvent({
    type: 'app-unregistered',
    appId,
    timestamp: Date.now(),
  });
}

export function broadcastAppError(appId: string, error: string): void {
  console.log(`[HMR] Broadcasting app-error: ${appId} - ${error}`);
  broadcastHMREvent({
    type: 'app-error',
    appId,
    timestamp: Date.now(),
    error,
  });
}

export function getHMRClientCount(): number {
  return clients.size;
}
