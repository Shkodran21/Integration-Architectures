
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
    role?: string;       // 'sales' | 'hr' | 'ceo' | ...
    isSalesman?: boolean;
}

@Injectable({ providedIn: 'root' })
export class EmployeesService {
    private base = environment.apiEndpoint + '/api/employees';
    constructor(private http: HttpClient) {}

    /** alle */
    listAll(): Observable<Employee[]> {
        return this.http.get<Employee[]>(this.base, { withCredentials: true });
    }

    /** nur Sales */
    listSales(): Observable<Employee[]> {
        return this.http.get<Employee[]>(`${this.base}/role/sales`, { withCredentials: true });
    }

    bySid(sid: number): Observable<Employee> {
        return this.http.get<Employee>(`${this.base}/${sid}`, { withCredentials: true });
    }
}
