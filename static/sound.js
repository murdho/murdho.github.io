// The pond stays silent until the first tap on relax.
(() => {
  const button = document.querySelector('.sound');
  if (!window.AudioContext) return;

  let context, output, reflections, timer, enabled = false;

  function gain(level) {
    const node = context.createGain();
    node.gain.value = level;
    return node;
  }

  function filter(type, hz, q) {
    const node = context.createBiquadFilter();
    node.type = type;
    node.frequency.value = hz;
    node.Q.value = q;
    return node;
  }

  function swell(param, period, depth) {
    const wave = context.createOscillator();
    wave.frequency.value = 1 / period;
    wave.connect(gain(depth)).connect(param);
    wave.start();
  }

  function startPond() {
    context = new AudioContext();
    output = gain(0);
    output.connect(context.destination);

    // Keep a shared center in the stereo field so the water stays full in mono.
    const water = context.createBuffer(2, context.sampleRate * 11, context.sampleRate);
    const left = water.getChannelData(0);
    const right = water.getChannelData(1);
    for (let i = 0; i < water.length; i++) {
      const center = Math.random() - .5;
      left[i] = center + Math.random() - .5;
      right[i] = center + Math.random() - .5;
    }
    const source = context.createBufferSource();
    source.buffer = water;
    source.loop = true;
    const current = source.connect(filter('highpass', 62, -5));
    const surface = current.connect(filter('lowpass', 225, -2));
    surface.connect(gain(.73)).connect(output);
    swell(surface.frequency, 19, 39);
    swell(surface.frequency, 31, 25);

    // Let gentle resonances emerge from the water itself, without note attacks.
    for (const [hz, period, level] of [[147, 23, 1.05], [220, 37, .88], [330, 29, .65]]) {
      const band = current.connect(filter('bandpass', hz, 48));
      const wash = gain(level);
      band.connect(wash).connect(output);
      swell(wash.gain, period, level * .8);
      swell(band.frequency, period * .7, hz * .012);
    }
    source.start();

    // A very slow open chord, swelling out of phase across the stereo field.
    for (const [hz, period, level, pan] of [
      [146.83, 27, .013, -.2], [220, 34, .015, .4],
      [293.66, 21, .011, -.5], [329.63, 45, .006, .25],
      [440, 39, .0035, -.3], [587.33, 25, .0025, .55]
    ]) {
      const voice = context.createOscillator();
      const position = context.createStereoPanner();
      const volume = gain(level);
      position.pan.value = pan;
      voice.frequency.value = hz;
      swell(voice.detune, period / 3, 5);
      swell(volume.gain, period, pan < 0 ? -level : level);
      voice.connect(volume).connect(position).connect(output);
      voice.start();
    }

    // A diffuse, dark tail for the little pockets of air.
    const tail = context.createBuffer(2, context.sampleRate * 1.6, context.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = tail.getChannelData(channel);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-6 * i / data.length);
      }
    }
    reflections = context.createConvolver();
    reflections.buffer = tail;
    reflections.connect(filter('lowpass', 900, -4)).connect(gain(2.4)).connect(output);
  }

  function bubble(at, hz, level, pan) {
    const air = context.createOscillator();
    const envelope = gain(0);
    const position = context.createStereoPanner();
    position.pan.value = pan;
    air.frequency.setValueAtTime(hz, at);
    air.frequency.exponentialRampToValueAtTime(hz * 1.26, at + .12);
    envelope.gain.setTargetAtTime(level, at, .008);
    envelope.gain.setTargetAtTime(0, at + .016, .029);
    air.connect(envelope).connect(position);
    position.connect(output);
    position.connect(reflections);
    air.start(at);
    air.stop(at + .4);
  }

  function drift() {
    timer = setTimeout(() => {
      const pan = Math.random() * 1.4 - .7;
      const hz = 290 + Math.random() * 240;
      const count = 2 + Math.floor(Math.random() * 4);
      let at = context.currentTime;
      for (let i = 0; i < count; i++) {
        bubble(at, hz * (.75 + Math.random() * .65), .03 + Math.random() * .05, pan);
        at += .065 + Math.random() * .24;
      }
      drift();
    }, 3500 + Math.random() * 5200);
  }

  function play(active) {
    clearTimeout(timer);
    if (active) {
      context.resume();
      drift();
    } else {
      timer = setTimeout(() => context.suspend(), 500);
    }
    output.gain.setTargetAtTime(active ? .37 : 0, context.currentTime, active ? 1 : .07);
  }

  button.hidden = false;
  button.addEventListener('click', () => {
    if (!context) startPond();
    enabled = !enabled;
    play(enabled);
    button.setAttribute('aria-pressed', String(enabled));
  });
  document.addEventListener('visibilitychange', () => {
    if (enabled) play(!document.hidden);
  });
  document.addEventListener('pointerdown', event => {
    if (enabled && !event.target.closest('a, .sound, .view')) {
      bubble(context.currentTime, 310 + Math.random() * 130, .07, event.clientX / innerWidth - .5);
    }
  });
})();
