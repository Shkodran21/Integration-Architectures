
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export type Stage = 'DRAFT' | 'PENDING_CEO' | 'APPROVED' | 'REJECTED';

export interface PerformanceRecord {
    sid: string;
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
    private base = '/api';

    constructor(private http: HttpClient) {}

    /** CEO: Pending-Liste (optional nach Jahr) */
    getPendingCEO(year?: number): Observable<PerformanceRecord[]> {
        let params = new HttpParams().set('stage', 'PENDING_CEO');
        if (year) params = params.set('year', String(year));
        return this.http.get<PerformanceRecord[]>(`${this.base}/performance-record`, { params });
    }

    /** NEU: beliebige Stage (z.B. APPROVED) */
    getByStage(stage: Stage, year?: number): Observable<PerformanceRecord[]> {
        let params = new HttpParams().set('stage', stage);
        if (year) params = params.set('year', String(year));
        return this.http.get<PerformanceRecord[]>(`${this.base}/performance-record`, { params });
    }

    /** CEO: Approve */
    approve(sid: string, year: number): Observable<any> {
        return this.http.post(`${this.base}/performance-record/${encodeURIComponent(sid)}/${year}/approve`, {});
    }

    /** Salesman: eigene Records */
    getMyRecords(): Observable<PerformanceRecord[]> {
        return this.http.get<PerformanceRecord[]>(`${this.base}/performance-record/me`);
    }
}
