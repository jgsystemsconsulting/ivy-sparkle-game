import type { VoiceClipId } from './types.ts';

const VOICE_STORAGE_KEY = 'ivy-sparkle-voice-v1';
const MAX_RECORD_MS = 2200;
const MAX_DATA_URL_LEN = 220_000;

type ClipMap = Partial<Record<VoiceClipId, string>>;

export class VoiceBank {
  private clips: ClipMap = {};
  private activeRecorder: MediaRecorder | null = null;
  private activeStream: MediaStream | null = null;
  private recordingId: VoiceClipId | null = null;

  constructor() {
    this.load();
  }

  public isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      !!navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined'
    );
  }

  public hasClip(id: VoiceClipId): boolean {
    return Boolean(this.clips[id]);
  }

  public isRecording(id?: VoiceClipId): boolean {
    if (!this.recordingId) return false;
    return id ? this.recordingId === id : true;
  }

  public play(id: VoiceClipId, muted: boolean): boolean {
    if (muted) return false;
    const src = this.clips[id];
    if (!src) return false;
    try {
      const audio = new Audio(src);
      audio.volume = 0.85;
      void audio.play().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  public clearClip(id: VoiceClipId): void {
    delete this.clips[id];
    this.save();
  }

  public clearAll(): void {
    this.stopRecording();
    this.clips = {};
    this.save();
  }

  public async record(
    id: VoiceClipId,
    onDone: (ok: boolean, message: string) => void,
  ): Promise<void> {
    if (!this.isSupported()) {
      onDone(false, 'Microphone recording not supported in this browser.');
      return;
    }
    this.stopRecording();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.activeStream = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      this.activeRecorder = recorder;
      this.recordingId = id;

      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        this.releaseStream();
        this.activeRecorder = null;
        this.recordingId = null;
        const blob = new Blob(chunks, { type: mimeType || 'audio/webm' });
        if (blob.size === 0) {
          onDone(false, 'Nothing recorded. Try again!');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          if (!dataUrl || dataUrl.length > MAX_DATA_URL_LEN) {
            onDone(false, 'Clip too long — keep it under 2 seconds!');
            return;
          }
          this.clips[id] = dataUrl;
          this.save();
          onDone(true, 'Saved! Play to hear your voice.');
        };
        reader.onerror = () => onDone(false, 'Could not save voice clip.');
        reader.readAsDataURL(blob);
      };

      recorder.start();
      window.setTimeout(() => {
        if (this.activeRecorder === recorder && recorder.state === 'recording') {
          recorder.stop();
        }
      }, MAX_RECORD_MS);
    } catch {
      this.releaseStream();
      this.activeRecorder = null;
      this.recordingId = null;
      onDone(false, 'Mic blocked or missing. Game SFX still work!');
    }
  }

  public stopRecording(): void {
    try {
      if (this.activeRecorder && this.activeRecorder.state === 'recording') {
        this.activeRecorder.stop();
      }
    } catch {
      // Ignore stop errors
    }
    this.releaseStream();
  }

  private releaseStream(): void {
    if (!this.activeStream) return;
    for (const track of this.activeStream.getTracks()) {
      try {
        track.stop();
      } catch {
        // Ignore track stop errors
      }
    }
    this.activeStream = null;
  }

  private load(): void {
    try {
      const raw = window.localStorage.getItem(VOICE_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<Record<VoiceClipId, unknown>>;
      const allowed: VoiceClipId[] = ['haaa_yaa', 'poof', 'round_clear'];
      for (const id of allowed) {
        const val = parsed[id];
        if (typeof val === 'string' && val.startsWith('data:audio/') && val.length <= MAX_DATA_URL_LEN) {
          this.clips[id] = val;
        }
      }
    } catch {
      this.clips = {};
    }
  }

  private save(): void {
    try {
      window.localStorage.setItem(VOICE_STORAGE_KEY, JSON.stringify(this.clips));
    } catch {
      // Ignore storage quota or restricted file:// errors
    }
  }
}
