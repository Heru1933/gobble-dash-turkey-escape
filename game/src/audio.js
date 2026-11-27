// All sound is synthesized with the Web Audio API: no audio files, no network,
// nothing to load. Every effect is a few oscillators shaped by a gain envelope,
// so the game stays silent until the player first presses a key or clicks.
export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      context = new AC();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  // One blip: a waveform sliding from `from` Hz to `to` Hz over `seconds`.
  function blip({ type = 'sine', from = 440, to = 440, seconds = 0.12, delay = 0, volume = 1 }) {
    if (muted || !ensure()) return;
    const t0 = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    jump() {
      blip({ type: 'sine', from: 320, to: 640, seconds: 0.14, volume: 0.7 });
    },
    doubleJump() {
      blip({ type: 'triangle', from: 480, to: 880, seconds: 0.12, volume: 0.6 });
    },
    slide() {
      blip({ type: 'sawtooth', from: 220, to: 110, seconds: 0.16, volume: 0.35 });
    },
    corn() {
      blip({ type: 'sine', from: 880, to: 880, seconds: 0.07, volume: 0.55 });
      blip({ type: 'sine', from: 1318, to: 1318, seconds: 0.1, delay: 0.07, volume: 0.55 });
    },
    pumpkin() {
      blip({ type: 'sine', from: 660, to: 660, seconds: 0.09, volume: 0.6 });
      blip({ type: 'sine', from: 990, to: 990, seconds: 0.09, delay: 0.08, volume: 0.6 });
      blip({ type: 'sine', from: 1320, to: 1320, seconds: 0.14, delay: 0.16, volume: 0.6 });
    },
    feather() {
      blip({ type: 'triangle', from: 1046, to: 1568, seconds: 0.22, volume: 0.55 });
    },
    hit() {
      blip({ type: 'sawtooth', from: 160, to: 60, seconds: 0.25, volume: 0.9 });
      blip({ type: 'square', from: 90, to: 45, seconds: 0.2, delay: 0.02, volume: 0.5 });
    },
    // The turkey's own gobble: five fast low clucks.
    gobble() {
      for (let i = 0; i < 5; i += 1) {
        blip({ type: 'square', from: 300 - i * 18, to: 190, seconds: 0.09, delay: i * 0.09, volume: 0.5 });
      }
    },
    escaped() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => {
        blip({ type: 'triangle', from: f, to: f, seconds: 0.22, delay: i * 0.11, volume: 0.65 });
      });
    },
    caught() {
      [392, 370, 349, 311].forEach((f, i) => {
        blip({ type: 'sawtooth', from: f, to: f * 0.94, seconds: 0.3, delay: i * 0.16, volume: 0.5 });
      });
    },
  };
}
