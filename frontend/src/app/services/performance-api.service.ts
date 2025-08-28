import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type Stage = 'DRAFT' | 'PENDING_CEO' | 'APPROVED' | 'REJECTED' | 'CONFIRMED';

export interface PerformanceRecord {
    sid: number;                // ← einheitlich: number
    year: number;
    stage: Stage;
    remarks?: string;
    bonusFromSales?: number;
    bonusFromSatisfaction?: number;
    pendingTotal?: number;
    salesmanName?: string;
    employeeId?: number;
}

@Injectable({ providedIn: 'root' })
export class PerformanceApiService {
    private base = environment.apiEndpoint + '/api';

    constructor(private http: HttpClient) {}

    /** CEO: Pending-Liste (optional nach Jahr) */
    getPendingCEO(year?: number): Observable<PerformanceRecord[]> {
        let params = new HttpParams().set('stage', 'PENDING_CEO');
        if (year) {params = params.set('year', String(year)); }
        return this.http.get<PerformanceRecord[]>(
            `${this.base}/performance-record`,
            { params, withCredentials: true }                    // ← creds dazu
        );
    }

    /** beliebige Stage (z. B. APPROVED) */
    getByStage(stage: Stage, year?: number): Observable<PerformanceRecord[]> {
        let params = new HttpParams().set('stage', stage);
        if (year) {params = params.set('year', String(year)); }
        return this.http.get<PerformanceRecord[]>(
            `${this.base}/performance-record`,
            { params, withCredentials: true }                    // ← creds dazu
        );
    }

    /** CEO: Approve */
    approve(sid: number, year: number): Observable<any> {    // ← sid vereinheitlicht
        return this.http.post(
            `${this.base}/performance-record/${encodeURIComponent(String(sid))}/${year}/approve`,
            {},
            { withCredentials: true }
        );
    }

    /** Salesman: eigene Records */
    getMyRecords(): Observable<PerformanceRecord[]> {
        return this.http.get<PerformanceRecord[]>(
            `${this.base}/performance-record/me`,
            { withCredentials: true }                            // ← creds dazu
        );
    }

    /** Salesman bestätigt final (nach CEO-Approve) */
    confirm(sid: number, year: number): Observable<PerformanceRecord> {
        return this.http.post<PerformanceRecord>(
            `${this.base}/performance-record/${encodeURIComponent(String(sid))}/${year}/confirm`, // ← richtiger Pfad
            {},
            { withCredentials: true }
        );
    }

    /** Salesman lehnt ab (Begründung optional) */
    reject(sid: number, year: number, reason?: string): Observable<PerformanceRecord> {
        const body: any = {};
        if (reason) {body.reason = reason; }
        return this.http.post<PerformanceRecord>(
            `${this.base}/performance-record/${encodeURIComponent(String(sid))}/${year}/reject`,   // ← richtiger Pfad
            body,
            { withCredentials: true }
        );
    }
}
