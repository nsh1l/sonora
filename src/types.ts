// Shared contracts for the SONORA renderer: audio band values, scene names, native payloads.
// Phase-2 scope: the band values every renderer consumes, the style dispatch names, the
// native shell payload and the cross-window globals are typed; render-internal locals stay inferred.

/** Normalized 0..1 audio energy for one frequency band. */
export type Band = number;

/** The three analyzed bands plus RMS, as produced by Web Audio analysis or the native microphone snapshot. */
export interface BandValues {
  bass: Band;
  mids: Band;
  highs: Band;
  rms: Band;
}

/** One visual instrument, matching the #scene <option> values and the iOS native menu. */
export type SceneName = 'bloom' | 'orbit' | 'tide' | 'dub' | 'datamosh' | 'cymatic' | 'dice' | 'velvet' | 'enso';

export const SCENES: readonly SceneName[] = ['bloom', 'orbit', 'tide', 'dub', 'datamosh', 'cymatic', 'dice', 'velvet', 'enso'];

/** Native shell playback timeline (Apple Music or the link widgets). */
export interface NativeTimeline {
  playing: boolean;
  position: number;
  duration: number;
  track: string;
}

/** Payload delivered by native-bridge.js / RendererHost.swift through window.SONORA.setPayload. */
export interface NativePayload {
  mode: 'none' | 'local' | 'microphone' | 'apple' | 'spotify';
  bands: [Band, Band, Band];
  rms: Band;
  timeline: NativeTimeline;
  generation: number;
  title?: string;
  artist?: string;
  status?: string;
}

/** Per-frame composition snapshot shared by the dispatch, Bloom opening and Hold shape. */
export interface ShapeSnapshot {
  phase: number;
  level: number;
  mids: Band;
  highs: Band;
  bass: Band;
  open: number;
  attack: number;
}

/** window.SONORA API surface shared with native-bridge.js and the iOS WKWebView shell. */
export interface SonoraApi {
  setStyle?: (value: string) => void;
  setFrameRate?: (value: number) => void;
  setPerformance?: (name: string, value: number) => boolean;
  updateCredits?: (now: number, bass: Band, mids: Band, highs: Band, still: boolean, phase: number, native: NativePayload | null, audio: HTMLAudioElement) => void;
  pauseLocal?: () => void;
  releaseLocal?: () => void;
  clearLink?: () => void;
  recordTracks?: () => MediaStreamTrack[];
  setPayload?: (payload: NativePayload | string | null) => void;
  setShell?: () => void;
  [key: string]: unknown;
}

/** Widget runtime state owned by src/link.ts; the renderer only reads it. */
export interface LinkRuntimeState {
  generation: number;
  platform: 'soundcloud' | 'mixcloud';
  title: string;
  artist: string;
  position: number;
  duration: number;
  playing: boolean;
  connected?: boolean;
}

/** Self-hosted hls.js engine loaded on demand for SoundCloud spectrum mode. */
export interface HlsInstance {
  loadSource(url: string): void;
  attachMedia(el: HTMLMediaElement): void;
  on(event: string, cb: (event: unknown, details: {fatal?: boolean} | undefined) => void): void;
  destroy(): void;
}

export interface HlsEngine {
  new (): HlsInstance;
  isSupported(): boolean;
  Events: {ERROR: string};
}

/** Official SoundCloud widget API (https://w.soundcloud.com/player/api.js). */
export interface SoundCloudWidget {
  bind(event: string, handler: (event?: {relativePosition?: number}) => void): void;
  getCurrentSound(callback: (sound: {title: string; user?: {username?: string}; duration: number} | null) => void): void;
}

export interface SoundCloudWidgetApi {
  new (frame: HTMLIFrameElement): SoundCloudWidget;
  Events: Record<string, string>;
}

declare global {
  interface Window {
    __sonoraNative?: NativePayload;
    __sonoraLink?: LinkRuntimeState;
    __sonoraShell?: boolean;
    SONORA: SonoraApi;
    SONORA_I18N: {t: (key: string, values?: Record<string, string> | null) => string; apply: (root: Document) => void};
    Hls?: HlsEngine;
    webkitAudioContext?: typeof AudioContext;
    SC?: {Widget: SoundCloudWidgetApi};
  }
}
