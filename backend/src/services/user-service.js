const crypto = require('crypto');
const salt = 'integrationArchitectures';


/**
 * Finds a user by username.
 * Backwards-compat für unit-tests: userService.get(db, username)
 * @param db
 * @param {string} username
 * @return {Promise<object|null>}
 */
exports.get = async function (db, username) {
    if (!username) return null;
    const uname = String(username).trim();
    return await db.collection('users').findOne({ username: uname });
};

/**
 * inserts a new user into database & hashes its password
 * @param db target database
 * @param {User} user new user
 * @return {Promise<any>}
 */
exports.add = async function (db, user){
    user.password = hashPassword(user.password);
    return (await db.collection('users').insertOne(user)).insertedId; //return unique ID
};

/**
 * Registers a new user and links them to an existing Salesman/Employee by email.
 * - Uses email as unique key for mapping to Salesman.
 * - If username is omitted, it defaults to the email.
 * - Optionally enforces intended role: 'sales' | 'hr' | 'ceo'
 * @param db
 * @param {{email:string, password:string, username?:string, firstname?:string, lastname?:string, role?:string}} data
 * @return {Promise<object>} created user document without password
 */
exports.registerAndLink = async function(db, data) {
    const email = String(data.email || '').trim().toLowerCase();
    const username = String(data.username || email || '').trim();
    const password = String(data.password || '');
    const firstname = data.firstname || undefined;
    const lastname = data.lastname || undefined;
    const intendedRole = data.role ? String(data.role).toLowerCase() : null;

    if (!email || !password) {
        throw new Error('email and password are required');
    }

    const existing = await db.collection('users').findOne({ $or: [ { email }, { username } ] });
    if (existing) {
        throw new Error('A user with this email/username already exists');
    }

    // Lookup Salesman/Employee by email
    const salesman = await db.collection('salesmen').findOne({ email });
    if (!salesman) {
        throw new Error('No employee with this email exists. Sync OrangeHRM employees first.');
    }

    // Optional role enforcement
    const empRole = String(salesman.role || '').toLowerCase();
    const empIsSalesman = !!salesman.isSalesman;
    if (intendedRole) {
        if (intendedRole === 'sales' && !(empRole === 'sales' || empIsSalesman)) {
            throw new Error('Employee is not marked as Sales / isSalesman=false');
        }
        if (intendedRole === 'hr' && empRole !== 'hr') {
            throw new Error('Employee is not HR');
        }
        if (intendedRole === 'ceo' && empRole !== 'ceo') {
            throw new Error('Employee is not CEO');
        }
    }

    const userDoc = {
        username,
        firstname: firstname ?? salesman.firstName ?? null,
        lastname:  lastname  ?? salesman.lastName  ?? null,
        email,
        password,          // will be hashed by add()
        isAdmin: empRole === 'ceo' ? true : false, // admin fallback = ceo
    };

    const insertedId = await exports.add(db, userDoc);

    const created = await db.collection('users').findOne({ _id: insertedId }, { projection: { password: 0 } });
    return created;
};

/**
 * verifies user credentials.
 * Accepts either {username,password} or {email,password}.
 * Returns the user document WITHOUT password if valid.
 * @param db
 * @param {{username?:string,email?:string,password:string}} credentials
 * @return {Promise<object>}
 */
exports.verify = async function (db, credentials){
    const uname = credentials.username ? String(credentials.username).trim() : null;
    const email = credentials.email ? String(credentials.email).trim().toLowerCase() : null;
    const password = String(credentials.password || '');

    // find by username first (backwards compatible), else by email
    const user = await db.collection('users').findOne({
        $or: [
            ...(uname ? [{ username: uname }] : []),
            ...(email ? [{ email }] : [])
        ]
    });

    if (!user) throw new Error('user not found');

    if (!verifyPassword(password, user.password)) throw new Error('invalid password');

    // return without password (keep original shape for tests)
    const { password: _pw, ...safe } = user;
    return safe;
};

/**
 * hashes password with sha3 256bit
 * @param {string} password
 * @return {string} hashed password
 */
function hashPassword(password){
    let hash = crypto.createHmac('sha3-256', salt);
    hash.update(password);
    return hash.digest('base64');
}

/**
 * verifies password against hash
 * @param {string} password password to verify
 * @param {string} hash hash of expected password
 * @return {boolean} true if password matches
 */
function verifyPassword(password, hash){
    return hashPassword(password) === hash; //verify by comparing hashes
}
