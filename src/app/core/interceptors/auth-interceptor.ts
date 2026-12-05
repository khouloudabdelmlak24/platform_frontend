import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { Auth } from '../services/auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(Auth);
  const router = inject(Router);

  // Ajoute le jeton actuel (relu à chaque appel, donc toujours le plus récent)
  const withToken = (request: HttpRequest<unknown>) => {
    const token = authService.getToken();
    return token
      ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : request;
  };

  const isAuthCall = req.url.includes('/api/auth/');

  return next(withToken(req)).pipe(
    catchError((error: HttpErrorResponse) => {
      // Seul un 401 sur une route protégée déclenche un renouvellement
      if (error.status !== 401 || isAuthCall || !authService.getRefreshToken()) {
        return throwError(() => error);
      }

      return authService.refresh().pipe(
        catchError(refreshError => {
          // Renouvellement impossible : la session est terminée
          authService.clearSession();
          router.navigate(['/login']);
          return throwError(() => refreshError);
        }),
        // Renouvellement réussi : on rejoue la requête d'origine avec le nouveau jeton
        switchMap(() => next(withToken(req)))
      );
    })
  );
};