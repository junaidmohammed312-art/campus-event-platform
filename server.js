const express = require('express');
const QRCode = require('qrcode');
const cors = require('cors');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

let events = [
  {id:1, name:'Tech Symposium 2026', date:'2026-10-15', location:'Main Auditorium', description:'AI, Web Dev, Hackathon'},
  {id:2, name:'Cultural Fest 2026', date:'2026-10-20', location:'Open Air Theatre', description:'Dance, Music, Drama'},
  {id:3, name:'Sports Meet 2026', date:'2026-10-25', location:'College Ground', description:'Cricket, Football, Athletics'}
];

let registrations = [];
if(fs.existsSync('data.json')){
  try{ registrations = JSON.parse(fs.readFileSync('data.json')); }catch(e){}
}
function save(){ fs.writeFileSync('data.json', JSON.stringify(registrations)); }

app.get('/api/events', (req,res)=> res.json(events));

app.post('/api/register', async (req,res)=>{
  const {event_id, student_name, email, rollno} = req.body;
  let exists = registrations.find(r=> r.event_id==event_id && r.rollno.toLowerCase()==rollno.toLowerCase());
  if(exists) return res.json({error:'Already registered for this event!'});
  
  const qr_code = `EVT${event_id}-${rollno.toUpperCase()}-${Date.now().toString().slice(-6)}${Math.floor(Math.random()*90+10)}`;
  const qrImage = await QRCode.toDataURL(qr_code);
  const reg = {id:Date.now(), event_id:parseInt(event_id), student_name, email, rollno, qr_code, attendance:0, date:new Date().toLocaleDateString()};
  registrations.push(reg);
  save();
  res.json({success:true, qr_code, qrImage});
});

app.post('/api/scan', (req,res)=>{
  const {qr_code} = req.body;
  let r = registrations.find(x=> x.qr_code===qr_code);
  if(!r) return res.json({success:false, msg:'Invalid QR!'});
  if(r.attendance==1) return res.json({success:false, msg:'Already marked!'});
  r.attendance=1; save();
  let ev = events.find(e=> e.id==r.event_id);
  res.json({success:true, student:r.student_name, rollno:r.rollno, event:ev.name});
});

app.get('/api/certificate/:qr', (req,res)=>{
  let r = registrations.find(x=> x.qr_code===req.params.qr);
  if(!r) return res.json({error:'Invalid QR'});
  if(r.attendance==0) return res.json({error:'Attendance not marked! Scan at gate first.'});
  let ev = events.find(e=> e.id==r.event_id);
  res.json({...r, event_name:ev.name});
});

app.get('/api/admin/registrations', (req,res)=>{
  let data = registrations.map(r=>{
    let ev = events.find(e=> e.id==r.event_id);
    return {...r, event_name:ev?ev.name:'Unknown'};
  });
  res.json(data);
});

 const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));