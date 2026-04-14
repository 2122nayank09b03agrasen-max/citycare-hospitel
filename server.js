const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json()); 

// --- MONGODB CONNECTION ---
mongoose.connect('mongodb://127.0.0.1:27017/citycareHospital')
    .then(() => console.log("Database Connected Successfully! 🥳"))
    .catch((err) => console.log("MongoDB Connection Error: ", err));

// ==========================================
// 1. DATABASE MODELS (Sirf Ek Baar)
// ==========================================

const User = mongoose.model('User', new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true, unique: true }, 
    password: { type: String, required: true }
}));

const Appointment = mongoose.model('Appointment', new mongoose.Schema({
    patientName: String,
    doctor: String,
    date: String,
    status: { type: String, default: "Pending" }
}));

const Medicine = mongoose.model('Medicine', new mongoose.Schema({
    patientName: String,
    medicineName: String,
    quantity: Number,
    status: { type: String, default: "Processing" }
}));

const LabTest = mongoose.model('LabTest', new mongoose.Schema({
    patientName: String,
    testType: String,
    date: String,
    status: { type: String, default: "Scheduled" }
}));

const Doctor = mongoose.model('Doctor', new mongoose.Schema({
    name: { type: String, required: true },
    specialty: { type: String, required: true }
}));

const Contact = mongoose.model('Contact', new mongoose.Schema({
    name: String,
    email: String,
    message: String,
    date: { type: Date, default: Date.now }
}));


// ==========================================
// 2. PATIENT ROUTES (Login & Booking)
// ==========================================

app.post('/api/signup', async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;
        const emailExists = await User.findOne({ email });
        if (emailExists) return res.status(400).json({ message: "This Gmail is already in use! 📧" });
        const phoneExists = await User.findOne({ phone });
        if (phoneExists) return res.status(400).json({ message: "This Phone Number is already in use! 📱" });

        await User.create({ name, email, phone, password });
        res.status(201).json({ message: "Account Created Successfully! ✅" });
    } catch (err) { res.status(500).json({ message: "Server Error" }); }
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email, password });
    if (user) res.json({ message: "Login Success!", name: user.name });
    else res.status(401).json({ message: "Invalid email or password!" });
});

// Bookings
app.post('/api/book-appointment', async (req, res) => {
    try { await Appointment.create(req.body); res.json({ message: "Appointment Booked Successfully!" }); } 
    catch (err) { res.status(500).send(err); }
});

app.post('/api/order-medicine', async (req, res) => {
    try { await Medicine.create(req.body); res.json({ message: "Medicine Ordered Successfully!" }); } 
    catch (err) { res.status(500).send(err); }
});

app.post('/api/book-labtest', async (req, res) => {
    try { await LabTest.create(req.body); res.json({ message: "Lab Test Scheduled Successfully!" }); } 
    catch (err) { res.status(500).send(err); }
});

app.post('/api/contact', async (req, res) => {
    try { await Contact.create(req.body); res.json({ message: "Message sent to Admin!" }); } 
    catch (err) { res.status(500).send(err); }
});


// ==========================================
// 3. TRACKER ROUTES (History Fetch)
// ==========================================
// Regex use kiya hai taaki naam ke space ya capital letters se error na aaye
app.get('/api/my-history/:name', async (req, res) => {
    try {
        const myAppointments = await Appointment.find({ patientName: { $regex: new RegExp("^" + req.params.name, "i") } });
        res.json(myAppointments);
    } catch(err) { res.status(500).send(err); }
});

app.get('/api/my-medicines/:name', async (req, res) => {
    try {
        const myMeds = await Medicine.find({ patientName: { $regex: new RegExp("^" + req.params.name, "i") } });
        res.json(myMeds);
    } catch(err) { res.status(500).send(err); }
});

app.get('/api/my-labtests/:name', async (req, res) => {
    try {
        const myLabs = await LabTest.find({ patientName: { $regex: new RegExp("^" + req.params.name, "i") } });
        res.json(myLabs);
    } catch(err) { res.status(500).send(err); }
});

// Get Doctors for Booking Page
app.get('/api/doctors', async (req, res) => {
    res.json(await Doctor.find());
});


// ==========================================
// 4. ADMIN ROUTES
// ==========================================

app.post('/api/admin/login', (req, res) => {
    const { email, password } = req.body;
    if (email === "admin@citycare.com" && password === "admin123") res.json({ message: "Admin Login Success!" });
    else res.status(401).json({ message: "Invalid Credentials!" });
});

app.post('/api/admin/add-doctor', async (req, res) => {
    try { await Doctor.create(req.body); res.json({ message: "New Doctor added successfully! 👨‍⚕️" }); } 
    catch (err) { res.status(500).json({ message: "Error adding doctor" }); }
});

// 👉 NAYA: Appointment Approve karne ka Route
app.put('/api/admin/approve-appointment/:id', async (req, res) => {
    try {
        const appointmentId = req.params.id;
        await Appointment.findByIdAndUpdate(appointmentId, { status: "Approved ✅" });
        res.json({ message: "Appointment Approved Successfully!" });
    } catch (err) {
        res.status(500).json({ message: "Approval failed!" });
    }
});

// 👉 UPDATE: Password chhupa kar saare users bhejna
app.get('/api/admin/users', async (req, res) => {
    try {
        // '-password' ka matlab hai ki admin ko user ka password nahi dikhega (Security!)
        const users = await User.find({}, '-password'); 
        res.json(users);
    } catch (err) {
        res.status(500).send(err);
    }
});

app.get('/api/admin/appointments', async (req, res) => res.json(await Appointment.find()));
app.get('/api/admin/medicines', async (req, res) => res.json(await Medicine.find()));
app.get('/api/admin/labtests', async (req, res) => res.json(await LabTest.find()));
app.get('/api/admin/contacts', async (req, res) => res.json(await Contact.find()));


// --- SERVER START ---
app.listen(PORT, () => {
    console.log(`\n🚀 MAIN SERVER RUNNING ON PORT ${PORT}`);
    console.log(`🔗 Local Link: http://localhost:${PORT}`);
});
