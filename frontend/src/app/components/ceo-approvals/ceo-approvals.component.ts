import { Component, OnInit } from '@angular/core';
import { PerformanceApiService, PerformanceRecord } from '../../services/performance-api.service';
import { PerformanceRecordService } from '../../services/performance-record.service'; // NEU

@Component({
    selector: 'app-ceo-approvals',
    templateUrl: './ceo-approvals.component.html',
    styleUrls: ['./ceo-approvals.component.css']
})
export class CeoApprovalsComponent implements OnInit {
    year: number = new Date().getFullYear();
    loading = false;

    items: PerformanceRecord[] = [];      // PENDING_CEO
    approved: PerformanceRecord[] = [];   // APPROVED (für Re-Push)

    showApproved = false;

    error = '';
    info = '';

    constructor(
        private api: PerformanceApiService,
        private pr: PerformanceRecordService  // NEU: für push()
    ) {}

    ngOnInit(): void {
        this.load();
    }

    load(): void {
        this.error = '';
        this.info = '';
        this.loading = true;

        // immer Pending laden
        this.api.getPendingCEO(this.year).subscribe({
            next: (rows) => {
                this.items = rows || [];
                // approved optional nachladen
                if (this.showApproved) {
                    this.api.getByStage('APPROVED', this.year).subscribe({
                        next: (ok) => { this.approved = ok || []; this.loading = false; },
                        error: () => { this.error = 'Approved-Liste konnte nicht geladen werden.'; this.loading = false; }
                    });
                } else {
                    this.approved = [];
                    this.loading = false;
                }
            },
            error: () => {
                this.error = 'Pending-Liste konnte nicht geladen werden.';
                this.loading = false;
            }
        });
    }

    approve(row: PerformanceRecord): void {
        this.error = '';
        this.info = '';
        this.loading = true;

        this.api.approve(row.sid, row.year).subscribe({
            next: () => {
                this.info = `Approved für ${row.sid} (${row.year}) erfolgreich.`;
                this.items = this.items.filter(r => !(r.sid === row.sid && r.year === row.year));
                this.loading = false;
            },
            error: () => {
                this.error = 'Approve fehlgeschlagen.';
                this.loading = false;
            }
        });
    }

    /** NEU: Re-Push nach OrangeHRM */
    repush(row: PerformanceRecord): void {
        this.error = '';
        this.info = '';
        this.loading = true;

        this.pr.push(Number(row.sid), row.year).subscribe({
            next: () => {
                this.info = `Re-Push nach OrangeHRM erfolgreich für ${row.sid} (${row.year}).`;
                this.loading = false;
            },
            error: () => {
                this.error = 'Re-Push fehlgeschlagen.';
                this.loading = false;
            }
        });
    }
}
