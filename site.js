const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function onPress(el, fn) {
  el.addEventListener('click', fn);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  });
}

// Sockeon: a message goes to the server, then out to everyone in the room
const clients = [...document.querySelectorAll('.client')];
const packets = document.getElementById('packets');
const roomsStatus = document.getElementById('rooms-status');
const server = { x: 220, y: 210 };
const at = (c) => ({ x: +c.dataset.x, y: +c.dataset.y });

async function travel(from, to) {
  if (calm) return;
  const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  dot.setAttribute('r', 9);
  dot.setAttribute('class', 'packet');
  packets.append(dot);
  await dot.animate(
    [from, to].map((p) => ({ transform: `translate(${p.x}px, ${p.y}px)` })),
    { duration: 380, easing: 'ease-in-out', fill: 'both' }
  ).finished;
  dot.remove();
}

clients.forEach((client, i) => onPress(client, async () => {
  const room = client.dataset.room;
  const members = clients.filter((c) => c.dataset.room === room);
  await travel(at(client), server);
  await Promise.all(members.map(async (c) => {
    await travel(server, at(c));
    c.classList.add('got');
    setTimeout(() => c.classList.remove('got'), 260);
  }));
  roomsStatus.textContent = `Client ${i + 1} sent a message. All ${members.length} clients in “${room}” got it, and nobody else did.`;
}));

// Workflow Manager: allowed moves depend on the current state and the role
const moves = {
  author: { Draft: ['Review'], Rejected: ['Draft'] },
  editor: { Review: ['Approved', 'Rejected'], Approved: ['Published'] },
};
const states = [...document.querySelectorAll('.state')];
const flowStatus = document.getElementById('flow-status');
let current = 'Draft';

function drawFlow() {
  const role = document.querySelector('input[name=role]:checked').value;
  const next = moves[role][current] ?? [];
  for (const s of states) {
    const name = s.dataset.s;
    const open = next.includes(name) || (current === 'Published' && name === 'Draft');
    s.classList.toggle('now', name === current);
    s.classList.toggle('next', open);
    s.setAttribute('tabindex', open ? 0 : -1);
    s.setAttribute('aria-disabled', !open);
  }
  const other = role === 'author' ? 'editor' : 'author';
  flowStatus.textContent =
    current === 'Published' ? 'Published. Click Draft to start again.'
    : next.length ? `Now in ${current}. As the ${role}, you can move it to ${next.join(' or ')}.`
    : `Now in ${current}. The ${role} can’t move it from here. Switch to ${other}.`;
}
states.forEach((s) => onPress(s, () => {
  if (!s.classList.contains('next')) return;
  current = s.dataset.s;
  drawFlow();
}));
document.querySelectorAll('input[name=role]').forEach((r) => r.addEventListener('change', drawFlow));
drawFlow();

// Push notifications
const samples = [
  ['New comment on your post', 'Someone replied a moment ago.'],
  ['Backup finished', 'Next one runs tonight at 02:00.'],
  ['Stock is low', 'Three items need reordering.'],
  ['Order #1043 paid', 'The invoice is ready to send.'],
];
const toasts = document.getElementById('toasts');
let sent = 0;
document.getElementById('notify').addEventListener('click', () => {
  const [title, text] = samples[sent++ % samples.length];
  const li = document.createElement('li');
  li.className = 'new';
  const b = document.createElement('b');
  const span = document.createElement('span');
  b.textContent = title;
  span.textContent = text;
  li.append(b, span);
  toasts.append(li);
  while (toasts.children.length > 3) toasts.firstChild.remove();
});
