import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { EventComponent } from '@components/event/event.component';
import { FormEventComponent } from '@components/form-event/form-event.component'
import { FormStadiumComponent } from '@components/form-stadium/form-stadium.component'
import { StadiumComponent } from '@components/stadium/stadium.component';
import { UserComponent } from '@components/user/user.component';
import { LoginComponent } from '@components/login/login.component';
import { SignInComponent } from '@components/sign-in/sign-in.component';
import { DetailEventComponent } from '@components/detail-event/detail-event.component'
import { EditStadiumComponent } from '@components/edit-stadium/edit-stadium.component'
import { RoleGuard } from './guards/role-guard'
import { AccountComponent } from '@components/account/account.component';
import { EditEventComponent } from '@components/edit-event/edit-event.component'
import { ReservationComponent } from '@components/reservation/reservation.component'
import { EventStatsComponent } from '@components/event-stats/event-stats.component'
const routes: Routes = [
  // Page d'accueil - accessible à tous
  { path: '', component: EventComponent },

  // Page de login - accessible à tous (ou avec LoginGuard si vous voulez rediriger les connectés)
  { path: 'login', component: LoginComponent },

  // Page de signIn - accessible à tous (ou avec LoginGuard si vous voulez rediriger les connectés)
  { path: 'signIn', component: SignInComponent },

  { path: 'account', component: AccountComponent },
  // Pages protégées - uniquement pour les utilisateurs connectés
  {
    path: 'event',
    component: EventComponent,

  },
  {
    path: 'detailEvent',
    component: DetailEventComponent
  },
  {
    path: 'formEvent',
    component: FormEventComponent,
  },
  { path: 'editEvent/:id', component: EditEventComponent },
  {
    path: 'formStadium',
    component: FormStadiumComponent,
  },
  {
    path: 'stadium',
    component: StadiumComponent,
    canActivate: [RoleGuard],
    data: { roles: ['Admin', 'Moderator'] }

  },
  {
    path: 'user',
    component: UserComponent,
    canActivate: [ RoleGuard],
    data: { roles: ['Admin'] }
  },
  {
    path: 'editStadium/:id',
    component: EditStadiumComponent
  },
  {
    path: 'reservation',
    component: ReservationComponent
  },
  {
    path: 'event-stats',
    component: EventStatsComponent,
    canActivate: [RoleGuard],
    data: { roles: ['Admin', 'Moderator'] }
  },

  // Redirection pour les routes inconnues
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
