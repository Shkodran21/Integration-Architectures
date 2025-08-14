function deriveAppRole(user) {
    if (!user) return null;

    // 1) Admin-Fallback bleibt CEO (falls ihr Admins habt)
    if (user.isAdmin === true) return 'CEO';

    // 2) Strings vorbereiten
    const title = (user.jobTitle || '').trim();
    const unit  = (user.unit || '').trim();
    const role  = (user.role || '').trim(); // vorhandenes DB-Feld (z.B. 'hr','sales','ceo','other')

    // 3) Mapping aus jobTitle (Case-insensitive)
    if (/^CEO$/i.test(title)) return 'CEO';
    if (/\bHR\b|Human\s*Resources/i.test(title)) return 'HR';
    if (/Sales/i.test(title)) return 'SALES';

    // 4) Fallbacks, falls jobTitle leer/nicht eindeutig
    if (/^ceo$/i.test(role))  return 'CEO';
    if (/^hr$/i.test(role))   return 'HR';
    if (/^sales$/i.test(role) || user.isSalesman === true) return 'SALES';

    if (/^hr$/i.test(unit))    return 'HR';
    if (/^sales$/i.test(unit)) return 'SALES';

    return 'OTHER';
}

/**
 * checkAuthorization(required)
 * - true         => Admin-only (Kompatibilität)
 * - ['HR','CEO'] => Rollen-Gate (nutzt deriveAppRole)
 * - false/omit   => nur Login-Pflicht
 */
function checkAuthorization(required = false) {
    return (req, res, next) => {
        const user = req.session?.user;
        const isAuthenticated = !!user || !!req.session?.authenticated;
        if (!isAuthenticated) {
            return res.status(401).json({ error: 'Not authenticated' });
        }

        // Admin-Gate (backwards compatible)
        if (required === true) {
            if (!user?.isAdmin) return res.status(403).json({ error: 'Admin only' });
            return next();
        }

        // Rollen-Gate
        if (Array.isArray(required)) {
            const appRole = deriveAppRole(user);           // <<— HIER passiert das Mapping
            const allowed = required.map(r => String(r).toUpperCase());
            if (!allowed.includes(String(appRole).toUpperCase())) {
                return res.status(403).json({ error: `Requires role: ${allowed.join(', ')}` });
            }
            return next();
        }

        // Nur eingeloggt
        return next();
    };
}

module.exports = { checkAuthorization };
