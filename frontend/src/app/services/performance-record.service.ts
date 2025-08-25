// src/app/services/performance-record.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {environment} from '../../../environments/environment';
import { Observable } from 'rxjs';

export interface PerformanceRecord {
    sid: number;
    year: number;
    totalSales?: number;
    bonusFromSales?: number;
    customerSatisfaction?: number | null;
    bonusFromSatisfaction?: number;
    totalBonus?: number | null;
    pendingTotal?: number; // wird serverseitig aggregiert
    remarks?: string;
    stage?: 'DRAFT' | 'PENDING_CEO' | 'APPROVED';
}

@Injectable({ providedIn: 'root' })
export class PerformanceRecordService {
    private base = environment.apiEndpoint + '/api/performance-record';
    constructor(private http: HttpClient) {}

    list(): Observable<PerformanceRecord[]> {
        return this.http.get<PerformanceRecord[]>(this.base, { withCredentials: true });
    }

    ofSalesman(sid: number): Observable<PerformanceRecord[]> {
        return this.http.get<PerformanceRecord[]>(`${this.base}/salesman/${sid}`, { withCredentials: true });
    }

    me(): Observable<PerformanceRecord[]> {
        return this.http.get<PerformanceRecord[]>(`${this.base}/me`, { withCredentials: true });
    }

    create(body: Partial<PerformanceRecord>): Observable<PerformanceRecord> {
        return this.http.post<PerformanceRecord>(this.base, body, { withCredentials: true });
    }

    update(sid: number, year: number, body: Partial<PerformanceRecord>): Observable<PerformanceRecord> {
        return this.http.put<PerformanceRecord>(`${this.base}/${sid}/${year}`, body, { withCredentials: true });
    }

    approve(sid: number, year: number): Observable<PerformanceRecord> {
        return this.http.post<PerformanceRecord>(`${this.base}/${sid}/${year}/approve`, {}, { withCredentials: true });
    }

    push(sid: number, year: number): Observable<PerformanceRecord> {
        return this.http.post<PerformanceRecord>(`${this.base}/${sid}/${year}/push`, {}, { withCredentials: true });
    }

    /** ✅ Pfad im Backend: POST /:sid/:year/sales/recompute */
    recalcSales(sid: number, year: number): Observable<PerformanceRecord> {
        return this.http.post<PerformanceRecord>(`${this.base}/${sid}/${year}/sales/recompute`, {}, { withCredentials: true });
    }

    setSatisfaction(sid: number, year: number, value: number, comment?: string): Observable<PerformanceRecord> {
        const body: any = { value };
        if (comment) body.comment = comment;
        return this.http.patch<PerformanceRecord>(`${this.base}/${sid}/${year}/satisfaction`, body, { withCredentials: true });
    }
}
