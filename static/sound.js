// A soft underwater soundscape. No audio is created until the first tap.
(() => {
  const button = document.querySelector('.sound');
  if (!window.AudioContext) return;

  let context, output, timer, enabled = false;

  function startPond() {
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = 0;
    output.connect(context.destination);

    // Low-pass filtered water noise with a slow, uneven swell.
    const foam = context.createBuffer(1, context.sampleRate * 5, context.sampleRate);
    const samples = foam.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const tide = context.createBufferSource();
    tide.buffer = foam;
    tide.loop = true;
    const filter = context.createBiquadFilter();
    filter.frequency.value = 480;
    const swell = context.createOscillator();
    swell.frequency.value = .085;
    const depth = context.createGain();
    depth.gain.value = 180;
    swell.connect(depth).connect(filter.frequency);
    tide.connect(filter).connect(output);
    swell.start();
    tide.start();
  }

  function tone(hz, endHz, volume, attack, length) {
    const now = context.currentTime;
    const note = context.createOscillator();
    const envelope = context.createGain();
    note.frequency.setValueAtTime(hz, now);
    note.frequency.exponentialRampToValueAtTime(endHz, now + length);
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(volume, now + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + length);
    note.connect(envelope).connect(output);
    note.start();
    note.stop(now + length);
  }

  function drift() {
    const notes = [146.83, 220, 293.66, 329.63, 440, 493.88];
    const hz = notes[Math.floor(Math.random() * notes.length)];
    tone(hz, hz, .14, .7, 6);
    tone(hz * 2, hz * 2.01, .04, .5, 4);
    timer = setTimeout(drift, 1800 + Math.random() * 2400);
  }

  function bubble() {
    const hz = 370 + Math.random() * 390;
    tone(hz, hz * 1.65, .25, .008, .22);
  }

  function play(active) {
    clearTimeout(timer);
    if (active) {
      context.resume();
      drift();
      bubble();
    } else {
      timer = setTimeout(() => context.suspend(), 450);
    }
    output.gain.setTargetAtTime(active ? .22 : 0, context.currentTime, .06);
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
    if (enabled && !event.target.closest('a, .sound, .view')) bubble();
  });
})();
