/**
 * Backend-User (Session)
 */
export class User {
    constructor(
        public _id: string,
        public username: string,
        public firstname: string,
        public lastname: string,
        public email: string,
        public isAdmin: boolean
    ) {}

    // optionale Felder, falls Backend sie mitsendet:
    role?: string;
    sid?: number;
    jobTitle?: string;
    unit?: string;
    fullName?: string;
    employeeId?: string;
    isSalesman?: boolean;
}

export type AppRole = 'CEO' | 'HR' | 'SALES' | 'OTHER';

/** normalisiert Rollen aus Session-JSON */
export const getAppRole = (u: Partial<User> | null | undefined): AppRole => {
    if (!u) { return 'OTHER'; }
    if (u.isAdmin) { return 'CEO'; }

    const r = String(u.role ?? '').trim().toUpperCase();
    if (r === 'CEO' || r === 'HR' || r === 'SALES') { return r as AppRole; }

    if (/(^|[^a-z])CEO([^a-z]|$)/i.test(u.jobTitle ?? '')) { return 'CEO'; }
    if (/Human\s*Resources|(^|\s)HR(\s|$)/i.test(u.jobTitle ?? '') || /^HR$/i.test(u.unit ?? '')) { return 'HR'; }
    if (/Sales/i.test(u.jobTitle ?? '') || /^sales$/i.test(u.unit ?? '') || u.isSalesman) { return 'SALES'; }

    return 'OTHER';
};
