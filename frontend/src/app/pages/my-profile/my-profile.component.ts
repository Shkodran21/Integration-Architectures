// src/app/pages/my-profile/my-profile.component.ts
import { Component, OnInit } from '@angular/core';
import { EmployeesService, Employee } from '../../services/employees.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserService } from '../../services/user.service'; // ⬅️ neu

@Component({
    selector: 'app-my-profile',
    templateUrl: './my-profile.component.html',
    styleUrls: ['./my-profile.component.css']
})
export class MyProfileComponent implements OnInit {
    loading = false;
    saving = false;
    error = '';

    me: Employee | null = null;
    sid: number | null = null; // ⬅️ merken

    form: { firstName: string; lastName: string; email: string; dob: string } =
        { firstName: '', lastName: '', email: '', dob: '' };

    constructor(
        private employees: EmployeesService,
        private userService: UserService,        // ⬅️ neu
        private snack: MatSnackBar
    ) {}

    ngOnInit(): void { this.load(); }

    private toDateInputValue(value: any): string {
        if (!value) {return ''; }
        const d = new Date(value);
        return isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
    }
    private toIsoOrNull(dateInput: string): string | null {
        if (!dateInput) {return null; }
        const d = new Date(dateInput);
        return isNaN(d.getTime()) ? null : d.toISOString();
    }

    load(): void {
        this.loading = true; this.error = '';

        // 1) Eigenen User holen → SID ermitteln
        this.userService.getOwnUser().subscribe({
            next: (u: any) => {
                const sid = Number(u?.sid ?? u?.salesman?.sid);
                if (!sid) {
                    this.loading = false;
                    this.error = 'Keine SID im Benutzer gefunden.';
                    return;
                }
                this.sid = sid;

                // 2) Mitarbeiterprofil per SID laden
                this.employees.getBySid(sid).subscribe({
                    next: (emp) => {
                        this.me = emp;
                        this.form.firstName = (emp as any).firstName ?? '';
                        this.form.lastName  = (emp as any).lastName  ?? '';
                        this.form.email     = (emp as any).email     ?? '';
                        this.form.dob       = this.toDateInputValue((emp as any).dob);
                        this.loading = false;
                    },
                    error: () => { this.error = 'Profil konnte nicht geladen werden.'; this.loading = false; }
                });
            },
            error: () => { this.error = 'Benutzer konnte nicht ermittelt werden.'; this.loading = false; }
        });
    }

    save(): void {
        if (!this.sid) {return; }
        this.saving = true;
        this.employees.updateBySid(this.sid, {
            firstName: this.form.firstName,
            lastName:  this.form.lastName,
            email:     this.form.email,
            dob:       this.toIsoOrNull(this.form.dob)
        }).subscribe({
            next: (updated) => {
                if (updated) {this.me = updated; }
                this.saving = false;
                this.snack.open('Profil gespeichert', 'OK', { duration: 1800 });
                this.load();
            },
            error: () => { this.saving = false; this.snack.open('Speichern fehlgeschlagen', 'Schließen', { duration: 3000 }); }
        });
    }
}
