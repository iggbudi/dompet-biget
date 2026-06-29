let activeProvider = null;
let activeSession = null;

export async function disconnectWalletConnect() {
  if (activeProvider) {
    try {
      await activeProvider.disconnect();
    } catch {
      // ignore
    }
    activeProvider = null;
  }
}

export async function disconnectWalletConnectTron() {
  activeSession = null;
}
