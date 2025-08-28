
import { Component, OnInit } from '@angular/core';
import { EmployeesService, Employee } from '../../services/employees.service';
import { OrdersService } from '../../services/orders.service';
import { PerformanceRecordService, PerformanceRecord } from '../../services/performance-record.service';
import { MatSnackBar } from '@angular/material/snack-bar';

import { MatDialog } from '@angular/material/dialog';
import { OrderDetailsDialogComponent } from '../../components/order-details-dialog/order-details-dialog.component';


type OrderRow = {
    _id: string;
    sid: number;
    year: number;
    orderNumber?: string;
    clientName?: string;
    productName?: string;
    accountRating?: string | number;
    orderBonus: number;
    __dirty?: boolean;
};

@Component({
    selector: 'app-hr-dashboard',
    templateUrl: './hr-dashboard.component.html',
    styleUrls: ['./hr-dashboard.component.css']
})
export class HrDashboardComponent implements OnInit {
    employees: Employee[] = [];
    selectedSid: number | null = null;
    selectedYear: number = new Date().getFullYear();

    orders: OrderRow[] = [];
    perf: PerformanceRecord | null = null;

    satisfaction: number | null = null;
    remarks = '';

    loading = false;
    saving = false;
    displayedColumns = ['orderNumber', 'clientName', 'productName', 'accountRating', 'orderBonus', 'details', 'actions'];


    constructor(
        private employeesSvc: EmployeesService,
        private ordersSvc: OrdersService,
        private perfSvc: PerformanceRecordService,
        private snack: MatSnackBar,
        private dialog: MatDialog
    ) {}

    openDetails(r: any): void {
        if (!r?.orderNumber && !r?._id) { return; }
        this.dialog.open(OrderDetailsDialogComponent, {
            width: '720px',
            data: { orderNumber: r.orderNumber, orderId: r._id }
        });
    }


    ngOnInit(): void {
        this.employeesSvc.listSales().subscribe(list => {
            this.employees = [...list].sort((a, b) => (a.fullName || '').localeCompare(b.fullName || ''));
        });
    }

    load(): void {
        if (!this.selectedSid || !this.selectedYear) {return; }
        this.loading = true;

        this.perfSvc.ofSalesman(this.selectedSid).subscribe({
            next: async all => {
                let record = all.find(r => Number(r.year) === Number(this.selectedYear));
                if (!record) {
                    record = await this.perfSvc.create({ sid: this.selectedSid, year: this.selectedYear, remarks: '' }).toPromise();
                }
                this.perf = record!;
                this.remarks = record?.remarks || '';
                this.satisfaction = (record?.customerSatisfaction ?? null);

                this.ordersSvc.listBySalesman(this.selectedSid, this.selectedYear).subscribe({
                    next: (rows: any[]) => {
                        this.orders = rows.map(r => ({ ...r, __dirty: false }));
                        this.loading = false;
                    },
                    error: () => {
                        this.loading = false;
                        this.snack.open('Fehler beim Laden der Orders', 'OK', { duration: 3000 });
                    }
                });
            },
            error: () => {
                this.loading = false;
                this.snack.open('PerformanceRecord konnte nicht geladen/angelegt werden.', 'OK', { duration: 3000 });
            }
        });
    }

    saveOrderBonus(row: OrderRow): void {
        this.saving = true;
        this.ordersSvc.patchBonus(row._id, Number(row.orderBonus || 0)).subscribe({
            next: () => {
                row.__dirty = false;
                this.saving = false;
                this.snack.open('Order-Bonus gespeichert', 'OK', { duration: 1500 });
            },
            error: () => {
                this.saving = false;
                this.snack.open('Speichern fehlgeschlagen', 'OK', { duration: 3000 });
            }
        });
    }

