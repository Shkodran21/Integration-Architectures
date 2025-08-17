// backend/src/services/user-context.service.js
const mongoose = require('mongoose');
const Salesman = require('../models/salesman-model');

/**
 * Versucht, den User eindeutig einem Employee (Salesman) zuzuordnen.
 * 1) vorhandene Referenzen (sidRef/employeeIdRef)
 * 2) exakte E-Mail (user.email / user.username als E-Mail)
 * 3) username numerisch → als SID interpretieren
 * Findet es GENAU EINEN Treffer, wird der Link PERSISTIERT (sidRef/employeeIdRef).
 * Gibt immer ein Session-Objekt zurück (mit oder ohne Employee-Kontext).
 */
async function autoLinkAndBuildSession(account) {
    const or = [];

    // 1) bestehende Referenzen + schnelle Treffer
    if (account.sidRef != null && !Number.isNaN(Number(account.sidRef))) {
        or.push({ sid: Number(account.sidRef) });
    }
    if (account.employeeIdRef) {
        or.push({ employeeId: String(account.employeeIdRef) });
    }

    // 2) E-Mail / Username als E-Mail
    const email = (account.email || '').toLowerCase();
    const username = String(account.username || '').toLowerCase();
    if (email) or.push({ email });
    if (username.includes('@')) or.push({ email: username });

    // 3) username numerisch ⇒ als SID interpretieren
    if (/^\d+$/.test(String(account.username || ''))) {
        or.push({ sid: Number(account.username) });
    }

    let sm = null;
    if (or.length) {
        // candidates laden und eindeutig machen
        const candidates = await Salesman.find({ $or: or }).limit(5).lean();
        if (candidates.length === 1) sm = candidates[0];
        else if (candidates.length > 1) {
            // Bevor wir falsch verknüpfen, NICHT speichern – Session ohne Employee, aber mit Warn-Feld
            return baseSession(account, null, { ambiguousMatch: true, count: candidates.length });
        }
    }

    // Falls kein Match
    if (!sm) {
        return baseSession(account, null, null);
    }

    // Persistiere die Verknüpfung im User-Dokument (ohne dein Model zu ändern: native Collection)
    try {
        const usersCol = mongoose.connection.collection('users'); // passe an, falls dein Collection-Name anders ist
        await usersCol.updateOne(
            { _id: account._id },
            { $set: { sidRef: sm.sid, employeeIdRef: sm.employeeId } },
            { upsert: false }
        );
    } catch (e) {
        // kein Harakiri – Session trotzdem mit Employee-Daten zurückgeben
        console.warn('[autoLink] persist failed:', e.message);
    }

    return baseSession(account, sm, null);
}

function baseSession(account, sm /* may be null */, meta) {
    const base = {
        username: account.username || account.email || String(account._id || ''),
        isAdmin: !!account.isAdmin,
        loginEnabled: account.loginEnabled !== false,
        // debug/meta optional an Frontend
        _meta: meta || undefined
    };

    if (!sm) {
        return {
            ...base,
            sid: null,
            role: (account.role || 'other'),
            jobTitle: account.jobTitle || '',
            unit: account.unit || '',
            isSalesman: false,
            email: (account.email || null),
        };
    }

    return {
        ...base,
        sid: sm.sid,
        employeeId: sm.employeeId,
        fullName: sm.fullName,
        role: sm.role || 'sales',
        jobTitle: sm.jobTitle || '',
        unit: sm.unit || '',
        isSalesman: !!sm.isSalesman,
        email: sm.email || account.email || null,
    };
}

module.exports = { autoLinkAndBuildSession };
