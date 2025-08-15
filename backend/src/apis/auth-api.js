const userService = require('../services/user-service');
const authService = require('../services/auth-service');
const Credentials = require('../models/Credentials');
const Salesman = require('../models/salesman-model');

/**
 * endpoint, which handles login
 * Accepts body: { username, password } OR { email, password }
 */
exports.login = async function (req, res){
    try {
        const db = req.app.get('db');//get database from express
        const body = req.body || {};
        const creds = new Credentials(body.username || body.email, body.password);

        // 1) Verify base user (no password in return)
        const user = await userService.verify(db, { username: body.username, email: body.email, password: body.password });

        // 2) Enrich session user with employee mapping by email
        let sessionUser = { ...user };
        if (user?.email) {
            const emp = await Salesman.findOne({ email: String(user.email).toLowerCase() }).lean();
            if (emp) {
                sessionUser = {
                    ...sessionUser,
                    sid: emp.sid,
                    jobTitle: emp.jobTitle || null,
                    unit: emp.unit || null,
                    role: emp.role || null,        // 'sales' | 'hr' | 'ceo' | 'other'
                    fullName: emp.fullName || [emp.firstName, emp.lastName].filter(Boolean).join(' ') || null,
                    employeeId: emp.employeeId || null,
                    isSalesman: !!emp.isSalesman,
                };
            }
        }

        authService.authenticate(req.session, sessionUser); //mark session as authenticated
        res.send('login successful');
    } catch (err) {
        res.status(401).send('login failed');
    }
};

/**
 * Registers a user account for an existing employee by email.
 * Body: { email, password, username?, firstname?, lastname?, role? }
 * - email is used to map to Salesman
 * - role is optional; if provided, will be validated against the employee role
 */
exports.register = async function(req, res) {
    try {
        const db = req.app.get('db');
        const created = await userService.registerAndLink(db, req.body || {});
        res.status(201).json(created);
    } catch (err) {
        res.status(400).json({ error: err?.message || 'Registration failed' });
    }
};

exports.logout = function (req, res){
    authService.deAuthenticate(req.session);
    res.send('logout successful');
};

exports.isLoggedIn = function (req, res){
    if (req.session && (req.session.authenticated === true)) {
        res.send({loggedIn: true, user: req.session.user});
    }else {
        res.send({loggedIn: false});
    }
};
