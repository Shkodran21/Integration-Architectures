import { Component, OnInit } from '@angular/core';
import { PerformanceApiService, PerformanceRecord } from '../../services/performance-api.service';

@Component({
    selector: 'app-my-bonus',
    templateUrl: './my-bonus.component.html',
    styleUrls: ['./my-bonus.component.css']
})
export class MyBonusComponent implements OnInit {
    loading = false;
    error = '';
    rows: PerformanceRecord[] = [];

    constructor(private api: PerformanceApiService) {}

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
}
