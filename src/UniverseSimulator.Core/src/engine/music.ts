import type { Mood } from './level';

const VOLUME = 0.5;
const FADE_SECONDS = 2.5;
const CHORD_SECONDS = 9;
const REVERB_SECONDS = 5;

export interface Music {
  readonly isOn: boolean;
  toggle(): void;
  setMood(mood: Mood): void;
}

// decaying noise makes the reverb of a huge room
function createReverb(context: AudioContext): ConvolverNode {
  const length = context.sampleRate * REVERB_SECONDS;
  const impulse = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
    const samples = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
  }
  const reverb = context.createConvolver();
  reverb.buffer = impulse;
  return reverb;
}

// endless ambient music, made up while it plays, so it needs no files and no licence
export function createMusic(initialMood: Mood, isOnAtStart: boolean): Music {
  let mood = initialMood;
  let isOn = isOnAtStart;
  let output: { context: AudioContext; master: GainNode; reverb: ConvolverNode } | undefined;
  let chordTimer: number | undefined;
  let bellTimer: number | undefined;
  let suspendTimer: number | undefined;

  function openOutput(): NonNullable<typeof output> {
    if (output) return output;
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = 0;
    master.connect(context.createDynamicsCompressor()).connect(context.destination);
    const reverb = createReverb(context);
    reverb.connect(master);
    output = { context, master, reverb };
    return output;
  }

  function playNote(
    frequency: number,
    note: { type: OscillatorType; volume: number; attackSeconds: number; releaseSeconds: number; cutoffHz: number },
  ): void {
    const { context, master, reverb } = openOutput();
    const start = context.currentTime;
    const end = start + note.attackSeconds + note.releaseSeconds;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(note.volume, start + note.attackSeconds);
    envelope.gain.setTargetAtTime(0, start + note.attackSeconds, note.releaseSeconds / 5);
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = note.cutoffHz;
    filter.connect(envelope);
    envelope.connect(master);
    envelope.connect(reverb);
    // two slightly detuned oscillators sound warmer than one
    for (const detune of [-5, 5]) {
      const oscillator = context.createOscillator();
      oscillator.type = note.type;
      oscillator.frequency.value = frequency;
      oscillator.detune.value = detune;
      oscillator.connect(filter);
      oscillator.start(start);
      oscillator.stop(end);
      if (detune > 0) oscillator.onended = () => envelope.disconnect();
    }
  }

  const randomStep = (): number => mood.scale[Math.floor(Math.random() * mood.scale.length)];
  const frequencyOf = (semitones: number): number => mood.rootHz * Math.pow(2, semitones / 12);

  function playChord(): void {
    clearTimeout(chordTimer);
    const pad = { type: 'sawtooth', attackSeconds: 4, releaseSeconds: 10, cutoffHz: mood.brightnessHz } as const;
    for (const semitones of [0, 12 + randomStep(), 12 + randomStep()]) {
      playNote(frequencyOf(semitones), { ...pad, volume: 0.05 });
    }
    chordTimer = window.setTimeout(playChord, CHORD_SECONDS * 1e3);
  }

  function playBell(): void {
    clearTimeout(bellTimer);
    const bell = { type: 'sine', attackSeconds: 0.02, releaseSeconds: 4, cutoffHz: 4000 } as const;
    playNote(frequencyOf(36 + randomStep()), { ...bell, volume: 0.025 });
    bellTimer = window.setTimeout(playBell, mood.bellSeconds * (0.5 + Math.random()) * 1e3);
  }

  function start(): void {
    const { context, master } = openOutput();
    clearTimeout(suspendTimer);
    void context.resume();
    master.gain.setTargetAtTime(VOLUME, context.currentTime, FADE_SECONDS / 3);
    playChord();
    playBell();
  }

  function stop(): void {
    if (!output) return;
    const { context, master } = output;
    clearTimeout(chordTimer);
    clearTimeout(bellTimer);
    master.gain.setTargetAtTime(0, context.currentTime, FADE_SECONDS / 5);
    clearTimeout(suspendTimer);
    suspendTimer = window.setTimeout(() => void context.suspend(), FADE_SECONDS * 1e3);
  }

  // browsers only allow sound after a click, a tap or a key press
  const gestures = new AbortController();
  const startOnGesture = (): void => {
    if (!isOn) {
      gestures.abort();
      return;
    }
    start();
    // stays pending if the browser did not accept the gesture, then the next one counts
    void openOutput().context.resume().then(() => gestures.abort());
  };
  addEventListener('pointerup', startOnGesture, { signal: gestures.signal });
  addEventListener('keydown', startOnGesture, { signal: gestures.signal });

  document.addEventListener('visibilitychange', () => {
    if (!isOn || !output) return;
    if (document.hidden) stop();
    else start();
  });

  return {
    get isOn() {
      return isOn;
    },
    toggle() {
      isOn = !isOn;
      if (isOn) start();
      else stop();
    },
    // the old chord fades out while the new one swells
    setMood(newMood) {
      if (newMood === mood) return;
      mood = newMood;
      if (isOn && !document.hidden) playChord();
    },
  };
}
