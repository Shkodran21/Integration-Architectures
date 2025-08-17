const express = require('express');
const cookieSession = require('cookie-session');
const crypto = require('crypto');
const cors = require('cors');
const mongoose = require('mongoose');
const swaggerUi = require('swagger-ui-express');
const path = require('path');

const app = express();

/* ===== Swagger: ===== */
const openapiSpec = require('./openapi.json');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiSpec, { explorer: true }));
app.get('/openapi.json', (_req, res) => { res.json(openapiSpec); });

/* ===== Routes ===== */
const employeesRouter = require('./routes/salesman-Route');
const performanceRecordRoutes = require('./routes/performance-record-Route');
const opencrxRoutes = require('./routes/open-crx-Route');
const orangehrmRoutes = require('./routes/orange-hrm-Route');
// ✅ API-Routen (inkl. /api/login)
const apiRoutes = require('./routes/api-routes');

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

// Session
app.use(cookieSession({
    secret: crypto.randomBytes(32).toString('hex'),
    sameSite: false,
    secure: false,
    httpOnly: true,
}));

// CORS
app.use(cors({
    origin: environment.corsOrigins,
    credentials: true,
}));

/* ===== Routes mounten ===== */
app.use('/api/employees', employeesRouter);
app.use('/api/performance-record', performanceRecordRoutes);
app.use('/api/opencrx', opencrxRoutes);
app.use('/api/orangehrm', orangehrmRoutes);
app.use('/api', apiRoutes);
app.use('/api/orders', require('./routes/order-route'));
app.use('/api/performance-record', require('./routes/performance-recalc-route'));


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

        // ✅ DB-Handle in Express ablegen, damit auth-api -> req.app.get("db") funktioniert
        const db = mongoose.connection.db;
        app.set('db', db);

        // ✅ Admin-Seed einmalig (über userService, Funktionalität bleibt erhalten)
        await initDb(db);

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

/* ===== DB-Init ===== */
async function initDb(db) {
    const User = require("./models/User");
    const userService = require('./services/user-service');

    try {
        const userCount = await db.collection('users').countDocuments();
        if (userCount < 1) {
            const adminPassword = environment.defaultAdminPassword;

            // Admin-User über das bestehende Model/Service anlegen
            const adminUser = new User({
                username: 'admin',
                firstname: 'Admin',
                lastname: 'User',
                email: 'admin@example.com',
                password: adminPassword,  // Hashing übernimmt userService.add
                isAdmin: true
            });

            await userService.add(db, adminUser);
            console.log('Created default admin user (username: admin).');
        }
    } catch (err) {
        console.error('Error initializing database:', err.message);
    }
}
