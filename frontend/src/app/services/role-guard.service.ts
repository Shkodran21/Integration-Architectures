import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router, UrlTree } from '@angular/router';
import { of, Observable } from 'rxjs';
import { switchMap, map, catchError } from 'rxjs/operators';
import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { getAppRole } from '../models/User';

@Injectable({ providedIn: 'root' })
export class RoleGuardService implements CanActivate {
    constructor(private auth: AuthService, private users: UserService, private router: Router) {}

    canActivate(route: ActivatedRouteSnapshot): Observable<boolean | UrlTree> {
        const need: string[] = (route.data?.['roles'] || []).map(r => String(r).toUpperCase());
        if (!need.length) return of(true);
        return this.auth.isLoggedIn().pipe(
            switchMap(isIn => !isIn ? of(this.router.parseUrl('login')) :
                this.users.getOwnUser().pipe(
                    map(u => need.includes(getAppRole(u).toUpperCase()) ? true : this.router.parseUrl('login')),
                    catchError(() => of(this.router.parseUrl('login')))
                )
            ),
            catchError(() => of(this.router.parseUrl('login')))
        );
    }
}
