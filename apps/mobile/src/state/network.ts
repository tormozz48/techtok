import * as Network from 'expo-network';

const networkRestoredListeners = new Set<() => void>();

let isWifi = false;

let isConnected: boolean | undefined;

let started = false;

export function getIsWifi(): boolean {
  return isWifi;
}

export function addNetworkRestoredListener(listener: () => void): () => void {
  networkRestoredListeners.add(listener);
  return () => networkRestoredListeners.delete(listener);
}

export function startNetworkMonitoring(): void {
  if (started) return;
  started = true;

  Network.getNetworkStateAsync().then(applyNetworkState);

  Network.addNetworkStateListener(applyNetworkState);
}

function applyNetworkState(state: Network.NetworkState): void {
  isWifi = state.type === Network.NetworkStateType.WIFI;
  const wasConnected = isConnected;
  isConnected = state.isConnected;
  if (wasConnected === false && isConnected === true) {
    for (const listener of networkRestoredListeners) listener();
  }
}
