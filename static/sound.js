// Only deliberate meows make a sound. The pond's automatic ones stay silent.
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
  function ring(at, hz, level, attack, decay, destination, endHz = hz) {
    const voice = context.createOscillator();
    const envelope = gain(0);
    voice.frequency.setValueAtTime(hz, at);
    voice.frequency.exponentialRampToValueAtTime(endHz, at + attack + .08);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + attack);
    envelope.gain.exponentialRampToValueAtTime(level * .2, at + attack + decay * .24);
    envelope.gain.exponentialRampToValueAtTime(.00001, at + attack + decay);
    voice.connect(envelope).connect(destination);
    voice.start(at);
    voice.stop(at + attack + decay);
  }

  function place(pan) {
    const side = context.createStereoPanner();
    side.pan.value = pan;
    side.connect(output);
    side.connect(room);
    return side;
  }

  function drop(at, hz, pan) {
    const side = place(pan);
    ring(at, hz, .034, .005, .25, side, hz * 1.55);
    ring(at + .09, hz * 1.37, .015, .004, .15, side, hz * 1.83);
    ring(at + .22, hz * .81, .009, .004, .21, side, hz * 1.15);
  }

  function playDrop(event) {
    if (!context) startPond();
    clearTimeout(idleTimer);
    if (context.state !== 'running') context.resume();
    const pan = event.detail ? event.clientX / innerWidth - .5 : 0;
    drop(context.currentTime, 310 + Math.random() * 130, pan);
    idleTimer = setTimeout(() => context.suspend(), 3000);
  }

  document.querySelectorAll('#meow, .m-bubble').forEach(button => {
    button.addEventListener('click', playDrop);
  });
})();
