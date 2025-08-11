const Salesman = require('../models/salesman-model');

// --- Helpers ---------------------------------------------------------------

function normalizeCreateInput(raw) {
    const body = { ...raw };

    // erlaubte Rollen
    if (body.role) body.role = String(body.role).toLowerCase();

    // Legacy-Aliasse mappen: code/governmentId -> sid
    const sidCandidate = body.sid ?? body.code ?? body.governmentId;
    if (sidCandidate !== undefined && sidCandidate !== null) {
        const numSid = Number(sidCandidate);
        if (!Number.isNaN(numSid)) {
            body.sid = numSid;
        } else {
            delete body.sid;
        }
    }

    // employeeId als String
    if (body.employeeId != null) {
        body.employeeId = String(body.employeeId).trim();
    }

    // Aliasse entfernen, wir speichern nur sid + employeeId
    delete body.code;
    delete body.governmentId;

    return body;
}

function normalizeUpdateInput(raw) {
    const body = { ...raw };

    if (body.role) body.role = String(body.role).toLowerCase();

    // sid darf per Update NICHT geändert werden (kommt aus Pfadparam)
    delete body.sid;
    delete body.code;
    delete body.governmentId;

    if (body.employeeId != null) {
        body.employeeId = String(body.employeeId).trim();
    }
    return body;
}

function mapDupKeyError(err) {
    if (err && err.code === 11000 && err.keyPattern) {
        if (err.keyPattern.sid) {
            const e = new Error('SID bereits vergeben (E11000 Duplicate Key).');
            e.status = 409;
            return e;
        }
        if (err.keyPattern.employeeId) {
            const e = new Error('employeeId bereits vergeben (E11000 Duplicate Key).');
            e.status = 409;
            return e;
        }
    }
    return null;
}

// --- Service ---------------------------------------------------------------

class SalesmanService {
    async getAllSalesmen() {
        return Salesman.find({}).sort({ lastName: 1, firstName: 1 }).lean();
    }

    async getSalesmanBysid(sid) {
        const numSid = Number(sid);
        if (Number.isNaN(numSid)) throw new Error('sid must be a number');
        return Salesman.findOne({ sid: numSid }).lean();
    }

    async createSalesman(salesmanData) {
        try {
            const payload = normalizeCreateInput(salesmanData);

            if (payload.sid == null || Number.isNaN(Number(payload.sid))) {
                const e = new Error('sid (Number) ist erforderlich');
                e.status = 400;
                throw e;
            }

            const salesman = new Salesman(payload);
            return await salesman.save();
        } catch (err) {
            const dup = mapDupKeyError(err);
            if (dup) throw dup;

            if (err.name === 'ValidationError') {
                const details = Object.values(err.errors).map(e => e.message).join('; ');
                const e = new Error(`Validierung fehlgeschlagen: ${details}`);
                e.status = 400;
                throw e;
            }
            if (err.name === 'CastError') {
                const e = new Error(`Ungültiger Datentyp für Feld "${err.path}".`);
                e.status = 400;
                throw e;
            }
            err.status = err.status || 500;
            throw err;
        }
    }

    async updateSalesman(sid, salesmanData) {
        try {
            const numSid = Number(sid);
            if (Number.isNaN(numSid)) {
                const e = new Error('sid must be a number');
                e.status = 400;
                throw e;
            }

            const payload = normalizeUpdateInput(salesmanData);
            const doc = await Salesman.findOneAndUpdate(
                { sid: numSid },
                payload,
                { new: true, runValidators: true, context: 'query' }
            );

            return doc;
        } catch (err) {
            const dup = mapDupKeyError(err);
            if (dup) throw dup;

            if (err.name === 'ValidationError') {
                const details = Object.values(err.errors).map(e => e.message).join('; ');
                const e = new Error(`Validierung fehlgeschlagen: ${details}`);
                e.status = 400;
                throw e;
            }
            err.status = err.status || 500;
            throw err;
        }
    }

    async deleteSalesman(sid) {
        const numSid = Number(sid);
        if (Number.isNaN(numSid)) throw new Error('sid must be a number');
        return Salesman.findOneAndDelete({ sid: numSid });
    }

    // 🔑 Für den Writeback im Approve-Flow
    async getEmployeeIdBySid(sid) {
        const numSid = Number(sid);
        if (Number.isNaN(numSid)) throw new Error('sid must be a number');
        const sm = await Salesman.findOne({ sid: numSid }, { employeeId: 1 }).lean();
        if (!sm) {
            const e = new Error('Salesman nicht gefunden (sid unbekannt)');
            e.status = 404;
            throw e;
        }
        if (!sm.employeeId) {
            const e = new Error('employeeId fehlt für diesen Salesman – bitte Orange-Sync ausführen');
            e.status = 400;
            throw e;
        }
        return sm.employeeId;
    }
}

module.exports = new SalesmanService();
