const form = document.getElementById('chatForm');
const input = document.getElementById('prompt');
const messages = document.getElementById('messages');
const welcome = document.getElementById('welcome');
const sendBtn = document.getElementById('sendBtn');
const historyEl = document.getElementById('history');
const sidebar = document.getElementById('sidebar');
let conversations = [];
let current = [];
let busy = false;

function newConversation() {
  current = [];
  messages.innerHTML = '';
  welcome.hidden = false;
  input.value = '';
  renderHistory();
  sidebar.classList.remove('open');
}
function renderHistory() {
  historyEl.innerHTML = '';
  if (!conversations.length) {
    historyEl.innerHTML = '<p class="empty-history">Suas conversas recentes aparecerão aqui.</p>';
    return;
  }
  conversations.slice().reverse().forEach((c, index) => {
    const b = document.createElement('button');
    b.className = 'history-item';
    b.textContent = c.title;
    b.addEventListener('click', () => {
      current = c.messages;
      messages.innerHTML = '';
      welcome.hidden = true;
      current.forEach(m => addMessage(m.role, m.content));
      sidebar.classList.remove('open');
    });
    historyEl.appendChild(b);
  });
}
function addMessage(role, content) {
  const row = document.createElement('div');
  row.className = `message ${role}`;
  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.textContent = role === 'user' ? 'VOCÊ' : 'P+J';
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = content;
  row.append(avatar, bubble);
  messages.appendChild(row);
  row.scrollIntoView({ behavior: 'smooth', block: 'end' });
}
function setBusy(value) {
  busy = value;
  sendBtn.disabled = value;
  sendBtn.textContent = value ? '…' : '➤';
}
async function sendMessage(text) {
  const content = text.trim();
  if (!content || busy) return;
  welcome.hidden = true;
  current.push({ role: 'user', content });
  addMessage('user', content);
  input.value = '';
  input.style.height = 'auto';
  setBusy(true);
  const typing = document.createElement('div');
  typing.className = 'typing';
  typing.textContent = 'Pedro + Julia está pensando…';
  messages.appendChild(typing);
  try {
    const response = await fetch('/.netlify/functions/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: current.slice(-20) })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Não foi possível obter uma resposta.');
    typing.remove();
    current.push({ role: 'assistant', content: data.reply });
    addMessage('assistant', data.reply);
    const existing = conversations.find(c => c.messages === current);
    if (!existing) conversations.push({ title: content.slice(0, 34), messages: current });
    renderHistory();
  } catch (error) {
    typing.remove();
    addMessage('assistant', `Ops! ${error.message} Confira se a chave da API foi configurada na Netlify e tente novamente.`);
    current.pop();
  } finally {
    setBusy(false);
    input.focus();
  }
}
form.addEventListener('submit', e => { e.preventDefault(); sendMessage(input.value); });
input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 160) + 'px'; });
input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
document.getElementById('newChat').addEventListener('click', newConversation);
document.getElementById('menuBtn').addEventListener('click', () => sidebar.classList.toggle('open'));
document.querySelectorAll('.suggestion').forEach(b => b.addEventListener('click', () => sendMessage(b.dataset.prompt)));
