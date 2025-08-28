import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {environment} from '../../../environments/environment';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class OrdersService {
    private base = environment.apiEndpoint + '/api';
    constructor(private http: HttpClient) {}

    listBySalesman(sid: number, year?: number): Observable<any> {
        const url = `${this.base}/orders/${sid}` + (year ? `?year=${year}` : '');
        return this.http.get(url, { withCredentials: true });
    }

    patchBonus(orderId: string, bonus: number): Observable<any> {
        return this.http.patch(`${this.base}/orders/${orderId}/bonus`, { bonus }, { withCredentials: true });
    }

    importOpenCRX(sid: number, year?: number): Observable<any> {
        const url = `${this.base}/orders/${sid}/import/opencrx` + (year ? `?year=${year}` : '');
        return this.http.post(url, {}, { withCredentials: true });
    }

    getOpenCrxOrderDetails(orderNumber: string) {
        const url = `${this.base}/opencrx/orders/${encodeURIComponent(orderNumber)}`;
        return this.http.get<any>(url, { withCredentials: true });
    }

    // src/app/services/orders.service.ts
    getById(orderId: string) {
        return this.http.get<any>(`${this.base}/orders/id/${encodeURIComponent(orderId)}`, { withCredentials: true });
    }

}
