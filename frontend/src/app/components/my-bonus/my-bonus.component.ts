import { Component, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
    PerformanceApiService,
    PerformanceRecord
} from '../../services/performance-api.service';

@Component({
    selector: 'app-my-bonus',
    templateUrl: './my-bonus.component.html',
    styleUrls: ['./my-bonus.component.css']
})
export class MyBonusComponent implements OnInit {
    loading = false;
    error = '';
    rows: PerformanceRecord[] = [];

    constructor(
        private api: PerformanceApiService,
        private snack: MatSnackBar
    ) {}

    ngOnInit(): void { this.load(); }

    load(): void {
        this.loading = true;
        this.error = '';
        this.api.getMyRecords().subscribe({
            next: (data) => { this.rows = data || []; this.loading = false; },
            error: () => { this.error = 'Konnte eigene Performance-Daten nicht laden.'; this.loading = false; }
        });
    }

    total(r: PerformanceRecord): number {
        const a = r.bonusFromSales || 0;
        const b = r.bonusFromSatisfaction || 0;
        return a + b;
    }

    confirm(r: PerformanceRecord): void {
        if (!r?.sid || !r?.year) {return; }
        this.loading = true;
        this.api.confirm(r.sid, r.year).subscribe({
            next: () => {
                this.loading = false;
                this.snack.open(`Bonus ${r.year} bestätigt.`, 'OK', { duration: 2500 });
                this.load(); // Liste aktualisieren
            },
            error: () => {
                this.loading = false;
                this.snack.open('Bestätigung fehlgeschlagen.', 'Schließen', { duration: 3500 });
            }
        });
    }

    reject(r: PerformanceRecord): void {
        if (!r?.sid || !r?.year) {return; }
        const reason = window.prompt('Kurz den Grund für die Ablehnung eingeben (optional):') || undefined;
        this.loading = true;
        this.api.reject(r.sid, r.year, reason).subscribe({
            next: () => {
                this.loading = false;
                this.snack.open('Bonus abgelehnt – HR wird neu anpassen.', 'OK', { duration: 3000 });
                this.load();
            },
            error: () => {
                this.loading = false;
                this.snack.open('Ablehnung fehlgeschlagen.', 'Schließen', { duration: 3500 });
            }
        });


    }

    canConfirm(r: PerformanceRecord): boolean { return r?.stage === 'APPROVED'; }
    canReject(r: PerformanceRecord): boolean  { return r?.stage === 'APPROVED'; }
}
