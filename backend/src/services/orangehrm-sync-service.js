const Salesman = require('../models/salesman-model');
const OrangeHrmService = require('./orange-hrm-service');

/**
 * Sync aus OrangeHRM:
 * - sid  = fachliche ID (OpenCRX governmentId / Orange code) als Number
 * - employeeId = OrangeHRM API-ID (String) für Writeback
 * - Migration: existierende Alt-Dokumente (sid==employeeId) werden per $or-Filter aktualisiert
 * - isSalesman: TRUE nur bei jobTitle == "Senior Salesman" (case-insensitive)
 */

// Rolle für generische Filter in der App
function deriveRole(e) {
    const t = (e.jobTitle || '').toLowerCase();
    const u = (e.unit || '').toLowerCase();

    if (t.includes('ceo') || t.includes('chief executive')) return 'ceo';
    if (u.includes('human resources') || u === 'hr' || t.includes('hr')) return 'hr';

    // role 'sales' für Sales-Abteilung oder verkaufsnahe Titel,
    // auch wenn es KEIN "Salesman" ist (z.B. Account Manager)
    if (u.includes('sales') || t.includes('sales') || t.includes('account manager') || t.includes('sales rep')) {
        return 'sales';
    }
    return 'other';
}

// Nur Ziffern extrahieren und in Number wandeln (z. B. "0090124" -> 90124)
function parseSid(value) {
    if (value === undefined || value === null) return NaN;
    const digits = String(value).replace(/\D/g, '');
    if (!digits) return NaN;
    const n = Number(digits);
    return Number.isFinite(n) ? n : NaN;
}

// TRUE nur für "Senior Salesman" (case-insensitive, flexible Spaces)
function isSeniorSalesman(title) {
    const t = String(title || '');
    return /\bsenior\s+salesman\b/i.test(t);
}

async function syncSalesmenFromOrangeHRM() {
    const employees = await OrangeHrmService.fetchEmployees();

    const ops = [];
    let skipped = 0;

    for (const e of employees) {
        // Quelle-Felder robust lesen (unterschiedliche Shapes)
        const firstName  = e.firstName ?? e.firstname ?? null;
        const lastName   = e.lastName  ?? e.name      ?? null;
        const workEmail  = e.workEmail ?? e.email     ?? null;
        const code       = e.code ?? e.employeeNumber ?? e.raw?.employeeNumber ?? null;
        const employeeId = e.employeeId ?? e.raw?.id ?? null; // String

        // sid: primär aus "code", Fallback: employeeId
        let newSid = parseSid(code);
        if (!Number.isFinite(newSid)) newSid = parseSid(employeeId);
        if (!Number.isFinite(newSid)) { skipped++; continue; }

        // alter "falscher" sid-Wert (früher aus employeeId) für Migration
        const oldSidCandidate = parseSid(employeeId);

        // Rolle / Flag
        const role = deriveRole(e);
        const isSalesman = isSeniorSalesman(e.jobTitle); // <-- nur Senior Salesman

        // fullName selber setzen (updateOne triggert keinen pre('save'))
        const fullName = e.fullName
            ?? [firstName, lastName].filter(Boolean).join(' ')
            ?? null;

        // Set-Payload (konsistente Feldnamen)
        const setDoc = {
            sid: newSid,
            employeeId: employeeId ? String(employeeId).trim() : null,
            firstName: (firstName || 'n/a').toString(),
            lastName:  (lastName  || 'n/a').toString(),
            email: (workEmail || `${newSid}@example.local`).toString(),
            fullName,
            dob: e.dob ?? null,
            jobTitle: e.jobTitle ?? null,
            unit: e.unit ?? null,
            supervisor: Array.isArray(e.supervisor)
                ? e.supervisor.map(s => ({ name: s?.name ?? null, id: s?.id ?? null }))
                : [],
            role,
            isSalesman,
        };

        // 🔧 Migrations-Filter:
        // - Bevorzugt per employeeId matchen (stabil)
        // - Zusätzlich altes Muster (sid == employeeId) abholen
        const or = [];
        if (employeeId) or.push({ employeeId: String(employeeId) });
        if (Number.isFinite(oldSidCandidate)) or.push({ sid: oldSidCandidate });

        const filter = or.length ? { $or: or } : { sid: newSid };

        ops.push({
            updateOne: {
                filter,
                update: {
                    $set: setDoc,
                    // alte Felder bereinigen
                    $unset: { firstname: "", name: "" }
                },
                upsert: true,
            },
        });
    }

    if (ops.length) {
        await Salesman.bulkWrite(ops, { ordered: false });
    }

    return { upserts: ops.length, skipped };
}

module.exports = { syncSalesmenFromOrangeHRM };
