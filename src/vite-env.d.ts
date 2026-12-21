/// <reference types="vite/client" />
declare module 'lunar-javascript';

interface ClumsyDesktopState {
  widgetMode: boolean;
  alwaysOnTop: boolean;
  autoLaunch: boolean;
}

interface ClumsyDesktopBridge {
  isDesktop: true;
  getState: () => Promise<ClumsyDesktopState>;
  setWidgetMode: (enabled: boolean) => Promise<{ widgetMode: boolean }>;
  setAlwaysOnTop: (enabled: boolean) => Promise<{ alwaysOnTop: boolean }>;
  setAutoLaunch: (enabled: boolean) => Promise<{ autoLaunch: boolean }>;
  onStateChange: (cb: (state: ClumsyDesktopState) => void) => () => void;
}

interface Window {
  clumsyDesktop?: ClumsyDesktopBridge;
}
