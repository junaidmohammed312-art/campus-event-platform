const express = require('express');
const QRCode = require('qrcode');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const events = [
  { id: 1, name: 'Tech Symposium 2026', date: '2026-09-25', location: 'Main Auditorium', description: 'Paper presentation, coding contest and project expo.' },
  { id: 2, name: 'Cultural Fest', date: '2026-10-15', location: 'College Ground', description: 'Dance, music and other cultural events.' },
  { id: 3, name: 'Sports Meet', date: '2026-11-05', location: 'Sports Ground', description: 'Cricket, football, athletics and indoor games.' }
];

let registrations = [];
if (fs.existsSync('data.json')) {
  try { registrations = JSON.parse(fs.readFileSync('data.json')); } catch(e) { registrations = []; }
}
function saveData() { fs.writeFileSync('data.json', JSON.stringify(registrations, null, 2)); }

app.get('/api/events', (req, res) => res.json(events));

app.post('/api/register', async (req, res) => {
  const { event_id, student_name, rollno, email, dept } = req.body;
  const event = events.find(e => e.id == event_id);
  if (!event) return res.status(400).json({ error: 'Invalid event' });

  const already = registrations.find(r => r.event_id == event_id && r.rollno == rollno);
  if (already) return res.status(400).json({ error: 'Already registered for this event with this Roll No' });

  const qr_code = `EVT${event_id}-${rollno}-${Math.floor(100000 + Math.random() * 900000)}`;
  const qrImage = await QRCode.toDataURL(qr_code);

  registrations.push({ event_id: Number(event_id), event_name: event.name, student_name, rollno, email, dept, qr_code, attendance: 0 });
  saveData();
  res.json({ qr_code, qrImage, event_name: event.name });
});

app.post('/api/scan', (req, res) => {
  const student = registrations.find(r => r.qr_code === req.body.qr_code.trim());
  if (!student) return res.json({ success: false, message: 'Invalid QR Code' });
  if (student.attendance === 1) return res.json({ success: false, message: 'Already marked present', student });
  student.attendance = 1;
  saveData();
  res.json({ success: true, message: 'Attendance marked', student });
});

app.get('/api/certificate/:qr', (req, res) => {
  const student = registrations.find(r => r.qr_code === req.params.qr);
  if (!student) return res.status(404).json({ error: 'Invalid QR Code' });
  const event = events.find(e => e.id == student.event_id);
  res.json({ ...student, event_date: event.date });
});

app.get('/api/admin/registrations', (req, res) => res.json(registrations));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server running on port ' + PORT));