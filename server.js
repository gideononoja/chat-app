const express = require('express');
const http = require('http');
const socketio = require('socket.io');
const bcrypt = require('bcryptjs');
const bodyParser = require('body-parser');
const fs = require('fs');
const nodemailer = require('nodemailer');

const app = express();
const server = http.createServer(app);
const io = socketio(server);

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

let users = {};
if (fs.existsSync('users.json')) {
  users = JSON.parse(fs.readFileSync('users.json'));
}

// Temporary store for verification codes
let verificationCodes = {};

// Redirect root to login page
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/login.html');
});

// Signup with email verification
app.post('/signup', (req, res) => {
  const { firstname, username, email, password } = req.body;

  if (users[email]) return res.send("Email already exists");

  // Generate a 6-digit verification code
  const code = Math.floor(100000 + Math.random() * 900000);

  // Save temporary signup data with code
  verificationCodes[email] = { firstname, username, password, code };

  // Send verification email
  let transporter = nodemailer.createTransport({
    service: 'gmail', // use your email service
    auth: {
      user: 'your_email@gmail.com',        // replace with your email
      pass: 'your_email_app_password'      // replace with app password
    }
  });

  let mailOptions = {
    from: 'your_email@gmail.com',
    to: email,
    subject: 'Love Chat Verification Code',
    text: `Hello ${firstname}, your Love Chat verification code is: ${code}`
  };

  transporter.sendMail(mailOptions, (err, info) => {
    if (err) {
      console.log(err);
      return res.send("Failed to send verification email.");
    }
    // Redirect to verification page
    res.redirect(`/verify.html?email=${encodeURIComponent(email)}`);
  });
});

// Verify email code
app.post('/verify', (req, res) => {
  const { email, code } = req.body;
  const record = verificationCodes[email];
  if (!record) return res.send("No verification pending for this email.");

  if (parseInt(code) === record.code) {
    // Save verified user
    const hash = bcrypt.hashSync(record.password, 10);
    users[email] = {
      firstname: record.firstname,
      username: record.username,
      email,
      password: hash
    };
    fs.writeFileSync('users.json', JSON.stringify(users));

    // Remove temporary verification data
    delete verificationCodes[email];

    res.redirect(`/index.html?user=${encodeURIComponent(record.username)}`);
  } else {
    res.send("Invalid verification code.");
  }
});

// Login
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  const user = users[email];
  if (!user) return res.send("User not found");
  if (!bcrypt.compareSync(password, user.password)) return res.send("Wrong password");
  res.redirect(`/index.html?user=${encodeURIComponent(user.username)}`);
});

// Chat with Socket.io
io.on('connection', socket => {
  socket.on('chat message', msg => {
    io.emit('chat message', msg);
  });
});

const PORT = 3000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
