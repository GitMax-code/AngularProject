import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface Notification {
  id: number;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
  duration?: number;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private notificationSubject = new Subject<Notification>();
  public notifications$ = this.notificationSubject.asObservable();

  private idCounter = 0;

  constructor() { }

  show(message: string, type: 'success' | 'info' | 'warning' | 'error' = 'info', duration: number = 5000) {
    const notification: Notification = {
      id: ++this.idCounter,
      message,
      type,
      duration
    };

    console.log('📢 Notification:', notification);
    this.notificationSubject.next(notification);
  }

  success(message: string, duration?: number) {
    this.show(message, 'success', duration);
  }

  info(message: string, duration?: number) {
    this.show(message, 'info', duration);
  }

  warning(message: string, duration?: number) {
    this.show(message, 'warning', duration);
  }

  error(message: string, duration?: number) {
    this.show(message, 'error', duration);
  }
}
