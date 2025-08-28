const socket = io();
const form = document.getElementById('form');
const input = document.getElementById('input');
const messages = document.getElementById('messages');

// Get user from URL
const params = new URLSearchParams(window.location.search);
const username = params.get('user');

// Redirect to login if no username
if (!username) {
  alert("You must log in first!");
  window.location.href = "/login.html"; // redirect to login page
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (input.value) {
    socket.emit('chat message', `${username}: ${input.value}`);
    input.value = '';
  }
});

socket.on('chat message', (msg) => {
  const item = document.createElement('li');
  if (msg.startsWith(username + ":")) {
    item.classList.add('user');
  } else {
    item.classList.add('other');
  }
  item.textContent = msg;
  messages.appendChild(item);
  messages.scrollTop = messages.scrollHeight;
});
