/*
    This file acts as the entrypoint for node.js
 */
//Imports
const express = require('express');
const cookieSession = require('cookie-session');
const multer = require('multer');
const upload = multer();
const app = express();
const crypto = require('crypto');
const cors = require('cors');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const MongoClient = require('mongodb').MongoClient;

//Routes
const salesman_Routes = require('./routes/salesman');
const performance_record_Routes = require('./routes/performancerecord');


let environment;
if(process.env.NODE_ENV === 'development'){
    environment = require('../environments/environment.js').default;
}else{
    environment = require('../environments/environment.prod.js').default;
}

app.set('environment', environment);
app.use('/api/salesman', salesman_Routes);
app.use('/api/performancerecord', performance_record_Routes);
app.use(express.json()); //adds support for json encoded bodies
app.use(express.urlencoded({extended: true})); //adds support url encoded bodies
app.use(upload.array()); //adds support multipart/form-data bodies

app.use(cookieSession({
    secret: crypto.randomBytes(32).toString('hex'),
    sameSite: false,
    secure: false,
    httpOnly: false
}));

app.use(cors({
    origin: environment.corsOrigins,
    credentials: true
}));

const apiRouter = require('./routes/api-routes'); //get api-router from routes/api
app.use('/api', apiRouter); //mount api-router at path "/api"
// !!!! attention all middlewares, mounted after the router wont be called for any requests

//preparing database credentials for establishing the connection:
let db_credentials = '';
if(environment.db.username){
    db_credentials = environment.db.username+':'+environment.db.password+'@';
}


// Verwende die URI aus deiner environment.js-Datei
const environment = require('./environment'); // Pfad zu deiner environment-Datei


//Datenbank-Verbindung
MongoClient.connect(environment.default.db.uri, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(client => {
        console.log('Connected to MongoDB');
        const db = client.db(environment.default.db.name);

        app.set('db', db);

        app.listen(environment.default.port, () => {
            console.log(`Webserver started on port ${environment.default.port}`);
        });
    })
    .catch(error => console.error('Failed to connect to MongoDB', error));



async function initDb(db){
    if(await db.collection('users').count() < 1){ //if no user exists create admin user
        const userService = require('./services/user-service');
        const User = require("./models/User");

        const adminPassword = environment.defaultAdminPassword;
        await userService.add(db, new User('admin', '', 'admin', '', adminPassword, true));

        console.log('created admin user with password: '+adminPassword);
    }
}

