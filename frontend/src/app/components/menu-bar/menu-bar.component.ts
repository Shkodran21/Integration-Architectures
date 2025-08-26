import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { User, getAppRole, AppRole } from '../../models/User';
import { UserService } from '../../services/user.service';

type MenuButton = { title: string; routerLink: string; roles?: AppRole[] };

@Component({
    selector: 'app-menu-bar',
    templateUrl: './menu-bar.component.html',
    styleUrls: ['./menu-bar.component.css']
})
export class MenuBarComponent implements OnInit {
    user: User | null = null;
    appRole: AppRole = 'OTHER';

    buttons: MenuButton[] = [
        { title: 'Welcome',       routerLink: '' },
        { title: 'Example',       routerLink: 'example' },
        { title: 'HR Dashboard',  routerLink: 'hr',               roles: ['HR'] },
        { title: 'CEO Approvals', routerLink: 'ceo/approvals',    roles: ['CEO'] },
        { title: 'Admin/Setup',   routerLink: 'admin',            roles:    ['HR','CEO'] },
        { title: 'My Bonus',      routerLink: 'me/bonus',         roles: ['SALES'] },

    ];

    constructor(private authService: AuthService, private router: Router, private userService: UserService) {}

    ngOnInit(): void { this.fetchUser(); }

    get visibleButtons(): MenuButton[] {
        return this.buttons.filter(b => !b.roles || b.roles.includes(this.appRole));
    }

    handleLogout(): void {
        this.authService.logout().subscribe();
        void this.router.navigate(['login']);
    }

    private fetchUser(): void {
        this.userService.getOwnUser().subscribe((u): void => {
            this.user = u;
            this.appRole = getAppRole(u);
        });
    }
}
