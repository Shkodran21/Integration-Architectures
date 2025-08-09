const express = require('express');
const cookieSession = require('cookie-session');
const crypto = require('crypto');
const cors = require('cors');
const mongoose = require('mongoose');
const swaggerUi = require('swagger-ui-express');
const path = require('path');

const app = express();

/* ===== Swagger: NUR openapi.json (manuell gepflegt) ===== */
const openapiSpec = require('./openapi.json');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiSpec, { explorer: true }));

// Optional: openapi.json auch direkt ausliefern (hilfreich für Diff/Downloads)
app.get('/openapi.json', (_req, res) => {
    res.json(openapiSpec);
});

/* ===== Routes ===== */
const employeesRouter = require('./routes/salesman-Route');
const performanceRecordRoutes = require('./routes/performance-record-Route');
const opencrxRoutes = require('./routes/open-crx-Route');
const orangehrmRoutes = require('./routes/orange-hrm-Route');

/* ===== Environment Setup ===== */
let environment;
if (process.env.NODE_ENV === 'development') {
    environment = require('../environments/environment.js').default;
} else {
    environment = require('../environments/environment.prod.js').default;
}
app.set('environment', environment);

/* ===== Middleware ===== */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ⚠️ Multer NICHT global aktivieren (sonst fängt es alle Requests ab).
// Falls du Uploads brauchst, binde Multer NUR in den betroffenen Routen ein.
// Beispiel in einer Route: router.post('/upload', upload.array('files'), handler);

// Session
app.use(cookieSession({
    secret: crypto.randomBytes(32).toString('hex'),
    sameSite: false,    // in Prod: 'lax' oder 'strict' erwägen
    secure: false,      // in Prod: true hinter HTTPS
    httpOnly: true,     // true ist sicherer
}));

// CORS
app.use(cors({
    origin: environment.corsOrigins,
    credentials: true,
}));

/* ===== Routes mounten ===== */
app.use('/employees', employeesRouter);
app.use('/api/performance-record', performanceRecordRoutes);
app.use('/api/opencrx', opencrxRoutes);
app.use('/api/orangehrm', orangehrmRoutes);

/* ===== Healthcheck (optional, nützlich) ===== */
app.get('/health', (_req, res) => res.status(200).json({ status: 'ok' }));

/* ===== Debug Logs ===== */
console.log('Environment Object:', environment);
console.log('DB Config:', environment.db);
console.log('DB URI:', environment.db.uri);

/* ===== MongoDB Verbindung ===== */
mongoose.connect(environment.db.uri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(async () => {
        console.log('Connected to MongoDB via Mongoose');

        const runInitialSync = require('./init/initial-data-sync');
        if (environment.syncOnStart) {
            await runInitialSync();
        }

        app.listen(environment.port, () => {
            console.log(`Webserver started on port ${environment.port}`);
        });
    })
    .catch((error) => {
        console.error('Failed to connect to MongoDB:', error.message);
    });

/* ===== DB-Init (optional) ===== */
async function initDb() {
    const User = require("./models/User");
    const userService = require('./services/user-service');

    try {
        const userCount = await mongoose.connection.db.collection('users').countDocuments();
        if (userCount < 1) {
            const adminPassword = environment.defaultAdminPassword;
            await userService.add(new User({
                username: 'admin',
                password: adminPassword,
                role: 'admin',
            }));
            console.log(`Created admin user with password: ${adminPassword}`);
        }
    } catch (err) {
        console.error('Error initializing database:', err.message);
    }
}
