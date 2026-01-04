import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { AppComponent } from './app.component';
import { HomeComponent } from '@components/home/home.component';
import { LoginComponent } from '@components/login/login.component';
import { SignInComponent } from '@components/sign-in/sign-in.component';
import { EventComponent } from '@components/event/event.component';
import { StadiumComponent } from '@components/stadium/stadium.component';
import { UserComponent } from '@components/user/user.component';
import { AppRoutingModule } from './routing';  
import { AccountComponent } from '@components/account/account.component';
import { ReactiveFormsModule } from '@angular/forms'
import { JwtInterceptor } from '@services/jwt.interceptor';
import { NotFoundComponent } from '@components/not-found/not-found.component';
import { FormEventComponent } from './components/form-event/form-event.component';
import { FormStadiumComponent } from './components/form-stadium/form-stadium.component';
import { DetailEventComponent } from './components/detail-event/detail-event.component';
import { SeatComponent } from './components/seat/seat.component';
import { FormSeatComponent } from './components/form-seat/form-seat.component';
import { EditStadiumComponent } from './components/edit-stadium/edit-stadium.component';
import { EditEventComponent } from './components/edit-event/edit-event.component';
import { ReservationComponent} from '@components/reservation/reservation.component';
import { NotificationComponent } from './components/notification/notification.component';
import { EventStatsComponent } from './components/event-stats/event-stats.component';

@NgModule({
  declarations: [
    AppComponent,
    EventComponent,
    StadiumComponent,
    UserComponent,
    HomeComponent,
    LoginComponent,
    SignInComponent,
    AccountComponent,
    NotFoundComponent,
    FormEventComponent,
    FormStadiumComponent,
    DetailEventComponent,
    SeatComponent,
    FormSeatComponent,
    EditStadiumComponent,
    EditEventComponent,
    ReservationComponent,
    NotificationComponent,
    EventStatsComponent
  ],
  imports: [
    BrowserModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    AppRoutingModule  // Utiliser le module de routing 
  ],
  providers: [
   {
      provide: HTTP_INTERCEPTORS,
      useClass: JwtInterceptor,
      multi: true
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
