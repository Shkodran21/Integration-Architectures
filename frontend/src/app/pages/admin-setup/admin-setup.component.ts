import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {environment} from '../../../../environments/environment';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
    selector: 'app-admin-setup',
    templateUrl: './admin-setup.component.html',
    styleUrls: ['./admin-setup.component.css']
})
export class AdminSetupComponent {
    loading = false;

    constructor(private http: HttpClient, private snack: MatSnackBar) {}

    syncEmployees(): void {
        this.loading = true;
        this.http.post(`${environment.apiEndpoint}/api/orangehrm/sync-salesmen`, {}, { withCredentials: true })
            .subscribe({
                next: () => {
                    this.snack.open('Employees synchronisiert.', 'OK', { duration: 2500 });
                    this.loading = false;
                },
                error: () => {
                    this.snack.open('Sync fehlgeschlagen.', 'OK', { duration: 3500 });
                    this.loading = false;
                }
            });
    }
}
