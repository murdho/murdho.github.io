// A little lullaby for the pond. Nothing plays until the first tap on relax.
(() => {
  const button = document.querySelector('.sound');
  if (!window.AudioContext) return;

  // Six eighth notes per bar. The left hand rolls a chord under the melody.
  // Pairs in the right hand give the onset in eighth notes and the pitch.
  const eighth = .58;
  const score = [
    ['D3 A3 F#4',  0,'A4', 1.5,'D5', 2.5,'E5', 3,'F#5'],
    ['C#3 A3 E4',  0,'E5', 1.5,'C#5', 3,'A4'],
    ['B2 F#3 D4',  .5,'F#4', 2,'A4', 3,'B4', 4,'D5'],
    ['G2 D3 B3',   0,'B4', 2,'A4'],

    ['F#2 A3 D4',  0,'A4', 1.5,'D5', 2.5,'E5', 3,'F#5'],
    ['E3 A3 C#4',  0,'E5', 2,'A5', 3.5,'F#5', 4.5,'E5'],
    ['G2 D3 B3',   0,'D5', 2,'A4', 3.5,'B4'],
    ['A2 E3 D4',   0,'A4', 4.5,'F#4'],

    ['E3 B3 D4',   0,'G4', 1,'B4', 3,'D5'],
    ['B2 F#3 A3',  0,'F#5', 1.5,'E5', 2,'D5', 3.5,'B4'],
    ['G2 D3 B3',   0,'A4', 2,'B4', 3,'A4', 4,'F#4'],
    ['F#2 A3 D4',  0,'E4', 1.5,'F#4', 3,'A4'],

    ['E3 B3 G4',   1,'B4', 2,'D5', 3,'E5'],
    ['F#2 C#3 A3', 0,'C#5', 2,'A4', 3,'F#4'],
    ['G2 D3 B3',   .5,'F#4', 2,'A4', 3.5,'B4', 5,'D5'],
    ['A2 E3 A3',   0,'E5', 2,'D5', 3,'C#5'],

    ['D3 A3 F#4',  0,'A4', 1.5,'D5', 2.5,'E5', 3,'F#5'],
    ['C#3 A3 E4',  0,'E5', 2,'C#5', 3,'A4', 5,'B4'],
    ['B2 F#3 D4',  0,'D5', 1.5,'F#5', 3,'A5'],
    ['G2 D3 B3',   0,'F#5', 1,'E5', 3,'D5'],

    ['E3 B3 G4',   0,'B4', 1.5,'A4', 3,'G4'],
    ['A2 E3 C#4',  0,'E4', 2,'A4', 3,'C#5', 4.5,'E5'],
    ['D3 A3 F#4',  0,'D5', 2,'A4', 3.5,'F#4'],
    ['D3 A3 E4',   0,'D4']
  ];

  const steps = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function frequency(note) {
    const key = steps[note[0]] + (note.includes('#') ? 1 : 0);
    return 440 * 2 ** ((key - 9) / 12 + Number(note.at(-1)) - 4);
  }

  let context, output, room, timer, enabled = false;
  let bar = 0, nextBar = 0;

  function gain(level) {
    const node = context.createGain();
    node.gain.value = level;
    return node;
  }

  function startPond() {
    context = new AudioContext();
    output = gain(0);
    output.connect(context.destination);

    // Reflections are delayed copies of the music. No continuous sound source.
    room = gain(1);
    for (const [seconds, level, pan] of [
      [.053, .16, -.9], [.079, .16, .9], [.127, .12, -.6], [.183, .12, .6],
      [eighth * .99, .15, .55], [eighth * 1.51, .11, -.65]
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
    nextBar = context.currentTime + .08;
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

  function pluck(at, note, level, lead) {
    const hz = frequency(note);
    const side = place(lead ? .22 : -.3);
    const attack = lead ? .016 : .052;
    const decay = lead ? 4.9 : 6.6;
    if (lead) level *= Math.min(1, (490 / hz) ** .65);
    // The upper partials fade first, like a thumb lifting from a kalimba tine.
    ring(at, hz * 1.003, level, attack, decay, side, hz);
    ring(at, hz * 2.002, level * .32, attack, decay * .52, side);
    ring(at, hz * 3.01, level * .135, attack, decay * .25, side);
    if (lead) {
      ring(at, hz * 5.34, level * .065, .005, .49, side);
      ring(at + .023, hz * .998, level * .28, .12, decay, place(-.55));
    }
  }

  function drop(at, hz, pan) {
    const side = place(pan);
    ring(at, hz, .034, .005, .25, side, hz * 1.55);
    ring(at + .09, hz * 1.37, .015, .004, .15, side, hz * 1.83);
    ring(at + .22, hz * .81, .009, .004, .21, side, hz * 1.15);
  }

  function playBar(at, index) {
    const [chord, ...melody] = score[index];
    const [bass, middle, high] = chord.split(' ');
    pluck(at, bass, .115, false);
    pluck(at + eighth * 1.03, middle, .066, false);
    pluck(at + eighth * 2.06, high, .055, false);
    if (index % 2 === 0) pluck(at + eighth * 4.52, middle, .043, false);
    for (let i = 0; i < melody.length; i += 2) {
      const beat = melody[i];
      pluck(at + eighth * beat + .018, melody[i + 1], beat % 3 === 0 ? .115 : .085, true);
    }
    if (index % 2 === 1) {
      drop(at + eighth * (4 + Math.random()), 370 + Math.random() * 280, Math.random() * 1.4 - .7);
    }
  }

  // Keep the phrase on the audio clock across pauses and tab switches.
  function schedule() {
    const now = context.currentTime;
    if (nextBar < now) nextBar = now + .05;
    if (nextBar - now < .5) {
      playBar(nextBar, bar);
      bar = (bar + 1) % score.length;
      nextBar += 6 * eighth;
    }
    timer = setTimeout(schedule, (nextBar - now - .35) * 1000);
  }

  function play(active) {
    clearTimeout(timer);
    if (active) {
      context.resume();
      schedule();
    } else {
      timer = setTimeout(() => context.suspend(), 500);
    }
    output.gain.setTargetAtTime(active ? .37 : 0, context.currentTime, active ? .06 : .07);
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
      drop(context.currentTime, 310 + Math.random() * 130, event.clientX / innerWidth - .5);
    }
  });
})();
