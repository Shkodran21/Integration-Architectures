import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { OrdersService } from '../../services/orders.service';
import { of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';

type AnyObj = Record<string, any>;

@Component({
    selector: 'app-order-details-dialog',
    templateUrl: './order-details-dialog.component.html',
    styleUrls: ['./order-details-dialog.component.css']
})
export class OrderDetailsDialogComponent implements OnInit {
    loading = false;
    error = '';
    details: AnyObj | null = null;

    constructor(
        @Inject(MAT_DIALOG_DATA) public data: { orderNumber?: string; orderId?: string },
        private orders: OrdersService
    ) {}

    ngOnInit(): void {
        this.loading = true;

        const tryId$  = this.data.orderId
            ? this.orders.getById(this.data.orderId).pipe(catchError(() => of(null)))
            : of(null);

        const tryNum$ = this.data.orderNumber
            ? this.orders.getOpenCrxOrderDetails(this.data.orderNumber).pipe(catchError(() => of(null)))
            : of(null);

        tryId$.pipe(
            switchMap(d => d ? of(d) : tryNum$)
        ).subscribe({
            next: d => { this.details = d; this.loading = false; if (!d) {this.error = 'Keine Details verfügbar.'; } },
            error: () => { this.loading = false; this.error = 'Details konnten nicht geladen werden.'; }
        });
    }

    // ======== Getter & Helper für Template ========
    get orderId(): string | null { return this.details?._id ?? null; }
    get orderNo(): string | null { return this.details?.orderNo ?? this.details?.orderNumber ?? null; }
    get clientName(): string | null { return this.details?.clientName ?? this.details?.customerName ?? null; }
    get createdAt(): any { return this.details?.createdAt ?? this.details?.date ?? null; }
    get year(): number | null { return this.details?.year ?? null; }
    get sid(): number | null { return this.details?.sid ?? null; }
    get orderBonus(): number { return this.toNumber(this.details?.orderBonus); }

    get ratingText(): string {
        const r = this.details?.clientRanking ?? this.details?.accountRating;
        if (r == null || r === '') {return '—'; }
        const n = Number(r);
        if (isNaN(n)) {return String(r); }
        if (n >= 8) {return `${n} (A)`; }
        if (n >= 5) {return `${n} (B)`; }
        return `${n} (C)`;
    }

    get positions(): AnyObj[] {
        const p = this.details?.positions;
        return Array.isArray(p) ? p : [];
    }

    get positionsTotal(): number {
        return this.positions.reduce((sum, p) => sum + this.posAmount(p), 0);
    }

    toNumber(v: any): number { const n = Number(v); return isNaN(n) ? 0 : n; }

    posAmount(p: AnyObj): number {
        const a = p?.amount;
        if (a != null) {return this.toNumber(a); }
        const q = this.toNumber(p?.quantity);
        const up = this.toNumber(p?.pricePerUnit ?? p?.unitPrice);
        return q * up;
    }

    hasExtra(p: AnyObj): boolean {
        const base = ['productDescription', 'description', 'model', 'sku', 'quantity', 'pricePerUnit', 'unitPrice', 'amount'];
        return Object.keys(p || {}).some(k => !base.includes(k));
    }

    trackByIndex(i: number) { return i; }
}
