/*
    This file acts as the entry point for Node.js
*/

// Imports
const express = require('express');
const cookieSession = require('cookie-session');
const multer = require('multer');
const upload = multer();
const crypto = require('crypto');
const cors = require('cors');
const mongoose = require('mongoose');
const swaggerUi = require('swagger-ui-express');
const swaggerFile = require('./swagger-output.json');

/*
// Start Camunda Worker
require("./services/camunda-worker");
*/
const app = express();

// Swagger-Dokumentation verfügbar machen
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerFile));

// Routes
const salesman_Routes = require('./routes/salesman-Route');
const performance_record_Routes = require('./routes/performance-record-Route');
const opencrx_route = require('./routes/open-crx-Route');
const orangehrm_route = require('./routes/orange-hrm-Route');

// Environment Setup
let environment;
if (process.env.NODE_ENV === 'development') {
    environment = require('../environments/environment.js').default;
} else {
    environment = require('../environments/environment.prod.js').default;
}

app.set('environment', environment);

// Middleware Configuration
app.use(express.json()); // Adds support for JSON-encoded bodies
app.use(express.urlencoded({ extended: true })); // Adds support for URL-encoded bodies
app.use(cookieSession({
    secret: crypto.randomBytes(32).toString('hex'),
    sameSite: false,
    secure: false,
    httpOnly: false,
}));
app.use(cors({
    origin: environment.corsOrigins,
    credentials: true,
}));
app.use(upload.array()); // Adds support for multipart/form-data bodies

// Routes (After Middleware)
app.use('/api/salesman', salesman_Routes);
app.use('/api/performance-record', performance_record_Routes);
app.use('/api/opencrx',opencrx_route);
app.use('/api/orangehrm',orangehrm_route);

// Debugging Logs
console.log('Environment Object:', environment);
console.log('DB Config:', environment.db);
console.log('DB URI:', environment.db.uri);

// Database Connection (Using Mongoose)
mongoose.connect(environment.db.uri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(async () => {
        console.log('Connected to MongoDB via Mongoose');

        const runInitialSync = require('./init/initial-data-sync');
        if (environment.syncOnStart) {
            await runInitialSync(); // Sync ausführen, bevor Server startet
        }


        // Start the Server after DB Connection is Ready
        app.listen(environment.port, () => {
            console.log(`Webserver started on port ${environment.port}`);
        });
    })
    .catch((error) => {
        console.error('Failed to connect to MongoDB:', error.message);
    });

// Function to Initialize the Database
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
