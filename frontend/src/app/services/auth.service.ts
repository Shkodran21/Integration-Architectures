import {Injectable} from '@angular/core';
import {Credentials} from '../models/Credentials';
import {HttpClient, HttpResponse} from '@angular/common/http';
import {Observable, Observer} from 'rxjs';
import {map, tap} from 'rxjs/operators';
import {environment} from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class AuthService {

    private base = environment.apiEndpoint + '/api';

    loggedIn = false;
    authPreCheck = false;
    listeners: ((param: boolean) => void)[] = [];

    constructor(private http: HttpClient) {}

    /** returns the current login state */
    isLoggedIn(): Observable<boolean> {
        if (!this.authPreCheck) {
            return this.checkLogin().pipe(
                map((response: HttpResponse<{ loggedIn: boolean }>): boolean => {
                    const state = !!response.body?.loggedIn;
                    this.loggedIn = state;
                    this.authPreCheck = true;
                    this.emitLoginChange(state);
                    return state;
                })
            );
        }
        return new Observable((observer: Observer<boolean>): void => {
            observer.next(this.loggedIn);
            observer.complete();
        });
    }

    /** subscribe to changes of the login state */
    subscribeLoginChange(callback: (param: boolean) => void): void {
        this.listeners.push(callback);
    }

    /** notifies all listeners with a new login state */
    emitLoginChange(newState: boolean): void {
        this.listeners.forEach((callback): void => callback(newState));
    }

    /** retrieves the login state from backend */
    checkLogin(): Observable<HttpResponse<{ loggedIn: boolean }>> {
        return this.http.get<{ loggedIn: boolean }>(`${this.base}/login`, {
            withCredentials: true,
            observe: 'response'
        });
    }

    /** authenticates a user with credentials against backend */
    login(credentials: Credentials): Observable<HttpResponse<any>> {
        return this.http.post(`${this.base}/login`, credentials, {
            withCredentials: true,
            observe: 'response',
            responseType: 'text'
        }).pipe(
            tap((response): void => {
                if (response.status === 200) {
                    this.loggedIn = true;
                    this.authPreCheck = true;
                    this.emitLoginChange(true);
                }
            })
        );
    }

    logout(): Observable<HttpResponse<any>> {
        return this.http.delete(`${this.base}/login`, {
            withCredentials: true,
            observe: 'response',
            responseType: 'text'
        }).pipe(
            tap((response): void => {
                if (response.status === 200) {
                    this.loggedIn = false;
                    this.authPreCheck = true;
                    this.emitLoginChange(false);
                }
            })
        );
    }
}
