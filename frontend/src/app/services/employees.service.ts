
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {environment} from '../../../environments/environment';
import { Observable } from 'rxjs';

export interface Employee {
    sid: number;
    employeeId?: string;
    firstName?: string;
    lastName?: string;
    fullName?: string;
    email?: string;
    dob?:  string;
    role?: string;       // 'sales' | 'hr' | 'ceo' | ...
    isSalesman?: boolean;
    jobTitle?: string;
}

@Injectable({ providedIn: 'root' })
export class EmployeesService {
    private base = environment.apiEndpoint + '/api/employees';
    constructor(private http: HttpClient) {}

    /** alle */
    listAll(): Observable<Employee[]> {
        return this.http.get<Employee[]>(this.base, { withCredentials: true });
    }

    /** Eigene Profil-Daten laden */
    me(): Observable<Employee> {
        return this.http.get<Employee>(`${this.base}/me`, { withCredentials: true });
    }

    /** Eigenes Profil aktualisieren (nur erlaubte Felder werden serverseitig übernommen) */
    updateMe(patch: Partial<Employee>): Observable<Employee> {
        return this.http.patch<Employee>(
            `${this.base}/me`,
            patch,
            { withCredentials: true, responseType: 'text' as 'json' } // tolerant bei 204/text
        );
    }

    /** nur Sales */
    listSales(): Observable<Employee[]> {
        return this.http.get<Employee[]>(`${this.base}/role/sales`, { withCredentials: true });
    }

    // src/app/services/employees.service.ts
    getBySid(sid: number): Observable<Employee> {
        return this.http.get<Employee>(
            `${this.base}/${encodeURIComponent(String(sid))}`,
            { withCredentials: true }
        );
    }

    updateBySid(sid: number, patch: Partial<Employee>): Observable<Employee> {
        return this.http.patch<Employee>(
            `${this.base}/${encodeURIComponent(String(sid))}`,
            patch,
            { withCredentials: true, responseType: 'text' as 'json' }
        );
    }

}