    saveAllChanged(): void {
        const changed = this.orders.filter(o => o.__dirty);
        if (!changed.length) {return; }
        this.saving = true;

        let done = 0; let failed = 0;
        changed.forEach(row => {
            this.ordersSvc.patchBonus(row._id, Number(row.orderBonus || 0)).subscribe({
                next: () => { row.__dirty = false; done++; this.finishBatch(done, failed, changed.length); },
                error: () => { failed++; this.finishBatch(done, failed, changed.length); }
            });
        });
    }
    private finishBatch(done: number, failed: number, total: number) {
        if (done + failed === total) {
            this.saving = false;
            this.snack.open(`Order-Boni: ${done} gespeichert, ${failed} Fehler`, 'OK', { duration: 2500 });
        }
    }

    recalcSalesBonus(): void {
        if (!this.selectedSid || !this.selectedYear) {return; }
        this.saving = true;
        this.perfSvc.recalcSales(this.selectedSid, this.selectedYear).subscribe({
            next: rec => {
                this.perf = rec;
                this.saving = false;
                this.snack.open('Sales-Bonus neu berechnet', 'OK', { duration: 2000 });
                this.load(); // direkt PR & Orders aktualisieren
            },
            error: () => {
                this.saving = false;
                this.snack.open('Recalc fehlgeschlagen', 'OK', { duration: 3000 });
            }
        });
    }

    saveRemarks(): void {
        if (!this.selectedSid || !this.selectedYear) {return; }
        this.saving = true;
        this.perfSvc.update(this.selectedSid, this.selectedYear, { remarks: this.remarks }).subscribe({
            next: rec => {
                this.perf = rec;
                this.saving = false;
                this.snack.open('Remarks gespeichert', 'OK', { duration: 1500 });
            },
            error: () => {
                this.saving = false;
                this.snack.open('Remarks konnten nicht gespeichert werden', 'OK', { duration: 3000 });
            }
        });
    }

    submitSatisfaction(): void {
        if (!this.selectedSid || !this.selectedYear || this.satisfaction == null) {return; }
        this.saving = true;
        this.perfSvc.setSatisfaction(this.selectedSid, this.selectedYear, Number(this.satisfaction)).subscribe({
            next: rec => {
                this.perf = rec;
                this.saving = false;
                this.snack.open('Satisfaction gesetzt – an CEO übergeben', 'OK', { duration: 2500 });
            },
            error: () => {
                this.saving = false;
                this.snack.open('Satisfaction konnte nicht gesetzt werden', 'OK', { duration: 3000 });
            }
        });
    }

    importFromOpenCRX(): void {
        if (!this.selectedSid) {return; }
        this.loading = true;
        this.ordersSvc.importOpenCRX(this.selectedSid, this.selectedYear).subscribe({
            next: () => {
                this.snack.open('OpenCRX-Import OK – Orders werden geladen', 'OK', { duration: 2000 });
                this.load();
            },
            error: () => {
                this.loading = false;
                this.snack.open('OpenCRX-Import fehlgeschlagen', 'OK', { duration: 3000 });
            }
        });
    }

    onBonusEdit(row: OrderRow): void {
        row.__dirty = true;
    }

    /** ==== Getter für Template, damit keine verbotenen Ausdrücke nötig sind ==== */
    get hasDirty(): boolean {
        return this.orders?.some(o => !!o.__dirty) || false;
    }

    get socialBonus(): number {
        const satValue = (this.perf?.bonusFromSatisfaction != null)
            ? Number(this.perf?.bonusFromSatisfaction)
            : Number(this.satisfaction || 0) * 50; // Faktor wie im Backend
        return Math.round((satValue + Number.EPSILON) * 100) / 100;
    }

    get pendingTotal(): number {
        const sales = Number(this.perf?.bonusFromSales || 0);
        return Math.round((sales + this.socialBonus + Number.EPSILON) * 100) / 100;
    }

    stageClass(stage?: string): string {
        switch (stage) {
        case 'PENDING_CEO': return 'badge badge--pending';
        case 'APPROVED':    return 'badge badge--approved';
        case 'REJECTED':    return 'badge badge--rejected';
        case 'CONFIRMED':   return 'badge badge--confirmed';
        default:            return 'badge badge--draft'; // auch für undefined
        }
    }
}
