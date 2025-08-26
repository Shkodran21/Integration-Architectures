import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { OrdersService } from '../../services/orders.service';

@Component({
    selector: 'app-order-details-dialog',
    templateUrl: './order-details-dialog.component.html',
    styleUrls: ['./order-details-dialog.component.css']
})
export class OrderDetailsDialogComponent implements OnInit {
    loading = false;
    error = '';
    details: any;

    constructor(
        @Inject(MAT_DIALOG_DATA) public data: { orderNumber: string },
        private orders: OrdersService
    ) {}

    ngOnInit(): void {
        if (!this.data?.orderNumber) { this.error = 'Keine Order-Nummer übergeben.'; return; }
        this.loading = true;
        this.orders.getOpenCrxOrderDetails(this.data.orderNumber).subscribe({
            next: (d) => { this.details = d; this.loading = false; },
            error: () => { this.error = 'Details konnten nicht geladen werden.'; this.loading = false; }
        });
    }
}
