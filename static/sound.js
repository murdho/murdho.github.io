// Only taps and the resulting 16-bit overflow make a sound.
(() => {
  if (!window.AudioContext) return;

  let context, output, room, idleTimer;

  function gain(level) {
    const node = context.createGain();
    node.gain.value = level;
    return node;
  }

  function startPond() {
    context = new AudioContext();
    output = gain(.37);
    output.connect(context.destination);

    // Short reflections and two softer echoes give the drop its underwater sound.
    room = gain(1);
    for (const [seconds, level, pan] of [
      [.053, .16, -.9], [.079, .16, .9], [.127, .12, -.6], [.183, .12, .6],
      [.574, .15, .55], [.876, .11, -.65]
    ]) {
      const echo = context.createDelay(1);
      echo.delayTime.value = seconds;
      const damp = context.createBiquadFilter();
      damp.frequency.value = 1900;
      damp.Q.value = -4;
      const side = context.createStereoPanner();
      side.pan.value = pan;
      room.connect(echo).connect(damp);
      damp.connect(gain(seconds < .2 ? .59 : .34)).connect(echo);
      damp.connect(gain(level)).connect(side).connect(output);
    }
  }

  // A rounded attack followed by a freely ringing decay.
  function ring(at, hz, level, attack, decay, destination, endHz = hz, glide = .08) {
    const voice = context.createOscillator();
    const envelope = gain(0);
    voice.frequency.setValueAtTime(hz, at);
    voice.frequency.exponentialRampToValueAtTime(endHz, at + attack + glide);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + attack);
    envelope.gain.exponentialRampToValueAtTime(level * .2, at + attack + decay * .24);
    envelope.gain.exponentialRampToValueAtTime(.00001, at + attack + decay);
    voice.connect(envelope).connect(destination);
    voice.start(at);
    voice.stop(at + attack + decay);
  }

  function place(pan, reflection = 1) {
    const side = context.createStereoPanner();
    side.pan.value = pan;
    side.connect(output);
    if (reflection === 1) side.connect(room);
    else side.connect(gain(reflection)).connect(room);
    return side;
  }

  function drop(at, hz, pan) {
    const side = place(pan);
    ring(at, hz, .68, .005, .25, side, hz * 1.55);
    ring(at + .09, hz * 1.37, .30, .004, .15, side, hz * 1.83);
    ring(at + .22, hz * .81, .18, .004, .21, side, hz * 1.15);
  }

  function playDrop(event) {
    if (!context) startPond();
    clearTimeout(idleTimer);
    if (context.state !== 'running') context.resume();
    const pan = event.detail ? event.clientX / innerWidth - .5 : 0;
    drop(context.currentTime, 310 + Math.random() * 130, pan);
    // Keep audio awake through the next automatic tick after choosing 65535.
    const idleDelay = event.currentTarget.classList.contains('is-max') ? 9000 : 3000;
    idleTimer = setTimeout(() => context.suspend(), idleDelay);
  }

  document.addEventListener('meow:carry', event => {
    if (document.hidden || context?.state !== 'running') return;
    // Follow the carry right to left, climbing one octave with very short echoes.
    const progress = event.detail / 15;
    const hz = 340 * 2 ** progress;
    const side = place(.35 - .7 * progress, .2);
    ring(context.currentTime, hz, .42 - .1 * progress, .003, .095, side, hz * 1.38, .032);
  });

  document.addEventListener('meow:pop', () => {
    if (document.hidden || context?.state !== 'running') return;
    const at = context.currentTime;
    const center = place(0);
    ring(at, 560, .58, .003, .18, center, 1240, .04);
    ring(at, 285, .36, .004, .14, center, 190, .05);
  });

  document.querySelectorAll('#meow, .m-bubble').forEach(button => {
    button.addEventListener('click', playDrop);
  });
})();
