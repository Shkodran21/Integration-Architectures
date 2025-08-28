import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { LoginPageComponent } from './pages/login-page/login-page.component';
import { LandingPageComponent } from './pages/landing-page/landing-page.component';
import { AuthGuardService } from './services/auth-guard.service';
import { ExamplePageComponent } from './pages/example-page/example-page.component';
import { NotFoundPageComponent } from './pages/not-found-page/not-found-page.component';
import { RoleGuardService } from './services/role-guard.service';


import { HrDashboardComponent } from './pages/hr-dashboard/hr-dashboard.component';
import { CeoApprovalsComponent } from './components/ceo-approvals/ceo-approvals.component';
import { SalesMyBonusComponent } from './pages/sales-my-bonus/sales-my-bonus.component';
import {MyBonusComponent} from './components/my-bonus/my-bonus.component';

import { AdminSetupComponent } from './pages/admin-setup/admin-setup.component';
import {MyProfileComponent} from './pages/my-profile/my-profile.component';





const routes: Routes = [
    { path: 'login', component: LoginPageComponent },


    { path: '', component: LandingPageComponent, canActivate: [AuthGuardService] },


    { path: 'example', component: ExamplePageComponent, canActivate: [AuthGuardService] },

    { path: 'hr',  component: HrDashboardComponent,  canActivate: [AuthGuardService, RoleGuardService], data: { roles: ['HR'] } },
    { path: 'ceo', redirectTo: 'ceo/approvals', pathMatch: 'full' },
    { path: 'ceo/approvals', component: CeoApprovalsComponent, canActivate: [AuthGuardService, RoleGuardService], data: { roles: ['CEO'] } },

    { path: 'me', redirectTo: 'me/bonus', pathMatch: 'full' },
    { path: 'me/bonus', component: MyBonusComponent, canActivate: [AuthGuardService, RoleGuardService], data: { roles: ['SALES'] } },


    { path: 'admin', component: AdminSetupComponent, canActivate: [AuthGuardService, RoleGuardService], data: { roles: ['HR', 'CEO'] } },


    { path: 'me', redirectTo: 'me/bonus', pathMatch: 'full' },
    { path: 'me/profile', component: MyProfileComponent, canActivate: [AuthGuardService] },


    { path: '**', component: NotFoundPageComponent }
];

@NgModule({
    imports: [RouterModule.forRoot(routes)],
    exports: [RouterModule]
})
export class AppRouting { }
