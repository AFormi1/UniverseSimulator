const VOLUME = 0.2;
const NOISE_SECONDS = 4;
// seconds until a change can be heard fully
const RESPONSE_SECONDS = 0.25;
const FADE_SECONDS = 0.4;
// of the turbine: idle, and how much higher at full thrust and with the turbo
const TURBINE_HZ = 260;
const THRUST_RISE_HZ = 420;
const BOOST_RISE_HZ = 240;
// a turbine takes a while to speed up
const TURBINE_RESPONSE_SECONDS = 0.6;
// the walls of the cockpit swallow the high tones
const COCKPIT_CUTOFF_HZ = 520;
const OUTSIDE_CUTOFF_HZ = 9000;

export interface EngineSoundState {
  // 0 to 1, also while the ship brakes or flies backwards
  readonly thrust: number;
  readonly boost: number;
  readonly isInCockpit: boolean;
}

export interface EngineSound {
  readonly isOn: boolean;
  toggle(): void;
  update(state: EngineSoundState): void;
  // silent until the next update
  stop(): void;
}

interface Output {
  readonly context: AudioContext;
  readonly master: GainNode;
  readonly walls: BiquadFilterNode;
  readonly rumble: { readonly filter: BiquadFilterNode; readonly gain: GainNode };
  readonly jet: { readonly filter: BiquadFilterNode; readonly gain: GainNode };
  readonly turbine: { readonly gain: GainNode; readonly oscillator: OscillatorNode };
}

function createNoise(context: AudioContext): AudioBufferSourceNode {
  const buffer = context.createBuffer(1, context.sampleRate * NOISE_SECONDS, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.start();
  return source;
}

function createOutput(): Output {
  const context = new AudioContext();
  const master = context.createGain();
  master.gain.value = 0;
  const walls = context.createBiquadFilter();
  walls.type = 'lowpass';
  walls.connect(master);
  master.connect(context.createDynamicsCompressor()).connect(context.destination);

  const noise = createNoise(context);
  const createNoiseBand = (type: BiquadFilterType, q: number) => {
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.value = 0;
    noise.connect(filter).connect(gain).connect(walls);
    return { filter, gain };
  };
  const rumble = createNoiseBand('lowpass', 0.3);
  const jet = createNoiseBand('bandpass', 0.4);

  // a single pure tone: several close to each other would throb like a piston engine
  const oscillator = context.createOscillator();
  oscillator.frequency.value = TURBINE_HZ;
  const turbineGain = context.createGain();
  turbineGain.gain.value = 0;
  oscillator.connect(turbineGain).connect(walls);
  oscillator.start();
  return { context, master, walls, rumble, jet, turbine: { gain: turbineGain, oscillator } };
}

// the engines of the ship, made up while they run, so they need no files and no licence
export function createEngineSound(): EngineSound {
  let isOn = true;
  let isRunning = false;
  let output: Output | undefined;
  let suspendTimer: number | undefined;

  function fadeOut(): void {
    if (!output || !isRunning) return;
    isRunning = false;
    const { context, master } = output;
    master.gain.setTargetAtTime(0, context.currentTime, FADE_SECONDS / 3);
    suspendTimer = window.setTimeout(() => void context.suspend(), FADE_SECONDS * 2e3);
  }

  // no pictures are drawn in the background, so nothing would update the sound
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) fadeOut();
  });

  return {
    get isOn() {
      return isOn;
    },
    toggle() {
      isOn = !isOn;
      if (!isOn) fadeOut();
    },
    update({ thrust, boost, isInCockpit }) {
      if (!isOn || document.hidden) return;
      output ??= createOutput();
      const { context, master, walls, rumble, jet, turbine } = output;
      const glide = (param: AudioParam, value: number, seconds = RESPONSE_SECONDS): void =>
        void param.setTargetAtTime(value, context.currentTime, seconds);
      if (!isRunning) {
        isRunning = true;
        clearTimeout(suspendTimer);
        void context.resume();
        glide(master.gain, VOLUME, FADE_SECONDS / 3);
      }
      const power = thrust * (0.7 + 0.3 * boost);
      glide(walls.frequency, isInCockpit ? COCKPIT_CUTOFF_HZ * (1 + boost) : OUTSIDE_CUTOFF_HZ);
      glide(rumble.filter.frequency, 160 + 380 * power);
      glide(rumble.gain.gain, 0.7 * power);
      glide(jet.filter.frequency, 700 + 700 * thrust + 900 * boost);
      glide(jet.gain.gain, 0.22 * thrust + 0.14 * boost);
      glide(turbine.oscillator.frequency, TURBINE_HZ + THRUST_RISE_HZ * thrust + BOOST_RISE_HZ * boost, TURBINE_RESPONSE_SECONDS);
      glide(turbine.gain.gain, 0.026 * power);
    },
    stop: fadeOut,
  };
}
